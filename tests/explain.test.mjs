// node --test tests/explain.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = ['dil.js', 'explain.js'].map(name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8')).join('\n');
const { spans, explain, placeName } = vm.runInNewContext(`const noteName = midi => 'n' + midi;
${source}
({ spans, explain, placeName })`, { localStorage: { getItem: () => 'tr' } });
const note = (bar, status, extra = {}) => ({
  status, time: bar, played_midi: null, ...extra,
  expected: { bar, midi: 40, string: 6, fret: 0, ...extra.expected },
});
const read = (results, more = {}) => JSON.parse(JSON.stringify(explain({ results, shift: 0, timing: null, ...more })));

test('ölçüler aralık olarak yazılır', () => {
  assert.equal(spans([9, 5, 4, 6, 5]), '4-6, 9');
  assert.equal(spans([]), '');
});

test('sessiz ölçüler birleşir, doğru ölçü yazılmaz', () => {
  const found = read([note(1, 'correct'), note(2, 'missing'), note(2, 'missing'), note(3, 'missing'), note(4, 'correct')]);
  assert.equal(found.length, 1);
  assert.deepEqual([found[0].from, found[0].to, found[0].notes], [2, 3, [1, 2, 3]]);
  assert.match(found[0].lines[0], /ses duyulmuyor/);
});

test('eksik ve yanlış nota yeriyle anlatılır', () => {
  const found = read([note(1, 'correct'), note(1, 'missing'), note(2, 'missing'), note(2, 'wrong', { played_midi: 42 }), note(2, 'correct')]);
  const missing = found.find(f => f.kind === 'missing');
  assert.deepEqual([missing.from, missing.to, missing.hot], [1, 2, [1, 2]]);
  assert.match(missing.lines[0], /2 nota duyulmuyor: 6\. tel boş \(2 kez\)/);
  assert.match(found.find(f => f.kind === 'wrong').lines[0], /2 perde ileri/);
});

test('palm mute ve tempo ayrı ayrı söylenir', () => {
  const results = [1, 1, 2, 2, 3, 4].map(bar => note(bar, 'correct'));
  const found = read(results, {
    not_muted: [0, 1, 2],
    drift: [{ first: 3, last: 3, change_ms: 300 }, { first: 4, last: 4, change_ms: -400 }],
    timing: { notes: [], tempo: [], pauses: [{ bar: 3, time: 2, extra_ms: 500 }, { bar: 2, time: 1, extra_ms: 400 }] },
  });
  const by = kind => found.filter(f => f.kind === kind);
  assert.deepEqual([by('palm')[0].from, by('palm')[0].to, by('palm')[0].hot], [1, 2, [0, 1, 2]]);
  assert.match(by('slow')[0].lines[0], /0,3 saniye gerisine/);
  assert.match(by('fast')[0].lines[0], /0,4 saniye önüne/);
  assert.deepEqual(by('pause').map(p => p.from), [2]); // 3. ölçüdeki duraksama zaten tempo düşüşü olarak yazıldı
});

test('ölçümden önceki kayıtlar da okunur', () => {
  const found = read([note(1, 'correct')], { lags: [{ bar: 1, lag_ms: 210 }] });
  assert.equal(found[0].title, 'Tempodan düşüyorsun');
});

test('yer, bölüm adıyla yazılır', () => {
  const record = { sections: [{ bar: 1, name: 'Intro - 0:00' }, { bar: 20, name: 'Main Riff - 0:21' }] };
  assert.equal(placeName(record, 21, 23), 'Main Riff, ölçü 21-23');
  assert.equal(placeName({}, 4, 4), 'ölçü 4');
});
