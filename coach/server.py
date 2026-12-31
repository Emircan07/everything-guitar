"""Yerel uygulama: python -m coach.server"""
import json
import shutil
import tempfile
import threading
import webbrowser
from datetime import datetime
from pathlib import Path
from typing import Annotated, Literal

from fastapi import Body, FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi import Path as UrlPath
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, model_validator

from coach import ai
from coach.analysis import DATA, analyze, read_tab, save
from coach.comment import comment_on
from coach.compare import AlignmentError
from coach.level import PIECES, level_of
from coach.pool import PIECE_POOL
from coach.plan import make_plan
from coach.question import answer_question
from coach.skills import proof_of, scores
from coach.rig import build_rig
from coach.tone import confirm_panel, refine_tone, suggest_tone, upgrade

WEB = Path(__file__).parent.parent / "web"
PORT = 8321
HOSTS = {f"127.0.0.1:{PORT}", f"localhost:{PORT}"}

app = FastAPI()
RecordId = Annotated[str, UrlPath(pattern=r"^\d{8}-\d{6}-\d{6}$")]
Piece = Literal[tuple(PIECES)]
Test = Literal[(*PIECES, *PIECE_POOL)]
Name = Annotated[str, Field(min_length=1, max_length=120)]


@app.middleware("http")
async def only_this_app(request: Request, call_next):
    """Açık başka bir site, tarayıcı üzerinden bu sunucuya istek atamasın."""
    origin = request.headers.get("origin")
    if request.headers.get("host") not in HOSTS or (origin and origin.removeprefix("http://") not in HOSTS):
        return JSONResponse({"detail": "Bu adresten erişilemez."}, 403)
    ai.LANGUAGE.set("en" if request.headers.get("accept-language", "").startswith("en") else "tr")
    response = await call_next(request)
    response.headers["Cache-Control"] = "no-cache"
    # Başka bir site uygulamayı görünmez biçimde gömüp düğmelerine bastıramasın; teori sayfası kendi içinde açılır.
    response.headers["Content-Security-Policy"] = "frame-ancestors 'self'"
    return response


@app.exception_handler(ValueError)
@app.exception_handler(AlignmentError)
async def explain(_: Request, error: Exception):
    return JSONResponse({"detail": str(error)}, 422)


@app.exception_handler(Exception)
async def unexpected(_: Request, error: Exception):
    """Çoğunlukla uygulama açıkken kod güncellendiğinde olur: çalışan sunucu eski kodda kalır."""
    return JSONResponse({"detail": "Uygulamada beklenmeyen bir hata oldu, girdiğin alanlarla ilgisi yok. Kaydını indirip "
                                   "uygulamanın penceresini kapat, yeniden aç ve tekrar dene. "
                                   f"({type(error).__name__}: {str(error)[:200]})"}, 500)


def store(upload: UploadFile, folder: str, name: str) -> Path:
    path = Path(folder) / (name + Path(upload.filename or "").suffix.lower())
    with path.open("wb") as file:
        while chunk := upload.file.read(1 << 20):
            file.write(chunk)
    return path


def load(path: Path) -> dict:
    if not path.is_file():
        raise HTTPException(404, "Kayıt bulunamadı.")
    return json.loads(path.read_text(encoding="utf-8"))


@app.post("/api/tab")
def tab_info(tab: Annotated[UploadFile, File()]):
    with tempfile.TemporaryDirectory() as folder:
        return read_tab(store(tab, folder, "tab"))


@app.post("/api/analyses")
def create_analysis(video: Annotated[UploadFile, File()], tab: Annotated[UploadFile, File()],
                    track: Annotated[int | None, Form()] = None, first: Annotated[int | None, Form()] = None,
                    last: Annotated[int | None, Form()] = None,
                    speed: Annotated[int | None, Form(ge=10, le=200)] = None,
                    test: Annotated[Test | None, Form()] = None):
    if track is not None and (first is None or last is None):
        raise ValueError("İlk ve son ölçüyü yaz.")
    with tempfile.TemporaryDirectory() as folder:
        record = analyze(store(video, folder, "video"), store(tab, folder, "tab"), track, first, last,
                         title=Path(tab.filename or "Kayıt").stem, data=DATA,
                         tempo=speed and speed / 100, test=test)
    return get_analysis(record)


@app.get("/api/analyses")
def list_analyses():
    records = load_all("trials/*/results.json")
    heard = lambda r, *skip: sum(x["status"] not in skip for x in r["results"])
    return [{k: r[k] for k in ("id", "title", "created", "first", "last")}
            | {"test": bool(r.get("test")), "speed": r.get("speed"), "right": heard(r, "wrong", "missing", "unsure"), "judged": heard(r, "unsure")} for r in records]


@app.delete("/api/analyses")
def clear_analyses(keep: Annotated[int, Query(ge=0)]):
    """En yeni keep kayıt kalır. Seviye testi ve rank parçası kayıtları silinmez, seviye ve rank onlardan bulunur."""
    proofs()  # puan kayıtlar silinince de kalsın
    songs = [r for r in load_all("trials/*/results.json") if not r.get("test")]
    for record in songs[keep:]:
        shutil.rmtree(DATA / "trials" / record["id"])
    return list_analyses()


