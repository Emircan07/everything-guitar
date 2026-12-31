"""Beceri puanları ve rank. Puanı geçilen rank parçaları ve temiz çalındığı görülen en yüksek hız belirler, hata sayısı değil.

Yeni şarkı öğrenirken yapılan hata beceri eksikliği değildir: bir yer ancak daha yavaşta temiz çalındıysa sınır sayılır."""
from itertools import groupby
from statistics import mean

import numpy as np
from scipy.stats import theilslopes

from coach.level import MAX_UNEVEN, MIN_RIGHT, PIECES, beats_of, grade, judge
from coach.pool import PIECE_POOL, POOL

# Ölçek bizim; başka gitaristlerle karşılaştırma değildir. Seviye testinin her basamağı 250 puan.
STEP = 250
RANKS = ["Bronz", "Gümüş", "Altın", "Platin", "Elmas", "Usta"]
MAX_POINTS = STEP * len(RANKS)
MIN_SKILLS = 3
MIN_BEATS = 12  # iki ölçüde; daha azı hız hakkında bir şey söylemez
MIN_SHAPES = 4
MAX_UNSURE = 1 / 3
SLOWER = 0.93  # "daha yavaşta temizdi" demek için
MIN_SWEEP = 60  # BPM; daha yavaş arpej sweep olmadan da çalınır
MIN_TIMED = 40
ON_TIME = [80, 88, 94, 98]  # vaktinde nota yüzdesi, basamak basamak
# Testteki nota değeriyle BPM'e çevirmek için: saniyedeki bir notanın BPM karşılığı.
UNITS = {"akor": 120, "palm": 30, "pena": 15, "atlama": 30, "legato": 15, "sweep": 10}


def points_of(value: float, steps: list[int]) -> int:
    """Basamaklar 250, 500, 750, 1000 puan; arası orantılı, sonrası son iki basamağın eğimiyle."""
    known = [0, *steps]
    i = next((i for i, step in enumerate(steps) if value < step), len(steps) - 1)
    return round(min(MAX_POINTS, STEP * (i + (value - known[i]) / (known[i + 1] - known[i]))))


def _kind(beats: list[list[dict]]) -> tuple[str, float] | None:
    """Bölümün becerisi ve tab'daki nota aralığı. Belli bir beceriyi göstermiyorsa None."""
    starts = np.array([beat[0]["start"] for beat in beats])
    if all(len(beat) >= 4 for beat in beats):  # üç telli power chord kaydırmak akor geçişi sayılmaz
        shapes = [sorted(n["midi"] for n in beat) for beat in beats]
        changed = [s for i, s in enumerate(starts) if i == 0 or shapes[i] != shapes[i - 1]]
        return ("akor", float(np.median(np.diff(changed)))) if len(changed) >= MIN_SHAPES else None
    if len(beats) < MIN_BEATS:
        return None
    gaps = np.diff(starts)
    gap = float(np.median(gaps))
    if np.mean(np.abs(gaps - gap) <= .1 * gap) < .7:
        return None
    share = lambda test: sum(bool(test(beat)) for beat in beats) / len(beats)
    if share(lambda beat: all(n.get("palm_mute") for n in beat)) >= .6:
        return "palm", gap
    if share(lambda beat: len(beat) == 1) < .9 or any(beat[0].get("string") is None for beat in beats):
        return None
    legato = share(lambda beat: beat[0].get("legato"))
    if legato >= .5:
        return "legato", gap
    if legato > .2:
        return None
    moves = np.diff([beat[0]["string"] for beat in beats])
    turns = moves[1:] * moves[:-1]
    if np.mean(np.abs(moves) == 1) >= .6 and np.mean(turns > 0) >= .3:
        return "sweep", gap
    return ("atlama" if np.mean(np.abs(moves) >= 2) >= .4 else "pena"), gap


