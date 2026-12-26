"""Kullanıcının bağladığı yapay zekâya sorar: Claude Code, Codex ya da OpenAI uyumlu bir API (yerel model de olur)."""
import base64
import json
import shutil
import subprocess
import tempfile
from contextvars import ContextVar
from pathlib import Path

import httpx
from jsonschema import ValidationError, validate

CONFIG = Path.home() / "guitarApp-data" / "ai.json"
NAMES = {"claude": "Claude Code", "codex": "Codex", "api": "Yapay zekâ"}
TIMEOUT = 600  # saniye; web araması yapıldığı için uzun sürebilir
NO_SEARCH = """

Bu çalışmada web araman yok. Yukarıda aranması istenen bir şeyi aramış gibi yazma: adres ve kaynak uydurma, YouTube adreslerini yalnızca yukarıda verilen listeden al, kaynak listesini boş bırak, doğrulayamadığını doğrulanmamış say."""

# Arayüzde seçilen dil; her istekte server.py yazar.
LANGUAGE = ContextVar("language", default="tr")
ENGLISH = """

LANGUAGE: The user reads English. Wherever the instructions above ask for Turkish, write every free-text field in plain, everyday English instead, and translate the Turkish example phrases rather than copying them. Say "string 3, fret 5" and "bar 12". Values of enum fields in the schema are data: keep them exactly as they are, in Turkish."""


class AIError(ValueError):
    pass


def installed() -> dict:
    return {name: bool(shutil.which(name)) for name in ("claude", "codex")}


def settings() -> dict:
    """Seçim yapılmadıysa kurulu olan kullanılır."""
    saved = json.loads(CONFIG.read_text(encoding="utf-8")) if CONFIG.is_file() else {}
    found = next((name for name, here in installed().items() if here), None)
    return {"provider": found, "url": "", "model": "", "key": ""} | saved


def ask(prompt: str, schema: dict, images: list[Path] = (), search: bool = False) -> dict:
    """Şemaya uyan yanıtı verir. search: yanıt için web araması gerekiyor."""
    chosen = settings()
    provider = chosen["provider"]
    if not provider:
        raise AIError("Yapay zekâ bağlı değil. Ayarlar bölümünden kendi yapay zekânı bağla.")
    schema = _closed(schema)
    if LANGUAGE.get() == "en":
        prompt += ENGLISH
    try:
        answer = {"claude": _claude, "codex": _codex, "api": _api}[provider](chosen, prompt, schema, images, search)
        validate(answer, schema)
    except (subprocess.TimeoutExpired, httpx.TimeoutException):
        raise AIError(f"{NAMES[provider]} {TIMEOUT // 60} dakikada yanıt vermedi. Tekrar dene.") from None
    except ValidationError as error:
        raise AIError(f"{NAMES[provider]} yanıtı beklenen biçimde vermedi ({error.message[:150]}). "
                      "Tekrar dene; sürerse Ayarlar'dan daha güçlü bir model seç.") from None
    return answer


def _closed(schema):
    """Codex ve OpenAI, nesnelerde fazladan alan olmayacağının yazılmasını şart koşar."""
    if isinstance(schema, list):
        return [_closed(item) for item in schema]
    if not isinstance(schema, dict):
        return schema
    closed = {key: _closed(value) for key, value in schema.items()}
    return closed | {"additionalProperties": False} if isinstance(schema.get("properties"), dict) else closed


def _run(name: str, options: list, prompt: str, folder: str) -> subprocess.CompletedProcess:
    program = shutil.which(name)
    if not program:
        raise AIError(f"{NAMES[name]} bulunamadı. Kur ya da Ayarlar'dan başka bir yapay zekâ seç.")
    # Proje dosyalarını görmesin diye geçici bir klasörde çalışır.
    return subprocess.run([program, *map(str, options)], input=prompt, cwd=folder, capture_output=True, text=True,
                          encoding="utf-8", errors="replace", timeout=TIMEOUT)


def _claude(chosen, prompt, schema, images, search):
    tools = ",".join(["WebSearch"] * search + ["Read"] * bool(images))
    with tempfile.TemporaryDirectory() as folder:
        for image in images:
            shutil.copy(image, folder)
        if images:
            prompt += "\n\nGörüntüler bulunduğun klasörde. Yanıttan önce hepsini Read ile aç."
        options = ["-p", "--safe-mode", "--restricted", "--strict-mcp-config", "--tools", tools, "--no-session-persistence",
                   "--output-format", "json", "--json-schema", json.dumps(schema)]
        options += ["--allowedTools", "WebSearch"] * search + ["--model", chosen["model"]] * bool(chosen["model"])
        done = _run("claude", options, prompt, folder)
    try:
        answer = json.loads(done.stdout)
    except json.JSONDecodeError:
        raise AIError("Claude Code çalıştırılamadı: " + (done.stderr or done.stdout).strip()[-300:]) from None
    if answer.get("is_error") or not answer.get("structured_output"):
        raise AIError("Claude Code yanıt hazırlayamadı: " + str(answer.get("result"))[:300])
    return answer["structured_output"]


