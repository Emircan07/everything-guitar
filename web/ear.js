/* Kulak eğitimi: nota, aralık, akor, akor dizisi ve gam. Sesler gerçek gitar kaydıdır. theory.js ve sound.js'ten sonra yüklenir. */

const ROUND = 10; // bir derste soru
const PASS = 8;

// Derece (köke uzaklık), akor türü.
const PROGRESSIONS = {
  'I – IV – V – I': [[0, 'maj'], [5, 'maj'], [7, 'maj'], [0, 'maj']],
  'I – V – vi – IV': [[0, 'maj'], [7, 'maj'], [9, 'min'], [5, 'maj']],
  'vi – IV – I – V': [[9, 'min'], [5, 'maj'], [0, 'maj'], [7, 'maj']],
  'I – vi – IV – V': [[0, 'maj'], [9, 'min'], [5, 'maj'], [7, 'maj']],
  'ii7 – V7 – Imaj7': [[2, 'm7'], [7, 'dom7'], [0, 'maj7']],
  'I – ♭VII – IV – I': [[0, 'maj'], [10, 'maj'], [5, 'maj'], [0, 'maj']],
  'i – ♭VI – ♭VII – i': [[0, 'min'], [8, 'maj'], [10, 'maj'], [0, 'min']],
  'i – iv – v – i': [[0, 'min'], [5, 'min'], [7, 'min'], [0, 'min']],
};

