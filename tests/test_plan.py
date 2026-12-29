import io
import json

import pytest
from fastapi.testclient import TestClient

from coach import server, tabs
from coach import plan as plan_module
from coach.level import PIECES
from coach.plan import evidence, is_song

PROFILE = {"level": "orta", "minutes": 30, "days": 4, "genres": "rock", "goals": "bend",
           "goal": "şarkı", "artist": "Megadeth", "song": "Tornado of Souls", "part": "solo"}
VIDEO = {"url": "https://www.youtube.com/watch?v=abcdefghijk", "title": "Ders", "channel": "Kanal"}
STAGES = [{"title": "Temiz ses", "status": "şimdi", "videos": [VIDEO]}]
PLAN = {"summary": "ok", "target": {"artist": "Megadeth", "title": "Tornado of Souls"}, "stages": STAGES, "days": [{"items": [{"title": "Bend", "start_bpm": 60, "minutes": 10, "tab": None, "video": VIDEO},
                                            {"title": "Gam", "start_bpm": 70, "minutes": 20, "tab": None, "video": VIDEO}]}], "songs": []}


def note(bar, status, played=None):
    return {"expected": {"bar": bar, "start": 2 * bar, "midi": 60, "string": 2, "fret": 1}, "status": status, "time": 1.0,
            "played_midi": played}


def recording(**extra):
    return {"id": "x", "title": "Şarkı", "created": "2026-12-25T10:00:00", "first": 1, "last": 4, "shift": -1,
            "votes": {"1": True, "2": False}, "tempo": 120,
            "timing": {"speed_percent": 80, "measured": 60, "notes": [], "tempo": [], "pauses": []},
            "results": [note(1, "correct", 59), note(2, "wrong", 61), note(2, "missing"), note(3, "missing"),
                        note(4, "unsure")], **extra}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA", tmp_path)
    monkeypatch.setattr(plan_module, "video_of", lambda video: None if video == "ölü" else VIDEO)
    return TestClient(server.app, base_url="http://127.0.0.1:8321")


@pytest.fixture
def prompts(monkeypatch):
    seen = []

    def ask(prompt, *_, **__):
        seen.append(prompt)
        return json.loads(json.dumps(PLAN))
    monkeypatch.setattr(plan_module, "ask", ask)
    return seen


def data_in(prompt):
    return json.loads(next(line for line in prompt.splitlines() if line.startswith('{"profile"')))


def test_evidence_drops_rejected_errors_and_undoes_tuning_shift():
    summary = evidence(recording())
    assert dict(summary["errors"]) == {
        2: [{"status": "wrong", "string": 2, "fret": 1, "confirmed": True, "semitones": 2}],
        3: [{"status": "missing", "string": 2, "fret": 1, "confirmed": False, "semitones": None}],
    }
    assert summary["unsure"] == 1


def test_evidence_gives_real_speed():
    summary = evidence(recording())
    assert (summary["tab_bpm"], summary["played_bpm"]) == (120, 96)
    assert summary["timing"] == {"notes": [], "tempo": [], "pauses": []}
    assert evidence(recording(timing=None))["played_bpm"] is None


def test_plan_without_recordings(client, prompts):
    plan = client.post("/api/plans", json=PROFILE).json()
    assert plan["recordings"] == 0 and plan["plan"] == PLAN
    data = data_in(prompts[0])
    assert data["recordings"] == [] and data["previous_plan"] is None
    assert [p["result"] for p in data["level_test"]] == [None] * len(PIECES)
    assert "days tam 4 gün" in prompts[0] and "tam 30 olsun" in prompts[0]


def test_plan_uses_recordings_and_last_progress(client, prompts, tmp_path):
    folder = tmp_path / "trials" / "20261225-100000-000000"
    folder.mkdir(parents=True)
    (folder / "results.json").write_text(json.dumps(recording()), encoding="utf-8")
    first = client.post("/api/plans", json=PROFILE).json()
    url = f"/api/plans/{first['id']}/progress"
    assert client.put(url, json={"0-1": {"done": True, "bpm": 85}}).status_code == 200
    assert client.get("/api/plans").json()[0]["progress"] == {"0-1": {"done": True, "bpm": 85}}

    second = client.post("/api/plans", json=PROFILE).json()
    data = data_in(prompts[1])
    assert data["recordings"][0]["song"] == "Şarkı"
    assert data["previous_plan"] == {"target": PLAN["target"], "stages": STAGES,
                                     "progress": [{"title": "Gam", "start_bpm": 70, "done": True, "bpm": 85}]}
    assert [p["id"] for p in client.get("/api/plans").json()] == [second["id"], first["id"]]


