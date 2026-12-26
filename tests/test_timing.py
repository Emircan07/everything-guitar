import numpy as np

from coach.compare import Expected, Result
from coach.timing import drift, measure

STEP = 0.3


def play(change=lambda times: None, n=48):
    times = 1 + np.arange(n) * STEP * 1.25  # tab'ın %80 hızı
    change(times)
    results = [Result(Expected(1 + i // 8, i * STEP, STEP, 60), "correct", float(t), 60) for i, t in enumerate(times)]
    return results, times


def test_slow_but_even_playing_is_not_an_error():
    assert measure(*play()) == {"speed_percent": 80, "measured": 48, "notes": [], "tempo": [], "pauses": []}


def test_late_and_early_notes():
    def change(times):
        times[10] += 0.06
        times[30] -= 0.06
    found = measure(*play(change))
    assert [(n["bar"], n["offset_ms"]) for n in found["notes"]] == [(2, 60), (4, -60)]


def test_note_without_a_matching_onset_is_not_judged():
    results, times = play(lambda times: times.__setitem__(10, times[10] + 0.06))
    found = measure(results, np.delete(times, 10))
    assert found["notes"] == [] and found["measured"] == 47


def test_pause_does_not_make_neighbours_late():
    found = measure(*play(lambda times: times.__setitem__(slice(24, None), times[24:] + 0.8)))
    assert [(p["bar"], p["extra_ms"]) for p in found["pauses"]] == [(4, 800)]
    assert found["notes"] == [] and found["tempo"] == []


def test_rushed_bar():
    def change(times):
        steps = np.diff(times)
        steps[16:24] *= 0.8
        times[1:] = times[0] + np.cumsum(steps)
    found = measure(*play(change))
    assert [(t["bar"], t["change_percent"]) for t in found["tempo"]] == [(3, 25)]


def test_strummed_chord_uses_first_string():
    results, times = play()
    chord = [Result(r.expected, "correct", r.time + 0.05, 64) for r in results[::4]]
    assert measure(results + chord, times)["notes"] == []


def test_too_few_notes():
    assert measure(*play(n=9)) is None


def test_falling_behind_and_rushing_against_the_tab():
    late = {4: 0.15, 5: 0.35, 6: 0.35, 7: 0.02}  # 4-5'te geri düşer, 7'de yetişir
    results = [Result(Expected(i // 8 + 1, i * 0.5, 0.5, 60), "correct", 2 + i + late.get(i // 8 + 1, 0), 60)
               for i in range(56)]
    assert drift(results, 0.5) == [{"first": 4, "last": 5, "change_ms": 350}, {"first": 7, "last": 7, "change_ms": -330}]
    assert drift(results[:24], 0.5) == []
