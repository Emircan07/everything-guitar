"""Kaydedilmiş analizi ve video karelerini rehbere göre yapay zekâya yorumlatır."""
import json
import tempfile
from pathlib import Path

from coach.ai import ask
from coach.detect import run_ffmpeg

GUIDE = Path(__file__).parent.parent / "docs" / "yorumlama-rehberi.md"
ERROR_FRAMES = 8
SPREAD_FRAMES = 12

TEXT = {"type": "string"}
SCHEMA = {
    "type": "object",
    "required": ["strengths", "problems", "hands", "observations", "unsure", "next_recording"],
    "properties": {
        "strengths": {"type": "array", "maxItems": 2, "items": TEXT},
        "problems": {
            "type": "array", "maxItems": 5,
            "items": {
                "type": "object",
                "required": ["kind", "title", "first", "last", "what", "fix", "practice"],
                "properties": {"kind": {"type": "string", "enum": ["notes", "palm", "tempo"]}, "title": TEXT,
                               "first": {"type": "integer"}, "last": {"type": "integer"},
                               "what": TEXT, "fix": TEXT, "practice": TEXT},
            },
        },
        "hands": {
            "type": "array", "maxItems": 4,
            "items": {
                "type": "object",
                "required": ["part", "time", "frames", "seen", "certain", "effect", "fix"],
                "properties": {"part": {"type": "string", "enum": ["Perde eli", "Pena eli", "Duruş"]}, "time": {"type": "number"},
                               "frames": {"type": "integer"}, "seen": TEXT, "certain": {"type": "boolean"},
                               "effect": TEXT, "fix": TEXT},
            },
        },
        "observations": {"type": "array", "items": TEXT},
        "unsure": TEXT,
        "next_recording": TEXT,
    },
}