def test_only_the_target_song_can_be_practised_from_recordings(client, monkeypatch, tmp_path):
    ids = {"20261225-100000-000000": "Metallica-Master of Puppets-12-22-2026", "20261225-110000-000000": "Megadeth-Tornado Of Souls (2)"}
    for name, title in ids.items():
        (tmp_path / "trials" / name).mkdir(parents=True)
        record = recording(id=name, title=title, results=[sounding(1, 0, 2)])
        (tmp_path / "trials" / name / "results.json").write_text(json.dumps(record), encoding="utf-8")
    items = [{"title": "x", "start_bpm": 60, "minutes": 5, "video": "x", "tab": {"recording": name, "first": 1, "last": 1}} for name in ids]
    monkeypatch.setattr(plan_module, "ask", lambda *_, **__: json.loads(json.dumps({**PLAN, "days": [{"items": items}]})))
    puppets, tornado = client.post("/api/plans", json=PROFILE).json()["plan"]["days"][0]["items"]
    assert puppets["tab"] is None and tornado["tab"]["source"].startswith("Megadeth")
    assert not is_song({"title": "Tornado of Souls"}, None)


def test_level_test_reaches_the_plan_apart_from_songs(client, prompts, tmp_path):
    folder = tmp_path / "trials" / "20261225-100000-000000"
    folder.mkdir(parents=True)
    (folder / "results.json").write_text(json.dumps(recording(test="pena", results=[])), encoding="utf-8")
    client.put("/api/level/sweep/skip", content="true", headers={"Content-Type": "application/json"})
    made = client.post("/api/plans", json={**PROFILE, "goal": "genel"}).json()
    data = data_in(prompts[0])
    assert data["recordings"] == [] and made["recordings"] == 0 and made["tested"] == 2
    found = {p["id"]: p["result"] for p in data["level_test"]}
    assert found["sweep"] == "çalamıyorum" and found["akor"] is None
    assert found["pena"]["clean_bpm"] is None and found["pena"]["stopped_at"]["state"] == "çalınmadı"
    assert made["plan"]["target"] is None


@pytest.mark.parametrize("change", [{"minutes": 0}, {"days": 9}, {"level": "x"}, {"song": " "}, {"goal": "teknik"}])
def test_bad_profile(client, prompts, change):
    assert client.post("/api/plans", json={**PROFILE, **change}).status_code == 422
    assert prompts == []


def test_bad_progress(client, prompts):
    plan = client.post("/api/plans", json=PROFILE).json()
    url = f"/api/plans/{plan['id']}/progress"
    assert client.put(url, json={"x": {"done": True}}).status_code == 422
    assert client.put(url, json={"0-0": {"done": True, "bpm": 5000}}).status_code == 422
    assert client.put("/api/plans/20260101-000000-000000/progress", json={}).status_code == 404


def sounding(bar, start, duration, string=6, fret=0):
    return {"expected": {"bar": bar, "start": start, "duration": duration, "midi": 40, "string": string, "fret": fret,
                         "bend": False}, "status": "correct", "time": start, "played_midi": 40}


def shape(bar):
    return [(b["duration"], b["dotted"], [n["technique"] or n["fret"] for n in b["notes"]]) for b in bar["beats"]]


def test_tab_comes_from_the_recorded_bars():
    # 120 BPM: vuruş 0,5 sn. 2. ölçünün son notası notasız 3. ölçüye uzar.
    song = recording(results=[
        sounding(1, 0, .5), sounding(1, .5, .25, fret=3), sounding(1, 1, 1),
        sounding(2, 2, 1, fret=5), sounding(2, 2, 1, string=5, fret=7), sounding(2, 3, 3, fret=2), sounding(4, 6, 2),
        sounding(1, 8, 2, fret=9)])  # tekrar
    tab = tabs.tab_of({"recording": "x", "first": 1, "last": 3}, [song])
    assert [bar["number"] for bar in tab["bars"]] == [1, 2, 3]
    assert [bar["time"] for bar in tab["bars"]] == [[4, 4]] * 3
    assert shape(tab["bars"][0]) == [(4, False, [0]), (8, False, [3]), (8, False, []), (2, False, [0])]
    assert shape(tab["bars"][1]) == [(2, False, [5, 7]), (2, False, [2])]
    assert shape(tab["bars"][2]) == [(1, False, ["tie"])]


