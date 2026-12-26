// node --test tests/theory.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../web/theory.js', import.meta.url), 'utf8');
const t = vm.runInNewContext(`${source}
({ spellSet, spellFrom, SCALES, MODES, CHORDS, chordShapes, shapeMidis, diatonicChords, pitchClass, showNote, mod12 })`);
const names = notes => [...notes].map(n => n.name).join(' ');
const scale = (root, key) => names(t.spellSet(t.pitchClass(root), t.SCALES[key].formula));

test('gamlar doğru harflerle yazılır', () => {
  assert.equal(scale('C', 'major'), 'C D E F G A B');
  assert.equal(scale('F', 'major'), 'F G A Bb C D E');
  assert.equal(scale('D', 'major'), 'D E F# G A B C#');
  assert.equal(scale('C#', 'major'), 'Db Eb F Gb Ab Bb C');
  assert.equal(scale('F#', 'major'), 'F# G# A# B C# D# E#');
  assert.equal(scale('A', 'minor'), 'A B C D E F G');
  assert.equal(scale('C', 'minor'), 'C D Eb F G Ab Bb');
  assert.equal(scale('A', 'minorPent'), 'A C D E G');
  assert.equal(scale('E', 'blues'), 'E G A Bb B D');
  assert.equal(scale('A', 'harmonicMinor'), 'A B C D E F G#');
});

test('hiçbir tonda çift diyez ya da çift bemol çıkmaz (majör ve doğal minör)', () => {
  for (const key of ['major', 'minor'])
    for (let pc = 0; pc < 12; pc++)
      for (const note of t.spellSet(pc, t.SCALES[key].formula)) assert.ok(note.name.length <= 2, note.name);
});

test('modlar aynı yedi sesin farklı başlangıçlarıdır', () => {
  const starts = { ionian: 'C', dorian: 'D', phrygian: 'E', lydian: 'F', mixolydian: 'G', aeolian: 'A', locrian: 'B' };
  for (const [mode, root] of Object.entries(starts))
    assert.equal(names(t.spellFrom(root, t.MODES[mode].formula)).split(' ').sort().join(''), 'ABCDEFG', mode);
});

test('ton içindeki akorlar', () => {
  const chords = (root, key) => [...t.diatonicChords(t.spellSet(t.pitchClass(root), t.SCALES[key].formula))]
    .map(c => `${c.numeral}:${c.root}${t.CHORDS[c.type].suffix}`).join(' ');
  assert.equal(chords('C', 'major'), 'I:C ii:Dm iii:Em IV:F V:G vi:Am vii°:B°');
  assert.equal(chords('A', 'minor'), 'i:Am ii°:B° III:C iv:Dm v:Em VI:F VII:G');
});

test('her akor şeması yalnızca akorun seslerini içerir, kök en kalın sestir', () => {
  for (const type of Object.keys(t.CHORDS)) {
    for (let pc = 0; pc < 12; pc++) {
      const tones = [...t.spellSet(pc, t.CHORDS[type].formula)];
      const shapes = [...t.chordShapes(pc, type)];
      assert.ok(shapes.length, type);
      for (const { name, frets } of shapes) {
        const played = [...t.shapeMidis(frets)].map(t.mod12);
        assert.equal(played[0], pc, `${type} ${name}`);
        for (const p of played) assert.ok(tones.some(n => n.pc === p), `${pc} ${type} ${name}`);
        // Yalnızca 5. ses atlanabilir (açık C7'de olduğu gibi).
        for (const n of tones) assert.ok(n.degree === '5' || played.includes(n.pc), `${pc} ${type} ${name} ${n.degree}`);
      }
    }
  }
});

test('nota adları iki yazımla gösterilir', () => {
  assert.equal(t.showNote('Bb', false), 'B♭');
  assert.equal(t.showNote('F#', true), 'Fa♯');
});
