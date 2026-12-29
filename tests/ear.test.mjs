// Kulak dersleri ve gerçek gitar kayıtları: node --test tests/ear.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');
const { COURSES, HINTS, OCTAVES, EAR_DEFAULTS, SAMPLES, earNotes, pickItem, pitchOf, midiOf } = vm.runInNewContext(
  `${['theory.js', 'sound.js', 'listen.js', 'ear.js'].map(read).join('\n')}\n({ COURSES, HINTS, OCTAVES, EAR_DEFAULTS, SAMPLES, earNotes, pickItem, pitchOf, midiOf })`, { addEventListener() {} });

test('kayıtların akordu tablodaki notayla aynı', () => {
  for (const [name, rows] of Object.entries(SAMPLES)) {
    const file = readFileSync(new URL(`../web/samples/${name}.wav`, import.meta.url));
    const pcm = new Int16Array(file.buffer.slice(file.byteOffset + 44));
    for (const [root, start, loopStart, loopEnd] of rows) {
      const from = Math.round((loopEnd - 0.14) * 32000); // tel vurulunca tiz başlar, burada yerine oturmuştur
      const heard = midiOf(pitchOf(Float32Array.from(pcm.subarray(from, from + 4096), v => v / 32768), 32000));
      assert.ok(Math.abs(heard - root) < 0.12, `${name} ${root}: ${heard}`);
      assert.ok(loopStart > start && loopEnd > loopStart && loopEnd * 32000 <= pcm.length);
    }
  }
});

test('her sorunun sesleri gitarda çalınabilir', () => {
  for (const [course, { lessons }] of Object.entries(COURSES))
    for (const item of new Set(lessons.flat()))
      for (const [low, high] of Object.values(OCTAVES))
        for (const root of [low, high])
          for (const down of [false, true]) {
            const notes = earNotes(course, item, root, down, EAR_DEFAULTS).flatMap(n => n.midis);
            assert.ok(notes.length && notes.every(m => m >= 40 && m <= 84), `${course} ${item} ${root}: ${notes}`);
          }
});

test('seçenekler çalınışı değiştirir', () => {
  const played = (item, down, options) => JSON.stringify(earNotes('aralik', item, 48, down, { ...EAR_DEFAULTS, ...options }).map(n => n.midis));
  assert.equal(played(7, false, { together: 'ayri' }), '[[48],[55]]');
  assert.equal(played(7, true, { together: 'ayri' }), '[[55],[48]]');
  assert.equal(played(7, false, { together: 'birlikte' }), '[[48,55]]');
});

test('çok yanılınan daha sık sorulur', () => {
  let i = 0;
  const steady = () => (i++ % 1000 + 0.5) / 1000;
  const asked = Array.from({ length: 1000 }, () => pickItem('akor', ['maj', 'min'], { 'akor:maj': [10, 10], 'akor:min': [0, 10] }, steady));
  assert.equal(asked.filter(x => x === 'min').length, 800);
});

test('ipuçları derslerdeki bütün sesleri kapsar', () => {
  for (const course of ['aralik', 'akor', 'gam'])
    for (const item of COURSES[course].lessons.flat()) assert.ok(HINTS[course][item], `${course} ${item}`);
});