def test_recorded_palm_mute_is_kept():
    muted, open_ = sounding(1, 0, 1), sounding(1, 1, 1)
    muted["expected"]["palm_mute"] = True
    tab = tabs.tab_of({"recording": "x", "first": 1, "last": 1}, [recording(results=[muted, open_])])
    assert [b["palm_mute"] for b in tab["bars"][0]["beats"]] == [True, False]


@pytest.mark.parametrize("asked", [None, {"recording": "yok", "first": 1, "last": 2}, {"recording": "x", "first": 90, "last": 91},
                                   {"recording": "x", "first": None, "last": None}])
def test_missing_tab_is_left_out(asked):
    assert tabs.tab_of(asked, [recording(results=[sounding(1, 0, 1)])]) is None


def test_video_is_shown_only_if_youtube_knows_it(monkeypatch):
    asked = []

    def answer(url, timeout):
        asked.append(url)
        if "dead" in url:
            raise OSError("404")
        return io.BytesIO(b'{"title": "Palm mute", "author_name": "Ders"}')
    monkeypatch.setattr(tabs, "urlopen", answer)
    good = tabs.video_of("https://youtu.be/abcdefghijk?t=5")
    assert good == {"url": "https://www.youtube.com/watch?v=abcdefghijk&t=5", "title": "Palm mute", "channel": "Ders"}
    assert tabs.video_of("https://www.youtube.com/watch?v=abcdefghijk&t=291s")["url"].endswith("abcdefghijk&t=291")
    assert tabs.video_of("https://www.youtube.com/watch?v=deaddeaddea") is None
    assert tabs.video_of("https://example.com/watch?v=abcdefghijk") is None
    assert len(asked) == 3


def test_songs_are_split_into_library_parts_from_easy_to_hard(client, prompts, monkeypatch):
    part = lambda id: {"id": id, "title": id, "steps": ["a", "b", "c"]}
    chosen = [{"id": "tornado", "why": "hedef", "parts": [part("tornado-4b"), part("tornado-1a"), part("nothing-1a")]},
              {"id": "nothing", "why": "ilk", "parts": [part("nothing-1b")]}, {"id": "hail", "why": "x", "parts": [part("seven-1a")]}]
    monkeypatch.setitem(PLAN, "songs", chosen)
    first, last = client.post("/api/plans", json=PROFILE).json()["plan"]["songs"]
    assert (first["title"], first["why"], first["bpm"]) == ("Nothing Else Matters", "ilk", 46)
    assert [(p["id"], p["section"]) for p in last["parts"]] == [("tornado-1a", 1), ("tornado-4b", 4)]
    assert last["parts"][1]["video"]["url"].endswith("&t=878") and last["parts"][1]["steps"] == ["a", "b", "c"]
    assert {s["id"] for s in data_in(prompts[0])["skills"]} == {*PIECES, "zaman"}


def test_song_library_is_usable():
    parts = [part for solo in plan_module.SOLOS for section in solo["sections"] for part in section]
    assert len({part["id"] for part in parts}) == len(parts)
    assert {skill for part in parts for skill in part["skills"]} <= {*PIECES, "zaman", "bend", "vibrato"}
    for solo in plan_module.SOLOS:
        times = [part["t"] for section in solo["sections"] for part in section]
        assert times == sorted(times) and len(solo["video"]) == 11


def test_exercise_without_a_working_video_is_dropped(client, monkeypatch):
    def answer(*videos):
        items = [{"title": v, "start_bpm": None, "minutes": 10, "tab": None, "video": v} for v in videos]
        monkeypatch.setattr(plan_module, "ask", lambda *_, **__: {**PLAN, "stages": [], "days": [{"items": items}]})
        return client.post("/api/plans", json=PROFILE)
    [item] = answer("ölü", "canlı").json()["plan"]["days"][0]["items"]
    assert (item["title"], item["minutes"], item["video"]) == ("canlı", 20, VIDEO)
    assert answer("ölü").status_code >= 400 and len(client.get("/api/plans").json()) == 1