@app.get("/api/analyses/{record}")
def get_analysis(record: RecordId):
    return load(DATA / "trials" / record / "results.json")


@app.get("/api/analyses/{record}/video")
def get_video(record: RecordId):
    get_analysis(record)
    return FileResponse(DATA / "trials" / record / "review.mp4")


@app.put("/api/analyses/{record}/votes")
def put_votes(record: RecordId, votes: dict[int, bool]):
    analysis = get_analysis(record)
    analysis["votes"] = votes
    save(DATA / "trials" / record / "results.json", analysis)
    (DATA / "skills" / f"{record}.json").unlink(missing_ok=True)  # puan yeni oylarla baştan hesaplanır
    return votes


def store_new(kind: str, content: dict) -> dict:
    now = datetime.now()
    record = {"id": now.strftime("%Y%m%d-%H%M%S-%f"), "created": now.isoformat(timespec="seconds"), **content}
    (DATA / kind).mkdir(parents=True, exist_ok=True)
    save(DATA / kind / f"{record['id']}.json", record)
    return record


def load_all(pattern: str) -> list[dict]:
    """En yeni kayıt başta."""
    return [load(p) for p in sorted(DATA.glob(pattern), reverse=True)]


@app.post("/api/analyses/{record}/comment")
def create_comment(record: RecordId):
    comment = comment_on(get_analysis(record), DATA / "trials" / record / "review.mp4")
    # Yorum sürerken verilen oylar kaybolmasın diye kayıt yeniden okunur.
    analysis = get_analysis(record)
    analysis["comment"] = comment
    save(DATA / "trials" / record / "results.json", analysis)
    return comment


class AISettings(BaseModel):
    provider: Literal["claude", "codex", "api"]
    # Anahtar şifresiz bağlantıyla yalnızca bu bilgisayardaki modele gidebilir.
    url: str = Field("", max_length=300, pattern=r"^(https://\S+|http://(localhost|127\.0\.0\.1)(:\d+)?(/\S*)?)?$")
    model: str = Field("", max_length=120, pattern=r"^([\w.@:/][\w.@:/-]*)?$")
    key: str = Field("", max_length=400, pattern=r"^[!-~]*$")


@app.get("/api/ai")
def get_ai():
    """Anahtarın kendisi sayfaya geri verilmez."""
    chosen = ai.settings()
    return {k: chosen[k] for k in ("provider", "url", "model")} | {"has_key": bool(chosen["key"]), "installed": ai.installed()}


@app.put("/api/ai")
def put_ai(new: AISettings):
    old = ai.settings()
    chosen = new.model_dump()
    # Boş bırakılan anahtar korunur, ama başka bir adrese gönderilmez.
    if not new.key and new.url == old["url"]:
        chosen["key"] = old["key"]
    ai.CONFIG.parent.mkdir(parents=True, exist_ok=True)
    # Anahtar yazılmadan önce dosya bilgisayardaki öteki hesaplara kapatılır (Windows'ta kullanıcı klasörü zaten kapalı).
    ai.CONFIG.touch(mode=0o600)
    ai.CONFIG.chmod(0o600)
    save(ai.CONFIG, chosen)
    return get_ai()


@app.post("/api/ai/test")
def test_ai():
    schema = {"type": "object", "properties": {"mesaj": {"type": "string"}}, "required": ["mesaj"]}
    return ai.ask("Bağlantı denemesi: mesaj alanına yalnızca \"hazır\" yaz.", schema)


class ToneRequest(BaseModel):
    song: Name
    artist: Name
    part: str = Field("", max_length=120)
    guitar: Name
    amp: Name
    pedals: str = Field("", max_length=400)
    fresh: bool = False


class Heard(BaseModel):
    section: Annotated[int, Field(ge=0)]
    heard: Annotated[str, Field(min_length=1, max_length=300)]


@app.post("/api/tones")
def create_tone(request: ToneRequest):
    asked = request.model_dump(exclude={"fresh"})
    return store_new("tones", {"request": asked, "tone": suggest_tone(asked, [] if request.fresh else list_tones())})


@app.get("/api/tones")
def list_tones():
    return [record | {"tone": upgrade(record["tone"])} for record in load_all("tones/*.json")]


@app.post("/api/tones/{record}/refine")
def refine(record: RecordId, request: Heard):
    """Eski ayar durur, düzeltilmişi yeni kayıt olur."""
    old = load(DATA / "tones" / f"{record}.json")
    tone = upgrade(old["tone"])
    if request.section >= len(tone["sections"]):
        raise HTTPException(404, "Kayıt bulunamadı.")
    return store_new("tones", {"request": old["request"], "tone": refine_tone(old["request"], tone, request.section, request.heard)})


class Panel(BaseModel):
    controls: Annotated[list[Annotated[str, Field(max_length=60)]], Field(min_length=1, max_length=40)]


