"""Uçtan uca: sentezlenmiş ses -> video -> sunucu -> kayıtlı sonuç."""
import json
import subprocess

import numpy as np
import pytest
import soundfile
from fastapi.testclient import TestClient

from coach import ai, server
from coach.analysis import drop_unplayed
from coach.compare import Expected, Result
from coach.detect import run_ffmpeg

TAB = r"\tempo 100 . :4 0.1 3.1 5.1 7.1 | 3.1 0.1 7.1 5.1 | 8.1 5.1 3.1 0.1"
FORM = {"track": 0, "first": 1, "last": 3}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA", tmp_path / "data")
    return TestClient(server.app, base_url="http://127.0.0.1:8321")


def make_video(folder):
    midis = [64, 67, 69, 71, 67, 64, 73, 69, 72, 69, 67, 64]  # 7. nota yanlış: 71 yerine 73
    rate = 22050
    t = np.arange(int(rate * 0.6)) / rate
    audio = [np.zeros(rate)]
    for m in midis:
        hz = 440 * 2 ** ((m - 69) / 12)
        audio.append(sum(0.4 / k * np.sin(2 * np.pi * hz * k * t) for k in (1, 2, 3)) * np.exp(-3 * t))
    soundfile.write(folder / "a.wav", np.concatenate(audio), rate)
    run_ffmpeg("-f", "lavfi", "-i", "testsrc=d=8.2", "-i", folder / "a.wav", folder / "çalış.mp4")
    return (folder / "çalış.mp4").read_bytes()


def test_tab_info(client):
    info = client.post("/api/tab", files={"tab": ("şarkı.alphatex", TAB)}).json()
    assert info["bars"] == 3 and len(info["tracks"]) == 1


def test_analysis_finds_the_wrong_note_and_keeps_votes(client, tmp_path):
    files = {"video": ("çalış.mp4", make_video(tmp_path)), "tab": ("Şarkı.alphatex", TAB)}
    record = client.post("/api/analyses", files=files, data=FORM).json()

    flagged = [(i, r["played_midi"], r["expected"]["fret"]) for i, r in enumerate(record["results"])
               if r["status"] in ("wrong", "missing")]
    assert flagged == [(6, 73, 7)]
    assert record["title"] == "Şarkı" and record["audio_only"] is False
    assert record["timing"]["speed_percent"] == 100 and record["timing"]["notes"] == []

    url = f"/api/analyses/{record['id']}"
    part = client.get(url + "/video", headers={"Range": "bytes=0-9"})
    assert part.status_code == 206 and len(part.content) == 10
    assert client.put(url + "/votes", json={"6": True}).status_code == 200
    assert client.get(url).json()["votes"] == {"6": True}
    [listed] = client.get("/api/analyses").json()
    assert listed["id"] == record["id"] and listed["right"] == listed["judged"] - 1 > 0


def test_sound_only_recording(client, tmp_path):
    make_video(tmp_path)
    # Tarayıcının kaydettiği biçim: webm içinde opus.
    run_ffmpeg("-i", tmp_path / "a.wav", "-af", "volume=-40dB", "-c:a", "libopus", tmp_path / "kayit.webm")
    files = {"video": ("kayit.webm", (tmp_path / "kayit.webm").read_bytes()), "tab": ("Şarkı.alphatex", TAB)}
    record = client.post("/api/analyses", files=files, data=FORM).json()
    assert record["audio_only"] is True and record["certain"] is True
    assert [i for i, r in enumerate(record["results"]) if r["status"] == "wrong"] == [6]
    assert client.get(f"/api/analyses/{record['id']}/video").status_code == 200


def test_place_must_be_given_or_found(client, tmp_path):
    files = {"video": ("çalış.mp4", make_video(tmp_path)), "tab": ("Şarkı.alphatex", TAB)}
    # 12 nota yeri güvenle bulmaya yetmez; yine de değerlendirilir ve tahmin olduğu yazılır.
    record = client.post("/api/analyses", files=files).json()
    assert record["automatic"] is True and record["certain"] is False
    assert sum(r["status"] == "correct" for r in record["results"]) >= len(record["results"]) - 2
    answer = client.post("/api/analyses", files=files, data={"track": 0})
    assert answer.status_code == 422 and "ölçü" in answer.json()["detail"]


