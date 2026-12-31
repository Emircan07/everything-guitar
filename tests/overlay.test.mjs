// node --test tests/overlay.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');
const { pitchTrack } = vm.runInNewContext(`${read('listen.js')}\n${read('overlay.js')}\n({ pitchTrack })`, { addEventListener() {} });

const RATE = 22050;
// pitch(saniye): o an çalan MIDI sesi; null sessizlik.
function sing(seconds, pitch) {
  let phase = 0;
  return Float32Array.from({ length: seconds * RATE }, (_, i) => {
    const midi = pitch(i / RATE);
    if (midi === null) return 0;
    phase += 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12) / RATE;
    return 0.2 * (Math.sin(phase) + 0.5 * Math.sin(2 * phase) + 0.3 * Math.sin(3 * phase));
  });
}
const note = (time, midi) => ({ time, expected: { midi } });
const near = (value, wanted) => assert.ok(value !== null && Math.abs(value - wanted) < 0.06, `${value} != ${wanted}`);

test('bend notanın üstünde yarım ses olarak yükselir', () => {
  const at = pitchTrack(sing(2, s => 67 + Math.min(2, Math.max(0, 4 * (s - 0.5)))), RATE, [note(0, 67)]);
  near(at(10), 0);
  near(at(37), 0.96);
  near(at(75), 2);
});

test('kalın ve ince telde akort farkı okunur, kayıttaki akort kayması düşülür', () => {
  for (const midi of [36, 40, 64, 81]) near(pitchTrack(sing(1, () => midi - 0.7), RATE, [note(0, midi)], -1)(25), 0.3);
});

test('her an o sıradaki notayla karşılaştırılır; sessizlik, akor ve başka nota çizilmez', () => {
  const at = pitchTrack(sing(4, s => (s < 1 ? 60 : s < 2 ? 64 : s < 3 ? null : 72)), RATE,
    [note(3.5, 64), note(1, 64), note(0, 60), note(3.51, 67)]);
  near(at(25), 0);
  near(at(75), 0);
  for (const step of [125, 165, 190, 1000]) assert.equal(at(step), null);
});
