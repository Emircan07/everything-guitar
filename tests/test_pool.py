"""Rank parçaları: hepsi okunur, süreleri tamdır; birini geçmek bir üst rank'a çıkarır."""
import numpy as np
import pytest
import soundfile

from coach.analysis import read_tab
from coach.compare import Expected, Result
from coach.pitch import techniques
from coach.pool import PIECE_POOL, POOL
from coach.skills import STEP, scores


def attempt(piece, right=1.0, pace=1.0, **extra):
    """Dört ölçü sekizlik; right payı doğru."""
    gap = 30 / PIECE_POOL[piece]["bpm"]
    results = [{"expected": {"bar": 1 + i // 8, "start": i * gap, "midi": 60}, "status": "correct" if i < right * 32 else "wrong",
                "time": 1 + i * gap * pace, "played_midi": 60} for i in range(32)]
    return {"id": piece, "created": "2026-12-26T10:00:00", "test": piece, "votes": {}, "not_muted": [], "results": results} | extra


def skill(made, key):
    return next(s for s in made["skills"] if s["id"] == key)


def test_every_skill_has_two_pieces_at_every_rank():
    assert all(len(ranks) == 6 and all(len(pieces) == 2 for _, *pieces in ranks) for *_, ranks in POOL.values())


@pytest.mark.parametrize("key", POOL)
def test_pieces_fill_four_bars(key, tmp_path):
    # Node her parçada yeniden açılmasın diye bir becerinin parçaları tek dosyada, tempoları aynı.
    pieces = [p for p in PIECE_POOL.values() if p["skill"] == key]
    path = tmp_path / "parça.alphatex"
    path.write_text("\\tempo 60 . " + " | ".join(p["tab"].split(" . ", 1)[1] for p in pieces), encoding="utf-8")
    assert read_tab(path)["bars"] == 4 * len(pieces)
    notes = read_tab(path, 0, 1, 4 * len(pieces))["notes"]
    for note in notes:
        assert 4 * (note["bar"] - 1) - .01 <= note["start"] and note["start"] + note["duration"] <= 4 * note["bar"] + .01
    if key in ("bend", "vibrato"):
        assert {(n["bar"] - 1) // 4 for n in notes if n["bend_to"] or n["vibrato"]} == set(range(len(pieces)))


def test_passing_one_piece_promotes_and_keeps_the_rest_open():
    made = scores([attempt("bend-0-1")], [], {})
    assert skill(made, "bend")["points"] == STEP and skill(made, "bend")["sure"]
    floor = made["pool"]["bend"][0]
    assert floor["passed"] and [p["passed"] for p in floor["pieces"]] == [False, True] and all(p["tab"] for p in floor["pieces"])
    assert skill(scores([attempt("bend-0-0"), attempt("bend-3-0")], [], {}), "bend")["points"] == 4 * STEP


def test_percentage_and_tempo_both_count():
    assert skill(scores([attempt("tapping-0-0", right=.84)], [], {}), "tapping")["points"] == 0
    assert skill(scores([attempt("tapping-0-0", pace=1.6)], [], {}), "tapping")["points"] == 0
    # Yalnızca üst rank'ta takılan ölçülmemiş sayılır; geçilen parça sonradan kötü çalınınca düşmez.
    assert skill(scores([attempt("tapping-4-0", right=.3)], [], {}), "tapping")["points"] is None
    later = attempt("tapping-0-0", right=.3) | {"created": "2026-12-27T10:00:00"}
    assert skill(scores([attempt("tapping-0-0"), later], [], {}), "tapping")["points"] == STEP


def test_speed_and_pieces_share_one_scale():
    made = scores([attempt("pena-1-0")], [], {"legato": "2026-12-26", "sweep": "2026-12-26"})
    assert (skill(made, "pena")["points"], made["rank"]) == (2 * STEP, 0)


def test_missed_bends_are_wrong_even_when_the_note_was_struck():
    missed = attempt("bend-0-0", techniques={str(i): False for i in range(0, 32, 2)})
    piece = scores([missed], [], {})["pool"]["bend"][0]["pieces"][0]
    assert (piece["best"], piece["last"]["made"], piece["passed"]) == (50, [0, 16], False)
    few = attempt("bend-0-0", techniques={"4": False, "12": False, "20": True, "28": True})
    piece = scores([few], [], {})["pool"]["bend"][0]["pieces"][0]
    assert (piece["best"], piece["last"]["state"], piece["passed"]) == (94, "teknik", False)


@pytest.mark.parametrize("reach, wave, bend_to, vibrato, good", [
    (2, 0, 2, False, True), (1.2, 0, 2, False, False), (3, 0, 2, False, False), (0, 0, 2, False, False),
    (0, .3, 0, True, True), (0, 0, 0, True, False), (0, .03, 0, True, False), (2, .3, 2, True, True), (2, 0, 2, True, False)])
def test_bend_and_vibrato_are_heard(reach, wave, bend_to, vibrato, good, tmp_path):
    rate, t = 22050, np.arange(22050) / 22050
    midi = 62 + reach * np.minimum(1, t / .15) + wave * np.sin(2 * np.pi * 5.5 * t)
    phase = 2 * np.pi * np.cumsum(440 * 2 ** ((midi - 69) / 12)) / rate
    soundfile.write(tmp_path / "ses.wav", sum(np.sin(h * phase) / h for h in range(1, 6)) * np.exp(-t) * .2, rate)
    note = Expected(1, 0, 1, 62, bend=bool(bend_to), bend_to=bend_to, vibrato=vibrato)
    assert techniques([Result(note, "unsure", 0, None)], tmp_path / "ses.wav") == {"0": good}


@pytest.mark.parametrize("fret, midi, pressed, good", [(7, 74, False, True), (7, 74, True, False), (5, 79, False, True), (5, 79, True, False)])
def test_pressed_note_is_not_a_harmonic(fret, midi, pressed, good, tmp_path):
    rate, t = 22050, np.arange(11025) / 22050
    ring = lambda m: sum(np.sin(2 * np.pi * h * 440 * 2 ** ((m - 69) / 12) * t) / h for h in range(1, 6)) * np.exp(-2 * t)
    before = ring(55 + fret)  # basılan notayla aynı ses önceden çınlıyor olabilir
    struck = ring(55 + fret if pressed else midi)
    soundfile.write(tmp_path / "ses.wav", .1 * np.concatenate([before, struck]), rate)
    note = Expected(1, 0, .5, midi, string=3, fret=fret, harmonic=True)
    assert techniques([Result(note, "unsure", .5, None)], tmp_path / "ses.wav") == {"0": good}
