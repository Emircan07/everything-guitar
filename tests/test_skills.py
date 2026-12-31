"""Beceri puanı: öğrenme hatası puanı düşürmez, sınır ancak yavaşta temiz çalınan yerde bulunur."""
import pytest
from fastapi.testclient import TestClient

from coach import server
from coach.analysis import read_tab, save
from coach.level import PIECES
from coach.skills import points_of, proof_of, scores
from tests.test_level import from_step, record as trial

BPMS = PIECES["pena"]["bpms"]


def song(bpm, wrong=0, day=1, fret=0, **extra):
    """Dört ölçü onaltılık; ilk wrong nota yanlış."""
    gap = 15 / bpm
    results = [{"expected": {"bar": 1 + i // 16, "start": i * .125, "midi": 60 + i % 4 + fret, "string": 2, "fret": 5 + i % 4},
                "status": "wrong" if i < wrong else "correct", "time": 1 + i * gap, "played_midi": 60} for i in range(64)]
    return {"id": f"2026122{day}-100000-000000", "created": f"2026-12-2{day}T10:00:00", "votes": {}, "results": results,
            "not_muted": [], "timing": None} | extra


def pena(*songs, tests=(), skipped=()):
    made = scores(list(tests), [proof_of(s) for s in songs][::-1], dict.fromkeys(skipped, "2026-12-26"))
    return next(s for s in made["skills"] if s["id"] == "pena"), made


def test_points_follow_the_level_test():
    assert [points_of(b, BPMS) for b in (0, 30, 60, 80, 90, 120, 140, 900)] == [0, 125, 250, 500, 625, 1000, 1250, 1500]


@pytest.mark.parametrize("key", PIECES)
def test_technique_and_speed_are_read_from_the_tab(key, tmp_path):
    path = tmp_path / "parça.alphatex"
    # Boş ölçü olmadan, ikişer ölçü.
    path.write_text(f"\\tempo {PIECES[key]['bpms'][2]} . " + " | ".join(PIECES[key]["bars"] * 2), encoding="utf-8")
    notes = read_tab(path, 0, 1, 4)["notes"]
    results = [{"expected": n, "status": "correct", "time": n["start"], "played_midi": n["midi"]} for n in notes]
    parts = proof_of(song(100) | {"results": results})["parts"]
    assert [(p["skill"], p["clean"]) for p in parts] == [(key, True)] * 2
    assert all(p["bpm"] == pytest.approx(PIECES[key]["bpms"][2], rel=.02) for p in parts)


def test_each_rank_lists_the_speed_it_asks_for():
    for skill in scores([], [], {})["skills"]:
        if skill["id"] not in PIECES:
            continue
        assert [points_of(need, PIECES[skill["id"]]["bpms"]) for need in skill["needs"]] == [250, 500, 750, 1000, 1250]


def test_new_song_mistakes_do_not_lower_the_score():
    clean, _ = pena(song(90))
    after, made = pena(song(90), song(110, wrong=40, day=2, fret=3))
    assert after["points"] == clean["points"] == 625 and after["limit"] is None
    assert made["learning"] == 1 and not after["sure"]


def test_known_part_that_breaks_when_faster_is_a_limit():
    skill, made = pena(song(80), song(120, wrong=40, day=2))
    assert (skill["value"], skill["limit"], skill["sure"], made["learning"]) == (80, 120, True, 0)


def test_one_lucky_part_is_not_enough_and_unsure_is_ignored():
    one = song(100)
    one["results"] = one["results"][:32]
    assert pena(one)[0]["points"] is None
    vague = song(100)
    for r in vague["results"][:30] + vague["results"][32:62]:
        r["status"] = "unsure"
    assert proof_of(vague)["parts"] == []
    assert proof_of(song(100, certain=False))["parts"] == []


def test_rank_and_scores_out_of_ten():
    tests = [trial(from_step(3, status="wrong"), piece="pena"), trial(from_step(2, status="wrong"), piece="palm"),
             trial(from_step(1, status="wrong"), piece="sweep")]
    made = scores(tests, [], {})
    by = {s["id"]: s for s in made["skills"]}
    assert (made["points"], made["ranks"][made["rank"]], made["weakest"]) == (500, "Altın", "sweep")
    # Altın gitaristin Platin seviyesindeki becerisi 10/10.
    assert (by["pena"]["score"], by["palm"]["score"], by["sweep"]["score"], by["legato"]["score"]) == (10, 7, 3, None)
    assert scores(tests[:2], [], {})["rank"] is None
    assert scores(tests[:2], [], {"legato": "2026-12-26"})["points"] == 417


def test_timing_needs_two_known_songs():
    timing = {"measured": 50, "notes": [{}] * 3, "speed_percent": 100}
    zaman = lambda *s: scores([], [proof_of(x) for x in s], {})["skills"][-1]
    assert zaman(song(90, timing=timing))["points"] is None
    assert zaman(song(90, timing=timing), song(90, timing=timing))["value"] == 94
    assert zaman(song(90, timing=timing), song(90, wrong=30, timing=timing))["points"] is None


def test_scores_survive_clearing_and_follow_votes(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA", tmp_path)
    client = TestClient(server.app, base_url="http://127.0.0.1:8321")
    made = song(90, wrong=8)
    (tmp_path / "trials" / made["id"]).mkdir(parents=True)
    save(tmp_path / "trials" / made["id"] / "results.json", made)
    points = lambda: next(s for s in client.get("/api/skills").json()["skills"] if s["id"] == "pena")["points"]
    assert points() is None
    client.put(f"/api/analyses/{made['id']}/votes", json={str(i): False for i in range(8)})
    assert client.delete("/api/analyses?keep=0").json() == []
    assert points() == 625
