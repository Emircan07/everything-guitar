// node --test tests/listen.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');
const { pitchOf, midiOf } = vm.runInNewContext(`${read('listen.js')}\n({ pitchOf, midiOf })`, { addEventListener() {} });

// harmonics: temel sesten başlayarak doğuşkanların gücü.
const string = (midi, rate, harmonics, noise = 0.02) => {
  const hertz = 440 * 2 ** ((midi - 69) / 12);
  let seed = 1;
  const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647 - 0.5; };
  return Float32Array.from({ length: 4096 }, (_, i) => 0.2 * harmonics.reduce((sum, h, k) =>
    sum + h * Math.sin(2 * Math.PI * hertz * (k + 1) * i / rate + k), 0) + noise * random());
};

test('gitar ve bas telleri, temel ses zayıfken de doğru okunur', () => {
  for (const rate of [44100, 48000])
    for (const harmonics of [[1, 0.5, 0.3], [0.2, 1, 0.6, 0.4]])
      for (const midi of [28, 33, 36, 40, 45, 50, 55, 59, 64, 76, 88])
        assert.ok(Math.abs(midiOf(pitchOf(string(midi, rate, harmonics), rate)) - midi) < 0.05, `${midi} ${rate} ${harmonics}`);
});

test('küçük akort farkı ölçülür', () => {
  for (const off of [-0.3, -0.05, 0.08]) assert.ok(Math.abs(midiOf(pitchOf(string(40 + off, 48000, [1, 0.6, 0.4]), 48000)) - 40 - off) < 0.02);
});

test('sessizlik ve gürültü nota sayılmaz', () => {
  assert.equal(pitchOf(new Float32Array(4096), 48000), null);
  assert.equal(pitchOf(string(40, 48000, [0], 0.5), 48000), null);
});

test('davul kalıpları tam bir ölçüdür', () => {
  const grooves = vm.runInNewContext(`${read('temel.js').match(/const GROOVES = \{[^]*?\n\};/)[0]} GROOVES`);
  for (const [name, { each, kick, snare, hat }] of Object.entries(grooves))
    for (const part of [kick, snare, hat]) assert.match(part, new RegExp(`^[x.]{${each * 4}}$`), name);
});
