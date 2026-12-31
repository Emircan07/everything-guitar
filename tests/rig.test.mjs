// Yazılım amfisinin sesi: node --test tests/rig.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');
const run = (code, globals = {}) => vm.runInNewContext(code, globals);
const spec = JSON.parse(read('rig.json'));
const { Rig, AMPS, CABS, DRIVES, ECHOES, ROOMS } = run(`${read('rig-dsp.js')}\n({ Rig, AMPS, CABS, DRIVES, ECHOES, ROOMS })`);
const { fitRig, presetRig, PRESETS, withSource, wired, placed, PAINT, tangled, untangled, ORDER_RULES } = run(`${read('theory.js')}\n${read('board.js')}\n${read('amp.js')}\n({ fitRig, presetRig, PRESETS, withSource, wired, placed, PAINT, tangled, untangled, ORDER_RULES })`);
const plain = value => JSON.parse(JSON.stringify(value));
const RATE = 48000;

// Kayıtlı gerçek gitar notaları, canlı girişin beklenen seviyesinde.
const file = readFileSync(new URL('../web/samples/elektro.wav', import.meta.url));
const pcm = new Int16Array(file.buffer.slice(file.byteOffset + 44));
const guitar = Float32Array.from({ length: RATE * 3 }, (_, i) => 0.5 * pcm[Math.floor((i / RATE + (i > RATE ? 2.4 : 0)) * 32000)] / 32768);
const play = (rig, input) => {
  const machine = new Rig(RATE).set(rig);
  const [left, right] = [new Float32Array(input.length), new Float32Array(input.length)];
  for (let i = 0; i < input.length; i += 128) machine.run(input.subarray(i, i + 128), left.subarray(i, i + 128), right.subarray(i, i + 128));
  return left;
};
const db = sound => 10 * Math.log10(sound.reduce((sum, v) => sum + v * v, 0) / sound.length + 1e-14);
const sine = (hertz, size) => Float32Array.from({ length: RATE }, (_, i) => size * Math.sin(2 * Math.PI * hertz * i / RATE));
const strength = (sound, hertz) => { // son yarım saniyede o frekansın gücü
  let [a, b] = [0, 0];
  for (let i = RATE / 2; i < RATE; i++) { a += sound[i] * Math.cos(2 * Math.PI * hertz * i / RATE); b += sound[i] * Math.sin(2 * Math.PI * hertz * i / RATE); }
  return 20 * Math.log10(4 * Math.hypot(a, b) / RATE + 1e-9);
};
const amp = (change = {}) => fitRig(spec, { cab: { on: true }, ...change });

test('rig.json ile ses motorunun modelleri aynı', () => {
  assert.deepEqual(Object.keys(spec.amp.models), Object.keys(AMPS));
  assert.deepEqual(Object.keys(spec.cab.models).sort(), Object.keys(CABS).sort());
  for (const slot of ['boost', 'drive']) assert.deepEqual(Object.keys(spec[slot].models).sort(), Object.keys(DRIVES).sort());
  assert.deepEqual(Object.keys(spec.delay.models).sort(), Object.keys(ECHOES).sort());
  assert.deepEqual(Object.keys(spec.reverb.models).sort(), Object.keys(ROOMS).sort());
  for (const [id, { models }] of Object.entries(spec)) assert.ok(PAINT[id] || Object.keys(models).every(m => PAINT[m]), id);
});

test('düğme ve model adlarının İngilizcesi var', () => {
  const EN = run(`${read('en.js')}\nEN`);
  const names = Object.values(spec).flatMap(s => [s.name, ...Object.values(s.models ?? {}), ...Object.values(s.knobs).map(([name]) => name)]);
  assert.deepEqual(names.filter(n => /[çğışöüÇĞİŞÖÜ]/.test(n) && !Object.hasOwn(EN, n)), []);
});

test('hazır tonlar birbirine yakın yükseklikte, taşmadan çalar', () => {
  for (const [name, preset] of PRESETS) {
    const sound = play(presetRig(spec, preset), guitar);
    assert.ok(sound.every(v => Math.abs(v) < 1), name);
    assert.ok(db(sound) > -25 && db(sound) < -13, `${name}: ${db(sound).toFixed(1)} dB`);
  }
});

test('gain açılınca kirlenir, metal modeli temizden çok daha kirlidir', () => {
  const dirt = (model, gain) => { const s = play(amp({ amp: { model, gain } }), sine(220, 0.15)); return strength(s, 660) - strength(s, 220); };
  assert.ok(dirt('clean', 3) < -30);
  assert.ok(dirt('crunch', 5) > dirt('clean', 5) + 15);
  assert.ok(dirt('edge', 8) > dirt('edge', 2) + 6);
});