def _codex(chosen, prompt, schema, images, search):
    with tempfile.TemporaryDirectory() as folder:
        shape, answer = Path(folder, "sema.json"), Path(folder, "yanit.json")
        shape.write_text(json.dumps(schema), encoding="utf-8")
        # Komut çalıştıramaz, dosya yazamaz; kişisel ayar ve eklenti yüklenmez.
        options = ["exec", "--ignore-user-config", "--ignore-rules", "--ephemeral", "--skip-git-repo-check",
                   "--sandbox", "read-only", "--disable", "shell_tool", "--disable", "apps", "--disable", "plugins",
                   "-c", f"web_search={'live' if search else 'disabled'}", "-c", "model_reasoning_effort=medium",
                   "--output-schema", shape, "--output-last-message", answer]
        options += ["--model", chosen["model"]] * bool(chosen["model"])
        for image in images:
            options += ["--image", image]
        done = _run("codex", [*options, "-"], prompt, folder)
        text = answer.read_text(encoding="utf-8") if answer.is_file() else ""
    if done.returncode or not text:
        raise AIError("Codex yanıt hazırlayamadı: " + (done.stderr or done.stdout).strip()[-300:])
    return _json_in(text, "Codex")


def _api(chosen, prompt, schema, images, search):
    if not chosen["url"] or not chosen["model"]:
        raise AIError("Ayarlar'da API adresini ve modelin adını yaz.")
    text = (prompt + NO_SEARCH * search
            + "\n\nYalnızca şu JSON şemasına uyan tek bir JSON nesnesi yaz:\n" + json.dumps(schema, ensure_ascii=False))
    pictures = [part for image in images for part in (
        {"type": "text", "text": image.name},
        {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64," + base64.b64encode(image.read_bytes()).decode()}})]
    shape = {"response_format": {"type": "json_schema", "json_schema": {"name": "yanit", "strict": True, "schema": schema}}}
    # Her model şemayı ve görüntüyü desteklemez; reddederse daha sade istekle denenir.
    tries = [(pictures, shape), (pictures, {})]
    if images:
        tries.append(([{"type": "text", "text": "Görüntüler açılamadı. Görüntü yokmuş gibi yanıtla."}], {}))
    for parts, extra in tries:
        answer = _post(chosen, {"model": chosen["model"], "messages": [
            {"role": "user", "content": [{"type": "text", "text": text}, *parts] if parts else text}], **extra})
        if answer.status_code not in (400, 422):
            break
    if answer.is_error:
        reason = {401: "Anahtar kabul edilmedi.", 403: "Anahtarın bu modele izni yok.", 404: "Adres ya da model bulunamadı.",
                  429: "Kullanım sınırı ya da bakiye doldu."}.get(answer.status_code, "İstek kabul edilmedi.")
        detail = answer.text.replace(chosen["key"], "***") if chosen["key"] else answer.text
        raise AIError(f"{reason} Ayarlar'ı kontrol et. ({answer.status_code}: {detail[:200]})")
    try:
        content = answer.json()["choices"][0]["message"]["content"]
    except (ValueError, KeyError, IndexError, TypeError):
        raise AIError("Bu adres beklenen yanıtı vermedi. Adres genellikle /v1 ile biter; Ayarlar'ı kontrol et.") from None
    return _json_in(content or "", "Yapay zekâ")


def _post(chosen: dict, body: dict) -> httpx.Response:
    headers = {"Authorization": f"Bearer {chosen['key']}"} if chosen["key"] else {}
    try:
        return httpx.post(chosen["url"].rstrip("/") + "/chat/completions", json=body, headers=headers, timeout=TIMEOUT)
    except httpx.TimeoutException:
        raise
    except (httpx.HTTPError, httpx.InvalidURL):
        raise AIError("Yapay zekânın adresine ulaşılamadı. İnterneti ve Ayarlar'daki adresi kontrol et; "
                      "yerel model kullanıyorsan programı açık olmalı.") from None


def _json_in(text: str, name: str) -> dict:
    """Bazı modeller JSON'u açıklama ya da kod bloğu içinde verir."""
    try:
        return json.loads(text[text.index("{"):text.rindex("}") + 1])
    except ValueError:
        raise AIError(f"{name} yanıtı okunamadı. Tekrar dene; sürerse Ayarlar'dan daha güçlü bir model seç.") from None


def list_of(**fields: dict) -> dict:
    return {"type": "array", "items": {"type": "object", "properties": fields, "required": list(fields)}}
