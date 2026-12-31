"""Bir çalış videosunu tab ile karşılaştırıp sonucu kaydeder."""
import json
import shutil
import subprocess
from concurrent.futures import ThreadPoolExecutor
from dataclasses import asdict
from datetime import datetime
from pathlib import Path

from coach.compare import AlignmentError, Expected, Played, Result, compare, recheck
from coach.detect import detect_notes, extract_audio, has_video, run_ffmpeg
from coach.locate import MIN_SCORE, locate
from coach.palm import not_muted
from coach.pitch import techniques
from coach.pool import PIECE_POOL
from coach.timing import drift, find_onsets, measure

DATA = Path.home() / "guitarApp-data"
READ_TAB = Path(__file__).parent.parent / "tools" / "read_tab.mjs"


def read_tab(tab: Path, *args: int) -> dict:
    done = subprocess.run(["node", str(READ_TAB), str(tab), *map(str, args)],
                          capture_output=True, text=True, encoding="utf-8")
    if done.returncode:
        raise ValueError(done.stderr.strip())
    return json.loads(done.stdout)


def find_part(tab: Path, played: list[Played]) -> tuple[int, int, int, list[Played], bool]:
    """Çalınan kanal, ilk ve son ölçü, kaydın o bölümündeki notalar ve yerin kesin olup olmadığı."""
    info = read_tab(tab)

    def search(track: dict):
        try:
            notes = read_tab(tab, track["index"], 1, info["bars"])["notes"]
        except ValueError:  # davul ya da boş kanal
            return None
        return locate([Expected(**note) for note in notes], played)

    with ThreadPoolExecutor(4) as pool:
        places = list(pool.map(search, info["tracks"]))
    found = [(place.score, -track["index"], place) for track, place in zip(info["tracks"], places) if place]
    if not found:
        raise AlignmentError("Kayıtta ya da tab'da karşılaştıracak nota bulunamadı. Kanalı ve ölçüleri kendin seçip tekrar dene.")
    _, track, place = max(found, key=lambda f: f[:2])
    # Aynı riff kayıtta başka yerde de geçebilir; hizalama oraya kaymasın.
    near = [p for p in played if place.start - 1 <= p.start <= place.end + 1]
    return -track, place.first, place.last, near, bool(place.score >= MIN_SCORE)


def drop_unplayed(results: list[Result]) -> list[Result]:
    """Çalan durduktan sonraki notalar; hata da değil, belirsiz de."""
    played = max((i + 1 for i, r in enumerate(results) if r.status != "unsure" or r.played_midi is not None), default=0)
    return results[:played] or results


def analyze(video: Path, tab: Path, track: int | None, first: int | None, last: int | None, title: str,
            data: Path = DATA, tempo: float | None = None, test: str | None = None) -> str:
    """Kaydın kimliğini döndürür; sonuç data/trials/<kimlik> altındadır. track None ise yer kendiliğinden bulunur."""
    automatic = track is None
    certain = True
    if not automatic:
        part = read_tab(tab, track, first, last)
    now = datetime.now()
    out = data / "trials" / now.strftime("%Y%m%d-%H%M%S-%f")
    out.mkdir(parents=True)
    try:
        extract_audio(video, out / "audio.wav")
        played, scores = detect_notes(out / "audio.wav")
        onsets = find_onsets(out / "audio.wav")
        if automatic:
            track, first, last, played, certain = find_part(tab, played)
            part = read_tab(tab, track, first, last)
        results, shift = compare([Expected(**note) for note in part["notes"]], played, tempo)
        results = recheck(results, *scores, onsets, shift)
        # Seviye testinde çalınmayan basamağın görülmesi gerekir.
        heard = results if test else drop_unplayed(results)
        if len(heard) < len(results):
            results, last = heard, max(r.expected.bar for r in heard)
        filmed = has_video(video)
        # Telefon videosu (HEVC) tarayıcıda açılmayabilir; H.264 kopya hazırlanır. Amfi kaydında görüntü yok.
        picture = ("-vf", "scale=-2:'min(720,ih)'", "-c:v", "libx264", "-preset", "veryfast", "-pix_fmt", "yuv420p")
        copy = run_ffmpeg("-i", video, *(picture if filmed else ()), "-c:a", "aac", "-movflags", "+faststart",
                          out / "review.mp4")
        if copy.returncode:
            raise ValueError("Video hazırlanamadı:\n" + copy.stderr[-500:])
        record = {
            "id": out.name, "title": title, "created": now.isoformat(timespec="seconds"),
            "first": first, "last": last, "tempo": part["tempo"],
            "track": read_tab(tab)["tracks"][track]["name"], "automatic": automatic, "certain": certain,
            "audio_only": not filmed, "shift": shift, "votes": {},
            "results": [asdict(r) for r in results],
            "speed": tempo, "drift": drift(results, tempo) if tempo else None,
            "not_muted": not_muted(results, out / "audio.wav"), "sections": part["sections"],
            "timing": measure(results, onsets),
        }
        if test:
            record["test"] = test
        if test in PIECE_POOL:
            record["techniques"] = techniques(results, out / "audio.wav", onsets)
        save(out / "results.json", record)
    except BaseException:
        shutil.rmtree(out)
        raise
    return out.name


def save(path: Path, record: dict) -> None:
    path.write_text(json.dumps(record, ensure_ascii=False, indent=1), encoding="utf-8")
