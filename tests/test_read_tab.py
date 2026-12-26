import subprocess
from pathlib import Path

import pytest

from coach.analysis import read_tab

ROOT = Path(__file__).parent.parent
SONG = r"""\track "Lead"
\tempo 120
\ts 4 4
\ro :4 0.1 1.1 2.1 3.1 | \rc 2 5.1 5.1 5.1 5.1 | 0.6 0.6 0.6 0.6 | 7.2 7.2 7.2 7.2"""


@pytest.fixture
def song(tmp_path):
    path = tmp_path / "şarkı bir.alphatex"
    path.write_text(SONG, encoding="utf-8")
    return path


def tex(tmp_path, text):
    path = tmp_path / "t.alphatex"
    path.write_text(text, encoding="utf-8")
    return path


def bars_of(notes):
    return [n["bar"] for i, n in enumerate(notes) if i == 0 or notes[i - 1]["bar"] != n["bar"]]


def test_lists_tracks(song):
    assert read_tab(song) == {"tracks": [{"index": 0, "name": "Lead"}], "bars": 4}


def test_quarter_notes_in_seconds(song):
    notes = read_tab(song, 0, 1, 1)["notes"]
    assert [n["start"] for n in notes[:4]] == pytest.approx([0, 0.5, 1, 1.5])
    assert [n["midi"] for n in notes[:4]] == [64, 65, 66, 67]
    assert (notes[1]["string"], notes[1]["fret"]) == (1, 1)


def test_repeats_are_unrolled(song):
    assert bars_of(read_tab(song, 0, 1, 4)["notes"]) == [1, 2, 1, 2, 3, 4]


def test_range_starts_at_zero(song):
    notes = read_tab(song, 0, 3, 4)["notes"]
    assert notes[0]["start"] == 0 and notes[0]["midi"] == 40 and len(notes) == 8


def test_tempo_change(tmp_path):
    path = tex(tmp_path, r"\tempo 120 . :4 0.1 0.1 0.1 0.1 | \tempo 60 0.1 0.1 0.1 0.1")
    assert read_tab(path, 0, 1, 2)["tempo"] == 120 and read_tab(path, 0, 2, 2)["tempo"] == 60
    starts = [n["start"] for n in read_tab(path, 0, 1, 2)["notes"]]
    assert starts == pytest.approx([0, 0.5, 1, 1.5, 2, 3, 4, 5])


def test_ties_and_dead_notes_are_not_new_notes(tmp_path):
    path = tex(tmp_path, r"\tempo 120 . :4 3.1 -.1 x.1 5.1")
    notes = read_tab(path, 0, 1, 1)["notes"]
    assert [n["fret"] for n in notes] == [3, 5]
    assert notes[0]["duration"] == pytest.approx(1.0)


def test_reads_guitar_pro_file(song, tmp_path):
    gp = tmp_path / "song.gp"
    script = """import { readFileSync, writeFileSync } from 'node:fs';
import * as at from '@coderline/alphatab';
const s = at.importer.ScoreLoader.loadAlphaTex(readFileSync(process.argv[1], 'utf8'));
writeFileSync(process.argv[2], new at.exporter.Gp7Exporter().export(s));"""
    subprocess.run(["node", "--input-type=module", "-e", script, str(song), str(gp)], cwd=ROOT, check=True)
    assert read_tab(gp, 0, 1, 4) == read_tab(song, 0, 1, 4)


@pytest.mark.parametrize("args, message", [((5, 1, 1), "kanal yok"), ((0, 3, 99), "aralığı"), ((0, 3, 2), "aralığı")])
def test_bad_selection(song, args, message):
    with pytest.raises(ValueError, match=message):
        read_tab(song, *args)


def test_broken_file(tmp_path):
    path = tmp_path / "bozuk.gp5"
    path.write_bytes(b"bu bir tab degil")
    with pytest.raises(ValueError, match="^Tab dosyası okunamadı, Guitar Pro dosyası olmayabilir.$"):
        read_tab(path)


def test_first_bar_out_of_range(song):
    with pytest.raises(ValueError, match="^50-60 ölçü aralığı"):
        read_tab(song, 0, 50, 60)


def test_bends_are_marked(tmp_path):
    path = tex(tmp_path, r"\tempo 120 . :4 7.3{b (0 4)} 5.3 7.3 5.3")
    assert [n["bend"] for n in read_tab(path, 0, 1, 1)["notes"]] == [True, False, False, False]


def test_palm_mutes_and_sections(tmp_path):
    path = tex(tmp_path, r"\tempo 120 . \section Intro :4 0.6{pm} 5.3 0.6{pm} 5.3 | :1 5.3 | \section Riff :1 5.3")
    part = read_tab(path, 0, 1, 2)
    assert [n["palm_mute"] for n in part["notes"]] == [True, False, True, False, False]
    assert part["sections"] == [{"bar": 1, "name": "Intro"}]
