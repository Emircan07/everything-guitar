"""Tab'da palm mute yazan yerde telin susturulup susturulmadığını sesten ölçer."""
from itertools import groupby
from pathlib import Path

import librosa
import numpy as np

from coach.compare import HARMONICS, Result

# Susturulan telin tizi kaybolur; açık çalınanla fark amfiye göre değiştiği için kayıt kendi içinde kıyaslanır.
# Kullanıcının kayıtlarında açık notalar yaklaşık -5 dB, palm mute'lular -10 dB ve altı.
NEAR_OPEN = 2.0  # dB; açık notaların ortasına bu kadar yakınsa susturulmamış
DARKEST_OPEN = -9.0  # dB; açık notalar da bu kadar tizsizse fark ölçülemez
MIN_OPEN = 4
MIN_GAP = 0.17  # saniye; daha sık vuruşta notanın sönüşü görülmez


def not_muted(results: list[Result], wav: Path) -> list[int] | None:
    """Palm mute gereken ama açık çınlayan notaların sırası. None: bu kayıtta ölçülemiyor."""
    if not any(r.expected.palm_mute for r in results):
        return []
    audio, rate = librosa.load(wav, sr=None)
    hop, size = int(rate * 0.005), int(rate * 0.03)
    power = np.abs(librosa.stft(audio, n_fft=size, hop_length=hop)) ** 2
    hz = librosa.fft_frequencies(sr=rate, n_fft=size)
    level = lambda band: 10 * np.log10(power[band].sum(0) + 1e-9)
    full = level(hz < 5000)
    treble = level((hz > 700) & (hz < 5000)) - full

    ordered = sorted(range(len(results)), key=lambda i: results[i].expected.start)
    strokes = [list(group) for _, group in groupby(ordered, key=lambda i: results[i].expected.start)]
    single = {}  # tek tel vuruşlarının tiz payı; akor her zaman daha tizdir
    for stroke, following in zip(strokes, strokes[1:]):
        r = results[stroke[0]]
        heard = r.status == "correct" or (r.played_midi is not None and any(
            abs(abs(r.played_midi - r.expected.midi) - h) <= 2 for h in HARMONICS))
        end = min(results[i].time for i in following)
        if len(stroke) > 1 or not heard or end - r.time < MIN_GAP:
            continue
        start = max(0, int((r.time - 0.03) / 0.005))
        peak = start + int(np.argmax(full[start:start + 22])) if start < len(full) else len(full)
        stop = min(peak + 31, int((end - 0.03) / 0.005), len(full))
        if stop - peak >= 12:  # vuruşun kendi tıkırtısı ilk 30 ms'de
            single[stroke[0]] = float(treble[peak + 6:stop].mean())
    ringing = [share for i, share in single.items() if not results[i].expected.palm_mute]
    if len(ringing) < MIN_OPEN or np.median(ringing) < DARKEST_OPEN:
        return None
    limit = np.median(ringing) - NEAR_OPEN
    found = []
    muted = sorted(i for i in single if results[i].expected.palm_mute)
    for _, group in groupby(muted, key=lambda i: results[i].expected.bar):
        inside = list(group)
        loud = [i for i in inside if single[i] >= limit]
        # Tek nota ölçüm hatası olabilir; ölçünün çoğu açık çınlıyorsa söylenir.
        if len(loud) >= 2 and len(loud) > len(inside) / 2:
            found += loud
    return found
