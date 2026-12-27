"""Videodan ses, sesten nota çıkarır."""
import subprocess
from pathlib import Path

import imageio_ffmpeg
import librosa
import numpy as np
import soundfile

from coach.compare import Played

# Standart akortlu gitarın aralığı; pes akortlar için alt sınır düşük tutuldu.
MIN_HZ, MAX_HZ = 60, 1400
LOW_NOTES = range(36, 60)  # kalın tellerin sesleri
QUIET = 25  # dB; çalışın bu kadar altında kalan ses, tel hışırtısı ya da amfi uğultusudur


def run_ffmpeg(*args: str | Path) -> subprocess.CompletedProcess:
    return subprocess.run(
        [imageio_ffmpeg.get_ffmpeg_exe(), "-y", "-nostdin", *map(str, args)],
        capture_output=True, text=True, encoding="utf-8", errors="replace",
    )


def extract_audio(video: Path, wav: Path) -> None:
    if not video.is_file():
        raise ValueError(f"Video bulunamadı: {video}")
    done = run_ffmpeg("-i", video, "-vn", "-ac", "1", "-ar", "22050", "-c:a", "pcm_f32le", wav)
    if done.returncode == 0:
        # Ses kartı, amfi ya da mikrofon kısık gelebiliyor; kısık seste nota tespiti değişiyor.
        audio, rate = soundfile.read(wav, dtype="float32")
        peak = float(np.abs(audio).max(initial=0))
        if peak:
            soundfile.write(wav, audio * (0.9 / peak), rate, subtype="FLOAT")
        return
    if "Video:" in done.stderr and "Audio:" not in done.stderr:
        raise ValueError("Videoda ses yok")
    raise ValueError("Videonun sesi okunamadı:\n" + done.stderr[-500:])


def has_video(path: Path) -> bool:
    return "Video:" in run_ffmpeg("-i", path).stderr


def low_strokes(wav: Path, notes: list[Played]) -> list[Played]:
    """Model, distortion'lı ve avuçla susturulmuş kalın tel vuruşlarının çoğunu atlıyor; onları armoniklerinden bulur."""
    audio, rate = librosa.load(wav, sr=None)
    onsets = librosa.onset.onset_detect(y=audio, sr=rate, hop_length=256, units="time")
    size = 65536
    bins = [[slice(int(hz * h * 0.985 * size / rate), int(hz * h * 1.015 * size / rate) + 1) for h in range(1, 9)]
            for hz in librosa.midi_to_hz(np.array(LOW_NOTES))]
    found = []
    for start, following in zip(onsets, [*onsets[1:], np.inf]):
        length = min(0.2, following - start)
        piece = audio[int((start + 0.02) * rate):int((start + length) * rate)]
        if length < 0.08 or len(piece) < 0.05 * rate or np.abs(piece).max() < 0.02:
            continue
        spectrum = np.abs(np.fft.rfft(piece * np.hanning(len(piece)), size))
        spectrum = np.log1p(50 * spectrum / spectrum.max())
        midi = LOW_NOTES[int(np.argmax([sum(spectrum[b].max() / h ** 0.5 for h, b in enumerate(note, 1)) for note in bins]))]
        near = {p.midi for p in notes if abs(p.start - start) < 0.08}
        # Model bir ses duyduysa ona güvenilir; yalnızca bir oktav yukarısını duyması sık görülen hatası.
        if not near or (midi not in near and midi + 12 in near):
            # Güveni düşük: tab'a uyarsa doğru sayılır, uymazsa hata sayılmaz.
            found.append(Played(float(start), float(start + length), midi, 0.4))
    return found


def drop_quiet(wav: Path, notes: list[Played]) -> list[Played]:
    """Çalış bittikten sonraki sessizlikte duyulan sahte notaları atar."""
    if not notes:
        return notes
    audio, rate = librosa.load(wav, sr=None)
    pieces = [audio[int(p.start * rate):int((p.start + 0.15) * rate)] for p in notes]
    levels = np.array([20 * np.log10(np.sqrt(np.mean(piece ** 2)) + 1e-9) if len(piece) else -180 for piece in pieces])
    return [p for p, level in zip(notes, levels) if level > np.median(levels) - QUIET]


def detect_notes(wav: Path) -> tuple[list[Played], tuple[np.ndarray, np.ndarray, np.ndarray]]:
    """Notalar ve modelin ham puanları: anlar, vuruş ve ses (an x perde)."""
    from basic_pitch import FilenameSuffix, build_icassp_2022_model_path
    from basic_pitch.inference import predict
    from basic_pitch.note_creation import model_frames_to_time

    model = build_icassp_2022_model_path(FilenameSuffix.onnx)
    # Varsayılan 128 ms, hızlı onaltılıkları ve palm mute'u atıyor.
    scores, _, events = predict(wav, model, minimum_note_length=58,
                                minimum_frequency=MIN_HZ, maximum_frequency=MAX_HZ)
    notes = [Played(float(s), float(e), int(midi), float(amp)) for s, e, midi, amp, _ in events]
    notes = sorted(drop_quiet(wav, notes + low_strokes(wav, notes)), key=lambda p: p.start)
    return notes, (model_frames_to_time(len(scores["note"])), scores["onset"], scores["note"])