const COURSES = {
  nota: { name: 'Nota', lead: 'Duyduğun notanın adını bul. Önce Do çalar, onunla karşılaştır.',
    lessons: [[0, 7], [0, 4, 7], [0, 2, 4, 7], [0, 2, 4, 5, 7], [0, 2, 4, 5, 7, 9], [0, 2, 4, 5, 7, 9, 11], [0, 1, 2, 3, 4], [5, 6, 7, 8, 9], [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]] },
  aralik: { name: 'Aralık', lead: 'İki nota arasındaki uzaklığı tanı. Şarkıları kulaktan çıkarmanın temeli budur.',
    lessons: [[7, 12], [3, 4], [3, 4, 7, 12], [5, 7], [1, 2], [2, 3, 4, 5], [5, 6, 7], [8, 9], [10, 11, 12], [7, 8, 9, 10, 11, 12], [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]] },
  akor: { name: 'Akor', lead: 'Akorun türünü duygusundan tanı.',
    lessons: [['maj', 'min'], ['maj', 'min', 'dim'], ['maj', 'min', 'dim', 'aug'], ['sus2', 'sus4'], ['maj', 'min', 'sus2', 'sus4'], ['maj7', 'dom7'], ['maj7', 'dom7', 'm7'], ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4', 'dom7', 'maj7', 'm7']] },
  dizi: { name: 'Akor dizisi', lead: 'Akorların birbirini nasıl izlediğini duy. Büyük rakam majör, küçük rakam minör akordur.',
    lessons: [[0, 1], [0, 1, 3], [1, 2, 3], [0, 4], [0, 5], [6, 7], [5, 6, 7], [0, 1, 2, 3, 4, 5, 6, 7]].map(l => l.map(i => Object.keys(PROGRESSIONS)[i])) },
  gam: { name: 'Gam', lead: 'Gamı aşağıdan yukarıya dinle, rengini tanı.',
    lessons: [['major', 'minor'], ['majorPent', 'minorPent'], ['minorPent', 'blues'], ['minor', 'harmonicMinor'], ['major', 'lydian', 'mixolydian'], ['minor', 'dorian', 'phrygian'], ['phrygian', 'locrian'], ['major', 'minor', 'harmonicMinor', 'lydian', 'mixolydian', 'dorian', 'phrygian', 'locrian']] },
};

// Yanıttan sonra gösterilir. Aralıklarda yukarı çıkarken bu şarkının ilk iki sesi.
const HINTS = {
  aralik: { 1: 'Jaws film müziği', 2: 'Frère Jacques', 3: 'Smoke on the Water riffi', 4: 'When the Saints Go Marching In', 5: 'Amazing Grace', 6: 'The Simpsons', 7: 'Star Wars ana müziği',
    8: 'Go Down Moses', 9: 'My Bonnie', 10: 'Star Trek (eski dizi)', 11: 'Take On Me nakaratı', 12: 'Over the Rainbow' },
  akor: { maj: 'Parlak, oturmuş', min: 'Hüzünlü, oturmuş', dim: 'Gergin, dar', aug: 'Havada kalan, tuhaf', sus2: 'Açık, ferah', sus4: 'Çözülmek isteyen', dom7: 'Blues, bir yere gitmek isteyen', maj7: 'Yumuşak, rüya gibi', m7: 'Yumuşak, sakin hüzün' },
  gam: { major: 'Neşeli, oturmuş', minor: 'Hüzünlü', minorPent: 'Rock ve blues solosu; beş ses', majorPent: 'Açık, country; beş ses', blues: 'Minör pentatonik ve arada ekşi bir ses', harmonicMinor: 'Sondan bir önceki sıçrama doğulu duyulur',
    lydian: 'Majör ama 4. ses yukarıda, havada', mixolydian: 'Majör ama 7. ses aşağıda, rock', dorian: 'Minör ama 6. ses parlak', phrygian: 'İkinci ses hemen yanı başında, karanlık', locrian: 'Beşlisi bile oturmaz, huzursuz' },
};

const EAR_DEFAULTS = { octave: 'orta', together: 'ikisi', direction: 'yukari', names: 'diyez', reference: 'var' };
const OCTAVES = { kalin: [40, 47], orta: [48, 55], ince: [57, 64], karisik: [40, 64] };
const between = (low, high, random) => low + Math.floor(random() * (high - low + 1));

// Çok yanılınan daha sık sorulur: hiç yanılmayan 1, hep yanılan 4 kat.
function pickItem(course, pool, seen, random = Math.random) {
  const weights = pool.map(item => {
    const [right, total] = seen[`${course}:${item}`] ?? [0, 0];
    return total ? 1 + 3 * (1 - right / total) : 2;
  });
  let left = random() * weights.reduce((a, b) => a + b);
  return pool[Math.max(0, weights.findIndex(w => (left -= w) < 0))];
}

// Aynı köke seçenekleri uygulayınca çalınacaklar: [{ midis, at }], at saniye.
function earNotes(course, item, root, down, { together, reference }) {
  if (course === 'nota') {
    const low = root - mod12(root);
    const reach = midi => (midi < 40 ? midi + 12 : midi); // gitarın en kalın sesi Mi
    return [...(reference === 'var' ? [{ midis: [reach(low)], at: 0 }] : []), { midis: [reach(low + item)], at: reference === 'var' ? 1.1 : 0 }];
  }
  if (course === 'aralik') {
    const pair = down ? [root + item, root] : [root, root + item];
    const apart = together === 'birlikte' ? [] : pair.map((m, i) => ({ midis: [m], at: i * 0.75 }));
    return together === 'ayri' ? apart : [...apart, { midis: [root, root + item], at: apart.length ? 1.7 : 0 }];
  }
  if (course === 'akor') return [{ midis: parseFormula(CHORDS[item].formula).map(s => root + s.semis), at: 0 }];
  if (course === 'gam') {
    const steps = [...parseFormula((SCALES[item] ?? MODES[item]).formula).map(s => s.semis), 12];
    return steps.map((s, i) => ({ midis: [root + s], at: i * 0.32 }));
  }
  return PROGRESSIONS[item].map(([degree, type], i) => {
    const shapes = chordShapes(mod12(root + degree), type).filter(s => s.name !== 'Açık akor').map(s => shapeMidis(s.frets));
    return { midis: shapes.sort((a, b) => a[0] - b[0])[0], at: i * 0.95 }; // gitarda en alttaki kapalı basış
  });
}

function earView() {
  const kept = JSON.parse(localStorage.getItem('kulak') ?? '{}');
  const memory = { best: {}, seen: {}, ...kept, options: { ...EAR_DEFAULTS, ...kept.options } };
  const { best, seen, options } = memory;
  const keep = () => localStorage.setItem('kulak', JSON.stringify(memory));
  let course = COURSES[memory.course] ? memory.course : 'aralik';
  let ringing = [];
  const hush = () => { ringing.forEach(s => { try { s.stop(); } catch { /* çalmaya başlamamış */ } }); ringing = []; };
  addEventListener('hashchange', hush);
  const home = el('div', { class: 'cards basics' });

  const nameOf = item => {
    if (course === 'nota') return options.names === 'doremi' ? showNote(SHARP_NAMES[item], true) : pretty((options.names === 'bemol' ? FLAT_NAMES : SHARP_NAMES)[item]);
    if (course === 'aralik') return INTERVALS[item];
    if (course === 'akor') return CHORDS[item].name;
    return course === 'gam' ? (SCALES[item] ?? MODES[item]).name : item;
  };
  const names = pool => pool.map(item => t(nameOf(item))).join(', ');
  const every = () => COURSES[course].lessons.at(-1);
  const rate = item => { const [right, total] = seen[`${course}:${item}`] ?? [0, 0]; return total ? right / total : null; };
  const sound = (item, root, down) => {
    hush();
    const now = startAudio().currentTime + 0.05;
    ringing = earNotes(course, item, root, down, options).flatMap(({ midis, at }) => (midis.length > 1 ? strum(midis, now + at) : [pluck(midis[0], now + at)]));
  };

  const menu = () => {
    hush();
    const { lessons, lead } = COURSES[course];
    const score = i => best[`${course}-${i}`];
    const following = lessons.findIndex((_, i) => (score(i) ?? 0) < PASS);
    const mixed = every().filter(item => (seen[`${course}:${item}`]?.[1] ?? 0) >= 3 && rate(item) < 0.8);
    const boxes = every().map(item => el('label', { class: 'check' }, el('input', { type: 'checkbox', value: item }), nameOf(item)));
    const own = el('button', { type: 'button', disabled: '', onclick: () => {
      const chosen = every().filter((_, i) => $('input', boxes[i]).checked);
      play(chosen, 'Kendi seçtiklerin');
    } }, 'Seçtiklerimi çalış');
    const picked = el('div', { class: 'choices', onchange: () => { own.disabled = boxes.filter(b => $('input', b).checked).length < 2; } }, boxes);
    const option = (label, key, choices) => {
      const list = picker(choices, () => { options[key] = list.value; keep(); if (key === 'names') { menu(); home.lastElementChild.open = true; } });
      list.value = options[key];
      return field(label, list);
    };
    const guitar = picker([['elektro', 'Elektro gitar'], ['akustik', 'Akustik gitar']], () => { localStorage.setItem('gitar-sesi', guitar.value); hush(); ringing = strum([52, 59, 64]); });
    guitar.value = guitarSound();
    home.replaceChildren(
      el('div', { class: 'actions', role: 'group', 'aria-label': 'Konu' }, Object.entries(COURSES).map(([id, c]) => el('button', {
        type: 'button', 'aria-pressed': String(id === course), onclick: () => { course = memory.course = id; keep(); menu(); },
      }, c.name))),
      el('p', { class: 'lead' }, lead),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'primary', onclick: () => start(following < 0 ? lessons.length - 1 : following) },
          following < 0 ? 'Hepsini tekrar et' : t`${following + 1}. dersi çal`),
        mixed.length ? el('button', { type: 'button', onclick: () => play(mixed.length > 1 ? mixed : [...mixed, every().find(i => i !== mixed[0])], 'En çok karıştırdıkların') }, 'En çok karıştırdıkların') : undefined),
      el('ol', { class: 'lessons' }, lessons.map((pool, i) => el('li', {}, el('button', { type: 'button', class: score(i) >= PASS ? 'done' : undefined, onclick: () => start(i) },
        el('b', {}, String(i + 1)), el('span', {}, names(pool)), el('small', {}, score(i) === undefined ? '' : `${score(i) >= PASS ? '✓ ' : ''}${score(i)}/${ROUND}`))))),
      el('details', {}, el('summary', {}, 'Çalışacağın sesleri kendin seç'), picked, el('div', { class: 'actions' }, own)),
      el('details', {}, el('summary', {}, 'Ses ve soru ayarları'), el('div', { class: 'pair' },
        field('Gitar sesi', guitar),
        option('Ses bölgesi', 'octave', [['kalin', 'Kalın'], ['orta', 'Orta'], ['ince', 'İnce'], ['karisik', 'Karışık']]),
        option('Aralık nasıl çalsın?', 'together', [['ikisi', 'Önce sırayla, sonra birlikte'], ['ayri', 'Yalnızca sırayla'], ['birlikte', 'Yalnızca birlikte']]),
        option('Aralığın yönü', 'direction', [['yukari', 'Yukarı'], ['asagi', 'Aşağı'], ['karisik', 'Karışık']]),
        option('Nota adları', 'names', [['diyez', 'C, C♯, D'], ['bemol', 'C, D♭, D'], ['doremi', 'Do, Re, Mi']]),
        option('Notadan önce Do çalsın', 'reference', [['var', 'Evet'], ['yok', 'Hayır']]))));
  };

  const start = i => play(COURSES[course].lessons[i], t`${i + 1}. ders`, i);

  const play = (pool, title, lesson) => {
    let asked, open;
    let [count, right] = [0, 0];
    const missed = [];
    const progress = el('span', { class: 'left' });
    const reply = el('span', { role: 'status' });
    const hint = el('span', { class: 'muted' });
    const answers = el('div', { class: 'places' });
    const again = el('button', { type: 'button', onclick: () => sound(asked.item, asked.root, asked.down) }, '▶ Yeniden dinle');
    const mine = el('button', { type: 'button', hidden: '', onclick: () => sound(asked.said, asked.root, asked.down) });
    const nextButton = el('button', { type: 'button', class: 'primary', hidden: '', onclick: () => (count < ROUND ? next() : finish()) });
    const answer = (item, button) => {
      if (!open) return;
      open = false;
      asked.said = item;
      const correct = item === asked.item;
      right += correct;
      const tally = seen[`${course}:${asked.item}`] ??= [0, 0];
      tally[0] += correct;
      tally[1] += 1;
      keep();
      button.classList.add(correct ? 'good' : 'bad');
      answers.children[pool.indexOf(asked.item)].classList.add('good');
      reply.textContent = correct ? t('Doğru.') : t`Bu ${nameOf(asked.item)} idi. İkisini de dinle, farkı ara.`;
      const known = HINTS[course]?.[asked.item];
      hint.textContent = !known ? '' : course === 'aralik' ? t`Yukarı çıkarken şöyle başlar: ${known}` : t(known);
      if (!correct) {
        missed.push([asked.item, item]);
        mine.textContent = t`▶ Senin dediğin: ${nameOf(item)}`;
        again.textContent = t`▶ Doğrusu: ${nameOf(asked.item)}`;
        mine.hidden = false;
      }
      nextButton.textContent = t(count < ROUND ? 'Sıradaki' : 'Sonucu gör');
      nextButton.hidden = false;
      nextButton.focus();
    };
    const next = () => {
      const [low, high] = OCTAVES[options.octave];
      asked = { item: pickItem(course, pool, seen), root: between(low, high, Math.random), down: options.direction === 'asagi' || (options.direction === 'karisik' && Math.random() < 0.5) };
      open = true;
      count += 1;
      progress.textContent = `${count} / ${ROUND}`;
      reply.textContent = t('Ne duydun?');
      hint.textContent = '';
      again.textContent = t('▶ Yeniden dinle');
      mine.hidden = nextButton.hidden = true;
      answers.replaceChildren(...pool.map(item => el('button', { type: 'button', onclick: event => answer(item, event.currentTarget) }, nameOf(item))));
      sound(asked.item, asked.root, asked.down);
    };
    const finish = () => {
      hush();
      const key = `${course}-${lesson}`;
      if (lesson !== undefined) best[key] = Math.max(best[key] ?? 0, right);
      keep();
      const more = lesson !== undefined && right >= PASS && lesson + 1 < COURSES[course].lessons.length;
      const redo = el('button', { type: 'button', class: more ? undefined : 'primary', onclick: () => play(pool, title, lesson) }, 'Tekrar çal');
      home.replaceChildren(
        el('div', { class: 'stage ear' }, el('div', { class: 'voice' }, el('strong', {}, `${right} / ${ROUND}`),
          el('span', { role: 'status' }, right >= PASS ? 'Bu ders tamam.' : t`Geçmek için ${PASS} doğru gerek. Karıştırdıkların daha sık sorulur.`))),
        bullets('Karıştırdıkların', [...new Set(missed.map(([was, said]) => t`${nameOf(was)}, sen ${nameOf(said)} dedin`))]) ?? '',
        el('div', { class: 'actions' }, more ? el('button', { type: 'button', class: 'primary', onclick: () => start(lesson + 1) }, 'Sıradaki ders') : undefined,
          redo, el('button', { type: 'button', onclick: menu }, 'Derslere dön')));
    };
    home.replaceChildren(
      el('div', { class: 'stage ear' }, el('div', { class: 'stage-head' }, el('strong', {}, title), progress),
        el('div', { class: 'voice' }, reply, hint), answers),
      el('div', { class: 'actions' }, nextButton, again, mine, el('button', { type: 'button', onclick: menu }, 'Bitir')));
    next();
  };
  menu();
  return home;
}
