// node --test tests/theory.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../web/theory.js', import.meta.url), 'utf8');
const t = vm.runInNewContext(`${source}
({ spellSet, spellFrom, SCALES, MODES, CHORDS, chordShapes, shapeMidis, diatonicChords, stackedChords, pitchClass, showNote, mod12, cagedShapes, triadShapes, TUNING })`);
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

test('tondaki akorların yedilisi ve dokuzlusu', () => {
  const family = size => [...t.stackedChords(t.spellSet(0, t.SCALES.major.formula), size)].map(c => c.root + t.CHORDS[c.type].suffix).join(' ');
  assert.equal(family(3), 'C Dm Em F G Am B°');
  assert.equal(family(4), 'Cmaj7 Dm7 Em7 Fmaj7 G7 Am7 Bm7b5');
  assert.equal(family(5), 'Cmaj9 Dm9 Em7 Fmaj9 G9 Am9 Bm7b5');
  assert.equal([...t.stackedChords(t.spellSet(7, t.SCALES.major.formula), 5)][4].notes.map(n => n.name).join(' '), 'D F# A C E');
});

test('nota adları iki yazımla gösterilir', () => {
  assert.equal(t.showNote('Bb', false), 'B♭');
  assert.equal(t.showNote('F#', true), 'Fa♯');
});

test('CAGED biçimleri ve üçlüler yalnızca akorun seslerinden oluşur ve sapa sığar', () => {
  for (const type of ['maj', 'min']) {
    for (let pc = 0; pc < 12; pc++) {
      const tones = [...t.spellSet(pc, t.CHORDS[type].formula)].map(n => n.pc);
      const shapes = [...t.cagedShapes(pc, type)];
      // Sıra hangi biçimle başlarsa başlasın C, A, G, E, D döngüsüdür.
      assert.ok('CAGEDCAGED'.includes(shapes.map(s => s.key).join('')), `${pc} ${type}`);
      const triads = [0, 1, 2, 3].flatMap(top => [...t.triadShapes(pc, type, top)]);
      for (const { key, inversion, frets } of [...shapes, ...triads]) {
        const name = `${pc} ${type} ${key ?? inversion}`;
        const played = [...t.shapeMidis(frets)];
        const pressed = [...frets].filter(f => f !== null);
        assert.deepEqual([...new Set(played.map(t.mod12))].sort(), [...tones].sort(), name);
        assert.ok(Math.min(...pressed) >= 0 && Math.max(...pressed) <= 15, `${name}: ${pressed}`);
        assert.ok(Math.max(...pressed) - Math.min(...pressed) <= 4, name);
        assert.equal(t.mod12(played[0]), tones[inversion ?? 0], name);
        assert.deepEqual(played, [...played].sort((a, b) => a - b), name);
      }
    }
  }
});

test('günlük tekrar: bilinen seyrekleşir, takılınan ertesi gün gelir', () => {
  const p = vm.runInNewContext(`${readFileSync(new URL('../web/practice.js', import.meta.url), 'utf8')}
({ reschedule, dueLessons, nextLevel, pickWeak })`);
  let entry = p.reschedule(undefined, false, 100);
  assert.equal(entry.due, 101);
  const waits = [1, 2, 3, 4, 5, 6].map(() => { const day = entry.due; entry = p.reschedule(entry, true, day); return entry.due - day; });
  assert.deepEqual(waits, [3, 7, 14, 30, 60, 60]);
  assert.equal(p.reschedule(entry, false, 500).due, 501);
  // Yeni sistemden önce tamamlanan ders hemen, yarım kalan ders hiç sorulmaz.
  const state = { done: { a: 9, b: 5, c: 4, d: 5 }, review: { b: { box: 0, due: 99 }, d: { box: 1, due: 102 } } };
  assert.deepEqual([...p.dueLessons(['a', 'b', 'c', 'd'], state, 100)], ['a', 'b']);
  assert.equal(p.nextLevel(undefined, true, 1), 1);
  assert.equal(p.nextLevel(3, true, 10), 3); // yavaş yanıt en üst düzeye çıkarmaz
  assert.equal(p.nextLevel(5, true, 10), 5);
  assert.equal(p.nextLevel(1, false, 1), 0);
  assert.equal(p.pickWeak(['x', 'y'], { x: 5, y: 0 }, () => 0.5), 'y');
});
