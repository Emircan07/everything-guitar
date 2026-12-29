/* Araçlar: akort, ritim, akor ve gam, nota bulma, kulak ve koça sorma. */

const field = (name, input) => el('label', {}, name, input);
const picker = (options, change) => {
  const list = el('select', {}, options.map(([value, text]) => el('option', { value }, text)));
  list.addEventListener('change', change);
  return list;
};
const noteLabel = midi => pretty(NOTES[mod12(Math.round(midi))]);
const placesOf = (midi, frets) => TUNING.map((open, i) => ({ string: i + 1, fret: midi - open, midi })).filter(p => p.fret >= 0 && p.fret <= frets);

/* Akort */

// İnce telden kalına.
const TUNINGS = [
  ['Standart: E A D G B E', TUNING],
  ['Yarım ses aşağı', TUNING.map(m => m - 1)],
  ['Tam ses aşağı', TUNING.map(m => m - 2)],
  ['Drop D: D A D G B E', [64, 59, 55, 50, 45, 38]],
  ['Drop C: C G C F A D', [62, 57, 53, 48, 43, 36]],
  ['DADGAD', [62, 57, 55, 50, 45, 38]],
  ['Bas: E A D G', [43, 38, 33, 28]],
];
const IN_TUNE = 5; // sent; kulağın zor duyduğu fark

function tunerView() {
  let strings, locked;
  const kind = picker(TUNINGS.map(([name], i) => [i, name]), () => draw());
  const row = el('div', { class: 'places' });
  const name = el('strong', {}, '–');
  const advice = el('span', { role: 'status' }, 'Dinlemeyi başlat ve bir tel çal.');
  const hand = el('i', { hidden: '' });
  const scale = el('div', { class: 'cents', 'aria-hidden': 'true' }, hand);
  const buttons = () => [...row.children];
  const draw = () => {
    locked = undefined;
    strings = TUNINGS[kind.value][1];
    row.replaceChildren(...strings.map((midi, i) => el('button', { type: 'button', 'aria-pressed': 'false', 'aria-label': t`${i + 1}. tel, ${noteName(midi)}`, onclick: event => {
      locked = locked === midi ? undefined : midi;
      buttons().forEach(b => b.setAttribute('aria-pressed', String(b === event.currentTarget && locked !== undefined)));
      if (locked) pluck(midi);
    } }, `${i + 1} · ${noteLabel(midi)}`)).reverse());
  };
  const heard = midi => {
    if (midi === null) return; // son sonuç ekranda kalsın, tel sönünce kaybolmasın
    const target = locked ?? strings.reduce((best, s) => (Math.abs(s - midi) < Math.abs(best - midi) ? s : best));
    const off = Math.round((midi - target) * 100);
    const good = Math.abs(off) <= IN_TUNE;
    hand.hidden = false;
    hand.style.left = `${50 + Math.max(-50, Math.min(50, off))}%`;
    scale.classList.toggle('good', good);
    name.textContent = noteName(target);
    buttons().forEach((b, i) => b.classList.toggle('near', strings[strings.length - 1 - i] === target));
    const text = t(good ? 'Akortlu' : off < 0 ? 'Pes: teli ger' : 'Tiz: teli gevşet');
    if (advice.textContent !== text) advice.textContent = text;
  };
  draw();
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Her telde çizgiyi ortadaki yeşil bölgeye getir. Bir teli seçersen sesini duyarsın ve yalnızca o tele göre ölçer; çok kaymış telde bunu kullan.'),
    listenBar(heard),
    el('div', { class: 'stage tuner' }, el('div', { class: 'voice' }, name, advice), scale,
      el('div', { class: 'ends muted' }, el('span', {}, 'Pes (gevşek)'), el('span', {}, 'Tiz (gergin)')), row),
    field('Akort düzeni', kind));
}

/* Akor ve gam */

const FRETS_SHOWN = 15;

