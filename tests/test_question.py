"""Koça sorulan soru ölçümlerle birlikte gider; açılmayan video gösterilmez."""
import pytest
from fastapi.testclient import TestClient

from coach import question, server
from coach.analysis import save
from tests.test_plan import VIDEO, recording


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(server, "DATA", tmp_path)
    monkeypatch.setattr(question, "video_of", lambda url: None if url == "ölü" else VIDEO)
    return TestClient(server.app, base_url="http://127.0.0.1:8321")


def test_question_is_answered_with_the_measurements(client, tmp_path, monkeypatch):
    prompts = []

    def ask(prompt, schema, **options):
        prompts.append((prompt, options))
        return {"answer": "Yavaşla.", "videos": ["ölü", "iyi"]}
    monkeypatch.setattr(question, "ask", ask)
    # Puan özeti önceden varsa kayıt yeniden incelenmez.
    save_record(tmp_path)
    reply = client.post("/api/questions", json={"question": "Neden takılıyorum?", "history": [{"question": "Önceki soru", "answer": "Önceki yanıt"}]})
    assert reply.json() == {"answer": "Yavaşla.", "videos": [VIDEO]}
    [(prompt, options)] = prompts
    assert options == {"search": True}
    assert all(text in prompt for text in ("Neden takılıyorum?", "Önceki yanıt", '"song": "Şarkı"', "Sırayla pena"))


def save_record(folder):
    place = folder / "trials" / "20261225-100000-000000"
    place.mkdir(parents=True)
    save(place / "results.json", recording(id=place.name))
    (folder / "skills").mkdir()
    save(folder / "skills" / f"{place.name}.json", {"parts": [], "on_time": None})


def test_works_without_any_recording(client, monkeypatch):
    monkeypatch.setattr(question, "ask", lambda *_, **__: {"answer": "Merhaba", "videos": []})
    assert client.post("/api/questions", json={"question": "Pena nasıl tutulur?"}).json()["answer"] == "Merhaba"


@pytest.mark.parametrize("body", [{"question": ""}, {"question": "x" * 601}, {"question": "a", "history": [{"question": "a", "answer": "b"}] * 5}])
def test_bad_questions_are_rejected(client, body):
    assert client.post("/api/questions", json=body).status_code == 422


def test_list_shows_speed(client, tmp_path):
    save_record(tmp_path)
    assert client.get("/api/analyses").json()[0]["speed"] is None
