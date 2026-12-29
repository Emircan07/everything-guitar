"""Ton ayarı: bilineni yeniden aratmaz, amfide olmayan düğmeyi göstermez, duyulana göre düzeltir."""
from copy import deepcopy

import pytest
from fastapi.testclient import TestClient

from coach import server, tone

REQUEST = {"song": "Master of Puppets", "artist": "Metallica", "guitar": "Strat HSS", "amp": "ID:Core 10"}
SECTION = {"name": "Riff", "character": "Sıkı", "pickup": "Köprü", "guitar_controls": [{"name": "Tone", "value": 10}], "channel": "OD1",
           "amp_controls": [{"name": "Gain", "value": 7, "note": ""}, {"name": "Presence", "value": 6, "note": ""}],
           "switches": [], "effects": [], "playing": []}
MADE = {"summary": "s", "sections": [SECTION, SECTION | {"name": "Solo"}], "missing": [], "adjustments": [], "assumptions": [], "confidence": "orta",
        "sources": [{"title": "Kılavuz", "url": "https://a.example"}],
        "original": {"documented": True, "guitar": "ESP", "amp": "Mark IIC+", "effects": "", "note": "", "controls_documented": False, "controls": [{"name": "Gain", "value": 9}]},
        "panel": {"verified": True, "controls": [{"name": "GAIN", "does": ""}, {"name": "ISF", "does": "sağ İngiliz"}]}}
OLD = {"summary": "eski", "original_gear": "Bilinmiyor", "pickup": "Köprü", "guitar_controls": [], "channel": "OD1", "amp_controls": [{"name": "Gain", "value": 6, "note": ""}],
       "effects": [{"name": "Delay", "setting": "az"}], "adjustments": [], "assumptions": [], "confidence": "düşük", "sources": []}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA", tmp_path)
    return TestClient(server.app, base_url="http://127.0.0.1:8321")


@pytest.fixture
def asked(monkeypatch):
    calls = []

    def ask(prompt, schema, search=False, **_):
        calls.append((prompt, search))
        if schema is tone.REFINED:
            controls = [{"name": "gain", "value": 5, "note": "az"}, {"name": "Bass", "value": 9, "note": ""}]
            return {"why": "Gain kısıldı.", "section": deepcopy(SECTION) | {"name": "Başka", "amp_controls": controls}}
        return deepcopy(MADE) | ({} if search else {"sources": [{"title": "Uydurma", "url": "https://x.example"}]})
    monkeypatch.setattr(tone, "ask", ask)
    return calls


def test_only_real_knobs_and_sourced_numbers_are_shown(client, asked):
    made = client.post("/api/tones", json=REQUEST).json()["tone"]
    assert [c["name"] for c in made["sections"][0]["amp_controls"]] == ["Gain"]  # Presence bu amfide yok
    assert made["original"]["controls"] == []


def test_known_song_and_amp_are_not_searched_again(client, asked):
    client.post("/api/tones", json=REQUEST)
    same = client.post("/api/tones", json=REQUEST | {"artist": " metallica", "part": "solo"}).json()
    client.post("/api/tones", json=REQUEST | {"amp": "Katana"})
    client.post("/api/tones", json=REQUEST | {"fresh": True})
    assert [search for _, search in asked] == [True, False, True, True]
    assert same["tone"]["sources"] == MADE["sources"] and "fresh" not in same["request"]
    assert "Mark IIC+" in asked[2][0] and "Web'de ara: bu amfinin" in asked[2][0] and "Web'de ara: şarkının" not in asked[2][0]


def test_heard_problem_makes_a_new_record(client, asked):
    first = client.post("/api/tones", json=REQUEST).json()
    made = client.post(f"/api/tones/{first['id']}/refine", json={"section": 1, "heard": "bulanık"}).json()
    solo = made["tone"]["sections"][1]
    assert solo["name"] == "Solo" and [(c["name"], c["value"]) for c in solo["amp_controls"]] == [("gain", 5)]
    assert made["tone"]["sections"][0] == first["tone"]["sections"][0]
    assert made["tone"]["refined"]["changes"] == [{"name": "Gain", "from": 7, "to": 5}]
    assert [r["id"] for r in client.get("/api/tones").json()] == [made["id"], first["id"]]
    assert client.post(f"/api/tones/{first['id']}/refine", json={"section": 9, "heard": "x"}).status_code == 404


def test_old_records_still_open_and_can_be_corrected(client, asked):
    record = server.store_new("tones", {"request": REQUEST | {"part": "", "pedals": ""}, "tone": OLD})
    [shown] = client.get("/api/tones").json()
    assert shown["tone"]["sections"][0]["channel"] == "OD1" and shown["tone"]["original"]["note"] == "Bilinmiyor"
    assert client.post(f"/api/tones/{record['id']}/refine", json={"section": 0, "heard": "bulanık"}).status_code == 200
    assert server.load(server.DATA / "tones" / f"{record['id']}.json")["tone"] == OLD  # eski dosya aynen durur


def test_delete(client, asked):
    record = client.post("/api/tones", json=REQUEST).json()
    assert client.delete(f"/api/tones/{record['id']}").status_code == 200
    assert client.get("/api/tones").json() == [] and client.delete(f"/api/tones/{record['id']}").status_code == 404


def test_player_confirms_the_knobs(client, asked, monkeypatch):
    unsure = deepcopy(MADE) | {"panel": {"verified": False, "controls": [{"name": "Gain", "does": "sağa artar"}, {"name": "Presence", "does": ""}]}}
    monkeypatch.setattr(tone, "ask", lambda *a, **k: deepcopy(unsure))
    record = client.post("/api/tones", json=REQUEST).json()
    assert client.put(f"/api/tones/{record['id']}/panel", json={"controls": ["Gain", " Contour ", "Contour"]}).status_code == 200
    [saved] = client.get("/api/tones").json()
    assert saved["tone"]["panel"] == {"verified": True, "controls": [{"name": "Gain", "does": "sağa artar"}, {"name": "Contour", "does": ""}]}
    assert [c["name"] for c in saved["tone"]["sections"][1]["amp_controls"]] == ["Gain"]
    assert tone._research(saved["request"], [saved])[1] is not None  # artık aratmaz
    assert client.put(f"/api/tones/{record['id']}/panel", json={"controls": []}).status_code == 422