function neckView() {
  const kinds = [['Gamlar', SCALES], ['Modlar', MODES], ['Akorlar', CHORDS]];
  const root = picker(SHARP_NAMES.map((n, pc) => [pc, pretty(n)]), () => draw());
  const kind = el('select', {}, kinds.map(([label, set]) => el('optgroup', { label: t(label) }, Object.entries(set).map(([key, s]) => el('option', { value: key }, s.name)))));
  kind.addEventListener('change', () => draw());
  const shapes = el('div', { class: 'places' });
  const names = el('p', { class: 'lead', role: 'status' });
  const { board, show: showOn } = createNeck(6, FRETS_SHOWN);
  let notes, dots, shape;
  root.value = 9;
  kind.value = 'minorPent';

  const everywhere = () => TUNING.flatMap((open, i) => Array.from({ length: FRETS_SHOWN + 1 }, (_, fret) => {
    const note = notes.find(n => n.pc === mod12(open + fret));
    return note && { string: i + 1, fret, midi: open + fret, label: pretty(note.name), kind: note.number === 1 ? 'now' : 'next' };
  })).filter(Boolean);
  const ofShape = frets => frets.map((fret, i) => {
    const string = 6 - i;
    if (fret === null) return { string, fret: 0, label: '×', kind: 'unsure' };
    const note = notes.find(n => n.pc === mod12(TUNING[string - 1] + fret));
    return { string, fret, midi: TUNING[string - 1] + fret, label: pretty(note.name), kind: note.number === 1 ? 'now' : 'next' };
  });
  const draw = () => {
    const pc = Number(root.value);
    const chord = CHORDS[kind.value];
    notes = spellSet(pc, (chord ?? SCALES[kind.value] ?? MODES[kind.value]).formula);
    names.textContent = notes.map(n => pretty(n.name)).join(' – ');
    const found = chord ? chordShapes(pc, kind.value) : [];
    const pick = i => {
      shape = found[i];
      dots = shape ? ofShape(shape.frets) : everywhere();
      showOn(dots);
      [...shapes.children].forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    };
    shapes.replaceChildren(...found.map((s, i) => el('button', { type: 'button', onclick: () => { pick(i); strum(shapeMidis(s.frets)); } }, s.name)),
      ...(chord ? [el('button', { type: 'button', onclick: () => pick(found.length) }, 'Bütün sesler')] : []));
    pick(0);
  };
  const playIt = () => {
    if (shape) { strum(shapeMidis(shape.frets)); return; }
    const low = 40 + mod12(Number(root.value) - 4);
    const now = startAudio().currentTime + 0.05;
    [...notes.map(n => low + n.semis), low + 12].forEach((midi, i) => pluck(midi, now + i * 0.35));
  };
  const heard = midi => {
    if (midi === null) { showOn(dots); return; }
    const near = Math.round(midi);
    const inside = notes.some(n => n.pc === mod12(near));
    const own = placesOf(near, FRETS_SHOWN).map(p => ({ ...p, label: noteLabel(near), kind: inside ? 'correct' : 'heard' }));
    showOn([...dots.filter(d => d.midi !== near), ...own]);
  };
  draw();
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Bir kök ve tür seç. Dolu noktalar köktür. Dinlemeyi başlatırsan çaldığın nota sapta yanar: yeşilse seçtiğin gamın ya da akorun içinde, kırmızıysa dışındadır.'),
    el('div', { class: 'pair' }, field('Kök', root), field('Gam ya da akor', kind)),
    names,
    el('div', { class: 'stage' }, shapes, el('div', { class: 'neck-box' }, board)),
    el('div', { class: 'actions' }, el('button', { type: 'button', onclick: playIt }, '▶ Dinle')),
    listenBar(heard),
    el('p', { class: 'muted' }, 'Aynı ses sapta birkaç yerde vardır; hangi telde çaldığın sesten anlaşılmaz, bu yüzden hepsi yanar.'));
}

/* Nota bulma */

const DRILL_SECONDS = 60;

