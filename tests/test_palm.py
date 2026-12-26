import numpy as np
import pytest
import soundfile

from coach.compare import Expected, Result
from coach.palm import not_muted

RATE = 22050


def record(path, open_bars, palm=True, bright=True):
    """Her ölçüde 4 palm mute'lu Mi, 4 açık nota. open_bars: Mi'nin susturulmadığı ölçüler."""
    results, sound = [], np.zeros(RATE * 14)
    for i in range(32):
        bar, start = i // 8 + 1, i * 0.4
        muted = i % 2 == 0
        midi = 40 if muted else 45
        rings = not muted or bar in open_bars
        t = np.arange(int(RATE * 0.35)) / RATE
        hz = 440 * 2 ** ((midi - 69) / 12)
        partials = range(1, 30) if rings and bright else range(1, 5)
        tone = sum(np.sin(2 * np.pi * hz * k * t) / k ** 0.5 for k in partials) * np.exp(-t * (1 if rings else 12))
        at = int(RATE * (1 + start))
        sound[at:at + len(t)] += tone
        results.append(Result(Expected(bar, start, 0.4, midi, string=6, fret=midi - 40, palm_mute=muted and palm),
                              "correct", 1 + start, midi))
    soundfile.write(path, sound / np.abs(sound).max() * 0.9, RATE)
    return results


@pytest.mark.parametrize("open_bars, found", [((), []), ((3,), [16, 18, 20, 22]), ((1, 2, 3, 4), list(range(0, 32, 2)))])
def test_finds_notes_that_ring_open(tmp_path, open_bars, found):
    wav = tmp_path / "a.wav"
    assert not_muted(record(wav, open_bars), wav) == found


def test_dark_tone_cannot_be_judged(tmp_path):
    wav = tmp_path / "a.wav"
    assert not_muted(record(wav, (), bright=False), wav) is None


def test_tab_without_palm_mute(tmp_path):
    assert not_muted(record(tmp_path / "a.wav", (), palm=False), tmp_path / "a.wav") == []