def test_failed_analysis_explains_and_leaves_nothing(client, tmp_path):
    files = {"video": ("x.mp4", b"video degil"), "tab": ("s.alphatex", TAB)}
    answer = client.post("/api/analyses", files=files, data=FORM)
    assert answer.status_code == 422 and "okunamadı" in answer.json()["detail"]
    assert list((tmp_path / "data" / "trials").iterdir()) == []


def test_unknown_records(client):
    assert client.get("/api/analyses/20260101-000000-000000").status_code == 404
    assert client.get("/api/analyses/..%5C..%5Cx").status_code == 422
    assert client.get("/api/analyses").json() == [] and client.get("/api/tones").json() == []


def test_other_sites_are_refused(client):
    assert client.get("/api/tones", headers={"Origin": "http://evil.example"}).status_code == 403
    assert client.get("/api/tones", headers={"Host": "evil.example"}).status_code == 403


REQUEST = {"song": "Şarkı", "artist": "Grup", "guitar": "Strat", "amp": "Katana"}


SECTION = {"name": "Riff", "character": "", "pickup": "", "guitar_controls": [], "channel": "", "amp_controls": [], "switches": [], "effects": [], "playing": []}
TONE = {"summary": "ok", "sections": [SECTION], "missing": [], "adjustments": [], "assumptions": [], "confidence": "orta", "sources": [],
        "original": {"documented": False, "guitar": "", "amp": "", "effects": "", "note": "", "controls_documented": False, "controls": []},
        "panel": {"verified": False, "controls": []}}


def fake_claude(monkeypatch, stdout):
    calls = []

    def run(command, **options):
        calls.append(options["input"])
        return subprocess.CompletedProcess(command, 0, stdout, "")
    monkeypatch.setattr(ai.shutil, "which", lambda _: "claude")
    monkeypatch.setattr(ai.subprocess, "run", run)
    return calls


def test_tone_is_saved(client, monkeypatch):
    calls = fake_claude(monkeypatch, json.dumps({"is_error": False, "structured_output": TONE}))
    record = client.post("/api/tones", json=REQUEST).json()
    assert record["tone"] == TONE and '"amp": "Katana"' in calls[0]
    assert client.get("/api/tones").json() == [record]


@pytest.mark.parametrize("stdout", ["", json.dumps({"is_error": True, "result": "limit doldu"})])
def test_tone_failure_is_explained(client, monkeypatch, stdout):
    fake_claude(monkeypatch, stdout)
    answer = client.post("/api/tones", json=REQUEST)
    assert answer.status_code == 422 and "Claude" in answer.json()["detail"]
    assert client.get("/api/tones").json() == []


def test_tone_needs_gear(client):
    assert client.post("/api/tones", json={**REQUEST, "amp": ""}).status_code == 422


def test_unexpected_error_does_not_blame_the_form(client, monkeypatch):
    def crash(*_, **__):
        raise TypeError("palm_mute")
    monkeypatch.setattr(server, "read_tab", crash)
    quiet = TestClient(server.app, base_url="http://127.0.0.1:8321", raise_server_exceptions=False)
    answer = quiet.post("/api/tab", files={"tab": ("s.alphatex", TAB)})
    assert answer.status_code == 500 and "palm_mute" in answer.json()["detail"]


def test_clearing_keeps_the_newest_and_level_tests(client, tmp_path):
    def add(day, **extra):
        name = f"202601{day:02d}-120000-000000"
        folder = tmp_path / "data" / "trials" / name
        folder.mkdir(parents=True)
        record = {"id": name, "title": "x", "created": "2026-01-01T12:00:00", "first": 1, "last": 2, "results": [], **extra}
        (folder / "results.json").write_text(json.dumps(record), encoding="utf-8")
        return name
    test, *songs = add(1, test="pena"), add(2), add(3), add(4)
    unfinished = tmp_path / "data" / "trials" / "20260105-120000-000000"
    unfinished.mkdir()  # süren analiz
    assert client.delete("/api/analyses").status_code == 422
    assert [r["id"] for r in client.delete("/api/analyses?keep=1").json()] == [songs[2], test]
    assert [r["id"] for r in client.delete("/api/analyses?keep=0").json()] == [test]
    assert unfinished.is_dir()


def test_notes_after_stopping_are_not_counted():
    note = lambda status, midi=None: Result(Expected(1, 0, 1, 60), status, 0, midi)
    played = [note("correct", 60), note("unsure"), note("missing"), note("unsure", 64)]
    assert drop_unplayed(played + [note("unsure")] * 5) == played
    assert len(drop_unplayed([note("unsure")] * 3)) == 3  # hiç ses yoksa sonuç boş kalmasın