function drillView() {
  const range = picker([['0-4', 'İlk 5 perde (0-4)'], ['0-12', 'Bütün sap (0-12)'], ['5-12', 'Yukarısı (5-12)']], () => showBest());
  const sharps = el('input', { type: 'checkbox' });
  const ask = el('strong', {}, '–');
  const reply = el('span', { role: 'status' });
  const best = el('p', { class: 'muted' });
  const { board, show: showOn } = createNeck(6, 12);
  let target, found, ends, timer, wrongAt;
  // Yarım kalan ya da farklı ayarla yapılan deneme en iyiyi bozmasın.
  const key = () => `${range.value}${sharps.checked ? '#' : ''}`;
  const scores = () => JSON.parse(localStorage.getItem('nota-bul') ?? '{}');
  const showBest = () => { best.textContent = scores()[key()] ? t`Bu ayarda en iyin: ${scores()[key()]} nota` : ''; };

  const next = () => {
    const [from, to] = range.value.split('-').map(Number);
    let string, fret, midi;
    do {
      string = 1 + Math.floor(Math.random() * 6);
      fret = from + Math.floor(Math.random() * (to - from + 1));
      midi = TUNING[string - 1] + fret;
    } while (midi === target?.midi || (!sharps.checked && NOTES[midi % 12].length > 1));
    target = { string, fret, midi };
    wrongAt = undefined;
    ask.textContent = t`${string}. telde ${pretty(NOTES[midi % 12])}`;
    showOn([]);
  };
  const finish = () => {
    clearInterval(timer);
    timer = undefined;
    const record = found > (scores()[key()] ?? 0);
    if (record) localStorage.setItem('nota-bul', JSON.stringify({ ...scores(), [key()]: found }));
    stopListening();
    ask.textContent = t`${found} nota`;
    reply.textContent = t(record ? 'Süre doldu. Yeni en iyin!' : 'Süre doldu.');
    showBest();
  };
  const heard = midi => {
    if (!timer || midi === null) return;
    const near = Math.round(midi);
    if (near === target.midi) {
      found += 1;
      next();
      wrongAt = near; // tel hâlâ çınlıyor, yeni sorunun yanlışı sayılmasın
      reply.textContent = t`Doğru. ${found} oldu.`;
    } else if (near !== wrongAt) {
      wrongAt = near;
      reply.textContent = mod12(near) === mod12(target.midi) ? t('Nota doğru ama başka oktav.') : t`${noteLabel(near)} duydum.`;
    }
  };
  const started = () => {
    clearInterval(timer);
    found = 0;
    ends = performance.now() + DRILL_SECONDS * 1000;
    reply.textContent = '';
    next();
    left.textContent = clock(DRILL_SECONDS);
    timer = setInterval(() => {
      if (!board.isConnected || !board.getClientRects().length) { clearInterval(timer); timer = undefined; return; }
      const rest = Math.ceil((ends - performance.now()) / 1000);
      left.textContent = clock(Math.max(0, rest));
      if (rest <= 0) finish();
    }, 200);
  };
  const left = el('span', { class: 'left' }, clock(DRILL_SECONDS));
  // Dinleme elle durdurulursa süre de durur.
  const bar = listenBar(midi => heard(midi), started);
  $('button', bar).addEventListener('click', () => {
    if (!timer) return;
    clearInterval(timer);
    timer = undefined;
    ask.textContent = '–';
    reply.textContent = '';
    showOn([]);
  }, true);
  sharps.addEventListener('change', showBest);
  showBest();
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Yazan notayı söylenen telde bul ve çal. Bir dakikada kaç tane bulduğun sayılır.'),
    el('div', { class: 'pair' }, field('Perdeler', range), el('label', { class: 'check' }, sharps, 'Diyezli notalar da çıksın')),
    bar,
    el('div', { class: 'stage' }, el('div', { class: 'voice' }, left, ask, reply), el('div', { class: 'neck-box' }, board),
      el('div', { class: 'places' }, el('button', { type: 'button', onclick: () => { if (timer) showOn([{ ...target, kind: 'target' }]); } }, 'Yerini göster'))),
    best,
    el('p', { class: 'muted' }, 'Aynı sesi başka telde çalarsan da doğru sayılır; tel sesten anlaşılmaz.'));
}

/* Kulak */

const EARS = [
  ['aralik1', 'Aralık, kolay', [3, 4, 7, 12]],
  ['aralik2', 'Aralık, orta', [2, 3, 4, 5, 7, 9, 12]],
  ['aralik3', 'Aralık, hepsi', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]],
  ['akor1', 'Akor: majör, minör', ['maj', 'min']],
  ['akor2', 'Akor: üç sesliler', ['maj', 'min', 'dim', 'aug', 'sus2', 'sus4']],
  ['akor3', 'Akor: yedililer', ['dom7', 'maj7', 'm7']],
];