def _blocks(results: list[dict]):
    """İkişer ölçü, tab'daki yerine göre; kayıt nereden başlarsa başlasın aynı yer aynı bölüme düşer."""
    block, last = [], None
    for i, r in sorted(enumerate(results), key=lambda x: x[1]["expected"]["start"]):
        bar = r["expected"]["bar"]
        if last is not None and ((bar - 1) // 2 != (last - 1) // 2 or bar < last):
            yield block
            block = []
        block.append((i, r))
        last = bar
    if block:
        yield block


def proof_of(record: dict) -> dict:
    """Bir şarkı kaydından puana girecek her şey. Kayıt silinse de bu kalır."""
    proof = {"id": record["id"], "created": record["created"], "parts": [], "on_time": None}
    if not record.get("certain", True):  # tab'daki yer kesin değilse hatalar da kesin değil
        return proof
    timing = record.get("timing") or {}
    right_total = judged_total = 0
    for block in _blocks(record["results"]):
        beats = beats_of(block, record["votes"])
        right = [(start, time) for start, time, good in beats if good]
        right_total += len(right)
        judged_total += len(beats)
        notes = [[r["expected"] for _, r in group] for _, group in groupby(block, key=lambda x: x[1]["expected"]["start"])]
        kind = _kind(notes)
        if not kind or len(beats) < (1 - MAX_UNSURE) * len(notes):
            continue
        skill, gap = kind
        uneven = 0
        if len(right) >= 4:
            starts, times = np.array(right).T
            pace = float(theilslopes(times, starts)[0])
            late = times - pace * starts
            uneven = float(np.median(np.abs(late - np.median(late))))
        else:
            pace = 100 / timing["speed_percent"] if timing.get("speed_percent") else 0
        if not .3 < pace < 3:
            continue
        bpm = UNITS[skill] / (gap * pace)
        if skill == "sweep" and bpm < MIN_SWEEP:
            continue
        ringing = skill == "palm" and set(record.get("not_muted") or []) & {i for i, _ in block}
        origin = notes[0][0]["start"]
        proof["parts"].append({
            "skill": skill, "bpm": round(bpm, 1),
            "clean": len(right) >= MIN_RIGHT * len(beats) and uneven <= MAX_UNEVEN and not ringing,
            "passage": [[round((beat[0]["start"] - origin) / gap, 1), *(n["midi"] for n in beat)] for beat in notes],
        })
    measured = timing.get("measured") or 0
    if measured >= MIN_TIMED and right_total >= MIN_RIGHT * judged_total:
        proof["on_time"] = round(100 * (1 - len(timing["notes"]) / measured))
    return proof


def _second(values: list[float]) -> float | None:
    """Tek şanslı çalış yetmesin."""
    return sorted(values, reverse=True)[1] if len(values) > 1 else None


def ladder(tests: list[dict]) -> dict[str, list[dict]]:
    """Beceri beceri, rank rank parçalar ve her birinin en iyi ve son denemesi."""
    tries = {}
    for record in sorted(tests, key=lambda r: r["created"]):
        if piece := PIECE_POOL.get(record["test"]):
            result = judge(record, range(1, piece["bars"] + 1), piece["bpm"], piece["skill"] == "palm")
            tries.setdefault(record["test"], []).append({"record": record["id"], "percent": result["percent"], "state": result["state"],
                                                           "made": [sum(made.values()), len(made)] if (made := record.get("techniques")) else None})
    ranks = {skill: [{"goal": goal, "passed": False, "pieces": []} for goal, *_ in steps] for skill, (*_, steps) in POOL.items()}
    for key, piece in PIECE_POOL.items():
        mine = tries.get(key, [])
        passed = any(t["state"] == "geçti" for t in mine)
        rank = ranks[piece["skill"]][piece["rank"]]
        rank["pieces"].append({"id": key, "bpm": piece["bpm"], "bars": piece["bars"], "how": piece["how"], "tab": piece["tab"],
                               "passed": passed, "best": max((t["percent"] for t in mine), default=None), "last": mine[-1] if mine else None})
        rank["passed"] |= passed
    return ranks


def scores(tests: list[dict], proofs: list[dict], skipped: dict[str, str]) -> dict:
    """tests: seviye testi ve rank parçası kayıtları. proofs: en yeni başta. skipped: çalamadığını söylediği parçalar."""
    slowest = {}  # her yerin temiz çalındığı en düşük hız
    where = lambda part: (part["skill"], str(part["passage"]))
    parts = [part for proof in proofs for part in proof["parts"]]
    for part in parts:
        if part["clean"]:
            slowest[where(part)] = min(part["bpm"], slowest.get(where(part), part["bpm"]))
    known = lambda part: where(part) in slowest and slowest[where(part)] <= SLOWER * part["bpm"]

    pool = ladder(tests)
    skills = []
    for key, (title, tests_for, *_) in POOL.items():
        # Bir rank'ın parçasını geçmek üst rank'a çıkarır. Yalnızca üst rank'larda takıldıysa yeri bilinmez.
        promoted = max((STEP * (i + 1) for i, rank in enumerate(pool[key]) if rank["passed"]), default=0 if any(p["last"] for p in pool[key][0]["pieces"]) else None)
        if key not in PIECES:
            skills.append({"id": key, "title": title, "tests": tests_for, "unit": "rank", "value": None, "points": promoted, "needs": None,
                           "limit": None, "sure": promoted is not None})
            continue
        piece = PIECES[key]
        graded = [grade(r) for r in tests if r["test"] == key]
        mine = [part for part in parts if part["skill"] == key]
        tested = max((g["bpm"] or 0 for g in graded), default=None)
        found = [v for v in (tested, _second([p["bpm"] for p in mine if p["clean"]])) if v is not None]
        value = max(found) if found else 0 if key in skipped else None
        broke = [p["bpm"] for p in mine if not p["clean"] and known(p)]
        broke += [s["bpm"] for g in graded for s in g["steps"][g["passed"]:g["passed"] + 1]]
        points = [p for p in (promoted, None if value is None else points_of(value, piece["bpms"])) if p is not None]
        skills.append({
            "id": key, "title": title, "tests": tests_for, "unit": "bpm",
            "value": None if value is None else round(value), "points": max(points, default=None),
            # Gümüş'ten Usta'ya her rank'ın istediği hız.
            "needs": [*piece["bpms"], 2 * piece["bpms"][-1] - piece["bpms"][-2]],
            "limit": round(min(above)) if value is not None and (above := [b for b in broke if b > value]) else None,
            # Yalnızca kolay şeyler çaldıysa sınırı bilinmez; düşük puan sayılıp ortalamayı bozmasın.
            "sure": promoted is not None or value is not None and bool(graded or broke or key in skipped),
        })
    timed = _second([p["on_time"] for p in proofs if p["on_time"] is not None])
    skills.append({"id": "zaman", "title": "Zamanlama", "tests": "Notaları vuruşun üstüne koymak", "unit": "percent", "value": timed, "needs": [*ON_TIME, None],
                   "points": None if timed is None else min(STEP * len(ON_TIME), points_of(timed, ON_TIME)), "limit": None, "sure": timed is not None})

    counted = [s for s in skills if s["sure"]]
    total = round(mean(s["points"] for s in counted)) if len(counted) >= MIN_SKILLS else None
    rank = None if total is None else min(total // STEP, len(RANKS) - 1)
    for s in skills:
        # 10: bir üst rank'ın seviyesinde. Rank yükseldikçe beklenti de yükselir.
        s["score"] = None if rank is None or s["points"] is None else min(10, round(10 * s["points"] / (STEP * (rank + 1))))
    weakest = min(counted, key=lambda s: s["points"]) if rank is not None else None
    return {
        "skills": skills, "pool": pool, "least": round(100 * MIN_RIGHT), "points": total, "rank": rank, "ranks": RANKS, "step": STEP,
        "measured": len(counted), "needed": MIN_SKILLS,
        "weakest": weakest["id"] if weakest and weakest["score"] < 10 else None,
        "learning": sum(not p["clean"] and where(p) not in slowest for p in proofs[0]["parts"]) if proofs else 0,
    }
