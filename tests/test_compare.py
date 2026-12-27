import random

import numpy as np
import pytest

from coach.compare import AlignmentError, Expected, Played, _classify, _stretch, _unrush, Result, compare, recheck

SCALE = [57, 60, 62, 64, 67, 69, 72, 74]
MELODY = [SCALE[i] for i in (0, 2, 4, 1, 3, 5, 7, 6, 4, 2, 0, 3, 1, 5, 6, 2,
                             7, 5, 3, 4, 0, 1, 6, 2, 5, 7, 4, 3, 1, 0, 2, 6)]


def tab(pitches=MELODY, step=0.5):
    return [Expected(i // 4 + 1, i * step, step, m) for i, m in enumerate(pitches)]


def play(expected, offset=0.0, stretch=1.0, shift=0, confidence=0.9):
    return [Played(offset + e.start * stretch, offset + (e.start + e.duration * 0.9) * stretch,
                   e.midi + shift, confidence) for e in expected]


def statuses(expected, played):
    results, shift = compare(expected, played)
    return [r.status for r in results], shift


def only(index, status):
    return ["correct"] * index + [status] + ["correct"] * (len(MELODY) - index - 1)


def test_perfect():
    assert statuses(tab(), play(tab())) == (["correct"] * 32, 0)


def test_late_start_slow_tempo_and_noise_around():
    played = play(tab(), offset=5, stretch=1 / 0.8)
    noise = [Played(0.5, 1, 61, 0.9), Played(2, 2.5, 66, 0.9), Played(27, 27.5, 61, 0.9), Played(28, 29, 66, 0.9)]
    assert statuses(tab(), played + noise) == (["correct"] * 32, 0)


def test_time_is_position_in_video():
    results, _ = compare(tab(), play(tab(), offset=5))
    assert results[4].time == pytest.approx(7.0)


def test_half_step_down_tuning():
    assert statuses(tab(), play(tab(), shift=-1)) == (["correct"] * 32, -1)


def test_repeated_riff_played_slowly():
    riff = [40] * 12 + [43] * 4 + [40] * 12 + [45] * 4
    assert statuses(tab(riff, 0.25), play(tab(riff, 0.25), offset=3, stretch=1.25))[0] == ["correct"] * 32


def test_human_timing():
    rng = random.Random(1)
    played = play(tab())
    for p in played:
        p.start = max(0, p.start + rng.uniform(-0.05, 0.05))
    assert statuses(tab(), played)[0] == ["correct"] * 32


def test_wrong_note():
    played = play(tab())
    played[10].midi += 2
    results, _ = compare(tab(), played)
    assert [r.status for r in results] == only(10, "wrong")
    assert results[10].played_midi == played[10].midi


def test_missing_note():
    played = play(tab())
    del played[10]
    assert statuses(tab(), played)[0] == only(10, "missing")


@pytest.mark.parametrize("change, confidence", [(2, 0.3), (12, 0.9), (-12, 0.9)])
def test_doubtful_note_is_not_an_error(change, confidence):
    played = play(tab())
    played[10].midi += change
    played[10].confidence = confidence
    assert statuses(tab(), played)[0] == only(10, "unsure")


def test_undetected_chord_tone_is_not_an_error():
    chords = [Expected(e.bar, e.start, e.duration, e.midi + d) for e in tab() for d in (0, 7)]
    played = play(chords)
    del played[21]
    result = statuses(chords, played)[0]
    assert result[21] == "unsure" and result.count("correct") == 63


def test_unrelated_recording():
    rng = random.Random(1)
    played = [Played(i * 0.37, i * 0.37 + 0.3, rng.randint(40, 80), 0.9) for i in range(45)]
    result, shift = compare(tab(), played)
    assert shift == 0
    assert sum(r.status == "correct" for r in result) < len(result) / 2
    assert sum(r.status in ("wrong", "missing") for r in result) > len(result) / 4


@pytest.mark.parametrize("seed", range(6))
def test_beginner_who_misses_most_notes_is_still_evaluated(seed):
    rng = random.Random(seed)
    expected = tab()
    played = play(expected)
    right = set(range(0, len(played), 4))
    for i, p in enumerate(played):
        if i not in right:
            p.midi += rng.choice((-3, -2, -1, 1, 2, 3))
    result = compare(expected, played)[0]
    assert {i for i, r in enumerate(result) if r.status == "correct"} >= right
    assert sum(r.status == "wrong" for r in result) > len(result) / 2


def test_beginner_who_stops_early_gets_no_errors_for_the_rest():
    expected = tab(MELODY * 2)
    played = play(expected)[:16]
    for p in played[1::2]:
        p.midi += 1
    result = statuses(expected, played)[0]
    assert set(result[20:]) == {"unsure"}


def test_nothing_played_or_expected():
    with pytest.raises(AlignmentError):
        compare(tab(), [])
    with pytest.raises(AlignmentError):
        compare([], play(tab()))


# Bağımsız incelemede bulunan, doğru çalınan notaların hata sayıldığı durumlar.

def errors(expected, played):
    return [s for s in statuses(expected, played)[0] if s in ("wrong", "missing")]


def jittered(played, amount, seed):
    rng = random.Random(seed)
    for p in played:
        p.start = max(0, p.start + rng.uniform(-amount, amount))
    return played


@pytest.mark.parametrize("seed", range(3))
def test_recording_shorter_than_tab(seed):
    long = tab(MELODY * 2)
    assert errors(long, jittered(play(long, stretch=1 / 1.3), 0.02, seed)) == []


@pytest.mark.parametrize("seed", range(3))
@pytest.mark.parametrize("length", [0.13, 1.1])
def test_staccato_and_let_ring(length, seed):
    long = tab(MELODY * 2)
    played = jittered(play(long, offset=2, stretch=1.1), 0.03, seed)
    for p in played:
        p.end = p.start + length
    assert errors(long, played) == []


@pytest.mark.parametrize("seed", range(3))
def test_pause_in_the_middle(seed):
    long = tab(MELODY * 2)
    played = jittered(play(long, offset=2), 0.03, seed)
    for p in played[32:]:
        p.start += 4
        p.end += 4
    assert errors(long, played) == []


@pytest.mark.parametrize("seed", range(3))
def test_fast_repeated_riff(seed):
    riff = tab(([40] * 12 + [43] * 4 + [40] * 12 + [45] * 4) * 2, 0.125)
    assert errors(riff, jittered(play(riff, offset=2, stretch=1.2), 0.03, seed)) == []


def test_unplayed_ending_is_not_an_error():
    long = tab(MELODY * 2)
    result = statuses(long, play(long)[:40])[0]
    assert result == ["correct"] * 40 + ["unsure"] * 24


@pytest.mark.parametrize("seed", range(8))
def test_unplayed_ending_with_human_timing(seed):
    rng = random.Random(seed)
    long = tab([rng.choice(SCALE) for _ in range(64)], 0.25)
    assert errors(long, jittered(play(long, offset=3)[:40], 0.02, seed)) == []


def test_missing_note_near_the_end_is_still_an_error():
    played = play(tab())
    del played[30]
    assert statuses(tab(), played)[0] == only(30, "missing")


def test_bent_note_heard_at_target_pitch_is_not_an_error():
    expected = tab()
    expected[10].bend = True
    played = play(expected)
    played[10].midi += 2
    assert statuses(expected, played)[0] == only(10, "unsure")


@pytest.mark.parametrize("tempo", [None, 1.0])
def test_identical_parts_after_long_rests(tempo):
    # Master of Puppets'ın girişi: aynı akorlar ve uzun suslar tekrarlanır.
    part = [(0, 52), (0, 47), (0, 40), (0.29, 52), (0.29, 47), (0.29, 40), (1.43, 57), (1.43, 50),
            (1.72, 56), (1.72, 49), (2.0, 55), (2.0, 48)]
    expected = [Expected(1, 0, 0.3, 47), Expected(1, 0, 0.3, 40), Expected(4, 3.4, 0.3, 52), Expected(4, 3.4, 0.3, 47)]
    expected += [Expected(7 + 4 * i, 7.68 + 4.57 * i + at, 0.28, midi) for i in range(3) for at, midi in part]
    # Ortada küçük bir duraksama da var.
    played = [Played(e.start + 1.67 + 0.17 * (e.start > 16), e.start + 1.95, e.midi, 0.7) for e in expected]
    result = compare(expected, played, tempo)[0]
    assert {r.status for r in result} == {"correct"}


def test_whole_song():
    rng = random.Random(5)
    song = tab([rng.choice(SCALE) for _ in range(1000)], 0.25)
    played = jittered(play(song, offset=6, stretch=1.05), 0.02, 5)
    played[700].midi += 1
    del played[300]
    result = statuses(song, played)[0]
    assert (result[300], result[700]) == ("missing", "wrong")
    assert result.count("correct") == 998


def test_too_long_recording_is_refused():
    with pytest.raises(AlignmentError, match="uzun"):
        compare(tab(MELODY * 40), play(tab(MELODY * 40)))


def test_too_long_recording_is_compared_when_speed_is_known():
    song = tab(MELODY * 40)
    result = compare(song, play(song, shift=-1), 1.0)
    assert result[1] == -1 and {r.status for r in result[0]} == {"correct"}


@pytest.mark.parametrize("seed", range(3))
def test_wrong_tab_sharing_open_string(seed):
    rng = random.Random(seed)
    asked = tab([40 if i % 2 == 0 else rng.choice([43, 45, 47, 50]) for i in range(64)], 0.25)
    heard = tab([40 if i % 2 == 0 else rng.choice([42, 44, 46, 49]) for i in range(64)], 0.25)
    # Pedal notanın yarısı da farklı yerde.
    heard = [Expected(e.bar, e.start, e.duration, 41 if i % 8 == 0 else e.midi) for i, e in enumerate(heard)]
    result = compare(asked, play(heard))[0]
    assert sum(r.status == "correct" for r in result) < len(result) / 2


def test_slipped_beginning_is_counted_back_from_the_sound_part():
    expected = tab()
    starts = np.array([e.start for e in expected])
    truth = 2 + starts / 0.5
    slipped = np.where(starts < 4, 9 + starts / 4, truth)  # ilk iki ölçü 2 saniyeye sıkışmış
    played = play(expected, offset=2, stretch=2)
    assert np.allclose(_unrush(expected, played, slipped, 0, 0.5), truth, atol=0.05)
    assert np.array_equal(_unrush(expected, played, truth, 0, 0.5), truth)
    assert np.array_equal(_unrush(expected, played, slipped, 0, None), slipped)  # hız bilinmiyorsa dokunulmaz


def test_rushing_then_waiting_does_not_shift_notes():
    # Gerçek kayıttan: 8. ölçüde öne geçiyor, akora erken girip sonra bekliyor.
    riff = [(0, 40), (.24, 40), (.48, 52), (.71, 40), (.95, 40), (1.19, 51), (1.43, 40), (1.67, 40), (1.9, 57), (1.9, 50),
            (2.38, 56), (2.38, 49), (2.86, 55), (2.86, 48), (3.81, 40), (4.05, 40), (4.29, 47), (4.52, 40), (4.76, 40),
            (5, 46), (5.24, 40), (5.48, 40)]
    heard = [(.07, 40), (.26, 40), (.47, 52), (.57, 52), (.82, 40), (.9, 52), (1.03, 51), (1.26, 40), (1.28, 59), (1.31, 52),
             (1.45, 41), (1.68, 57), (2.75, 55), (2.79, 48), (2.95, 55), (3.01, 48), (3.26, 48), (3.27, 55), (3.54, 55),
             (3.66, 36), (3.97, 55), (4.09, 55), (4.19, 44), (4.35, 55), (4.49, 46), (4.62, 40), (4.73, 40), (4.81, 40),
             (5.01, 66), (5.03, 47), (5.38, 40), (5.53, 46), (5.56, 65), (5.57, 58), (5.63, 46), (5.95, 59), (5.96, 40)]
    riff = [Expected(8, start, 0.2, midi) for start, midi in riff]
    heard = [Played(start, start + 0.1, midi, 0.4) for start, midi in heard]
    # Uzun kayıtta hizalamanın verdiği kaymış anlar: her vuruş bir sonraki notaya sayılmış.
    slipped = np.array([.07, .26, .47, .82, 1.26, 1.5, 1.74, 1.97, 2.2, 2.2, 2.7, 2.7, 3.26, 3.26, 4.2, 4.62, 5.03, 5.38, 5.4,
                        5.63, 5.96, 6.0])
    chord = lambda times: _classify(riff, heard, times, 0)[0][8]
    assert chord(slipped).status != "correct"
    fixed = chord(_stretch(riff, heard, slipped, 0))
    assert (fixed.status, fixed.time) == ("correct", 1.68)


def recheck_one(status, onsets, sounds=None, attacks=(), played=None):
    """20 notalık çalışın 10. notası; ötekiler doğru. onsets: {ses: vuruş puanı}"""
    times = np.arange(0, 11, 0.0116)
    onset, sound = np.full((2, len(times), 88), 0.1)
    results = []
    for i in range(20):
        note = Expected(i // 4 + 1, i * 0.5, 0.5, 52)
        heard = i != 10
        results.append(Result(note, "correct" if heard else status, i * 0.5, 52 if heard else played))
        for midi, score in ({52: 0.6} if heard else onsets).items():
            onset[np.abs(times - i * 0.5).argmin(), midi - 21] = score
        for midi, score in ({52: 0.5} if heard else sounds or {}).items():
            sound[np.abs(times - i * 0.5).argmin(), midi - 21] = score
    checked = recheck(results, times, onset, sound, np.array(attacks), 0)
    assert [r.status for i, r in enumerate(checked) if i != 10] == ["correct"] * 19
    return checked[10].status, checked[10].played_midi


def test_second_listen_settles_doubtful_notes():
    assert recheck_one("unsure", {52: 0.55}) == ("correct", 52)
    assert recheck_one("unsure", {54: 0.6}, attacks=[5.0]) == ("wrong", 54)
    assert recheck_one("unsure", {}) == ("missing", None)


def test_second_listen_does_not_accuse_without_proof():
    assert recheck_one("missing", {}, attacks=[5.02]) == ("unsure", None)  # vurulmuş, sesi anlaşılmıyor
    assert recheck_one("unsure", {52: 0.42})[0] == "unsure"  # beklenen ses zayıf da olsa var
    assert recheck_one("unsure", {}, {52: 0.4})[0] == "unsure"
    assert recheck_one("unsure", {64: 0.6}, attacks=[5.0], played=64) == ("unsure", 64)  # oktavı tespit hatası


def test_second_listen_needs_enough_right_notes():
    few = [Result(Expected(1, i * 0.5, 0.5, 52), "unsure", i * 0.5, None) for i in range(20)]
    assert recheck(few, np.arange(0, 11, 0.01), *np.zeros((2, 1100, 88)), np.array([]), 0) == few
