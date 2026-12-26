"""Kaydın tab'ın hangi kanalında ve hangi ölçülerinde çalındığını bulur."""
from collections import defaultdict
from dataclasses import dataclass

import numba
import numpy as np

from coach.compare import SHIFTS, Expected, Played

FPS = 25
TOLERANCE = 2  # kare, iki yana 80 ms
SEED_BARS = 8
MIN_NOTES = 24
MIN_MATCH = 0.5
TEMPOS = np.arange(0.5, 1.5, 0.02)  # tab temposuna göre
SEEDS = 40
# Gerçek kayıtta doğru yer 16, karıştırılmış notalar en çok 4,5 aldı.
MIN_SCORE = 8


@dataclass
class Place:
    first: int
    last: int
    start: float  # kayıttaki saniye
    end: float
    score: float


def _heard(played: list[Played]) -> np.ndarray:
    heard = np.zeros((128 + 2 * max(SHIFTS), round(max(p.start for p in played) * FPS) + TOLERANCE + 1), bool)
    for p in played:
        frame = round(p.start * FPS)
        heard[p.midi, max(0, frame - TOLERANCE):frame + TOLERANCE + 1] = True
    return heard


def _hits(heard: np.ndarray, starts: np.ndarray, midis: np.ndarray, tempo: float, offsets: np.ndarray) -> np.ndarray:
    """Her başlangıç karesi için tutan nota sayısı."""
    frames = np.round(starts / tempo * FPS).astype(int)[:, None] + offsets
    inside = (frames >= 0) & (frames < heard.shape[1])
    return (heard[midis[:, None], np.clip(frames, 0, heard.shape[1] - 1)] & inside).sum(axis=0)


@numba.njit
def _best_start(heard, starts, midis, tempos):
    """Her tempo için en çok notanın tuttuğu başlangıç karesi ve tutan nota sayısı."""
    length = heard.shape[1]
    found = np.zeros((len(tempos), 2), np.int64)
    for t in range(len(tempos)):
        hits = np.zeros(length, np.int16)
        for i in range(len(starts)):
            frame = int(round(starts[i] / tempos[t] * FPS))
            row = heard[midis[i]]
            for j in range(length - frame):
                hits[j] += row[j + frame]
        found[t, 0] = hits.argmax()
        found[t, 1] = hits.max()
    return found


def _follow(heard: np.ndarray, bars: list[tuple], at: int, frame: int, tempo: float) -> Place:
    """Tohumdan başlayıp ölçü ölçü ilerler; tempodaki küçük değişimleri izler."""
    first, bar_start, _, _ = bars[at]
    time, score, best = frame / FPS, 0.0, None
    for index in range(at, len(bars)):
        bar, start, starts, midis = bars[index]
        time += (start - bar_start) / tempo
        bar_start = start
        if time * FPS >= heard.shape[1]:
            break
        choices = []
        for change in (0, -0.05, 0.05):
            offsets = round(time * FPS) + np.array([0, -1, 1, -2, 2, -4, 4, -6, 6])
            hits = _hits(heard, starts, midis, tempo + change, offsets)
            choices.append((hits.max(), -abs(change), offsets[hits.argmax()] / FPS, tempo + change))
        hit, _, found, faster = max(choices)
        score += hit - MIN_MATCH * len(starts)
        if hit > MIN_MATCH * len(starts):
            time, tempo = float(found), faster
        if best is None or score > best.score:
            best = Place(first, bar, frame / FPS, time + float(starts.max()) / tempo, score)
    return best


def locate(expected: list[Expected], played: list[Played]) -> Place | None:
    """Tek kanal için en çok benzeyen yer; score MIN_SCORE'un altındaysa yalnızca tahmindir."""
    grouped = defaultdict(list)
    for note in expected:
        grouped[note.bar].append(note)
    bars = [(bar, notes[0].start, np.array([n.start - notes[0].start for n in notes]), np.array([n.midi for n in notes]))
            for bar, notes in grouped.items()]
    if not bars or not played:
        return None
    heard = _heard(played)
    least = min(MIN_NOTES, len(expected))  # kısa tab'da bütün notalar
    places = []
    for shift in SHIFTS:
        # Kayıt tab'dan shift kadar farklı akortluysa kayıttaki ses o kadar kaydırılır.
        tuned = np.roll(heard, -shift, axis=0)
        seeds = []
        for at, (bar, start, _, _) in enumerate(bars):
            window = [b for b in bars[at:at + SEED_BARS] if b[0] < bar + SEED_BARS]
            starts = np.concatenate([b[1] - start + b[2] for b in window])
            midis = np.concatenate([b[3] for b in window])
            if len(starts) < least:
                continue
            for tempo, (frame, hits) in zip(TEMPOS, _best_start(tuned, starts, midis, TEMPOS)):
                seeds.append((hits / len(starts), -at, int(frame), tempo))
        for _, at, frame, tempo in sorted(seeds, reverse=True)[:SEEDS]:
            places.append(_follow(tuned, bars, -at, frame, tempo))
    return max((p for p in places if p), key=lambda p: p.score, default=None)