test('ton düğmeleri kendi bölgesini değiştirir', () => {
  const at = (hertz, knobs) => strength(play(amp({ amp: { model: 'clean', gain: 1, ...knobs } }), sine(hertz, 0.05)), hertz);
  assert.ok(at(100, { bass: 9 }) > at(100, { bass: 1 }) + 6);
  assert.ok(at(500, { mid: 9 }) > at(500, { mid: 1 }) + 6);
  assert.ok(at(4000, { treble: 9 }) > at(4000, { treble: 1 }) + 6);
  assert.ok(at(9000, {}) < at(2500, {}) - 15, 'kabin tizi kesmeli');
});

test('gürültü kapısı hışırtıyı susturur, notayı bırakır', () => {
  let seed = 1;
  const hiss = Float32Array.from({ length: RATE }, () => 0.0012 * ((seed = seed * 16807 % 2147483647) / 1073741824 - 1));
  const modern = on => amp({ gate: { on, level: 5 }, amp: { model: 'modern', gain: 7 } });
  assert.ok(db(play(modern(true), hiss).subarray(RATE / 2)) < db(play(modern(false), hiss).subarray(RATE / 2)) - 30);
  assert.ok(Math.abs(db(play(modern(true), guitar)) - db(play(modern(false), guitar))) < 1.5);
});

test('yankı söner, en uç ayarda bile büyümez', () => {
  const all = fitRig(spec, Object.fromEntries(Object.entries(spec).map(([id, s]) => [id, { on: true, ...Object.fromEntries(Object.keys(s.knobs).map(k => [k, 10])) }])));
  const long = new Float32Array(RATE * 12);
  long.set(guitar);
  // Ekolayzer +12 dB'de son sınıra dayanıp sönmeyi gizler, o yüzden düz bırakılır.
  const sound = play({ ...all, gate: { on: false, level: 0 }, amp: { ...all.amp, volume: 5 }, eq: fitRig(spec).eq }, long);
  assert.ok(sound.every(v => Math.abs(v) < 1)); // NaN da burada yakalanır
  assert.ok(db(sound.subarray(RATE * 11)) < db(sound.subarray(RATE * 3, RATE * 4)) - 6);
});

test('bozuk ayar düzeltilir', () => {
  const rig = fitRig(spec, { amp: { model: 'yok', gain: 99, bass: 'x' }, drive: null });
  assert.equal(rig.amp.model, 'clean');
  assert.deepEqual([rig.amp.gain, rig.amp.bass, rig.amp.on, rig.drive.on], [10, 5, true, false]);
});

test('bütün modeller yakın yükseklikte ve taşmadan çalar', () => {
  for (const model of Object.keys(AMPS)) assert.ok(Math.abs(db(play(amp({ amp: { model } }), guitar)) + 18) < 3, model);
  const loud = change => db(play({ ...fitRig(spec, change), order: Object.keys(change) }, guitar));
  const bare = db(play({ ...fitRig(spec), order: [] }, guitar));
  for (const model of Object.keys(DRIVES)) assert.ok(Math.abs(loud({ drive: { on: true, model, gain: model === 'boost' ? 3 : 5 } }) - bare) < 3, model);
  for (const model of Object.keys(spec.mod.models)) assert.ok(Math.abs(loud({ mod: { on: true, model } }) - bare) < 4, model);
});

test('kablo sırası sesi değiştirir, sıra çalarken değişince ses patlamaz', () => {
  const rig = fitRig(spec, { drive: { on: true, model: 'rat' }, cab: { on: true }, mod: { on: true, model: 'phaser', depth: 8 } });
  const early = { ...rig, order: ['mod', 'drive', 'amp', 'cab'] };
  const [a, b] = [play(rig, guitar), play(early, guitar)];
  assert.ok(db(a.map((v, i) => v - b[i])) > db(a) - 12);
  const machine = new Rig(RATE).set(rig);
  const [left, right] = [new Float32Array(128), new Float32Array(128)];
  let [last, jump] = [0, 0];
  const tone = sine(110, 0.05);
  for (let i = 0; i + 128 <= tone.length; i += 128) {
    if (i === 128 * 150) machine.set(early);
    machine.run(tone.subarray(i, i + 128), left, right);
    for (const v of left) { if (i > 12800) jump = Math.max(jump, Math.abs(v - last)); last = v; }
  }
  assert.ok(jump < 0.3, `sıçrama ${jump}`);
});

