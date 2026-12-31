// Müzik teorisi hesapları. Klasik betik: teori.html çift tıklamayla (file://) da açılsın diye modül değil.
const LETTERS = 'CDEFGAB';
const MAJOR_SEMIS = [0, 2, 4, 5, 7, 9, 11];
const SOLFEGE = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const SHARP_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLAT_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// 1. telden (ince Mi) 6. tele (kalın Mi) boş tellerin MIDI numaraları.
const TUNING = [64, 59, 55, 50, 45, 40];

const mod12 = n => ((n % 12) + 12) % 12;
const accidental = text => (text.match(/#/g) || []).length - (text.match(/b/g) || []).length;
const pitchClass = name => mod12(MAJOR_SEMIS[LETTERS.indexOf(name[0])] + accidental(name.slice(1)));

// "1 b3 5" -> derece, derece numarası ve köke uzaklık (yarım ses). Dereceler majör gama göredir.
const parseFormula = formula => formula.split(' ').map(degree => {
  const number = Number(degree.replace(/[#b]/g, ''));
  return { degree, number, semis: MAJOR_SEMIS[(number - 1) % 7] + 12 * Math.floor((number - 1) / 7) + accidental(degree) };
});

// Her derece kendi harfini alır: Fa majörün 4. sesi La diyez değil Si bemoldür.
function spell(root, step) {
  const letter = (LETTERS.indexOf(root[0]) + step.number - 1) % 7;
  const shift = mod12(pitchClass(root) + step.semis - MAJOR_SEMIS[letter] + 6) - 6;
  return LETTERS[letter] + (shift < 0 ? 'b' : '#').repeat(Math.abs(shift));
}

const spellFrom = (root, formula) => parseFormula(formula).map(step => {
  const name = spell(root, step);
  return { ...step, name, pc: pitchClass(name) };
});

// Kökün diyezli ve bemollü yazımından daha az işaret gerektireni seçilir.
function spellSet(pc, formula) {
  const signs = notes => notes.reduce((sum, n) => sum + n.name.length - 1, 0);
  const [sharp, flat] = [SHARP_NAMES[pc], FLAT_NAMES[pc]].map(root => spellFrom(root, formula));
  return signs(flat) < signs(sharp) ? flat : sharp;
}

const SCALES = {
  major: { name: 'Majör', formula: '1 2 3 4 5 6 7' },
  minor: { name: 'Doğal minör', formula: '1 2 b3 4 5 b6 b7' },
  minorPent: { name: 'Minör pentatonik', formula: '1 b3 4 5 b7' },
  majorPent: { name: 'Majör pentatonik', formula: '1 2 3 5 6' },
  blues: { name: 'Blues', formula: '1 b3 4 b5 5 b7' },
  harmonicMinor: { name: 'Armonik minör', formula: '1 2 b3 4 5 b6 7' },
};

// Parlaktan karanlığa.
const MODES = {
  lydian: { name: 'Lidyen', formula: '1 2 3 #4 5 6 7', mark: '#4', near: 'majör', feel: 'havada, parlak' },
  ionian: { name: 'İyonyen (majör)', formula: '1 2 3 4 5 6 7', mark: null, near: 'majör', feel: 'neşeli, oturmuş' },
  mixolydian: { name: 'Miksolidyen', formula: '1 2 3 4 5 6 b7', mark: 'b7', near: 'majör', feel: 'rock ve blues, rahat' },
  dorian: { name: 'Doryen', formula: '1 2 b3 4 5 6 b7', mark: '6', near: 'doğal minör', feel: 'minör ama umutlu' },
  aeolian: { name: 'Eolyen (doğal minör)', formula: '1 2 b3 4 5 b6 b7', mark: null, near: 'doğal minör', feel: 'hüzünlü' },
  phrygian: { name: 'Frigyen', formula: '1 b2 b3 4 5 b6 b7', mark: 'b2', near: 'doğal minör', feel: 'karanlık, İspanyol ve metal' },
  locrian: { name: 'Lokriyen', formula: '1 b2 b3 4 b5 b6 b7', mark: 'b5', near: 'doğal minör', feel: 'huzursuz, yerleşmeyen' },
};

const CHORDS = {
  maj: { name: 'Majör', suffix: '', formula: '1 3 5' },
  min: { name: 'Minör', suffix: 'm', formula: '1 b3 5' },
  dim: { name: 'Eksik (dim)', suffix: '°', formula: '1 b3 b5' },
  aug: { name: 'Artık (aug)', suffix: '+', formula: '1 3 #5' },
  sus2: { name: 'Sus2', suffix: 'sus2', formula: '1 2 5' },
  sus4: { name: 'Sus4', suffix: 'sus4', formula: '1 4 5' },
  dom7: { name: 'Dominant 7', suffix: '7', formula: '1 3 5 b7' },
  maj7: { name: 'Majör 7', suffix: 'maj7', formula: '1 3 5 7' },
  m7: { name: 'Minör 7', suffix: 'm7', formula: '1 b3 5 b7' },
  m7b5: { name: 'Yarı eksik (m7♭5)', suffix: 'm7b5', formula: '1 b3 b5 b7' },
  add9: { name: 'Add9', suffix: 'add9', formula: '1 3 5 9' },
  dom9: { name: 'Dominant 9', suffix: '9', formula: '1 3 5 b7 9' },
  maj9: { name: 'Majör 9', suffix: 'maj9', formula: '1 3 5 7 9' },
  m9: { name: 'Minör 9', suffix: 'm9', formula: '1 b3 5 b7 9' },
};

// Kalın telden inceye perdeler, null = çalınmaz. E ve A biçimleri köke göre kaydırılır.
const X = null;
const E_SHAPES = {
  maj: [0, 2, 2, 1, 0, 0], min: [0, 2, 2, 0, 0, 0], dim: [0, 1, 2, 0, X, X], aug: [0, 3, 2, 1, X, X],
  sus4: [0, 2, 2, 2, 0, 0], dom7: [0, 2, 0, 1, 0, 0], maj7: [0, 2, 1, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0],
  add9: [0, 2, 2, 1, 0, 2], dom9: [0, 2, 0, 1, 0, 2], maj9: [0, 2, 1, 1, 0, 2], m9: [0, 2, 0, 0, 0, 2],
};
const A_SHAPES = {
  maj: [X, 0, 2, 2, 2, 0], min: [X, 0, 2, 2, 1, 0], dim: [X, 0, 1, 2, 1, X], aug: [X, 0, 3, 2, 2, X],
  sus2: [X, 0, 2, 2, 0, 0], sus4: [X, 0, 2, 2, 3, 0], dom7: [X, 0, 2, 0, 2, 0], maj7: [X, 0, 2, 1, 2, 0], m7: [X, 0, 2, 0, 1, 0],
  m7b5: [X, 0, 1, 0, 1, X], add9: [X, 0, 2, 4, 2, 0], dom9: [X, 0, -1, 0, 0, 0], maj9: [X, 0, -1, 1, 0, X], m9: [X, 0, -2, 0, 0, X],
};
const OPEN_SHAPES = {
  'C:maj': [X, 3, 2, 0, 1, 0], 'G:maj': [3, 2, 0, 0, 0, 3], 'D:maj': [X, X, 0, 2, 3, 2],
  'D:min': [X, X, 0, 2, 3, 1], 'C:dom7': [X, 3, 2, 3, 1, 0], 'G:dom7': [3, 2, 0, 0, 0, 1], 'D:dom7': [X, X, 0, 2, 1, 2], 'C:add9': [X, 3, 2, 0, 3, 0],
};

function chordShapes(pc, type) {
  const move = (shape, by) => {
    if (Math.min(...shape) + by < 0) by += 12; // kökün altına inen biçim açık telde basılamaz
    return shape.map(f => (f === null ? null : f + by));
  };
  const shapes = [];
  const open = OPEN_SHAPES[`${SHARP_NAMES[pc]}:${type}`];
  if (open) shapes.push({ name: 'Açık akor', frets: open });
  if (E_SHAPES[type]) shapes.push({ name: 'Kökü 6. telde', frets: move(E_SHAPES[type], mod12(pc - 4)) });
  if (A_SHAPES[type]) shapes.push({ name: 'Kökü 5. telde', frets: move(A_SHAPES[type], mod12(pc - 9)) });
  return shapes;
}
// Beş açık akor biçimi, sapta bu sırayla birbirine eklenir. root: biçimin açık halinin kökü.
const CAGED = {
  C: { root: 0, maj: [X, 3, 2, 0, 1, 0], min: [X, 3, 1, 0, 1, X] },
  A: { root: 9, maj: [X, 0, 2, 2, 2, 0], min: [X, 0, 2, 2, 1, 0] },
  G: { root: 7, maj: [3, 2, 0, 0, 0, 3], min: [3, 1, 0, 0, 3, 3] },
  E: { root: 4, maj: [0, 2, 2, 1, 0, 0], min: [0, 2, 2, 0, 0, 0] },
  D: { root: 2, maj: [X, X, 0, 2, 3, 2], min: [X, X, 0, 2, 3, 1] },
};
const cagedShapes = (pc, type) => Object.entries(CAGED)
  .map(([key, shape]) => ({ key, by: mod12(pc - shape.root), frets: shape[type].map(f => (f === null ? null : f + mod12(pc - shape.root))) }))
  .sort((a, b) => a.by - b.by);

// Yan yana üç telde kapalı üçlüler: kök, 1. ve 2. çevrim. top: en ince telin sırası (0 = 1. tel).
function triadShapes(pc, type, top) {
  const tones = parseFormula(CHORDS[type].formula).map(s => mod12(pc + s.semis));
  return [0, 1, 2].map(inversion => {
    const strings = [top + 2, top + 1, top];
    let last = -1;
    let midis = strings.map((s, i) => {
      const tone = tones[(inversion + i) % 3];
      last = i ? last + 1 + mod12(tone - last - 1) : TUNING[s] + mod12(tone - TUNING[s]);
      return last;
    });
    if (midis.some((m, i) => m < TUNING[strings[i]])) midis = midis.map(m => m + 12);
    const frets = Array(6).fill(null);
    strings.forEach((s, i) => { frets[5 - s] = midis[i] - TUNING[s]; });
    return { inversion, frets };
  });
}
const shapeMidis = frets => frets.flatMap((f, i) => (f === null ? [] : [TUNING[5 - i] + f]));

// Gamın her sesinden birer atlayarak üst üste üç ses.
function diatonicChords(scaleNotes) {
  const numerals = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
  return scaleNotes.map((root, i) => {
    const notes = [0, 2, 4].map(k => scaleNotes[(i + k) % 7]);
    const [third, fifth] = [mod12(notes[1].pc - root.pc), mod12(notes[2].pc - root.pc)];
    const type = third === 4 ? (fifth === 8 ? 'aug' : 'maj') : fifth === 6 ? 'dim' : 'min';
    const numeral = third === 4 ? numerals[i] : numerals[i].toLowerCase();
    return { index: i, root: root.name, pc: root.pc, type, notes, numeral: numeral + (type === 'dim' ? '°' : '') };
  });
}

// Aynı aile, size notayla: 4 yedili, 5 dokuzlu. Alışılmış türü olmayan dokuzlu (iii ve vii) yedili kalır.
function stackedChords(scaleNotes, size) {
  return diatonicChords(scaleNotes).map(chord => {
    for (let count = size; ; count--) {
      const tones = Array.from({ length: count }, (_, k) => mod12(scaleNotes[(chord.index + 2 * k) % 7].pc - chord.pc));
      const found = Object.entries(CHORDS).find(([, { formula }]) => String(parseFormula(formula).map(s => mod12(s.semis))) === String(tones));
      if (found) return { ...chord, type: found[0], notes: spellFrom(chord.root, found[1].formula) };
    }
  });
}

const INTERVALS = ['Aynı ses', 'Küçük ikili', 'Büyük ikili', 'Küçük üçlü', 'Büyük üçlü', 'Tam dörtlü', 'Triton',
  'Tam beşli', 'Küçük altılı', 'Büyük altılı', 'Küçük yedili', 'Büyük yedili', 'Oktav'];

const pretty = text => text.replace(/#/g, '♯').replace(/b/g, '♭');
const showNote = (name, solfege) => (solfege ? SOLFEGE[name[0]] : name[0]) + pretty(name.slice(1));
const frequency = midi => 440 * 2 ** ((midi - 69) / 12);
