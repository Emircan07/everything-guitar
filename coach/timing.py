"""Doğru çalınan notalardan ritmi ölçer: erken/geç giriş, tempo değişimi, duraksama."""
from itertools import groupby
from pathlib import Path

import librosa
import numpy as np
from scipy.stats import theilslopes

from coach.compare import Result

# Gerçek kayıtlarla ayarlanacak eşikler.
MIN_OFFSET = 0.040  # saniye; tespitin kendi oynaması yaklaşık 10 ms
MAX_DISAGREEMENT = 0.030  # saniye
MIN_TEMPO_CHANGE = 0.06
MIN_STEP = 0.10  # saniye; bir ölçüden ötekine tab'a göre kayma
MIN_DRIFT = 0.20  # saniye; söylenecek kadar kayma
MIN_PAUSE = 0.30  # saniye
NEIGHBOURS = 5  # her iki yanda


def find_onsets(wav: Path) -> np.ndarray:
    """Nota tespitinden bağımsız vuruş anları."""
    audio, rate = librosa.load(wav, sr=None)
    return librosa.onset.onset_detect(y=audio, sr=rate, hop_length=256, units="time")


def _line(points: np.ndarray) -> tuple[float, float]:
    """Kayıt zamanı = eğim * tab zamanı + başlangıç. Tek tük sapan notadan etkilenmez."""
    slope, start, *_ = theilslopes(points[:, 1], points[:, 0])
    return slope, start


def _segments(points: np.ndarray, pace: float) -> list[tuple[int, int]]:
    """Duraksamalarla ayrılan bölümler; duraksamanın iki yanı birlikte ölçülmez."""
    extra = np.diff(points[:, 1]) - pace * np.diff(points[:, 0])
    cuts = [0, *(np.flatnonzero(np.abs(extra) >= MIN_PAUSE) + 1).tolist(), len(points)]
    return list(zip(cuts, cuts[1:]))


def drift(results: list[Result], speed: float) -> list[dict]:
    """Tab bu hızda akarken tab'ın gerisine düşülen (+) ve önüne geçilen (-) ölçüler; art arda olanlar birleşir."""
    lags = {}
    for r in results:
        if r.status == "correct":
            lag = r.time - r.expected.start / speed
            key = (r.expected.bar, r.expected.start)
            lags[key] = min(lags.get(key, np.inf), lag)  # akorda ilk duyulan tel
    bars = []
    for bar, group in groupby(sorted(lags), key=lambda key: key[0]):
        inside = np.array([lags[key] for key in group])
        if len(inside) >= 2:  # tek notaya güvenilmez
            bars.append((bar, float(np.median(inside))))
    spans = []
    for (before, was), (bar, now) in zip(bars, bars[1:]):
        change = now - was
        if abs(change) < MIN_STEP:
            continue
        last = spans[-1] if spans else None
        if last and last["last"] == before and (last["change_ms"] > 0) == (change > 0):
            last["last"] = bar
            last["change_ms"] += round(change * 1000)
        else:
            spans.append({"first": bar, "last": bar, "change_ms": round(change * 1000)})
    return [s for s in spans if abs(s["change_ms"]) >= MIN_DRIFT * 1000]


def measure(results: list[Result], onsets: np.ndarray) -> dict | None:
    """Kaydın kendi temposuna göre ölçer: baştan sona aynı miktarda geride kalmak görülemez."""
    first_heard = {}
    for r in results:
        if r.status == "correct":
            start = r.expected.start
            # Akorda telleri tarama süresi gecikme sayılmasın diye ilk duyulan tel alınır.
            if start not in first_heard or r.time < first_heard[start][0]:
                first_heard[start] = (r.time, r.expected.bar)
    if len(first_heard) < 2 * NEIGHBOURS:
        return None
    points = np.array([(start, first_heard[start][0]) for start in sorted(first_heard)])
    bars = [first_heard[start][1] for start in sorted(first_heard)]
    steps = np.diff(points, axis=0)
    pace = float(np.median(steps[:, 1] / steps[:, 0]))

    notes, tempo, pauses = [], [], []
    measured = 0
    segments = _segments(points, pace)
    for a, b in segments:
        if a:
            extra = points[a, 1] - points[a - 1, 1] - pace * (points[a, 0] - points[a - 1, 0])
            if extra > 0:
                pauses.append({"bar": bars[a], "time": points[a - 1, 1], "extra_ms": round(extra * 1000)})
        for i in range(a, b):
            near = [j for j in range(max(a, i - NEIGHBOURS), min(b, i + NEIGHBOURS + 1)) if j != i]
            if len(near) < NEIGHBOURS:
                continue
            # Nota tespiti tek tük notayı 70 ms erken gösterebiliyor; vuruşla doğrulanmayan ölçülmez.
            if not len(onsets) or np.abs(onsets - points[i, 1]).min() > MAX_DISAGREEMENT:
                continue
            slope, start = _line(points[near])
            offset = points[i, 1] - (slope * points[i, 0] + start)
            # Komşu notaya yarı yoldan yakınsa büyük ihtimalle yanlış eşleşmedir.
            if abs(offset) > slope * np.abs(points[near, 0] - points[i, 0]).min() / 2:
                continue
            measured += 1
            if abs(offset) >= MIN_OFFSET:
                notes.append({"bar": bars[i], "time": points[i, 1], "offset_ms": round(offset * 1000)})
        for bar, group in groupby(range(a, b), key=bars.__getitem__):
            inside = list(group)
            # Ölçünün son notasının süresi de sayılsın diye sonraki ölçünün ilk notası eklenir.
            inside += [inside[-1] + 1] if inside[-1] + 1 < b else []
            if len(inside) < 4:
                continue
            change = pace / _line(points[inside])[0] - 1
            if abs(change) >= MIN_TEMPO_CHANGE:
                tempo.append({"bar": bar, "time": points[inside[0], 1], "change_percent": round(change * 100)})
    return {"speed_percent": round(100 / pace), "measured": measured, "notes": notes, "tempo": tempo, "pauses": pauses}
