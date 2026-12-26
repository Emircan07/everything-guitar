"""Yapay zekâ seçimi ve bağlantıları; gerçek bir hizmete istek gitmez."""
import json
import os
import subprocess
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from coach import ai, server

SCHEMA = {"type": "object", "properties": {"mesaj": {"type": "string"}}, "required": ["mesaj"]}
LOCAL = {"provider": "api", "url": "http://localhost:11434/v1", "model": "llama"}


@pytest.fixture
def client():
    return TestClient(server.app, base_url="http://127.0.0.1:8321")


@pytest.fixture
def api(monkeypatch):
    """Sıradaki yanıtları verir, gelen istekleri saklar."""
    calls, answers = [], []

    def post(url, **options):
        calls.append({"url": url, **options})
        answer = answers.pop(0)
        if isinstance(answer, Exception):
            raise answer
        code, content = answer
        body = {"choices": [{"message": {"content": content}}]} if code == 200 else {"error": content}
        return httpx.Response(code, json=body)
    monkeypatch.setattr(ai.httpx, "post", post)
    return calls, answers


def test_nothing_connected(client, monkeypatch):
    monkeypatch.setattr(ai.shutil, "which", lambda _: None)
    assert client.get("/api/ai").json()["provider"] is None
    answer = client.post("/api/ai/test")
    assert answer.status_code == 422 and "Ayarlar" in answer.json()["detail"]


def test_installed_program_is_used_until_a_choice_is_made(client, monkeypatch):
    monkeypatch.setattr(ai.shutil, "which", lambda name: name if name == "codex" else None)
    assert client.get("/api/ai").json()["provider"] == "codex"
    assert client.put("/api/ai", json=LOCAL).json()["provider"] == "api"


def test_key_stays_on_this_computer_and_with_its_address(client):
    secret = "gizli-anahtar"
    shown = client.put("/api/ai", json={**LOCAL, "url": "https://bir.example/v1", "key": secret})
    assert shown.json()["has_key"] and secret not in shown.text + client.get("/api/ai").text
    client.put("/api/ai", json={**LOCAL, "url": "https://bir.example/v1", "model": "yeni"})
    assert ai.settings()["key"] == secret
    client.put("/api/ai", json={**LOCAL, "url": "https://baska.example/v1"})
    assert ai.settings()["key"] == ""


@pytest.mark.parametrize("change", [{"url": "http://uzak.example/v1"}, {"url": "http://localhost.example/v1"}, {"url": "file:///c"},
                                    {"provider": "x"}, {"model": "--yolo"}, {"key": "iki satir\n"}])
def test_bad_settings_are_rejected(client, change):
    assert client.put("/api/ai", json={**LOCAL, **change}).status_code == 422


def test_api_sends_key_schema_and_warns_about_search(client, api):
    calls, answers = api
    client.put("/api/ai", json={**LOCAL, "url": "https://bir.example/v1/", "key": "k"})
    answers.append((200, "İşte:\n```json\n{\"mesaj\": \"hazır\"}\n```"))
    assert ai.ask("Soru", SCHEMA, search=True) == {"mesaj": "hazır"}
    [call] = calls
    assert call["url"] == "https://bir.example/v1/chat/completions" and call["headers"] == {"Authorization": "Bearer k"}
    assert call["json"]["response_format"]["json_schema"]["schema"]["additionalProperties"] is False
    assert "web araman yok" in call["json"]["messages"][0]["content"]


def test_answer_language_follows_the_screen(client, api):
    calls, answers = api
    client.put("/api/ai", json=LOCAL)
    answers += [(200, '{"ok": true}')] * 2
    client.post("/api/ai/test", headers={"Accept-Language": "en"})
    client.post("/api/ai/test", headers={"Accept-Language": "tr"})
    english, turkish = [str(call["json"]["messages"]) for call in calls]
    assert "reads English" in english and "reads English" not in turkish


def test_simpler_request_when_schema_or_images_are_not_supported(client, api, tmp_path):
    calls, answers = api
    client.put("/api/ai", json=LOCAL)
    image = tmp_path / "kare-1.00.jpg"
    image.write_bytes(b"jpg")
    answers += [(400, "schema"), (400, "image"), (200, '{"mesaj": "x"}')]
    assert ai.ask("Soru", SCHEMA, [image]) == {"mesaj": "x"}
    kinds = [[part["type"] for part in call["json"]["messages"][0]["content"]] for call in calls]
    assert kinds == [["text", "text", "image_url"]] * 2 + [["text", "text"]]
    assert ["response_format" in call["json"] for call in calls] == [True, False, False] and calls[0]["headers"] == {}


@pytest.mark.parametrize("answer, said", [
    ((401, "yanlış k-123"), "Anahtar"), ((404, ""), "model"), ((429, ""), "sınır"), ((200, "bilmiyorum"), "okunamadı"),
    ((200, '{"baska": 1}'), "biçimde"), (httpx.ConnectError("x"), "ulaşılamadı"), (httpx.ReadTimeout("x"), "dakikada")])
def test_failures_are_explained_without_the_key(client, api, answer, said):
    client.put("/api/ai", json={**LOCAL, "key": "k-123"})
    api[1].append(answer)
    result = client.post("/api/ai/test")
    assert result.status_code == 422 and said in result.json()["detail"] and "k-123" not in result.text


def test_codex_cannot_run_commands(client, monkeypatch, tmp_path):
    commands = []

    def run(command, **options):
        commands.append(command)
        Path(command[command.index("--output-last-message") + 1]).write_text('{"mesaj": "x"}', encoding="utf-8")
        return subprocess.CompletedProcess(command, 0, "", "")
    monkeypatch.setattr(ai.shutil, "which", lambda name: name)
    monkeypatch.setattr(ai.subprocess, "run", run)
    client.put("/api/ai", json={"provider": "codex"})
    assert ai.ask("Soru", SCHEMA, [tmp_path / "a.jpg"], search=True) == {"mesaj": "x"}
    text = " ".join(commands[0])
    assert "--sandbox read-only" in text and "--disable shell_tool" in text and "web_search=live" in text and "a.jpg" in text
    monkeypatch.setattr(ai.subprocess, "run", lambda command, **_: subprocess.CompletedProcess(command, 1, "", "limit doldu"))
    with pytest.raises(ai.AIError, match="limit doldu"):
        ai.ask("Soru", SCHEMA)


@pytest.mark.skipif(os.name == "nt", reason="Windows dosya izinlerini kullanıcı klasöründen alır")
def test_key_file_is_closed_to_other_accounts(client):
    ai.CONFIG.parent.mkdir(parents=True, exist_ok=True)
    ai.CONFIG.write_text("{}", encoding="utf-8")
    ai.CONFIG.chmod(0o644)  # eski sürümden kalan dosya da kapanır
    client.put("/api/ai", json={"provider": "claude", "key": "x"})
    assert ai.CONFIG.stat().st_mode & 0o777 == 0o600


def test_other_sites_cannot_embed_the_app(client):
    for page in ("/", "/web/teori.html"):
        assert client.get(page).headers["content-security-policy"] == "frame-ancestors 'self'"
