"""Yazıyla istenen ton her zaman geçerli düğme değerlerine döner."""
import pytest
from fastapi.testclient import TestClient

from coach import rig, server


@pytest.fixture
def client():
    return TestClient(server.app, base_url="http://127.0.0.1:8321")


def test_answer_is_made_safe_for_the_amp(client, monkeypatch):
    asked = []

    def ask(prompt, schema, **_):
        asked.append(prompt)
        return {"title": "Thrash", "why": "Sıkı.", "rig": {"amp": {"model": "modern", "gain": 42, "bass": -3}, "gate": {"on": True}, "cab": {"model": "yok"}}}
    monkeypatch.setattr(rig, "ask", ask)
    made = client.post("/api/rigs", json={"text": "sıkı thrash", "rig": {"amp": {"model": "clean", "gain": 3.3}, "yabancı": {"x": 1}}}).json()
    assert made["rig"]["amp"] == {"on": True, "model": "modern", "gain": 10, "bass": 0, "mid": 5, "treble": 5, "presence": 5, "volume": 5}
    assert made["rig"]["gate"]["on"] and made["rig"]["cab"]["model"] == "1x12" and not made["rig"]["delay"]["on"]
    assert "sıkı thrash" in asked[0] and '"gain": 3.3' in asked[0] and "yabancı" not in asked[0]


@pytest.mark.parametrize("body", [{"text": ""}, {"text": "x" * 401}, {"text": "a", "rig": 3}])
def test_bad_requests_are_rejected(client, body):
    assert client.post("/api/rigs", json=body).status_code == 422


def test_unusable_numbers_fall_back():
    assert rig.fit({"amp": {"gain": float("nan"), "mid": "yüksek"}, "delay": None})["amp"]["gain"] == 5


def test_order_keeps_known_units_and_adds_the_ones_switched_on():
    made = rig.fit({"order": ["mod", "yok", 3, "amp", "mod"], "gate": {"on": True}, "delay": {"on": True}})
    assert made["order"] == ["gate", "mod", "amp", "delay"]
    assert rig.fit({"drive": {"on": True}})["order"] == ["drive", "amp"]


def test_own_amp_is_told_to_the_ai(client, monkeypatch):
    asked = []
    monkeypatch.setattr(rig, "ask", lambda prompt, schema, **_: asked.append(prompt) or {"title": "a", "why": "b", "rig": {"order": ["delay"], "delay": {"on": True}}})
    made = client.post("/api/rigs", json={"text": "geniş", "own": True}).json()
    assert '"own": true' in asked[0] and made["rig"]["order"] == ["delay"]
