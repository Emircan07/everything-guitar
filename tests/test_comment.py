import json
import subprocess
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from coach import ai, server
from coach.comment import _proven
from coach.detect import run_ffmpeg

COMMENT = {"strengths": [], "problems": [], "hands": [], "observations": [], "unsure": "x", "next_recording": ""}
ID = "20260101-000000-000000"


def result(time, status, played):
    return {"expected": {"bar": 2, "start": 0, "duration": 1, "midi": 71, "bend": False, "string": 1, "fret": 7},
            "status": status, "time": time, "played_midi": played}


@pytest.fixture
def client(tmp_path, monkeypatch):
    folder = tmp_path / "trials" / ID
    folder.mkdir(parents=True)
    run_ffmpeg("-f", "lavfi", "-i", "testsrc=d=3", folder / "review.mp4")
    record = {"id": ID, "shift": -1, "votes": {}, "not_muted": [0], "results": [
        result(0.5, "correct", 70), result(1.5, "wrong", 72), result(99, "missing", None)]}
    (folder / "results.json").write_text(json.dumps(record), encoding="utf-8")
    monkeypatch.setattr(server, "DATA", tmp_path)
    monkeypatch.setattr(ai.shutil, "which", lambda _: "claude")
    return TestClient(server.app, base_url="http://127.0.0.1:8321")


def fake_claude(monkeypatch, stdout, during=lambda: None):
    calls, real = [], subprocess.run

    def run(command, **options):
        if command[0] != "claude":
            return real(command, **options)
        calls.append((options["input"], sorted(p.name for p in Path(options["cwd"]).iterdir())))
        during()
        return subprocess.CompletedProcess(command, 0, stdout, "")
    monkeypatch.setattr(subprocess, "run", run)
    return calls


def test_comment_is_saved_with_votes_given_meanwhile(client, monkeypatch):
    url = f"/api/analyses/{ID}"
    calls = fake_claude(monkeypatch, json.dumps({"structured_output": COMMENT}),
                        during=lambda: client.put(url + "/votes", json={"1": True}))
    assert client.post(url + "/comment").json() == COMMENT
    saved = client.get(url).json()
    assert saved["comment"] == COMMENT and saved["votes"] == {"1": True}
    prompt, frames = calls[0]
    assert "2|1.50|1|7||wrong|+2" in prompt and "2|99.00|1|7||missing|\n" in prompt
    assert "problems'a yazma):\n[2]\n" in prompt
    assert frames == ["kare-0.50.jpg", "kare-1.50.jpg"] and "kare-99.00.jpg" not in prompt
    assert "kare-1.50.jpg | ölçü 2 | 1. tel 7. perde (wrong)" in prompt


@pytest.mark.parametrize("stdout", ["", json.dumps({"is_error": True, "result": "limit doldu"}),
                                    json.dumps({"result": "düz metin"})])
def test_failure_is_explained_and_keeps_analysis(client, monkeypatch, stdout):
    fake_claude(monkeypatch, stdout)
    answer = client.post(f"/api/analyses/{ID}/comment")
    assert answer.status_code == 422 and "Claude" in answer.json()["detail"]
    assert "comment" not in client.get(f"/api/analyses/{ID}").json()


def problem(kind, first, last):
    return {"kind": kind, "title": "x", "first": first, "last": last, "what": "x", "fix": "x", "practice": "x"}


def hand(time, frames):
    return {"part": "Pena eli", "time": time, "frames": frames, "seen": "x", "certain": True, "effect": "x", "fix": "x"}


def test_claims_without_a_measurement_are_dropped(client, monkeypatch):
    answer = COMMENT | {"problems": [problem("notes", 1, 4), problem("notes", 5, 6), problem("tempo", 2, 2), problem("palm", 3, 1)],
                        "hands": [hand(1.4, 2), hand(1, 9)]}
    fake_claude(monkeypatch, json.dumps({"structured_output": answer}))
    saved = client.post(f"/api/analyses/{ID}/comment").json()
    assert saved["problems"] == [problem("notes", 2, 2), problem("palm", 2, 2)]
    assert saved["hands"] == [hand(1.5, 2)]


def test_note_the_player_defended_is_not_criticised(client, monkeypatch):
    client.put(f"/api/analyses/{ID}/votes", json={"1": False, "2": False})
    calls = fake_claude(monkeypatch, json.dumps({"structured_output": COMMENT | {"problems": [problem("notes", 2, 2)]}}))
    assert client.post(f"/api/analyses/{ID}/comment").json()["problems"] == []
    assert "||wrong|" not in calls[0][0] and "||missing|" not in calls[0][0]


def test_tempo_claim_needs_a_measured_slip():
    record = {"results": [], "drift": [{"first": 3, "last": 5, "change_ms": 400}],
              "timing": {"notes": [], "tempo": [], "pauses": [{"bar": 9, "time": 1, "extra_ms": 500}]}}
    kept = _proven(COMMENT | {"problems": [problem("tempo", 4, 7), problem("tempo", 7, 8), problem("tempo", 9, 9)],
                              "hands": [hand(1, 1)], "observations": ["x"]}, record, [])
    assert [(p["first"], p["last"]) for p in kept["problems"]] == [(4, 5), (9, 9)]
    assert kept["hands"] == kept["observations"] == []  # kare gönderilmediyse el görülemez
