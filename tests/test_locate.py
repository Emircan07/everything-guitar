import random

import pytest

from coach.compare import Expected, Played
from coach.locate import MIN_SCORE, locate

SCALE = [40, 43, 45, 47, 50, 52, 55, 57]


def song(seed=1, bars=60):
    rng = random.Random(seed)
    return [Expected(i // 8 + 1, i * 0.25, 0.25, rng.choice(SCALE)) for i in range(bars * 8)]


def play(notes, offset=3.0, tempo=1.0, shift=0, seed=2):
    rng = random.Random(seed)
    first = notes[0].start
    return [Played(offset + (n.start - first) / tempo + rng.uniform(-0.03, 0.03), 0, n.midi + shift, 0.9) for n in notes]


def bars(notes, first, last):
    return [n for n in notes if first <= n.bar <= last]


@pytest.mark.parametrize("tempo", [0.6, 0.93, 1.2])
@pytest.mark.parametrize("shift", [0, -1])
def test_finds_played_bars(tempo, shift):
    place = locate(song(), play(bars(song(), 20, 32), tempo=tempo, shift=shift))
    assert (place.first, place.last) == (20, 32)
    assert place.start == pytest.approx(3, abs=0.2)


def test_survives_mistakes_and_other_playing_after():
    rng = random.Random(3)
    played = play(bars(song(), 20, 32))
    for p in played[::6]:
        p.midi += 1
    played += [Played(32 + i * 0.25, 0, rng.choice(SCALE), 0.9) for i in range(100)]
    place = locate(song(), played)
    assert (place.first, place.last) == (20, 32)


@pytest.mark.parametrize("seed", range(5, 9))
def test_other_song_is_only_a_guess(seed):
    assert locate(song(), play(bars(song(seed), 1, 30))).score < MIN_SCORE


def test_nothing_to_search():
    assert locate([], play(song())) is None
    assert locate(song(), []) is None
