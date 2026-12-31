// Etkileşimli araçlar, alıştırmalar ve sayfa akışı. Anlatım metinleri texts.js'te. En son yüklenir.

const GOAL = 5; // Dersin tamamlanması için gereken doğru sayısı
const pick = list => list[Math.floor(Math.random() * list.length)];
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const shuffle = list => list.map(v => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(p => p[1]);
const scaleOf = (pc, key) => spellSet(pc, SCALES[key].formula);
const chordOf = (pc, type) => spellSet(pc, CHORDS[type].formula);
const rootOptions = key => range(0, 11).map(pc => [pc, show(scaleOf(pc, key)[0].name)]);
const names = notes => notes.map(n => show(n.name)).join(', ');
const LABELS = { key: 'label', label: 'Noktalarda', options: [['note', 'Nota adı'], ['degree', 'Derece']] };
const COMMON_KEYS = [0, 2, 4, 5, 7, 9, 10]; // C D E F G A Bb

// Çoktan seçmeli soru; çeldiriciler havuzdan gelir.
const choice = (q, answer, pool, why, sound) => ({
  q: t(q), answer: t(answer), why: t(why), sound,
  options: shuffle([answer, ...shuffle([...new Set(pool)].filter(o => o !== answer)).slice(0, 3)]).map(o => t(o)),
});

// Kökü kalın telde olan, tek oktavlık çıkış.
const climb = notes => {
  const base = 40 + mod12(notes[0].pc - 4);
  return [...notes.map(n => base + n.semis), base + 12];
};
const boxSpan = (pc, size) => {
  const first = mod12(pc - 4);
  return [first, first + (size <= 6 ? 3 : 4)];
};

const RHYTHMS = [
  [1, 'Birlik', '4 vuruş'], [2, 'İkilik', '2 vuruş'], [4, 'Dörtlük', '1 vuruş'],
  [8, 'Sekizlik', '½ vuruş'], [12, 'Sekizlik üçleme', '⅓ vuruş'], [16, 'Onaltılık', '¼ vuruş'],
];
const COUNTS = { 1: ['1'], 2: ['1', '3'], 4: ['1', '2', '3', '4'] };
const countLabel = (n, i) => {
  if (n <= 4) return COUNTS[n][i];
  const per = n / 4;
  return i % per === 0 ? String(i / per + 1) : { 8: [t('ve')], 12: ['·', '·'], 16: ['e', t('ve'), 'a'] }[n][i % per - 1];
};
const rhythmSteps = n => {
  const grid = Math.max(n, 4);
  return range(0, grid - 1).map(i => ({
    beats: 4 / grid,
    click: i % (grid / 4) === 0 ? (i === 0 ? 1 : 2) : 0,
    notes: i % (grid / n) === 0 ? [52] : null,
  }));
};

const ROLES = [['Ev', 'd1'], ['Yolculuk', 'd3'], ['Ev', 'd1'], ['Yolculuk', 'd3'], ['Gerilim', 'd7'], ['Ev', 'd1'], ['Gerilim', 'd7']];
const PROGRESSIONS = {
  major: ['1 5 6 4', '1 4 5 1', '2 5 1 1', '6 4 1 5'],
  minor: ['1 6 3 7', '1 4 5 1', '1 7 6 7'],
};
// Solo dersindeki altyapılar: köke göre derece ve akor türü, her biri bir ölçü.
const BACKINGS = {
  pop: { name: 'i  VI  III  VII', scale: 'minorPent', chords: [['1', 'min'], ['b6', 'maj'], ['b3', 'maj'], ['b7', 'maj']] },
  minor: { name: 'i  iv  v  i', scale: 'minorPent', chords: [['1', 'min'], ['4', 'min'], ['5', 'min'], ['1', 'min']] },
  blues: { name: '12 ölçü blues', scale: 'blues', chords: [1, 1, 1, 1, 4, 4, 1, 1, 5, 4, 1, 5].map(d => [String(d), 'dom7']) },
};

const INVERSIONS = ['Kök durumu', '1. çevrim', '2. çevrim'];
const rootStrings = (frets, pc) => frets.flatMap((f, i) => (f !== null && mod12(TUNING[5 - i] + f) === pc ? [t`${6 - i}. tel`] : [])).join(', ');

const ARPEGGIOS = ['maj', 'min', 'maj7', 'dom7', 'm7', 'm7b5'];
const SWAP_KEYS = [0, 2, 4, 5, 7, 9]; // ödünç akorlarda çift bemol çıkmayan tonlar
// Aynı yürüyüşün sade ve değişmiş hali: [derece, akor türü, yazılışı].
const SWAPS = {
  iv: { name: 'IV yerine iv', rows: [[['1', 'maj', 'I'], ['4', 'maj', 'IV'], ['4', 'maj', 'IV'], ['1', 'maj', 'I']], [['1', 'maj', 'I'], ['4', 'maj', 'IV'], ['4', 'min', 'iv'], ['1', 'maj', 'I']]],
    why: 'Paralel minörden ödünç. IV akorunun 3. sesi yarım ses iner, sonra bir yarım ses daha inip eve varır.' },
  b7: { name: 'V yerine ♭VII', rows: [[['1', 'maj', 'I'], ['4', 'maj', 'IV'], ['5', 'maj', 'V'], ['1', 'maj', 'I']], [['1', 'maj', 'I'], ['4', 'maj', 'IV'], ['b7', 'maj', '♭VII'], ['1', 'maj', 'I']]],
    why: 'Paralel minörden ödünç. V kadar itmez, eve yandan ve rahat gelir. Rockta çok duyulur.' },
  b6: { name: '♭VI – ♭VII – I', rows: [[['1', 'maj', 'I'], ['4', 'maj', 'IV'], ['5', 'maj', 'V'], ['1', 'maj', 'I']], [['1', 'maj', 'I'], ['b6', 'maj', '♭VI'], ['b7', 'maj', '♭VII'], ['1', 'maj', 'I']]],
    why: 'İki ödünç akor art arda. Kökler birer tam ses çıkarak eve varır.' },
  triton: { name: 'Triton değişimi', rows: [[['2', 'm7', 'ii7'], ['5', 'dom7', 'V7'], ['1', 'maj7', 'Imaj7'], ['1', 'maj7', 'Imaj7']], [['2', 'm7', 'ii7'], ['b2', 'dom7', '♭II7'], ['1', 'maj7', 'Imaj7'], ['1', 'maj7', 'Imaj7']]],
    why: 'V7 ile ♭II7 aynı tritonu taşır. Bas ii akorundan eve yarım yarım iner.' },
};

const LESSONS = [
  {
    id: 'ses', title: 'Ses ve 12 nota',
    lead: 'Müzikte yalnızca 12 farklı nota vardır. Gitarda her perde, bu 12 notalık zincirde bir adımdır.',
    mount(host) {
      const state = { fret: 0 };
      const all = new Map(range(0, 11).map(pc => [pc, { cls: SHARP_NAMES[pc].length > 1 ? 'off' : 'dx', text: show(SHARP_NAMES[pc]) }]));
      const bar = controls(host, state, [{ key: 'fret', label: '5. telde perde', min: 0, max: 12 }], () => { draw(); pluck(45 + state.fret); });
      bar.append(playButton('Teli çal', onEnd => play([{ beats: 2, notes: [45 + state.fret] }], { onEnd })));
      const { draw } = canvas(host, () => {
        const pc = mod12(45 + state.fret);
        const marked = new Map(all).set(pc, { cls: 'd1', text: show(SHARP_NAMES[pc]) });
        const naturals = new Map([...marked].filter(([, n]) => n.cls !== 'off'));
        return figure(stringLength(state.fret),
          t`<strong>${show(SHARP_NAMES[pc])}</strong>, saniyede ${Math.round(frequency(45 + state.fret))} titreşim. Titreşen kısım kısaldıkça ses incelir. 12. perdede tel tam yarıya iner, titreşim iki katına çıkar: aynı nota, bir oktav yukarıda.`)
          + `<div class="pair">${figure(noteClock(marked, { center: '12 nota' }))}${figure(piano(naturals), 'Beyaz tuşlar yalın harfler, siyah tuşlar diyez ve bemoller. Tuşlara ve notalara basıp dinle.')}</div>`;
      });
    },
    quiz() {
      if (Math.random() < 0.3) {
        const [a, b] = pick([['E', 'F'], ['B', 'C'], ['C', 'D'], ['G', 'A'], ['A', 'B'], ['D', 'E']]);
        const gap = mod12(pitchClass(b) - pitchClass(a));
        return choice(t`${show(a)} ile hemen üstündeki ${show(b)} arasında kaç perde var?`, String(gap), ['1', '2', '3', '4'],
          gap === 1 ? 'Arada ara nota yok: yarım ses.' : 'Arada bir ara nota var: tam ses.');
      }
      const pc = pick([0, 2, 4, 5, 7, 9, 11]);
      const step = pick([1, 2, 3]);
      return choice(t`${show(SHARP_NAMES[pc])} notasından ${step} perde yukarı çıkarsan hangi nota gelir?`, show(SHARP_NAMES[mod12(pc + step)]),
        SHARP_NAMES.map(show), t`Zincir: ${range(0, step).map(i => show(SHARP_NAMES[mod12(pc + i)])).join(' → ')}`);
    },
  },
  {
    id: 'klavye', title: 'Gitar klavyesi',
    lead: 'Klavyedeki her nokta bir notadır ve aynı nota birçok yerde bulunur. Bir notayı seç, haritadaki yerlerini gör.',
    mount(host) {
      const state = { note: 9 };
      controls(host, state, [{ key: 'note', label: 'Göster', options: [[-1, 'Yalın notaların hepsi'], ...SHARP_NAMES.map((n, i) => [i, show(n)])] }], () => draw());
      const { draw } = canvas(host, () => {
        const shown = state.note < 0 ? [0, 2, 4, 5, 7, 9, 11] : [state.note];
        const map = new Map(shown.map(pc => [pc, { cls: state.note < 0 ? 'dx' : 'd1', text: show(SHARP_NAMES[pc]) }]));
        return figure(fretboard(map), 'Tab yazısı gibi: en üstte 1. tel (ince), en altta 6. tel (kalın). Boş yerlere de basıp dinleyebilirsin.');
      });
    },
    quiz() {
      const s = pick(range(0, 5));
      const pc = pick([0, 2, 4, 5, 7, 9, 11]);
      const fret = mod12(pc - TUNING[s]);
      return {
        q: t`${s + 1}. telde (boşu ${show(SHARP_NAMES[mod12(TUNING[s])])}) ${show(SHARP_NAMES[pc])} notasını bul ve üstüne bas.`,
        check: (string, f) => string === s && mod12(TUNING[s] + f) === pc,
        why: t`${s + 1}. telde ${fret ? t`${fret}. perde` : 'boş tel'}${fret + 12 <= FRETS ? t` ve ${fret + 12}. perde` : ''}.`,
        solution: new Map([[pc, { cls: 'd1', text: show(SHARP_NAMES[pc]) }]]),
      };
    },
  },
  {
    id: 'ritim', title: 'Ritim',
    lead: 'Vuruş, ayağınla tuttuğun nabızdır. Nota değerleri bu nabzın kaç eşit parçaya bölündüğünü söyler.',
    mount(host) {
      const state = { bpm: 70, row: 4 };
      const pattern = [1, 0, 1, 1, 0, 1, 1, 1];
      let now = -1, strumNow = -1, playing = null;
      const start = kind => onEnd => {
        const options = { bpm: state.bpm, loop: true, onEnd: () => { now = strumNow = -1; playing = null; draw(); onEnd(); } };
        if (kind === 'row') {
          const n = state.row;
          play(rhythmSteps(n), { ...options, onStep: i => { now = Math.floor(i / (Math.max(n, 4) / n)); draw(); } });
        } else {
          play(pattern.map((on, i) => ({ beats: 0.5, click: i % 2 ? 0 : i ? 2 : 1, notes: on ? (i % 2 ? [64, 59, 55] : [40, 47, 52, 55, 59, 64]) : null })),
            { ...options, onStep: i => { strumNow = i; draw(); } });
        }
        playing = kind;
      };
      const rowButton = playButton('Seçili satırı çal', start('row'));
      const strumButton = playButton('Vuruş kalıbını çal', start('strum'));
      const restart = () => { const kind = playing; if (kind) { stopCurrent(); (kind === 'row' ? rowButton : strumButton).click(); } };
      const bar = controls(host, state, [{ key: 'bpm', label: 'Tempo', min: 40, max: 140, unit: ' BPM' }], () => {});
      bar.querySelector('input').onchange = restart;
      bar.append(rowButton, strumButton);
      const { box, draw } = canvas(host, () => figure(`<div class="beats">${RHYTHMS.map(([n, name, length]) =>
        `<button data-k="r${n}" data-n="${n}" aria-pressed="${n === state.row}"><span>${t(name)}<br><small>${t(length)}</small></span><span><span>${
          range(0, n - 1).map(i => `<b class="${n >= 4 && i % (n / 4) === 0 ? 'beat' : ''} ${n === state.row && i === now ? 'now' : ''}">${countLabel(n, i)}</b>`).join('')}</span></span></button>`).join('')}</div>`,
        'Her satır aynı 4 vuruşluk ölçüdür, yalnızca dilim sayısı değişir. Turuncu dilimler vuruşa denk gelir.')
        + figure(`<div class="strum">${pattern.map((on, i) =>
          `<button data-k="s${i}" data-cell="${i}" aria-pressed="${!!on}" class="${i === strumNow ? 'now' : ''}" aria-label="${i % 2 ? t`${(i + 1) / 2} ve, yukarı vuruş` : t`${i / 2 + 1}, aşağı vuruş`}">${i % 2 ? '↑' : '↓'}<small>${i % 2 ? t('ve') : i / 2 + 1}</small></button>`).join('')}</div>`,
          'Kendi vuruş kalıbını kur: kutulara basıp aç veya kapat. Kapalı kutuda da elin sallanmaya devam eder, tele değmez.'));
      box.addEventListener('click', event => {
        const cell = event.target.closest('[data-cell]');
        const row = event.target.closest('[data-n]');
        if (cell) pattern[cell.dataset.cell] ^= 1;
        else if (row) state.row = Number(row.dataset.n);
        else return;
        draw();
        if ((cell && playing === 'strum') || (row && playing === 'row')) restart();
      });
    },
    quiz() {
      if (Math.random() < 0.5) {
        const [n, name] = pick(RHYTHMS);
        return choice(t`4/4'lük bir ölçüye kaç tane ${t(name).toLocaleLowerCase(LOCALE)} sığar?`, String(n), RHYTHMS.map(r => String(r[0])),
          t`Dört vuruş, her biri ${n / 4} nota: ${n}.`);
      }
      const [n, name] = pick(RHYTHMS.slice(2));
      return choice('Dinle: tel sesi hangi nota değeriyle çalıyor? (Tık sesi vuruşu verir.)', name, RHYTHMS.slice(2).map(r => r[1]),
        t`Her tık arasında ${n / 4} nota vardı.`, () => play(rhythmSteps(n), { bpm: 70 }));
    },
  },
  {
    id: 'aralik', title: 'Aralıklar',
    lead: 'Aralık, iki nota arasındaki uzaklıktır. Melodilerin ve akorların duygusu notaların kendisinden değil, bu uzaklıklardan gelir.',
    mount(host) {
      const state = { root: 9, semis: 7 };
      const top = () => 40 + mod12(state.root - 4) + state.semis;
      const bar = controls(host, state, [
        { key: 'root', label: 'Kök', options: SHARP_NAMES.map((n, i) => [i, show(n)]) },
        { key: 'semis', label: 'Uzaklık', min: 0, max: 12, unit: ' yarım ses' },
      ], () => draw());
      bar.append(playButton('Sırayla ve birlikte', onEnd => play([
        { beats: 1, notes: [top() - state.semis] }, { beats: 1, notes: [top()] }, { beats: 2, notes: [top() - state.semis, top()] }], { onEnd })));
      const { draw } = canvas(host, () => {
        const other = mod12(state.root + state.semis);
        const map = new Map([[other, { cls: 'd5', text: show(SHARP_NAMES[other]) }]]);
        map.set(state.root, { cls: 'd1', text: show(SHARP_NAMES[state.root]) });
        const smooth = [0, 5, 7, 12].includes(state.semis) ? 'Dalga düzenli tekrar ediyor: sesler kaynaşır, boş ve sağlam duyulur.'
          : [3, 4, 8, 9].includes(state.semis) ? 'Dalga tekrar ediyor ama daha karmaşık: tatlı, renkli duyulur.'
            : 'Dalga kolay kolay tekrar etmiyor: gerilim duyarsın, kulak çözülmesini bekler.';
        return figure(fretboard(map, { span: [0, FRETS] }), t`Turuncu kök, mavi ${INTERVALS[state.semis].toLocaleLowerCase(LOCALE)}. İkisi arasındaki şekli gözünle yakala.`)
          + `<div class="pair">${figure(noteClock(map, { center: t`${state.semis} adım` }))}${figure(twoWaves(state.semis), `<strong>${INTERVALS[state.semis]}</strong>. ${t(smooth)}`)}</div>`;
      });
    },
    quiz() {
      const known = [3, 4, 5, 7, 12];
      if (Math.random() < 0.6) {
        const semis = pick(known), base = pick(range(45, 55));
        return choice('Dinle: hangi aralık?', INTERVALS[semis], known.map(i => INTERVALS[i]), t`${semis} yarım ses.`,
          () => play([{ beats: 1, notes: [base] }, { beats: 1, notes: [base + semis] }, { beats: 2, notes: [base, base + semis] }]));
      }
      const [degree, semis] = pick([['b3', 3], ['3', 4], ['4', 5], ['5', 7]]);
      const root = pick(['C', 'D', 'E', 'G', 'A']);
      return choice(t`${show(root)} notasının ${INTERVALS[semis].toLocaleLowerCase(LOCALE)} üstü hangi nota?`, show(spellFrom(root, degree)[0].name),
        spellFrom(root, '2 b3 3 4 5 6').map(n => show(n.name)), t`${semis} perde yukarı say.`);
    },
  },
  {
    id: 'major', title: 'Majör gam',
    lead: 'Gam, 12 notadan seçilmiş bir takımdır. Majör gamın seçimi hep aynı merdiveni izler: T T Y T T T Y.',
    mount(host) {
      const state = { root: 0, label: 'note' };
      let now = -1;
      const bar = controls(host, state, [{ key: 'root', label: 'Ton', options: rootOptions('major') }, LABELS], () => { stopCurrent(); draw(); });
      bar.append(playButton('Gamı çal', onEnd => {
        const line = climb(scaleOf(state.root, 'major'));
        play(line.map(m => ({ beats: 1, notes: [m] })), { bpm: 110, onStep: i => { now = i; draw(); }, onEnd: () => { now = -1; draw(); onEnd(); } });
      }));
      const { draw } = canvas(host, () => {
        const notes = scaleOf(state.root, 'major');
        return figure(stairs(notes, now), 'T: tam ses (2 perde). Y: yarım ses (1 perde). Basamak yüksekliği gerçek uzaklığı gösterir: 3–4 ve 7–8 arası dardır.')
          + figure(fretboard(noteMap(notes, state.label), { active: now >= 0 ? climb(notes)[now] : undefined }) + legend(notes));
      });
    },
    quiz() {
      const notes = scaleOf(pick(COMMON_KEYS), 'major');
      const i = pick(range(1, 6));
      const wrong = [...notes.slice(1), ...notes.slice(1).map(n => ({ name: n.name.length > 1 ? n.name[0] : `${n.name}#` }))];
      return choice(t`${show(notes[0].name)} majör gamının ${i + 1}. notası hangisi?`, show(notes[i].name), wrong.filter(n => pitchClass(n.name) !== notes[i].pc).map(n => show(n.name)),
        `${names(notes)}`);
    },
  },
  {
    id: 'minor', title: 'Minör ve pentatonik',
    lead: 'Rock, blues ve metal soloların ana malzemesi. Şeritleri karşılaştır, sonra klavyede kutuyu kaydır.',
    mount(host) {
      const state = { root: 9, scale: 'minorPent', label: 'note', first: 5 };
      let now = -1;
      const scale = () => scaleOf(state.root, state.scale);
      const fields = [
        { key: 'root', label: 'Kök', options: rootOptions('minor') },
        { key: 'first', label: 'Kutunun ilk perdesi', min: 0, max: 12 }, LABELS];
      const bar = controls(host, state, fields, key => {
        stopCurrent();
        if (key === 'root') { state.first = boxSpan(state.root, 5)[0]; slider.value = state.first; slider.previousSibling.textContent = t`Kutunun ilk perdesi: ${state.first}`; }
        draw();
      });
      const slider = bar.querySelector('input');
      bar.append(playButton('Gamı çal', onEnd => {
        const line = climb(scale());
        play(line.map(m => ({ beats: 1, notes: [m] })), { bpm: 120, onStep: i => { now = i; draw(); }, onEnd: () => { now = -1; draw(); onEnd(); } });
      }));
      const { box, draw } = canvas(host, () => {
        const notes = scale();
        return figure(strips(SCALES, state.scale, SCALES.major.formula), 'Bir satır seç. Kesik çizgili notalar majör gamda bulunmaz.')
          + figure(fretboard(noteMap(notes, state.label), {
            span: [state.first, state.first + (notes.length <= 6 ? 3 : 4)], active: now >= 0 ? climb(notes)[now] : undefined,
          }) + legend(notes), `${show(notes[0].name)} ${SCALES[state.scale].name.toLocaleLowerCase(LOCALE)}: ${names(notes)}`);
      });
      box.addEventListener('click', event => {
        const row = event.target.closest('[data-row]');
        if (row) { state.scale = row.dataset.row; stopCurrent(); draw(); }
      });
    },
    quiz() {
      const type = pick([0, 1, 2]);
      if (type === 0) {
        const key = pick(['major', 'minor']);
        const line = climb(scaleOf(pick(COMMON_KEYS), key));
        return choice('Dinle: hangi gam?', SCALES[key].name, ['Majör', 'Doğal minör'], key === 'major' ? '3. ses büyük: parlak.' : '3, 6 ve 7. sesler inik: hüzünlü.',
          () => play(line.map(m => ({ beats: 1, notes: [m] })), { bpm: 130 }));
      }
      if (type === 1) {
        const notes = scaleOf(pick(COMMON_KEYS), 'major');
        return choice(t`${show(notes[0].name)} majörün ilgili minörü hangisi?`, t`${show(notes[5].name)} minör`, notes.slice(1).map(n => t`${show(n.name)} minör`),
          t`Majörün 6. sesi: ${show(notes[5].name)}.`);
      }
      const root = pick([9, 4, 2, 7, 11]);
      const minor = scaleOf(root, 'minor');
      const out = pick([minor[1], minor[5]]);
      return choice(t`${show(minor[0].name)} minör pentatonikte hangisi yoktur?`, show(out.name), scaleOf(root, 'minorPent').map(n => show(n.name)),
        t`Pentatonik: ${names(scaleOf(root, 'minorPent'))}. 2 ve 6 atılmıştır.`);
    },
  },
  {
    id: 'akor', title: 'Akorlar nasıl kurulur',
    lead: 'Akor, gamdan birer nota atlayarak seçilen seslerdir: 1, 3, 5. Ortadaki 3. ses, akorun mutlu mu hüzünlü mü olduğunu belirler.',
    mount(host) {
      const state = { root: 9, type: 'min', label: 'degree' };
      const bar = controls(host, state, [{ key: 'root', label: 'Kök', options: rootOptions('major') }, LABELS], () => draw());
      bar.append(playButton('Tek tek, sonra akor', onEnd => {
        const [, ...tones] = voicing(state.root, state.type);
        play([...tones.map(m => ({ beats: 1, notes: [m] })), { beats: 3, notes: voicing(state.root, state.type) }], { bpm: 110, onEnd });
      }));
      const { box, draw } = canvas(host, () => {
        const notes = chordOf(state.root, state.type);
        const map = noteMap(notes, state.label);
        const gaps = notes.slice(1).map((n, i) => n.semis - notes[i].semis);
        const base = 48 + state.root;
        return figure(strips(Object.fromEntries(Object.entries(CHORDS).filter(([, c]) => !c.formula.includes('9'))), state.type), t`${CHORDS[state.type].name}: sesler arasında ${gaps.join(' + ')} yarım ses.`)
          + `<div class="pair">${figure(noteClock(map, { center: chordName(notes[0].name, state.type) }))}${
            figure(`<div class="boxes">${chordShapes(state.root, state.type).map(s => chordBox(s, map)).join('')}</div>${legend(notes)}`,
              'Sol kenar 6. tel, ✕ çalınmayan tel. Soldaki sayı kaçıncı perdeden başlandığını gösterir. Şemaya basıp dinle.')}</div>`
          + figure(piano(map, notes.map(n => base + n.semis)), `${chordName(notes[0].name, state.type)}: ${names(notes)}`);
      });
      box.addEventListener('click', event => {
        const row = event.target.closest('[data-row]');
        if (!row) return;
        state.type = row.dataset.row;
        draw();
        strum(voicing(state.root, state.type));
      });
    },
    quiz() {
      if (Math.random() < 0.5) {
        const pool = ['maj', 'min', 'dim', 'dom7'];
        const type = pick(pool), root = pick(range(0, 11));
        return choice('Dinle: akor türü hangisi?', CHORDS[type].name, pool.map(key => CHORDS[key].name), t`Formül: ${pretty(CHORDS[type].formula)}`,
          () => { const [, ...tones] = voicing(root, type); play([{ beats: 2, notes: voicing(root, type) }, ...tones.map(m => ({ beats: 0.7, notes: [m] })), { beats: 2, notes: voicing(root, type) }]); });
      }
      const root = pick(COMMON_KEYS), type = pick(['maj', 'min']);
      const notes = chordOf(root, type);
      const sets = [['maj', root], ['min', root], ['sus4', root], ['dim', root], ['maj', mod12(root + 5)]].map(([t, r]) => names(chordOf(r, t)));
      return choice(t`${chordName(notes[0].name, type)} akoru hangi notalardan oluşur?`, names(notes), sets, t`Formül: ${pretty(CHORDS[type].formula)}`);
    },
  },
  {
    id: 'ton', title: 'Ton içindeki akorlar',
    lead: 'Bir gamın her sesi üzerine akor kurulur ve yedi akorluk bir aile çıkar. Şarkıların çoğu bu aileden 3–4 akorla yazılır.',
    mount(host) {
      const state = { root: 0, mode: 'major', prog: '1 5 6 4' };
      let current = 0;
      const chords = () => diatonicChords(scaleOf(state.root, state.mode));
      const progOptions = () => PROGRESSIONS[state.mode].map(p => [p, p.split(' ').map(d => chords()[d - 1].numeral).join('  ')]);
      const refill = () => {
        rootSelect.innerHTML = rootOptions(state.mode).map(([value, text]) => `<option value="${value}">${text}</option>`).join('');
        rootSelect.value = state.root;
        progSelect.innerHTML = progOptions().map(([value, text]) => `<option value="${value}">${text}</option>`).join('');
        progSelect.value = state.prog;
      };
      const bar = controls(host, state, [
        { key: 'root', label: 'Ton', options: rootOptions('major') },
        { key: 'mode', label: 'Tür', options: [['major', 'Majör'], ['minor', 'Doğal minör']] },
        { key: 'prog', label: 'Akor yürüyüşü', options: progOptions() },
      ], key => {
        stopCurrent();
        if (key === 'mode') { state.prog = PROGRESSIONS[state.mode][0]; current = 0; }
        refill();
        draw();
      });
      const [rootSelect, , progSelect] = bar.querySelectorAll('select');
      bar.append(playButton('Yürüyüşü çal', onEnd => {
        const line = state.prog.split(' ').map(d => Number(d) - 1);
        const family = chords();
        play(line.flatMap(i => range(0, 3).map(b => ({ beats: 1, click: b ? 0 : 2, notes: b % 2 ? null : voicing(family[i].pc, family[i].type) }))),
          { bpm: 100, loop: true, onEnd, onStep: i => { if (i % 4 === 0) { current = line[i / 4]; draw(); } } });
      }));
      const { box, draw } = canvas(host, () => {
        const family = chords();
        const scale = scaleOf(state.root, state.mode);
        const chord = family[current];
        const notes = chordOf(chord.pc, chord.type).map((n, i) => ({ ...n, name: chord.notes[i].name }));
        const picked = [current, current + 2, current + 4];
        return `<div class="chips">${family.map((c, i) => `<button class="${ROLES[i][1]}" data-k="c${i}" data-chip="${i}" aria-pressed="${i === current}"><small>${c.numeral}</small><strong>${chordName(c.root, c.type)}</strong><small>${t(ROLES[i][0])}</small></button>`).join('')}</div>`
          + figure(`<div class="strip"><div style="grid-template-columns:repeat(14,1fr)">${range(0, 13).map(i => {
            const at = picked.indexOf(i);
            return `<b class="${at < 0 ? '' : ['d1', 'd3', 'd5'][at]}">${show(scale[i % 7].name)}</b>`;
          }).join('')}</div></div>`, t`Gam iki kez yazıldı. ${show(chord.root)} notasından başla, birer atla: <strong>${names(chord.notes)}</strong> = ${chordName(chord.root, chord.type)}`)
          + figure(fretboard(noteMap(notes)) + legend(notes));
      });
      box.addEventListener('click', event => {
        const chip = event.target.closest('[data-chip]');
        if (!chip) return;
        stopCurrent();
        current = Number(chip.dataset.chip);
        draw();
        const chord = chords()[current];
        strum(voicing(chord.pc, chord.type));
      });
    },
    quiz() {
      const family = diatonicChords(scaleOf(pick(COMMON_KEYS), 'major'));
      const key = show(family[0].root);
      const chord = pick(family.slice(1, 6));
      if (Math.random() < 0.5) return choice(t`${key} majörde ${chord.numeral} akoru hangisi?`, chordName(chord.root, chord.type),
        [...family.map(c => chordName(c.root, c.type)), chordName(chord.root, chord.type === 'maj' ? 'min' : 'maj')],
        t`Gam: ${family.map(c => show(c.root)).join(', ')}. ${chord.index + 1}. ses ${show(chord.root)}, ${chord.type === 'maj' ? 'majör' : 'minör'}.`);
      return choice(t`${chordName(chord.root, chord.type)} akoru ${key} majörde kaçıncı derecedir?`, chord.numeral, family.map(c => c.numeral),
        `${family.map(c => `${c.numeral} ${chordName(c.root, c.type)}`).join(', ')}`);
    },
  },
  {
    id: 'besli', title: 'Beşli çemberi',
    lead: 'Bütün tonların haritası. Yan yana duran tonlar birbirine en yakın olanlardır, akor aileleri de yan yana durur.',
    mount(host) {
      const state = { root: 0 };
      const { box, draw } = canvas(host, () => {
        const scale = scaleOf(state.root, 'major');
        const family = diatonicChords(scale);
        return `<div class="columns"><div>${figure(fifths(state.root), 'Bir dilime bas. Dış halka majör, iç halka ilgili minör. Ortadaki sayı tondaki diyez veya bemol sayısıdır.')}</div>
          <div><h2>${t`${show(scale[0].name)} majör / ${show(scale[5].name)} minör`}</h2>
          <p>${t`Notalar: ${names(scale)}`}</p>
          <p>${t`Renkli altı dilim, bu tonun altı ana akorudur: ${[0, 3, 4, 5, 1, 2].map(i => `<strong>${chordName(family[i].root, family[i].type)}</strong> (${family[i].numeral})`).join(', ')}.`}</p>
          <p>${t('Bir adım sağa gidince yalnızca bir nota değişir ve bir diyez eklenir (ya da bir bemol eksilir). Sola gidince tersi olur.')}</p></div></div>`;
      });
      box.addEventListener('click', event => {
        const sector = event.target.closest('[data-key]');
        if (!sector) return;
        state.root = Number(sector.dataset.key);
        draw();
        strum(voicing(state.root, 'maj'));
      });
    },
    quiz() {
      if (Math.random() < 0.5) {
        const pc = pick([7, 2, 9, 4, 5, 10, 3]);
        const scale = scaleOf(pc, 'major');
        const signs = scale.filter(n => n.name.length > 1);
        const label = (n, flat) => t`${n} ${flat ? 'bemol' : 'diyez'}`;
        const flat = signs[0].name[1] === 'b';
        return choice(t`${show(scale[0].name)} majörde kaç işaret var?`, label(signs.length, flat), range(1, 4).flatMap(n => [label(n, true), label(n, false)]), names(scale));
      }
      const pc = pick(COMMON_KEYS);
      const scale = scaleOf(pc, 'major');
      const up = Math.random() < 0.5;
      const target = scale[up ? 4 : 3];
      return choice(t`Çemberde ${show(scale[0].name)} diliminin ${up ? 'sağındaki (beşli)' : 'solundaki (dörtlü)'} komşusu hangisi?`, show(target.name),
        scale.slice(1).map(n => show(n.name)), t`${show(scale[0].name)} gamının ${up ? 5 : 4}. sesi.`);
    },
  },
  {
    id: 'solo', title: 'Solo: akor sesine inmek',
    lead: 'Teorinin sololarda işe yaradığı yer. Altyapı çalarken klavye, o anki akorun seslerini renklendirir. Gamda gez, akor değişince renkli bir notaya in.',
    mount(host) {
      const state = { root: 9, backing: 'pop', bpm: 80, label: 'note' };
      let bar = 0;
      const setup = () => {
        const { chords, scale } = BACKINGS[state.backing];
        const notes = scaleOf(state.root, scale);
        return { notes, scale, chords: chords.map(([degree, type]) => {
          const root = spellFrom(notes[0].name, degree)[0];
          return { root: root.name, pc: root.pc, type, tones: spellFrom(root.name, CHORDS[type].formula) };
        }) };
      };
      const start = onEnd => play(setup().chords.flatMap(c => range(0, 3).map(b => ({
        beats: 1, click: b ? 0 : 1, notes: b ? voicing(c.pc, c.type).slice(1) : [voicing(c.pc, c.type)[0]] }))),
      { bpm: state.bpm, loop: true, onEnd, onStep: i => { if (i % 4 === 0) { bar = i / 4; draw(); } } });
      const button = playButton('Altyapıyı çal', start);
      const top = controls(host, state, [
        { key: 'root', label: 'Ton (minör)', options: rootOptions('minor') },
        { key: 'backing', label: 'Altyapı', options: Object.entries(BACKINGS).map(([k, b]) => [k, b.name]) },
        { key: 'bpm', label: 'Tempo', min: 50, max: 140, unit: ' BPM' }, LABELS,
      ], key => { if (key !== 'label') { stopCurrent(); bar = 0; } draw(); });
      top.append(button);
      const { box, draw } = canvas(host, () => {
        const { notes, chords, scale } = setup();
        const chord = chords[bar];
        const map = new Map(notes.map(n => [n.pc, { cls: 'dx', text: state.label === 'degree' ? '·' : show(n.name) }]));
        chord.tones.forEach(n => map.set(n.pc, {
          cls: degreeClass(n.number) + (notes.some(s => s.pc === n.pc) ? '' : ' out'), text: state.label === 'degree' ? pretty(n.degree) : show(n.name) }));
        return `<div class="chips">${chords.map((c, i) => `<button data-k="b${i}" data-bar="${i}" aria-pressed="${i === bar}"><small>${t`${i + 1}. ölçü`}</small><strong>${chordName(c.root, c.type)}</strong></button>`).join('')}</div>`
          + figure(fretboard(map) + legend([...chord.tones, { number: 2 }]),
            t`<strong>${chordName(chord.root, chord.type)}</strong> akoru: ${names(chord.tones)}. En iyi hedef 3. ses: <strong>${show(chord.tones[1].name)}</strong>. Kesik çizgili nota akorda var, ${SCALES[scale].name.toLocaleLowerCase(LOCALE)} gamda yok. Dereceler akora göredir.`);
      });
      box.addEventListener('click', event => {
        const chip = event.target.closest('[data-bar]');
        if (!chip) return;
        stopCurrent();
        bar = Number(chip.dataset.bar);
        draw();
        const chord = setup().chords[bar];
        strum(voicing(chord.pc, chord.type));
      });
    },
    quiz() {
      const root = pick([9, 4, 2, 11, 7]);
      const notes = scaleOf(root, 'minor');
      const [degree, type] = pick(BACKINGS.pop.chords.concat([['4', 'min'], ['5', 'min']]));
      const tones = spellFrom(spellFrom(notes[0].name, degree)[0].name, CHORDS[type].formula);
      const name = chordName(tones[0].name, type);
      if (Math.random() < 0.5) return choice(t`${name} çalarken 3. sese inmek istiyorsun. Hangi nota?`, show(tones[1].name), notes.map(n => show(n.name)), `${name}: ${names(tones)}`);
      return {
        q: t`${name} çalıyor. Klavyede bu akorun 3. sesini herhangi bir yerde bul ve bas.`,
        check: (s, f) => mod12(TUNING[s] + f) === tones[1].pc,
        why: t`${name}: ${names(tones)}. 3. ses ${show(tones[1].name)}.`, solution: noteMap([tones[1]]),
      };
    },
  },
  {
    id: 'mod', title: 'Modlar',
    lead: 'Aynı yedi nota, farklı bir ev. Her modun kendine özgü rengi tek bir notadan gelir.',
    mount(host) {
      const state = { root: 4, mode: 'dorian', label: 'degree' };
      let now = -1;
      const scale = () => spellSet(state.root, MODES[state.mode].formula);
      const base = () => (MODES[state.mode].near === 'majör' ? SCALES.major : SCALES.minor).formula;
      const bar = controls(host, state, [{ key: 'root', label: 'Kök', options: rootOptions('minor') }, LABELS], () => { stopCurrent(); draw(); });
      bar.append(playButton('Kök üstünde çal', onEnd => {
        const line = climb(scale());
        play(line.map((m, i) => ({ beats: 1, notes: i % 4 ? [m] : [line[0], m] })), { bpm: 110, onStep: i => { now = i; draw(); }, onEnd: () => { now = -1; draw(); onEnd(); } });
      }));
      const { box, draw } = canvas(host, () => {
        const notes = scale();
        const mode = MODES[state.mode];
        return figure(strips(MODES, state.mode, SCALES.major.formula), 'Yukarıdan aşağı, parlaktan karanlığa. Her satırda bir ses daha yarım ses iner. Kesik çizgili notalar majörden farklıdır.')
          + figure(fretboard(noteMap(notes, state.label), { active: now >= 0 ? climb(notes)[now] : undefined }) + legend(notes),
            `<strong>${show(notes[0].name)} ${mode.name.toLocaleLowerCase(LOCALE)}</strong>: ${mode.feel}. ${mode.mark
              ? t`${t(mode.near)[0].toLocaleUpperCase(LOCALE) + t(mode.near).slice(1)} gamdan ayıran renk notası <strong>${pretty(mode.mark)}</strong> (${show(notes.find(n => n.degree === mode.mark).name)}).${state.mode === 'locrian' ? t(' ♭2 de iniktir.') : ''}`
              : t('Bu, bildiğin gamın kendisi.')}`);
      });
      box.addEventListener('click', event => {
        const row = event.target.closest('[data-row]');
        if (row) { state.mode = row.dataset.row; stopCurrent(); draw(); }
      });
    },
    quiz() {
      const marked = Object.values(MODES).filter(m => m.mark && m.mark !== 'b5');
      const mode = pick(marked);
      if (Math.random() < 0.5) return choice(t`${mode.name} modunu ${mode.near} gamdan ayıran derece hangisi?`, pretty(mode.mark), ['♯4', '♭7', '6', '♭2', '♭3'], `${mode.name}: ${pretty(mode.formula)}`);
      return choice(t`Hangi mod "${mode.feel}" duyulur ve formülü ${pretty(mode.formula)} olur?`, mode.name, marked.map(m => m.name), t`Renk notası ${pretty(mode.mark)}.`);
    },
  },
  {
    id: 'caged', title: 'CAGED ve üçlüler',
    lead: 'Beş açık akor biçimi bütün sapı kaplar. Üç telli küçük akorlarla da aynı akoru elinin olduğu her yerde bulursun.',
    mount(host) {
      const state = { root: 0, type: 'maj', view: 'caged', label: 'degree' };
      let current = 0;
      const bar = controls(host, state, [
        { key: 'root', label: 'Kök', options: rootOptions('major') },
        { key: 'type', label: 'Tür', options: [['maj', 'Majör'], ['min', 'Minör']] },
        { key: 'view', label: 'Göster', options: [['caged', 'Beş biçim (CAGED)'], ['0', 'Üçlüler: 1-2-3. teller'], ['1', 'Üçlüler: 2-3-4. teller'], ['2', 'Üçlüler: 3-4-5. teller'], ['3', 'Üçlüler: 4-5-6. teller']] },
        LABELS,
      ], key => { stopCurrent(); if (key === 'view') current = 0; draw(); });
      const shapes = () => (state.view === 'caged'
        ? cagedShapes(state.root, state.type).map(s => ({ ...s, name: t`${s.key} biçimi` }))
        : triadShapes(state.root, state.type, Number(state.view)).map(s => ({ ...s, name: t(INVERSIONS[s.inversion]) })).sort((a, b) => Math.max(...a.frets) - Math.max(...b.frets)));
      bar.append(playButton('Sırayla çal', onEnd => {
        const all = shapes();
        play(all.map(s => ({ beats: 2, notes: shapeMidis(s.frets) })), { bpm: 100, onEnd, onStep: i => { current = i; draw(); } });
      }));
      const { box, draw } = canvas(host, () => {
        const notes = chordOf(state.root, state.type);
        const map = noteMap(notes, state.label);
        const all = shapes();
        const { frets, name } = all[current];
        const spots = new Map();
        TUNING.forEach((open, s) => range(0, FRETS).forEach(f => {
          const note = map.get(mod12(open + f));
          if (note) spots.set(`${s}:${f}`, { ...note, cls: frets[5 - s] === f ? note.cls : `${note.cls} dim` });
        }));
        return `<div class="chips">${all.map((s, i) => `<button data-k="b${i}" data-shape="${i}" aria-pressed="${i === current}"><strong>${s.key ?? i + 1}</strong><small>${s.name}</small></button>`).join('')}</div>`
          + figure(fretboard(map, { spots }) + legend(notes), t`${chordName(notes[0].name, state.type)}, ${name}. Soluk noktalar akorun sapta kalan sesleridir.`);
      });
      box.addEventListener('click', event => {
        const chip = event.target.closest('[data-shape]');
        if (!chip) return;
        stopCurrent();
        current = Number(chip.dataset.shape);
        draw();
        strum(shapeMidis(shapes()[current].frets));
      });
    },
    quiz() {
      const root = pick(COMMON_KEYS), type = pick(['maj', 'min']);
      const notes = chordOf(root, type);
      const name = chordName(notes[0].name, type);
      const kind = pick(['shape', 'fret', 'triad']);
      if (kind === 'shape') {
        const shape = pick(cagedShapes(root, type));
        return { ...choice(t`Bu ${name} akoru CAGED'in hangi biçimi?`, shape.key, Object.keys(CAGED), t`Kökler: ${rootStrings(shape.frets, root)}. Bu ${shape.key} biçimidir.`, () => strum(shapeMidis(shape.frets))),
          figure: figure(`<div class="boxes">${chordBox({ name: name, frets: shape.frets }, noteMap(notes, 'degree'))}</div>`) };
      }
      if (kind === 'fret') {
        const shape = pick(cagedShapes(root, type).filter(s => 'EA'.includes(s.key)));
        const string = shape.key === 'E' ? 6 : 5;
        return choice(t`${name} akorunu ${shape.key} biçimiyle basacaksın. Kök ${string}. telde kaçıncı perdede?`, String(shape.by), [shape.by + 1, shape.by + 2, shape.by + 5, mod12(shape.by + 7)].map(String),
          t`${string}. telin ${shape.by}. perdesi ${show(notes[0].name)}.`);
      }
      const inversion = pick([0, 1, 2]);
      const order = [0, 1, 2].map(i => notes[(inversion + i) % 3]);
      return choice(t`Kalından inceye ${names(order)}: bu ${name} akorunun hangi duruşu?`, INVERSIONS[inversion], INVERSIONS, t`En kalında ${show(order[0].name)} var, akorun ${pretty(order[0].degree)}. sesi.`,
        () => strum(shapeMidis(triadShapes(root, type, 0)[inversion].frets)));
    },
  },
  {
    id: 'arpej', title: 'Arpejler',
    lead: 'Bir akorun notalarını tek tek çalmak. Solonun altındaki akoru duyuran en kısa yol.',
    mount(host) {
      const state = { root: 9, type: 'min', label: 'degree' };
      let now;
      // Kök 6. telde; el dört beş perdelik bir bölgede kalır.
      const area = () => { const root = mod12(state.root - 4) || 12; return [root - 1, root + 3]; };
      const run = () => {
        const [low, high] = area(), tones = chordOf(state.root, state.type).map(n => n.pc);
        const up = [...new Set(TUNING.flatMap(open => range(low, high).map(f => open + f)).filter(m => tones.includes(mod12(m))))].sort((a, b) => a - b);
        const line = up.slice(up.findIndex(m => mod12(m) === state.root));
        return [...line, ...line.slice(0, -1).reverse()];
      };
      const bar = controls(host, state, [
        { key: 'root', label: 'Kök', options: rootOptions('major') },
        { key: 'type', label: 'Tür', options: ARPEGGIOS.map(key => [key, CHORDS[key].name]) }, LABELS,
      ], () => { stopCurrent(); draw(); });
      bar.append(playButton('Arpeji çal', onEnd => {
        const line = run();
        play(line.map(m => ({ beats: 0.5, notes: [m] })), { bpm: 90, onStep: i => { now = line[i]; draw(); }, onEnd: () => { now = undefined; draw(); onEnd(); } });
      }));
      const { draw } = canvas(host, () => {
        const notes = chordOf(state.root, state.type);
        return figure(fretboard(noteMap(notes, state.label), { span: area(), active: now }) + legend(notes),
          t`<strong>${chordName(notes[0].name, state.type)}</strong> arpeji: ${names(notes)}. Parlak noktalar tek el pozisyonunda, soluklar sapın geri kalanında.`);
      });
    },
    quiz() {
      const root = pick(COMMON_KEYS), type = pick(ARPEGGIOS);
      const notes = chordOf(root, type);
      const name = chordName(notes[0].name, type);
      if (Math.random() < 0.4) return choice('Dinle: hangi akorun arpeji çalıyor?', CHORDS[type].name, ARPEGGIOS.map(key => CHORDS[key].name), t`Formül: ${pretty(CHORDS[type].formula)}`,
        () => play(climb(notes).map(m => ({ beats: 0.7, notes: [m] })), { bpm: 90 }));
      if (Math.random() < 0.5) return choice(t`${name} arpeji hangi notalardan oluşur?`, names(notes), ARPEGGIOS.map(key => names(chordOf(root, key))), t`Formül: ${pretty(CHORDS[type].formula)}`);
      const target = pick(notes.slice(1));
      return {
        q: t`${name} arpejinin ${pretty(target.degree)}. sesini sapta herhangi bir yerde bul ve bas.`,
        check: (s, f) => mod12(TUNING[s] + f) === target.pc,
        why: `${name}: ${names(notes)}.`, solution: noteMap([target]),
      };
    },
  },
  {
    id: 'uzanti', title: 'Akoru zenginleştirmek: 7 ve 9',
    lead: 'Aynı yürüyüş, daha dolu akorlar. Gamdan bir iki nota daha ekleyince akorun rengi değişir, görevi değişmez.',
    mount(host) {
      const state = { root: 0, size: 4, label: 'note' };
      let current = 0;
      const family = () => stackedChords(scaleOf(state.root, 'major'), state.size);
      const bar = controls(host, state, [
        { key: 'root', label: 'Ton', options: rootOptions('major') },
        { key: 'size', label: 'Akordaki nota', options: [[3, 'Üç: sade'], [4, 'Dört: yedili'], [5, 'Beş: dokuzlu']] }, LABELS,
      ], () => { stopCurrent(); draw(); });
      bar.append(playButton('ii – V – I çal', onEnd => {
        const line = [1, 4, 0, 0];
        play(line.map(i => { const c = family()[i]; return { beats: 2, notes: shapeMidis(chordShapes(c.pc, c.type)[0].frets) }; }), { bpm: 90, onEnd, onStep: i => { current = line[i]; draw(); } });
      }));
      const { box, draw } = canvas(host, () => {
        const all = family();
        const chord = all[current];
        const notes = chord.notes;
        const map = noteMap(notes, state.label);
        const name = chordName(chord.root, chord.type);
        return `<div class="chips">${all.map((c, i) => `<button class="${ROLES[i][1]}" data-k="c${i}" data-chip="${i}" aria-pressed="${i === current}"><small>${c.numeral}</small><strong>${chordName(c.root, c.type)}</strong><small>${t(ROLES[i][0])}</small></button>`).join('')}</div>`
          + figure(`<div class="boxes">${chordShapes(chord.pc, chord.type).map(s => chordBox(s, map)).join('')}</div>${legend(notes)}`,
            `<strong>${name}</strong>: ${names(notes)}. ${notes.length < state.size ? t('Bu derecede gamın 9. sesi köke yarım ses uzakta ve sert duyulur, bu yüzden yedili bırakıldı.') : t`Formül: ${pretty(CHORDS[chord.type].formula)}`}`);
      });
      box.addEventListener('click', event => {
        const chip = event.target.closest('[data-chip]');
        if (!chip) return;
        stopCurrent();
        current = Number(chip.dataset.chip);
        draw();
        const chord = family()[current];
        strum(shapeMidis(chordShapes(chord.pc, chord.type)[0].frets));
      });
    },
    quiz() {
      const pc = pick(COMMON_KEYS);
      const key = show(scaleOf(pc, 'major')[0].name);
      const kind = pick(['seventh', 'notes', 'ear']);
      if (kind === 'seventh') {
        const chord = pick(stackedChords(scaleOf(pc, 'major'), 4).slice(0, 6));
        return choice(t`${key} majörde ${chord.numeral} akorunun yedilisi hangisi?`, chordName(chord.root, chord.type), ['maj7', 'm7', 'dom7', 'm7b5'].map(type => chordName(chord.root, type)), `${chordName(chord.root, chord.type)}: ${names(chord.notes)}`);
      }
      const pool = ['add9', 'dom9', 'maj9', 'm9'];
      const type = pick(pool);
      const notes = chordOf(pc, type);
      if (kind === 'notes') return choice(t`${chordName(notes[0].name, type)} akoru hangi notalardan oluşur?`, names(notes), pool.map(other => names(chordOf(pc, other))), t`Formül: ${pretty(CHORDS[type].formula)}`);
      const sound = pick(['maj', 'maj7', 'dom7', 'm7']);
      return choice('Dinle: akor türü hangisi?', CHORDS[sound].name, ['maj', 'maj7', 'dom7', 'm7'].map(other => CHORDS[other].name), t`Formül: ${pretty(CHORDS[sound].formula)}`, () => strum(voicing(pc, sound)));
    },
  },
  {
    id: 'odunc', title: 'Ödünç akorlar ve triton değişimi',
    lead: 'Aile dışından gelen ama yerine oturan akorlar. Bildiğin bir yürüyüşte tek akoru değiştir, hava değişsin.',
    mount(host) {
      const state = { root: 0, swap: 'iv' };
      let current = '1:2';
      // Çift bemol çıkmayan tonlar.
      const rows = () => SWAPS[state.swap].rows.map(row => row.map(([degree, type, numeral]) => {
        const { name, pc } = spellFrom(scaleOf(state.root, 'major')[0].name, degree)[0];
        return { name, pc, type, numeral, notes: spellFrom(name, CHORDS[type].formula) };
      }));
      const sound = c => shapeMidis(chordShapes(c.pc, c.type)[0].frets);
      const listenTo = r => onEnd => play(rows()[r].map(c => ({ beats: 2, notes: sound(c) })), { bpm: 84, onEnd, onStep: i => { current = `${r}:${i}`; draw(); } });
      const bar = controls(host, state, [
        { key: 'root', label: 'Ton', options: rootOptions('major').filter(([pc]) => SWAP_KEYS.includes(pc)) },
        { key: 'swap', label: 'Değişim', options: Object.entries(SWAPS).map(([key, s]) => [key, s.name]) },
      ], () => { stopCurrent(); current = `1:${changedAt()}`; draw(); });
      const changedAt = () => { const [a, b] = SWAPS[state.swap].rows; return b.findIndex((c, i) => String(c) !== String(a[i])); };
      bar.append(playButton('Sade halini çal', listenTo(0)), playButton('Değişmiş halini çal', listenTo(1)));
      const { box, draw } = canvas(host, () => {
        const both = rows();
        const [r, i] = current.split(':').map(Number);
        const chord = both[r][i];
        const scale = scaleOf(state.root, 'major').map(n => n.pc);
        const map = noteMap(chord.notes);
        for (const n of chord.notes) if (!scale.includes(n.pc)) map.set(n.pc, { ...map.get(n.pc), cls: `${degreeClass(n.number)} out` });
        const foreign = chord.notes.filter(n => !scale.includes(n.pc));
        return both.map((row, at) => `<p>${t(at ? 'Değişmiş' : 'Sade')}</p><div class="chips">${row.map((c, k) => `<button class="${String(SWAPS[state.swap].rows[at][k]) === String(SWAPS[state.swap].rows[0][k]) ? 'd1' : 'd7'}" data-k="s${at}${k}" data-spot="${at}:${k}" aria-pressed="${current === `${at}:${k}`}"><small>${c.numeral}</small><strong>${chordName(c.name, c.type)}</strong></button>`).join('')}</div>`).join('')
          + figure(fretboard(map) + legend(chord.notes), `<strong>${chordName(chord.name, chord.type)}</strong>: ${names(chord.notes)}. ${foreign.length ? t`Gamın dışından gelen: <strong>${names(foreign)}</strong>.` : t('Bütün notaları gamın içinde.')}`)
          + `<p>${t(SWAPS[state.swap].why)}</p>`;
      });
      box.addEventListener('click', event => {
        const chip = event.target.closest('[data-spot]');
        if (!chip) return;
        stopCurrent();
        current = chip.dataset.spot;
        draw();
        const [r, i] = current.split(':');
        strum(sound(rows()[r][i]));
      });
    },
    quiz() {
      const root = scaleOf(pick(SWAP_KEYS), 'major')[0].name;
      const chordAt = (degree, type) => chordName(spellFrom(root, degree)[0].name, type);
      const family = diatonicChords(spellFrom(root, SCALES.major.formula));
      const kind = pick(['name', 'tritone', 'outside']);
      if (kind === 'tritone') {
        const five = chordAt('5', 'dom7');
        return choice(t`${five} yerine triton değişimiyle hangi akor gelir?`, chordAt('b2', 'dom7'), ['b7', 'b6', 'b3', '4'].map(d => chordAt(d, 'dom7')), t`Kökler üç tam ses uzakta, 3. ve ♭7. sesleri ortak.`);
      }
      const [degree, type, numeral] = pick([['4', 'min', 'iv'], ['b3', 'maj', '♭III'], ['b6', 'maj', '♭VI'], ['b7', 'maj', '♭VII']]);
      if (kind === 'name') return choice(t`${show(root)} majörde ${numeral} hangi akordur?`, chordAt(degree, type), [chordAt('4', 'maj'), chordAt('6', 'min'), chordAt('b7', 'maj'), chordAt('b6', 'maj'), chordAt('b3', 'maj')], t`${show(root)} minörden ödünç alınır.`);
      return choice(t`Hangisi ${show(root)} majöre dışarıdan gelir?`, chordAt(degree, type), family.slice(0, 6).map(c => chordName(c.root, c.type)), t`Aile: ${family.map(c => chordName(c.root, c.type)).join(', ')}`);
    },
  },
];

// ---------- Alıştırma ----------
// source: { next: () => soru ya da undefined, score: () => yazı, settled: doğruMu => {}, finish: () => {} }
function mountQuiz(host, source) {
  const box = document.createElement('section');
  box.className = 'quiz';
  box.setAttribute('aria-label', t('Alıştırma'));
  host.append(box);

  const ask = focus => {
    const item = source.next();
    if (!item) { box.remove(); source.finish(); return; }
    let settled = false;
    box.innerHTML = `<h2>${t('Alıştırma')}</h2><p class="score"></p><p class="q" tabindex="-1">${item.q}</p>${item.figure ?? ''}
      ${item.sound ? `<p><button class="play" data-listen>${t('▶ Dinle')}</button></p>` : ''}
      ${item.check ? `<div data-board>${figure(fretboard(new Map()))}</div>` : `<div class="options">${item.options.map(o => `<button data-option>${o}</button>`).join('')}</div>`}
      <p class="answer" role="status"></p><button data-next>${t('Yeni soru')}</button>`;
    const score = () => { box.querySelector('.score').textContent = source.score(); };
    score();
    const settle = right => {
      const first = !settled;
      settled = true;
      if (first) source.settled(right);
      score();
      const answer = box.querySelector('.answer');
      answer.className = `answer ${right ? 'good' : 'bad'}`;
      answer.textContent = `${t(right ? '✓ Doğru.' : '✗ Değil.')} ${item.why}`;
    };
    box.querySelector('[data-listen]')?.addEventListener('click', item.sound);
    box.querySelector('[data-next]').onclick = () => { stopCurrent(); ask(true); };
    box.querySelectorAll('[data-option]').forEach(button => {
      button.onclick = () => {
        const right = button.textContent === item.answer;
        box.querySelectorAll('[data-option]').forEach(b => {
          b.disabled = true;
          if (b.textContent === item.answer) b.classList.add('right');
        });
        if (!right) button.classList.add('wrong');
        settle(right);
        box.querySelector('[data-next]').focus();
      };
    });
    box.querySelector('[data-board]')?.addEventListener('click', event => {
      const spot = event.target.closest('[data-f]');
      if (!spot || settled) return;
      settle(item.check(Number(spot.dataset.s), Number(spot.dataset.f)));
      box.querySelector('[data-board]').innerHTML = figure(fretboard(item.solution));
      box.querySelector('[data-next]').focus();
    });
    if (focus) box.querySelector('.q').focus();
  };
  ask(false);
}

const lessonQuiz = lesson => ({
  next: () => lesson.quiz(),
  score: () => {
    const n = store.done[lesson.id] || 0;
    return n >= GOAL ? t`Ders tamamlandı: ${n} doğru. Devam edebilirsin.` : t`Doğru: ${n}/${GOAL}`;
  },
  settled: right => {
    if (!right) return;
    store.done[lesson.id] = (store.done[lesson.id] || 0) + 1;
    if (store.done[lesson.id] === GOAL) store.review[lesson.id] = reschedule(undefined, false, today());
    save();
    renderNav(lesson.id);
  },
});

// Anlatımdaki "dinle" düğmeleri.
document.addEventListener('click', event => {
  const button = event.target.closest?.('[data-play]');
  if (button) play(JSON.parse(button.dataset.play).map(([notes, beats]) => ({ notes, beats })), { bpm: 100 });
});

// ---------- Sayfa ----------
function renderNav(current) {
  const waiting = dueLessons(LESSONS.map(l => l.id), store, today()).length;
  document.getElementById('practice').innerHTML = Object.entries(PRACTICE).map(([id, p]) => `<li><a href="#${id}" ${id === current ? 'aria-current="page"' : ''}><span></span><span>${t(p.title)}</span><span class="count">${
    id === 'tekrar' && waiting ? `<span aria-label="${t`${waiting} ders bekliyor`}">${waiting}</span>` : ''}</span></a></li>`).join('');
  document.getElementById('nav').innerHTML = LESSONS.map((l, i) => {
    const n = store.done[l.id] || 0;
    return `<li><a href="#${l.id}" ${l.id === current ? 'aria-current="page"' : ''}><span>${i + 1}</span><span>${t(l.title)}</span><span class="count">${
      n >= GOAL ? `<span aria-label="${t('tamamlandı')}">✓</span>` : n ? `${n}/${GOAL}` : ''}</span></a></li>`;
  }).join('');
}

function render() {
  stopCurrent();
  const page = PRACTICE[location.hash.slice(1)];
  if (page) {
    const main = document.getElementById('main');
    document.title = t`${page.title} | Müzik teorisi`;
    renderNav(location.hash.slice(1));
    main.innerHTML = `<h1>${t(page.title)}</h1><p class="lead">${t(page.lead)}</p>`;
    page.mount(main);
    return;
  }
  const index = Math.max(0, LESSONS.findIndex(l => l.id === location.hash.slice(1)));
  const lesson = LESSONS[index];
  const main = document.getElementById('main');
  document.title = t`${lesson.title} | Müzik teorisi`;
  renderNav(lesson.id);
  const text = TEXTS[lesson.id];
  const before = text.before(), after = text.after();
  const items = list => list.map(item => `<li>${item}</li>`).join('');
  const titles = [...before.map(s => s.title), t('Kendin keşfet'), ...after.map(s => s.title)];
  const sections = (steps, from) => steps.map((s, i) => `<section class="step"><h2 tabindex="-1"><span>${from + i}</span>${s.title}</h2>${s.html}</section>`).join('');
  main.innerHTML = `<h1>${t(lesson.title)}</h1><p class="lead">${t(lesson.lead)}</p>
    <section class="goals"><h2>${t('Bu dersin sonunda')}</h2><ul>${items(text.goals)}</ul>
      <h2>${t('Bölümler')}</h2><ol class="toc">${titles.map((title, i) => `<li><button data-go="${i}">${title}</button></li>`).join('')}</ol></section>
    ${sections(before, 1)}
    <section class="step" data-lab><h2 tabindex="-1"><span>${before.length + 1}</span>${t('Kendin keşfet')}</h2></section>
    ${sections(after, before.length + 2)}
    <section class="columns"><div><h2>${t('Gitarda dene')}</h2><ol>${items(text.practice())}</ol></div><div><h2>${t('Özet')}</h2><ul>${items(text.summary())}</ul></div></section>`;
  lesson.mount(main.querySelector('[data-lab]'));
  // Adres çubuğundaki # ders seçimi için kullanıldığından bölümlere düğmeyle gidilir.
  main.querySelector('.toc').onclick = event => {
    const go = event.target.closest('[data-go]');
    if (!go) return;
    const heading = main.querySelectorAll('.step > h2')[go.dataset.go];
    heading.scrollIntoView();
    heading.focus({ preventScroll: true });
  };
  mountQuiz(main, lessonQuiz(lesson));
  const link = (l, text) => (l ? `<a href="#${l.id}">${text(t(l.title))}</a>` : '<span></span>');
  main.insertAdjacentHTML('beforeend', `<div class="next">${link(LESSONS[index - 1], title => `← ${title}`)}${link(LESSONS[index + 1], title => `${title} →`)}</div>`);
}

window.addEventListener('hashchange', () => { render(); scrollTo(0, 0); document.getElementById('main').focus({ preventScroll: true }); });
const naming = document.getElementById('naming');
naming.value = store.naming || 'letters';
naming.onchange = () => { store.naming = naming.value; save(); render(); };
render();