def _spread(items: list, n: int) -> list:
    return items if len(items) <= n else [items[i * len(items) // n] for i in range(n)]


def _frames(video: Path, results: list[dict], folder: Path) -> list[str]:
    errors = [r for r in results if r["status"] in ("wrong", "missing")]
    names = []
    for time in sorted({round(r["time"], 2) for r in _spread(errors, ERROR_FRAMES) + _spread(results, SPREAD_FRAMES)}):
        name = f"kare-{time:.2f}.jpg"
        run_ffmpeg("-ss", time, "-i", video, "-frames:v", "1", folder / name)
        # Tahmini an videonun sonunu aşarsa kare çıkmaz.
        if (folder / name).is_file():
            names.append(name)
    return names


def _at(name: str, results: list[dict]) -> str:
    """Karenin o anda çalınması gereken notayla satırı: el, tab'daki yerle karşılaştırılabilsin."""
    time = float(name[5:-4])
    near = [r for r in results if abs(r["time"] - time) <= 0.1]
    notes = ", ".join(f"{r['expected']['string']}. tel {r['expected']['fret']}. perde ({r['status']})" for r in near)
    return f"{name} | ölçü {near[0]['expected']['bar']} | {notes}" if near else name


def _open_bars(record: dict) -> str:
    found = record.get("not_muted")
    return json.dumps(found and sorted({record["results"][i]["expected"]["bar"] for i in found}))


def _prompt(record: dict, frames: list[str]) -> str:
    rows = []
    for r in record["results"]:
        note = r["expected"]
        gap = "" if r["played_midi"] is None else f"{r['played_midi'] - note['midi'] - record['shift']:+d}"
        technique = "bend" if note["bend"] else "PM" if note.get("palm_mute") else ""
        rows.append(f"{note['bar']}|{r['time']:.2f}|{note['string']}|{note['fret']}|{technique}|{r['status']}|{gap}")
    return f"""Aşağıdaki rehbere uyarak bu gitar kaydını Türkçe yorumla.

{GUIDE.read_text(encoding="utf-8")}

# Bu kayıt

Doğru nota: {sum(r["status"] == "correct" for r in record["results"])}/{len(record["results"])}. Yarıdan azsa çalan büyük ihtimalle yeni başlıyor: tek tek notaları sayma; yavaş tempo, kısa bölüm ve temel bir alıştırma öner.
{"" if record.get("certain", True) else "Çalınan yer kesin bulunamadı, ölçüler tahmin; bunu unsure alanında söyle."}
shift: {record["shift"]}

Notalar (ölçü|videodaki saniye|tel, 1 en ince|perde|teknik|sonuç|fark, yarım ses):
{chr(10).join(rows)}

Ritim ölçümü (time: videodaki saniye, offset_ms: + geç / - erken, change_percent: + hızlanma / - yavaşlama):
{json.dumps(record.get("timing"), ensure_ascii=False)}

Tab'a göre kayma (first-last ölçü, change_ms: + tempodan düşüp geride kalma, - acele edip öne geçme; null ise tab'ın hızı bilinmiyor):
{json.dumps(record.get("drift"))}

Palm mute gerekirken telin açık çınladığı ölçüler (ölçüm; null ise ölçülemedi, palm mute hakkında problems'a yazma):
{_open_bars(record)}

Bölümler: {json.dumps(record.get("sections"), ensure_ascii=False)}

Kareler (adı videodaki saniye | ölçü | o anda beklenen notalar). Yorumdan önce hepsine bak:
{chr(10).join(_at(name, record["results"]) for name in frames) or "Kare yok; karelerden yorum yapma."}

problems: çalana hatasını doğrudan söyle, en önemlisi başta. Yalnızca yukarıdaki ölçümlerde olanı yaz.
kind: nota eksik ya da yanlışsa "notes", palm mute ise "palm", tempo ise "tempo". title: 2-4 kelimeyle hata; ör. "Palm mute yok", "Tempodan düşüyorsun", "Acele ediyorsun", "Notalar duyulmuyor", "Yanlış perde". first-last: hatanın olduğu ölçüler, en çok 4 ölçü.
what: tek kısa cümle, "sen" diye; ör. "Kalın teli susturmuyorsun, açık çınlıyor." fix: elin ne yapacağı, tek cümle. practice: hangi ölçü, kaç BPM, ne zaman hızlanacağı, tek cümle.
Bütün alanlarda gündelik Türkçe kullan. missing, unsure, shift, ms, yüzde, saniye dökümü ve ölçüm yöntemi yazma; bunlar çalana bir şey söylemez. unsure alanı en çok 2 cümle. next_recording tek cümle.
Karede gördüğünü observations alanına yaz ve kaç karede gördüğünü belirt.
hands alanına düzeltilmesi gereken el ve duruş sorunlarını yaz, en önemlisi başta. Her karede sırayla bak: perde elinin bileği ve başparmağı, parmakların perde teline yakınlığı ve telden ne kadar kalktığı, pena elinin köprüye göre yeri ve palm mute, pena tutuşu, gitarın yüksekliği ve eğimi, omuz ve oturuş.
seen: karede ne göründüğü. frames: kaç karede gördüğün. time: en net görüldüğü kare. certain: rehberdeki "Söylenebilir" sütunundaysa ve net görünüyorsa true, yoksa false. effect: sese etkisi; aynı yerde ölçülen hata varsa ölçüsüyle bağla, yoksa bağ kurma. fix: hemen deneyebileceği tek bir düzeltme.
Sorun yoksa hands boş kalsın; elin iyi olan yanını observations alanına yaz. Bir el kadrajda değilse ya da bulanıksa bunu unsure alanında, kameranın nereye konacağını next_recording alanında söyle.
Karede gitar çalan biri görünmüyorsa hands ve observations boş kalsın. Söyleyecek kanıtın yoksa listeyi boş bırak.
"""


def _error_bars(record: dict) -> dict[str, set[int]]:
    """Her sorun türü için, ölçümün gerçekten hata bulduğu ölçüler."""
    results, timing = record["results"], record.get("timing") or {}
    spans = [(d["first"], d["last"]) for d in record.get("drift") or []]
    spans += [(t["bar"], t["bar"]) for kind in ("notes", "tempo", "pauses") for t in timing.get(kind, [])]
    return {
        "notes": {r["expected"]["bar"] for r in results if r["status"] in ("wrong", "missing")},
        "palm": {results[i]["expected"]["bar"] for i in record.get("not_muted") or []},
        "tempo": {bar for first, last in spans for bar in range(first, last + 1)},
    }


def _proven(comment: dict, record: dict, frames: list[str]) -> dict:
    """Yapay zekâ uydurabilir: ölçümde karşılığı olmayan sorun atılır, olan hatanın bulunduğu ölçülere daraltılır."""
    measured, problems = _error_bars(record), []
    for problem in comment["problems"]:
        first, last = sorted((problem["first"], problem["last"]))
        bars = [bar for bar in measured[problem["kind"]] if first <= bar <= last]
        if bars:
            problems.append(problem | {"first": min(bars), "last": max(bars)})
    # Gönderilenden çok karede görülen şey görülmemiştir; videoda gösterilecek an da bakılan bir kare olmalı.
    times = [float(name[5:-4]) for name in frames]
    hands = [hand | {"time": min(times, key=lambda time: abs(time - hand["time"]))}
             for hand in comment["hands"] if 0 < hand["frames"] <= len(times)]
    return comment | {"problems": problems, "hands": hands, "observations": comment["observations"] if times else []}


def _voted(record: dict) -> dict:
    """Çalanın "hata değil" dediği nota doğru sayılır."""
    return record | {"results": [r | {"status": "correct"} if record["votes"].get(str(i)) is False else r
                                 for i, r in enumerate(record["results"])]}


def comment_on(record: dict, video: Path) -> dict:
    record = _voted(record)
    with tempfile.TemporaryDirectory() as folder:
        frames = _frames(video, record["results"], Path(folder))
        answer = ask(_prompt(record, frames), SCHEMA, [Path(folder) / name for name in frames])
    return _proven(answer, record, frames)