test('kendi amfinle: amfi ve kabin çıkar, yalnızca efekt modunda asıl ses gelmez', () => {
  const rig = fitRig(spec, { cab: { on: true }, delay: { on: true, time: 4, repeats: 0, mix: 5 } });
  const wet = withSource(rig, 'wet');
  assert.deepEqual([plain(wet.order), wet.wet], [['delay'], true]);
  assert.deepEqual(plain(withSource(wet, 'panel').order), ['amp', 'cab', 'delay']);
  assert.equal(fitRig(spec, { ...rig, wet: true }).wet, false); // buradaki amfi varken anlamsız
  const click = new Float32Array(RATE);
  click.set(guitar.subarray(0, RATE / 10));
  const sound = play(wet, click);
  assert.ok(db(sound.subarray(0, RATE / 4)) < -90, 'asıl ses sızmamalı');
  assert.ok(db(sound.subarray(RATE * 0.43, RATE * 0.55)) > -50, 'yankı duyulmalı');
  assert.ok(db(play(withSource(rig, 'usb'), click).subarray(0, RATE / 10)) > -40);
});

test('kablo çekmek sırayı değiştirir', () => {
  const order = ['gate', 'drive', 'amp', 'delay'];
  assert.deepEqual(plain(wired(order, 'in', 'delay')), ['delay', 'gate', 'drive', 'amp']);
  assert.deepEqual(plain(wired(order, 'amp', 'gate')), ['drive', 'amp', 'gate', 'delay']);
  assert.deepEqual(plain(wired(order, 'gate', 'wah')), ['gate', 'wah', 'drive', 'amp', 'delay']); // raftaki pedal
  assert.deepEqual(plain(wired(order, 'gate', 'out')), ['drive', 'amp', 'delay', 'gate']);
  assert.equal(wired(order, 'gate', 'gate'), order);
  assert.equal(wired(order, 'in', 'out'), order);
  assert.deepEqual(plain(placed(order, 'mod')), ['gate', 'drive', 'amp', 'mod', 'delay']);
});

test('ters duran pedal söylenir, düzeltme yalnızca onu taşır', () => {
  const on = (order, more = {}) => fitRig(spec, { ...Object.fromEntries(order.map(id => [id, { on: true }])), ...more, order });
  const wrong = rig => plain(tangled(rig).map(rule => rule.id));
  for (const [name, preset] of PRESETS) assert.deepEqual(wrong(presetRig(spec, preset)), [], name);
  assert.deepEqual(wrong(on(['drive', 'wah', 'amp', 'cab'])), ['wah']);
  assert.deepEqual(wrong(on(['delay', 'amp', 'cab'])), []); // temiz amfinin önünde yankı bozulmaz
  assert.deepEqual(wrong(on(['delay', 'amp', 'cab'], { amp: { model: 'lead' } })), ['delay']);
  assert.deepEqual(wrong(on(['mod', 'drive', 'amp'], { mod: { on: true, model: 'phaser' } })), []);
  assert.deepEqual(wrong({ ...on(['delay', 'drive', 'amp']), drive: { on: false } }), []);
  assert.deepEqual(wrong({ ...on(['delay', 'drive']), wet: true }), []);
  const messy = on(['reverb', 'delay', 'mod', 'cab', 'amp', 'drive', 'comp', 'wah', 'gate'], { mod: { on: true, model: 'phaser' } });
  const order = plain(untangled(messy));
  assert.deepEqual(wrong({ ...messy, order }), []);
  assert.deepEqual([...order].sort(), [...messy.order].sort());
  assert.ok(order.indexOf('mod') < order.indexOf('amp'), 'phaser önde kalır');
  // Dinletilen örneklerde yanlış sıra gerçekten başka duyulur.
  for (const rule of ORDER_RULES.filter(one => one.try)) {
    const right = fitRig(spec, { gate: { on: true }, amp: { model: 'clean' }, cab: { on: true }, [rule.id]: { on: true }, ...rule.try });
    const rest = right.order.filter(id => id !== rule.id);
    const bad = { ...right, order: rule.late ? [...rest, rule.id] : [rule.id, ...rest] };
    assert.ok(wrong(bad).includes(rule.id) && !wrong(right).length, rule.id);
    const sound = rule.id === 'gate' ? guitar.map((v, i) => (i < RATE / 4 ? v : 0)) : guitar; // kapı susunca kapanır
    const [a, b] = [play(right, sound), play(bad, sound)];
    assert.ok(db(a.map((v, i) => v - b[i])) > db(a) - 14, rule.id);
  }
});

test('eski kayıtlı tonda sıra yoksa açık pedallar takılı sayılır', () => {
  assert.deepEqual(plain(fitRig(spec, { drive: { on: true }, reverb: { on: true }, cab: { on: true } }).order), ['drive', 'amp', 'cab', 'reverb']);
  assert.deepEqual(plain(fitRig(spec, { order: ['reverb', 'yok', 'reverb', 'amp'] }).order), ['reverb', 'amp']);
});
