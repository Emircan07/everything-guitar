"""Ses bankasındaki gerçek gitar kayıtlarını web/samples/ altına çıkarır: python tools/samples.py

Çıktısı web/sound.js'teki SAMPLES tablosudur. Yalnızca ses bankası değişince yeniden çalıştırılır."""
import json
import struct
from pathlib import Path

import numpy as np
import soundfile

WEB = Path(__file__).parent.parent / "web"
RATE = 32000
GAP = 0.05
bank = (WEB / "soundfont/GeneralUser-GS.sf2").read_bytes()


def chunks(start, end):
    while start < end - 7:
        size = struct.unpack_from("<I", bank, start + 4)[0]
        yield bank[start:start + 4], start + 8, size
        start += 8 + size + size % 2


parts = {name: (start, size) for kind, a, n in chunks(12, len(bank)) if kind == b"LIST" for name, start, size in chunks(a + 4, a + n)}
start, size = parts[b"shdr"]
notes = {}
for at in range(start, start + size, 46):
    name, first, last, loop, loop_end, rate, root, cents, _, _ = struct.unpack_from("<20sIIIIIBbHH", bank, at)
    notes[name.split(b"\0")[0].decode("latin1")] = (first, last, loop, loop_end, rate, root, cents)

table = {}
for guitar, prefix in (("elektro", "Clean Guitar-"), ("akustik", "Steel Guitar-")):
    sound, rows, at = [], [], 0.0
    for first, last, loop, loop_end, rate, root, cents in sorted((v for k, v in notes.items() if k.startswith(prefix)), key=lambda v: v[5]):
        raw = np.frombuffer(bank, "<i2", last - first, parts[b"smpl"][0] + 2 * first) / 32768
        length = len(raw) / rate
        wave = np.interp(np.arange(int(length * RATE)) / RATE, np.arange(len(raw)) / rate, raw)
        wave *= 0.12 / np.sqrt(np.mean(wave[:int(0.3 * RATE)] ** 2))  # bütün notalar aynı güçte
        rows.append([round(root - cents / 100, 2), round(at, 4), round(at + (loop - first) / rate, 5), round(at + (loop_end - first) / rate, 5)])
        sound += [wave, np.zeros(int(GAP * RATE))]
        at = sum(map(len, sound)) / RATE
    whole = np.concatenate(sound)
    whole *= min(1, 0.98 / np.abs(whole).max())
    soundfile.write(WEB / f"samples/{guitar}.wav", whole, RATE, subtype="PCM_16")
    table[guitar] = rows
    print(guitar, round(at, 1), "sn, tepe", round(float(np.abs(whole).max()), 2))
print(json.dumps(table))
