"""Bend'in ulaştığı ses, vibratonun dalgası ve armoniğin basılan notadan farkı. Tek tek çalınan notalarda ölçülür."""
from pathlib import Path

import librosa
import numpy as np

HOP = 128
WINDOW = 768  # örnek; vibratonun dalgasını silmeyecek kadar kısa
HELD = 9  # an; bend'in tepesi en az bu kadar (50 ms) sürmeli
ABOVE = {7: 19, 5: 24}  # armoniğin boş telden uzaklığı; 12. perdede basılan notayla aynı ses, ayırt edilemez
PRESSED = 0.35  # basılan notanın temel sesi, armoniğin bu payını geçerse tele basılmıştır
CLEAR = 0.8  # sesin kendini tekrarlama payı
NEAR = 0.35  # yarım ses; hedefin bu kadar altı ya da üstü kulağa hâlâ doğru gelir
SETTLE = 0.15  # saniye; vibrato notaya oturduktan sonra başlar
WAVES = (3, 9)  # saniyedeki dalga
DEPTH = (0.12, 1.2)  # yarım ses; tepe ile orta arası


def _track(audio: np.ndarray, rate: int, low: float, high: float) -> np.ndarray:
    """Duyulan sesin yüksekliği (midi), duyulmayan anlar NaN. librosa.pyin Windows'ta numba ile çöktüğü için burada."""
    longest, shortest = int(rate / librosa.midi_to_hz(low)) + 2, int(rate / librosa.midi_to_hz(high)) - 1
    if len(audio) < WINDOW + longest:
        return np.full(1, np.nan)
    frames = np.lib.stride_tricks.sliding_window_view(audio, WINDOW + longest)[::HOP]
    first = frames[:, :WINDOW]
    loud = np.sum(first ** 2, axis=1)
    lags = np.arange(shortest, longest + 1)
    match = np.empty((len(frames), len(lags)))
    for i, lag in enumerate(lags):
        later = frames[:, lag:lag + WINDOW]
        match[:, i] = np.sum(first * later, axis=1) / np.sqrt(loud * np.sum(later ** 2, axis=1) + 1e-12)
    best = np.clip(match.argmax(axis=1), 1, len(lags) - 2)
    before, peak, after = (match[np.arange(len(frames)), best + d] for d in (-1, 0, 1))
    bend = before - 2 * peak + after
    lag = lags[best] + np.where(bend < 0, (before - after) / (2 * np.where(bend < 0, bend, -1)), 0)
    heard = (peak > CLEAR) & (loud > 1e-3 * loud.max(initial=0))
    return np.where(heard, librosa.hz_to_midi(rate / lag), np.nan)


def _peak(line: np.ndarray) -> float:
    if len(line) < HELD:
        return np.nan
    return float(np.median(np.lib.stride_tricks.sliding_window_view(line, HELD), axis=1).max())


def _rise(audio: np.ndarray, rate: int, at: float, midi: float) -> float:
    """Vuruşla birlikte bu seste eklenen güç; çınlamaya devam eden eski notalar sayılmaz."""
    size = int(0.12 * rate)

    def level(start: int) -> float:
        piece = audio[max(0, start):max(0, start) + size]
        if len(piece) < size:
            return 0.0
        spectrum = np.abs(np.fft.rfft(piece * np.hanning(size), 32768))
        hz = librosa.midi_to_hz(midi)
        return float(spectrum[int(hz * .98 * 32768 / rate):int(hz * 1.02 * 32768 / rate) + 2].max())

    return level(int((at + 0.03) * rate)) - level(int((at - 0.02) * rate) - size)


def _waves(line: np.ndarray, rate: int) -> bool:
    line = line[int(SETTLE * rate / HOP):]
    known = np.flatnonzero(~np.isnan(line))
    if len(known) < 0.25 * rate / HOP:
        return False
    line = np.interp(np.arange(known[0], known[-1] + 1), known, line[known])
    at = np.arange(len(line))
    line = line - np.polyval(np.polyfit(at, line, 1), at)
    size = 4096
    power = np.abs(np.fft.rfft(line * np.hanning(len(line)), size))
    speed = np.fft.rfftfreq(size, HOP / rate)[np.argmax(power)]
    return bool(WAVES[0] <= speed <= WAVES[1] and DEPTH[0] <= np.std(line) * 2 ** 0.5 <= DEPTH[1])


def techniques(results: list, wav: Path, onsets=()) -> dict[str, bool]:
    """Bend, vibrato ya da armonik istenen her notanın sırası ve istenenin duyulup duyulmadığı."""
    audio, rate = librosa.load(wav, sr=None)
    found = {}
    for i, r in enumerate(results):
        note = r.expected
        if note.harmonic and note.fret in ABOVE:
            sound = _rise(audio, rate, r.time, note.midi)
            found[str(i)] = sound > 0 and _rise(audio, rate, r.time, note.midi - ABOVE[note.fret] + note.fret) < PRESSED * sound
        if not note.bend_to and not note.vibrato:
            continue
        after = [x.time for x in results if x.expected.start > note.start and x.time > r.time]
        end = min([r.time + note.duration, *after])
        # Önceden gerilmiş bend'de nota, ses basılan perdeye inince bulunur; vuruş ondan öncedir.
        before = max((x.time for x in results if x.expected.start < note.start and x.time < r.time), default=0)
        begin = min((float(o) for o in onsets if before + 0.1 < o < r.time), default=r.time) if note.bend_to else r.time
        piece = audio[max(0, int(begin * rate)):int(end * rate)]
        if len(piece) < 0.15 * rate:
            found[str(i)] = False
            continue
        target = note.midi + note.bend_to
        line = _track(piece, rate, note.midi - 3, target + 3)
        heard = line[~np.isnan(line)]
        good = len(heard) * HOP >= 0.1 * rate and abs((_peak(heard) if note.bend_to else np.median(heard)) - target) <= NEAR
        if good and note.vibrato:
            good = _waves(line[int(0.3 * len(line)):] if note.bend_to else line, rate)
        found[str(i)] = bool(good)
    return found