function earView() {
  const kind = picker(EARS.map(([id, name]) => [id, name]), () => restart());
  const answers = el('div', { class: 'places' });
  const reply = el('span', { role: 'status' });
  const score = el('strong', {}, '–');
  const nextButton = el('button', { type: 'button', class: 'primary', onclick: () => next() }, 'Başla');
  const again = el('button', { type: 'button', disabled: '', onclick: () => sound() }, '▶ Yeniden dinle');
  let asked, right, total, open;
  const pool = () => EARS.find(([id]) => id === kind.value)[2];
  const nameOf = item => (typeof item === 'number' ? INTERVALS[item] : CHORDS[item].name);
  const sound = () => {
    const now = startAudio().currentTime + 0.05;
    if (typeof asked.item !== 'number') {
      strum(parseFormula(CHORDS[asked.item].formula).map(s => asked.root + s.semis), now);
      return;
    }
    const pair = [asked.root, asked.root + asked.item];
    pair.forEach((midi, i) => pluck(midi, now + i * 0.7));
    strum(pair, now + 1.6);
  };
  const next = () => {
    asked = { item: pool()[Math.floor(Math.random() * pool().length)], root: 48 + Math.floor(Math.random() * 12) };
    open = true;
    again.disabled = false;
    reply.textContent = t('Ne duydun?');
    nextButton.textContent = t('Sıradaki');
    [...answers.children].forEach(b => { b.disabled = false; b.classList.remove('good', 'bad'); });
    sound();
  };
  const answer = (item, button) => {
    if (!open) return;
    open = false;
    total += 1;
    const correct = item === asked.item;
    right += correct;
    button.classList.add(correct ? 'good' : 'bad');
    answers.children[pool().indexOf(asked.item)].classList.add('good');
    reply.textContent = correct ? t('Doğru.') : t`Bu ${nameOf(asked.item)} idi. Yeniden dinle ve farkı ara.`;
    score.textContent = `${right} / ${total}`;
    nextButton.focus();
  };
  const restart = () => {
    [right, total, open] = [0, 0, false];
    score.textContent = '–';
    reply.textContent = '';
    nextButton.textContent = t('Başla');
    again.disabled = true;
    answers.replaceChildren(...pool().map(item => el('button', { type: 'button', disabled: '', onclick: event => answer(item, event.currentTarget) }, nameOf(item))));
  };
  restart();
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Çalanı dinle, adını seç. Aralıkta önce iki nota sırayla, sonra birlikte duyulur.'),
    field('Ne çalışacaksın?', kind),
    el('div', { class: 'stage ear' }, el('div', { class: 'voice' }, score, reply), answers),
    el('div', { class: 'actions' }, nextButton, again));
}

/* Koça sor */

function askView() {
  const said = [];
  const talk = el('div', { class: 'cards' });
  const text = el('textarea', { rows: 3, maxlength: 600, required: '', placeholder: 'Örnek: Bend yaparken ses neden tam çıkmıyor?' });
  const status = el('p', { class: 'status', role: 'status' });
  const form = el('form', { class: 'cards' }, field('Sorun', text), el('div', { class: 'actions' }, el('button', { class: 'primary' }, 'Sor')), status);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const question = text.value.trim();
    if (!question) return;
    form.inert = true;
    await wait(status, 'Koç yanıtlıyor', async () => {
      const { answer, videos } = await sendJson('questions', 'POST', { question, history: said.slice(-4) });
      said.push({ question, answer });
      // Yanıt düz metin olarak yazılır; çeviri sözlüğünden geçmesin.
      const lines = answer.split(/\n+/).map(line => { const p = el('p'); p.textContent = line; return p; });
      const title = el('h3');
      title.textContent = question;
      talk.append(el('section', {}, title, lines, videos.map(videoLink)));
      text.value = '';
    });
    form.inert = false;
  });
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Gitarla ilgili aklına takılanı sor. Koç becerilerinin ölçümünü ve son kayıtlarını bilerek yanıtlar.'),
    talk, form,
    el('p', { class: 'muted' }, 'Yanıtı Ayarlar\'da bağladığın yapay zekâ yazar, yanlış olabilir. Sayfa yenilenince konuşma silinir.'));
}

// Bölüm ilk açıldığında bir kez kurulur.
function openTools() {
  if ($('#tools').children.length) return;
  $('#tools').append(tabs('Araçlar', [['Akort', tunerView()], ['Ritim', el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Davulla ya da tıkla çal. Kendiliğinden hızlanmayı açarsan elin gitardan kalkmaz.'), metronome())],
  ['Akor ve gam', neckView()], ['Nota bul', drillView()], ['Kulak', earView()], ['Koça sor', askView()]]));
}
