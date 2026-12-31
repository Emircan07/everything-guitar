"""Seviye testi: kısa parçalar, her biri dört hız basamağı. Kayıttan hangi hıza kadar temiz çalındığı bulunur."""
from itertools import groupby
from statistics import median

import numpy as np
from scipy.stats import theilslopes

# Ölçek bizim; sınav ya da araştırma karşılığı yok. Kayıtlar biriktikçe ayarlanır.
MIN_RIGHT = 0.85  # basamağı geçmek için doğru vuruş payı
MIN_MADE = 0.7  # bend, vibrato ve armoniklerin bu payı tutmalı; çevredeki notalar onların yerine geçmesin
MAX_PACE = 0.08  # basamağın hızından sapma payı
MAX_UNEVEN = 0.035  # saniye; vuruşların düzgün aralıktan ortanca sapması
MIN_PIECES = 3  # genel seviye için
LEVELS = ["başlangıç", "başlangıç", "orta", "orta", "ileri"]  # geçilen basamak sayısına göre

EM, G, C, D = "(0.1 0.2 0.3 2.4 2.5 0.6)", "(3.1 0.2 0.3 0.4 2.5 3.6)", "(0.1 1.2 0.3 2.4 3.5)", "(2.1 3.2 2.3 0.4)"
CHUG = "0.6 {pm} 0.6 {pm} 0.6 {pm} "
SWEEP = " ".join(f"{note} {{tu 6}}" for note in "5.3 5.2 5.1 8.1 5.1 5.2".split())
PIECES = {
    "akor": {"title": "Akor geçişi", "tests": "Mi minör, Sol, Do ve Re arasında zamanında geçmek",
             "how": "Her vuruşta akoru bir kez aşağı tara.", "bpms": [50, 70, 90, 110],
             "bars": [f":4 {EM} {EM} {G} {G}", f":4 {C} {C} {D} {D}"]},
    "palm": {"title": "Palm mute ve ritim", "tests": "Avuçla susturma ve aşağı vuruşta tempo",
             "how": "PM yazan notaları avucunla sustur, ötekileri açık bırak. Hep aşağı vur.", "bpms": [80, 110, 140, 170],
             "bars": [f":8 {CHUG} 3.6 {CHUG} 5.6", f":8 {CHUG} 5.6 {CHUG} 3.6"]},
    "pena": {"title": "Sırayla pena", "tests": "Aşağı-yukarı pena ve iki elin aynı anda hareketi",
             "how": "Her notayı penayla çal: aşağı, yukarı, aşağı, yukarı.", "bpms": [60, 80, 100, 120],
             "bars": [":16 " + "5.2 6.2 8.2 6.2 " * 4, ":16 " + "5.3 7.3 8.3 7.3 " * 3 + ":4 5.3"]},
    "atlama": {"title": "Tel atlama", "tests": "Penayı aradaki tele değmeden taşımak",
               "how": "Aradaki tel ses çıkarmasın.", "bpms": [60, 90, 120, 150],
               "bars": [":8 5.4 5.2 7.4 5.2 5.4 8.2 7.4 5.2", ":8 5.3 5.1 7.3 5.1 5.3 8.1 7.3 5.1"]},
    "legato": {"title": "Legato", "tests": "Hammer-on ve pull-off'ta notaların eşit duyulması",
               "how": "Her dört notanın yalnızca ilkine penayla vur, ötekileri sol elle çıkar.", "bpms": [50, 70, 90, 110],
               "bars": [":16 " + "5.3 {h} 7.3 {h} 9.3 {h} 7.3 " * 4, ":16 " + "5.2 {h} 6.2 {h} 8.2 {h} 6.2 " * 3 + ":4 5.2"]},
    "sweep": {"title": "Üç telde sweep", "tests": "Penayı tek harekette üç telden geçirmek",
              "how": "Aşağı inerken tek hareket, dönerken tek hareket. Notalar birbirine karışmasın.", "bpms": [40, 55, 70, 85],
              "bars": [f":16 {SWEEP} {SWEEP} {SWEEP} {SWEEP}", f":16 {SWEEP} {SWEEP} {SWEEP} :4 5.3"]},
}


def tab(piece: dict) -> str:
    """Basamaklar arasında dinlenmek ve yeni hızı duymak için bir ölçü boş kalır."""
    steps = [f'\\section "{bpm} BPM" \\tempo {bpm} ' + " | ".join(piece["bars"]) for bpm in piece["bpms"]]
    return f'\\title "Seviye testi, {piece["title"]}" \\instrument 27 . ' + " | :1 r | ".join(steps)


