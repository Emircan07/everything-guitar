// Yazılım amfisinin sesi: node --test tests/rig.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL(`../web/${name}`, import.meta.url), 'utf8');
const run = (code, globals = {}) => vm.runInNewContext(code, globals);
const spec = JSON.parse(read('rig.json'));
const { Rig, AMPS, CABS, DRIVES } = run(`${read('rig-dsp.js')}\n({ Rig, AMPS, CABS, DRIVES })`);
const { fitRig, presetRig, PRESETS } = run(`${read('theory.js')}\n${read('amp.js')}\n({ fitRig, presetRig, PRESETS })`);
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
  assert.deepEqual(Object.keys(spec.drive.models), Object.keys(DRIVES));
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
  const sound = play({ ...all, gate: { on: false, level: 0 }, amp: { ...all.amp, volume: 5 } }, long);
  assert.ok(sound.every(v => Math.abs(v) < 1)); // NaN da burada yakalanır
  assert.ok(db(sound.subarray(RATE * 11)) < db(sound.subarray(RATE * 3, RATE * 4)) - 6);
});

test('bozuk ayar düzeltilir', () => {
  const rig = fitRig(spec, { amp: { model: 'yok', gain: 99, bass: 'x' }, drive: null });
  assert.equal(rig.amp.model, 'clean');
  assert.deepEqual([rig.amp.gain, rig.amp.bass, rig.amp.on, rig.drive.on], [10, 5, true, false]);
});