@app.put("/api/tones/{record}/panel")
def set_panel(record: RecordId, panel: Panel):
    path = DATA / "tones" / f"{record}.json"
    old = load(path)
    save(path, old | {"tone": confirm_panel(upgrade(old["tone"]), panel.controls)})
    return {}


@app.delete("/api/tones/{record}")
def delete_tone(record: RecordId):
    path = DATA / "tones" / f"{record}.json"
    load(path)
    path.unlink()
    return {}


class RigRequest(BaseModel):
    text: Annotated[str, Field(min_length=1, max_length=400)]
    rig: dict | None = None
    own: bool = False


@app.post("/api/rigs")
def create_rig(request: RigRequest):
    return build_rig(request.text, request.rig, request.own)


def skipped_pieces() -> dict:
    path = DATA / "skipped.json"
    return load(path) if path.is_file() else {}


def level() -> dict:
    return level_of(load_all("trials/*/results.json"), skipped_pieces())


def proofs() -> list[dict]:
    """Şarkı kayıtlarının puana giren özeti; eksik olan kayıttan çıkarılır. Kaydı silinenlerinki durur."""
    (DATA / "skills").mkdir(parents=True, exist_ok=True)
    for path in DATA.glob("trials/*/results.json"):
        kept = DATA / "skills" / f"{path.parent.name}.json"
        if not kept.is_file() and not (record := load(path)).get("test"):
            save(kept, proof_of(record))
    return load_all("skills/*.json")


@app.get("/api/skills")
def get_skills():
    return scores([r for r in load_all("trials/*/results.json") if r.get("test")], proofs(), skipped_pieces())


@app.get("/api/level")
def get_level():
    return level()


@app.put("/api/level/{piece}/skip")
def skip_piece(piece: Piece, skip: Annotated[bool, Body()]):
    """Gitarist parçayı çalamadığını söyledi ya da bundan vazgeçti."""
    skipped = skipped_pieces()
    skipped.pop(piece, None)
    if skip:
        skipped[piece] = datetime.now().isoformat(timespec="seconds")
    DATA.mkdir(parents=True, exist_ok=True)
    save(DATA / "skipped.json", skipped)
    return level()


class PlanRequest(BaseModel):
    goal: Literal["şarkı", "teknik", "genel"] = "genel"
    artist: str = Field("", max_length=120)
    song: str = Field("", max_length=120)
    part: Literal["tamamı", "solo", "ritim"] = "tamamı"
    techniques: list[Annotated[str, Field(max_length=40)]] = Field([], max_length=8)
    bend: Literal["", "yapamıyorum", "bazen tutuyor", "tutuyor"] = ""
    level: Literal["başlangıç", "orta", "ileri"]
    minutes: int = Field(ge=10, le=180)
    days: int = Field(ge=1, le=7)
    genres: str = Field("", max_length=200)
    goals: str = Field("", max_length=400)

    @model_validator(mode="after")
    def goal_is_named(self):
        if self.goal == "şarkı" and not self.song.strip():
            raise ValueError("Hedef şarkının adını yaz.")
        if self.goal == "teknik" and not self.techniques:
            raise ValueError("En az bir teknik seç.")
        return self


class Progress(BaseModel):
    done: bool
    bpm: int | None = Field(None, ge=20, le=400)


@app.post("/api/plans")
def create_plan(request: PlanRequest):
    songs = [r for r in load_all("trials/*/results.json") if not r.get("test")]
    tested = level()
    plan = make_plan(request.model_dump(), songs, next(iter(list_plans()), None), tested, get_skills()["skills"])
    return store_new("plans", {"request": request.model_dump(), "recordings": len(songs), "tested": tested["done"],
                               "plan": plan, "progress": {}})


@app.get("/api/plans")
def list_plans():
    return load_all("plans/*.json")


@app.put("/api/plans/{record}/progress")
def put_progress(record: RecordId, progress: dict[Annotated[str, Field(pattern=r"^\d+-\d+$")], Progress]):
    path = DATA / "plans" / f"{record}.json"
    plan = load(path)
    plan["progress"] = {key: value.model_dump() for key, value in progress.items()}
    save(path, plan)
    return plan["progress"]


class Said(BaseModel):
    question: str = Field(max_length=600)
    answer: str = Field(max_length=8000)


class Question(BaseModel):
    question: Annotated[str, Field(min_length=1, max_length=600)]
    history: list[Said] = Field([], max_length=4)


@app.post("/api/questions")
def ask_coach(request: Question):
    songs = [r for r in load_all("trials/*/results.json") if not r.get("test")]
    return answer_question(request.question, [h.model_dump() for h in request.history], get_skills(), songs, next(iter(list_plans()), None))


@app.get("/")
def index():
    return FileResponse(WEB / "index.html")


app.mount("/web", StaticFiles(directory=WEB))
app.mount("/alphatab", StaticFiles(directory=WEB.parent / "node_modules/@coderline/alphatab/dist"))

if __name__ == "__main__":
    import uvicorn

    threading.Timer(1.5, webbrowser.open, [f"http://127.0.0.1:{PORT}"]).start()
    uvicorn.run(app, host="127.0.0.1", port=PORT, log_level="warning")
