"""Seviye testinin parçaları ve notu."""
import pytest
from fastapi.testclient import TestClient

from coach import server
from coach.analysis import read_tab
from coach.level import PIECES, grade, level_of, tab

BPMS = PIECES["pena"]["bpms"]


def record(change=lambda step, i, beat: beat, piece="pena", **extra):
    """Her basamakta 16 vuruş; change bir vuruşu bozar ya da None ile siler."""
    results = []
    for step in range(4):
        for i in range(16):
            start = step * 10 + i * .25
            beat = change(step, i, {"status": "correct", "time": start + 1, "played_midi": 60})
            if beat:
                results.append({"expected": {"bar": 3 * step + 1 + i // 8, "start": start, "midi": 60}, **beat})
    return {"id": "x", "created": "2026-12-26T10:00:00", "test": piece, "votes": {}, "not_muted": [], "results": results} | extra


def states(made):
    return [s["state"] for s in grade(made)["steps"]]


def from_step(first, **change):
    return lambda step, i, beat: beat | change if step >= first else beat


@pytest.mark.parametrize("key", PIECES)
def test_pieces_can_be_read_and_speed_up(key, tmp_path):
    path = tmp_path / "parça.alphatex"
    path.write_text(tab(PIECES[key]), encoding="utf-8")
    assert read_tab(path)["bars"] == 11
    part = read_tab(path, 0, 1, 11)
    assert part["tempo"] == PIECES[key]["bpms"][0]
    assert [s["name"] for s in part["sections"]] == [f"{bpm} BPM" for bpm in PIECES[key]["bpms"]]
    bars = {}
    for note in part["notes"]:
        bars.setdefault(note["bar"], note["start"])
    assert sorted(bars) == [1, 2, 4, 5, 7, 8, 10, 11]
    for step, bpm in enumerate(PIECES[key]["bpms"]):
        assert bars[3 * step + 2] - bars[3 * step + 1] == pytest.approx(240 / bpm, abs=.01)


def test_clean_playing_passes_everything():
    result = grade(record())
    assert (result["passed"], result["bpm"], result["level"]) == (4, BPMS[-1], "ileri")


def test_first_failure_decides_the_level():
    wrong = grade(record(lambda step, i, beat: beat | {"status": "wrong"} if step == 1 and i % 4 == 0 else beat))
    assert [s["state"] for s in wrong["steps"]] == ["geçti", "notalar", "geçti", "geçti"]
    assert (wrong["passed"], wrong["bpm"], wrong["level"]) == (1, BPMS[0], "başlangıç")


def test_reasons():
    assert states(record(lambda step, i, beat: beat if step < 2 else None)) == ["geçti", "geçti", "çalınmadı", "çalınmadı"]
    # Sonda susulan nota ölçümde "unsure" yazılır; çalınmış sayılmaz.
    assert states(record(from_step(3, status="unsure", played_midi=None)))[3] == "çalınmadı"
    assert states(record(lambda step, i, beat: beat | {"time": beat["time"] + i * .05}))[0] == "yavaşladı"
    assert states(record(lambda step, i, beat: beat | {"time": beat["time"] - i * .05}))[0] == "hızlandı"
    assert states(record(lambda step, i, beat: beat | {"time": beat["time"] + .06 * (-1) ** i}))[0] == "düzensiz"


def test_palm_mute():
    assert states(record(piece="palm", not_muted=[16, 17]))[:2] == ["geçti", "susturma"]
    assert grade(record(piece="palm", not_muted=None))["palm_measured"] is False


def test_unclear_sound_is_not_an_error_and_votes_count():
    assert states(record(lambda step, i, beat: beat | {"status": "unsure"} if i % 3 == 0 else beat)) == ["geçti"] * 4
    broken = record(lambda step, i, beat: beat | {"status": "wrong"} if step == 0 and i < 4 else beat)
    assert states(broken)[0] == "notalar"
    assert states(broken | {"votes": {str(i): False for i in range(4)}})[0] == "geçti"


def test_level_uses_last_attempts_and_needs_three_pieces():
    old = record(from_step(0, status="wrong"), created="2026-12-26T09:00:00")
    tried = [old, record(), record(piece="akor")]
    assert level_of(tried, {})["level"] is None
    # Sonradan "çalamıyorum" denen parça sayılır; ondan sonra çalınan parça geri gelir.
    assert level_of(tried, {"sweep": "2026-12-26T11:00:00"})["level"] == "ileri"
    pena = level_of(tried, {"pena": "2026-12-26T09:30:00"})["pieces"][2]
    assert pena["result"]["passed"] == 4 and not pena["skipped"]


def test_skip_is_remembered(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA", tmp_path / "data")
    client = TestClient(server.app, base_url="http://127.0.0.1:8321")
    assert client.put("/api/level/sweep/skip", json=True).json()["done"] == 1
    assert client.get("/api/level").json()["pieces"][-1]["skipped"] is True
    assert client.put("/api/level/sweep/skip", json=False).json()["done"] == 0
    assert client.put("/api/level/olmayan/skip", json=True).status_code == 422
