// Tremolo kolu ve bağlı armonik sonrası notalar doğru perdeden mi çalıyor? node --test tests/pitch.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import * as alphaTab from '@coderline/alphatab';

const fixPitch = vm.runInThisContext(`${readFileSync(new URL('../web/pitch.js', import.meta.url), 'utf8')}\nfixPitch`);
const { MidiEventType: Type, MidiFile, MidiFileGenerator, AlphaSynthMidiFileHandler } = alphaTab.midi;

// Her nota başlarken perdesinden kaç yarım ses kaymış? Kanalın ve notanın kayması toplanır.
function starts(tex, fix = true) {
  const settings = new alphaTab.Settings();
  const score = alphaTab.importer.ScoreLoader.loadAlphaTex(tex, settings);
  const midi = new MidiFile();
  new MidiFileGenerator(score, settings, new AlphaSynthMidiFileHandler(midi)).generate();
  if (fix) fixPitch(midi, score, alphaTab);
  const wheel = {}, note = {}, found = [];
  for (const e of midi.events) {
    if (e.type === Type.PitchBend) wheel[e.channel] = (e.value - 8192) / 512;
    if (e.type === Type.PerNotePitchBend) note[`${e.channel}/${e.noteKey}`] = (e.value - 2 ** 31) / 2 ** 27;
    if (e.type === Type.NoteOn) found.push((wheel[e.channel] ?? 0) + (note[`${e.channel}/${e.noteKey}`] ?? 0));
  }
  return { found, midi };
}

test('koldan sonraki tel çekme akordunda başlar', () => {
  const tex = ':4 5.3{tb dive (0 -4)} 7.3{b (0 4)} 5.3 7.3{b (0 4)}';
  assert.ok(starts(tex, false).found.some(x => Math.abs(x) > 1), 'kütüphane düzelmiş, fixPitch kaldırılabilir');
  assert.deepEqual(starts(tex).found, [0, 0, 0, 0]);
});

test('kol başlangıçta bir kez uygulanır', () => {
  assert.equal(starts(':4 5.3{tb predive (-4 -4)} 5.3').found[0], -2);
});

test('bağlı armoniğin geri bırakılışı çalan notaya gider', () => {
  const tex = ':4 4.3{ph 5 b (0 4)} 4.3{t b (4 0)} 4.3';
  const { midi } = starts(tex);
  const [first] = midi.events.filter(e => e.type === Type.NoteOn);
  const off = midi.events.find(e => e.type === Type.NoteOff && e.noteKey === first.noteKey);
  const heard = midi.events.filter(e => e.type === Type.PerNotePitchBend && e.noteKey === first.noteKey && e.tick <= off.tick);
  assert.ok(Math.abs(heard.at(-1).value - 2 ** 31) / 2 ** 27 < 0.25);
  assert.ok(heard.some(e => e.value > 2 ** 31));
});