def beats_of(inside: list[tuple[int, dict]], votes: dict) -> list[tuple]:
    """(tab'daki an, duyulan an, doğru mu); kulağın akorda tek teli kaçırması hata sayılmasın diye vuruş vuruş."""
    beats = []
    for start, group in groupby(sorted(inside, key=lambda x: x[1]["expected"]["start"]), key=lambda x: x[1]["expected"]["start"]):
        notes = [("correct" if votes.get(str(i)) is False else r["status"], r) for i, r in group]
        right = [r["time"] for status, r in notes if status == "correct"]
        if 2 * len(right) >= len(notes):
            beats.append((start, min(right), True))
        elif len(right) or not any(r["played_midi"] is not None and status == "unsure" for status, r in notes):
            beats.append((start, None, False))
        # Kalanlarda ses duyuldu ama hangi ses olduğu belli değil; sayılmaz.
    return beats


def judge(record: dict, bars: range, bpm: int, palm: bool = False) -> dict:
    """Bir hızda çalınan ölçüler: geçti ya da neden geçmedi."""
    # Bend, vibrato ve armonikte notanın kendisi değil, istenen sesin duyulup duyulmadığı sayılır.
    made = record.get("techniques") or {}
    inside = [(i, r if (good := made.get(str(i))) is None else r | {"status": "correct" if good else "wrong"})
              for i, r in enumerate(record["results"]) if r["expected"]["bar"] in bars]
    beats = beats_of(inside, record["votes"])
    right = [(start, time) for start, time, good in beats if good]
    result = {"bpm": bpm, "percent": round(100 * len(right) / len(beats)) if beats else 0}
    if len(right) < 4:
        return result | {"state": "çalınmadı" if not right else "notalar"}
    starts, times = np.array(right).T
    pace = float(theilslopes(times, starts)[0])  # tek tük sapan vuruştan etkilenmez
    late = times - pace * starts
    uneven = float(np.median(np.abs(late - np.median(late))))
    ringing = palm and set(record.get("not_muted") or []) & {i for i, _ in inside}
    state = ("notalar" if len(right) < MIN_RIGHT * len(beats) else
             "teknik" if made and sum(made.values()) < MIN_MADE * len(made) else
             "yavaşladı" if pace > 1 + MAX_PACE else "hızlandı" if pace < 1 - MAX_PACE else
             "düzensiz" if uneven > MAX_UNEVEN else "susturma" if ringing else "geçti")
    return result | {"state": state}


def grade(record: dict) -> dict:
    """Test kaydının notu. Sayılan, baştan art arda geçilen basamaklardır."""
    piece = record["test"]
    steps = [judge(record, range(3 * i + 1, 3 * i + 3), bpm, piece == "palm") for i, bpm in enumerate(PIECES[piece]["bpms"])]
    passed = next((i for i, s in enumerate(steps) if s["state"] != "geçti"), len(steps))
    return {"record": record["id"], "created": record["created"], "steps": steps, "passed": passed,
            "bpm": steps[passed - 1]["bpm"] if passed else None, "level": LEVELS[passed],
            # Avuçla susturma her kayıtta ölçülemiyor; ölçülmediyse geçmiş sayılmasın diye söylenir.
            "palm_measured": record.get("not_muted") is not None if piece == "palm" else None}


def level_of(records: list[dict], skipped: dict[str, str]) -> dict:
    """Her parçanın son denemesi ve genel seviye. skipped: çalamadığını söylediği parçalar ve ne zaman söylediği."""
    pieces = []
    for key, piece in PIECES.items():
        last = max((r for r in records if r.get("test") == key), key=lambda r: r["created"], default=None)
        skip = key in skipped and (not last or skipped[key] > last["created"])
        pieces.append({"id": key, **{name: piece[name] for name in ("title", "tests", "how", "bpms")},
                       "tab": tab(piece), "skipped": skip, "result": grade(last) if last and not skip else None})
    passed = [p["result"]["passed"] if p["result"] else 0 for p in pieces if p["result"] or p["skipped"]]
    return {"pieces": pieces, "done": len(passed), "needed": MIN_PIECES,
            "level": LEVELS[int(median(passed))] if len(passed) >= MIN_PIECES else None}
