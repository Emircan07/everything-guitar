import numpy as np
import pytest
import soundfile

from coach.compare import Played
from coach.detect import detect_notes, drop_quiet, extract_audio, run_ffmpeg


def test_detects_a4(tmp_path):
    rate = 22050
    t = np.arange(rate) / rate
    tone = 0.5 * np.sin(2 * np.pi * 440 * t) * np.exp(-2 * t)
    soundfile.write(tmp_path / "a.wav", np.concatenate([np.zeros(rate), tone, np.zeros(rate)]), rate)
    best = max(detect_notes(tmp_path / "a.wav")[0], key=lambda p: p.confidence)
    assert best.midi == 69
    assert best.start == pytest.approx(1.0, abs=0.1)


def test_extracts_audio_from_turkish_path(tmp_path):
    video = tmp_path / "çalış kaydı.mp4"
    run_ffmpeg("-f", "lavfi", "-i", "testsrc=d=1", "-f", "lavfi", "-i", "sine=440:d=1", video)
    extract_audio(video, tmp_path / "ses.wav")
    data, rate = soundfile.read(tmp_path / "ses.wav")
    assert rate == 22050 and data.ndim == 1 and len(data) == pytest.approx(22050, rel=0.1)


def test_video_without_audio(tmp_path):
    video = tmp_path / "sessiz.mp4"
    run_ffmpeg("-f", "lavfi", "-i", "testsrc=d=1", video)
    with pytest.raises(ValueError, match="Videoda ses yok"):
        extract_audio(video, tmp_path / "ses.wav")


def test_missing_video(tmp_path):
    with pytest.raises(ValueError, match="bulunamadı"):
        extract_audio(tmp_path / "yok.mp4", tmp_path / "ses.wav")


def test_detects_short_fast_notes(tmp_path):
    rate, step = 22050, 0.094  # 160 BPM'de onaltılık
    t = np.arange(int(rate * step)) / rate
    pitches = [64, 67, 69, 71] * 8
    notes = [0.4 * sum(np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * k * t) / k for k in (1, 2, 3))
             * np.exp(-6 * t) * np.minimum(1, (step - t) / 0.005) for m in pitches]
    soundfile.write(tmp_path / "a.wav", np.concatenate([np.zeros(rate), *notes, np.zeros(rate)]), rate)
    found, _ = detect_notes(tmp_path / "a.wav")
    missed = [i for i, m in enumerate(pitches)
              if not any(p.midi == m and abs(p.start - 1 - i * step) < 0.05 for p in found)]
    assert missed == []


def test_note_in_silence_is_dropped(tmp_path):
    rate = 22050
    tone = 0.5 * np.sin(2 * np.pi * 110 * np.arange(rate * 4) / rate)
    tone[rate * 2:rate * 3] *= 0.2  # kısık ama çalınmış
    tone[rate * 3:] *= 0.01  # yalnızca uğultu
    soundfile.write(tmp_path / "a.wav", tone, rate)
    notes = [Played(t, t + 0.3, 45, 0.4) for t in (0.2, 0.7, 1.2, 1.6, 2.5, 3.5)]
    assert drop_quiet(tmp_path / "a.wav", notes) == notes[:-1]
