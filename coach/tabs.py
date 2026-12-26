"""Program çalışmalarının tab'ı ve videosu. Kayıttaki ölçüler gerçek tab'dan alınır, uydurulmaz."""
import json
import re
from urllib.parse import quote
from urllib.request import urlopen

# Vuruş sayısı -> nota değeri, nokta, üçleme
VALUES = [(4, 1, False, False), (3, 2, True, False), (2, 2, False, False), (1.5, 4, True, False),
          (1, 4, False, False), (.75, 8, True, False), (.5, 8, False, False), (1 / 3, 8, False, True),
          (.25, 16, False, False), (1 / 6, 16, False, True), (.125, 32, False, False)]


def split_length(beats: float) -> list[tuple]:
    """Süreyi yazılabilir nota değerlerine böler. Tab'daki küçük tempo farkları yüzünden yuvarlanır."""
    nearest = min(VALUES, key=lambda v: abs(v[0] - beats))
    if abs(nearest[0] - beats) <= .08 * nearest[0]:
        return [nearest]
    parts = []
    while beats > .1:
        part = next((v for v in VALUES if v[0] <= beats * 1.04), VALUES[-1])
        parts.append(part)
        beats -= part[0]
    return parts


def signature(beats: list[dict]) -> list[int] | None:
    """Ölçü işareti notaların toplamından bulunur; yazılamayan toplamda None."""
    total = sum(4 / b["duration"] * (1.5 if b["dotted"] else 1) * (2 / 3 if b["triplet"] else 1) for b in beats)
    for unit in (4, 8, 16):
        count = total * unit / 4
        if round(count) and abs(count - round(count)) < .01:
            return [round(count), unit]
    return None


def recorded_bars(record: dict, first: int, last: int) -> list[dict]:
    """Kaydın karşılaştırıldığı tab'dan ölçüler."""
    quarter = 60 / (record.get("tempo") or 120)
    starts, chords, seen = {}, {}, 0
    for note in (r["expected"] for r in record["results"]):
        if note["bar"] < seen:
            break  # tekrar başladı, ilk geçiş yeter
        seen = note["bar"]
        starts.setdefault(note["bar"], note["start"])
        chords.setdefault(round(note["start"], 3), []).append(note)
    if not starts:
        return []
    # Notasız ölçü, önceki notanın uzadığı ya da susulan ölçüdür; sınırı komşularının arasına eşit konur.
    known = sorted(starts)
    for left, right in zip(known, known[1:]):
        for bar in range(left + 1, right):
            starts[bar] = starts[left] + (starts[right] - starts[left]) * (bar - left) / (right - left)
    onsets = sorted(chords)
    ends = {start: min(start + max(n["duration"] for n in chords[start]), following)
            for start, following in zip(onsets, [*onsets[1:], float("inf")])}
    bars = []
    for bar in range(first, last + 1):
        if bar not in starts:
            continue
        begin, end = starts[bar], starts.get(bar + 1, max(ends.values()))
        beats, now = [], begin

        def add(length: float, notes: list[dict], tied: bool = False):
            for i, (_, duration, dotted, triplet) in enumerate(split_length(length / quarter)):
                beats.append({"duration": duration, "dotted": dotted, "triplet": triplet, "stroke": None,
                              "palm_mute": any(n.get("palm_mute") for n in notes),
                              "notes": [{"string": n["string"], "fret": n["fret"],
                                         "technique": "tie" if tied or i else "bend" if n["bend"] else None} for n in notes]})
        for start in onsets:
            if ends[start] <= begin + .01 or start >= end - .01:
                continue
            if start - now > .15 * quarter:
                add(start - now, [])
            stop = min(ends[start], end)
            add(stop - max(start, begin), chords[start], tied=start < begin - .01)
            now = stop
        if end - now > .15 * quarter:
            add(end - now, [])
        bars.append({"number": bar, "time": signature(beats), "beats": beats})
    return bars


def tab_of(asked: dict | None, records: list[dict]) -> dict | None:
    record = next((r for r in records if r["id"] == (asked or {}).get("recording")), None)
    if not record or not asked["first"] or not asked["last"]:
        return None
    bars = recorded_bars(record, asked["first"], asked["last"])
    return {"source": record["title"], "bars": bars} if bars else None


def video_of(address: str) -> dict | None:
    """Bağlantı YouTube'a sorulur; açılmayan video için None."""
    found = re.search(r"(?:youtube\.com/(?:watch\?(?:.*&)?v=|shorts/|embed/)|youtu\.be/)([\w-]{11})(?![\w-])", address)
    if not found:
        return None
    url = f"https://www.youtube.com/watch?v={found[1]}"
    try:
        with urlopen(f"https://www.youtube.com/oembed?format=json&url={quote(url, safe='')}", timeout=8) as answer:
            info = json.load(answer)
        second = re.search(r"[?&]t=(\d+)", address)
        return {"url": url + (f"&t={second[1]}" if second else ""), "title": info["title"], "channel": info["author_name"]}
    except (OSError, ValueError, KeyError):
        return None
