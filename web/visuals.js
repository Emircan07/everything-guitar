// Ses ve SVG/HTML diyagramları. theory.js'ten sonra yüklenir.

// ---------- Kayıtlı ayar ve ilerleme ----------
const store = (() => {
  try { return JSON.parse(localStorage.getItem('teori')) || {}; } catch { return {}; }
})();
store.done ||= {};
const save = () => { try { localStorage.setItem('teori', JSON.stringify(store)); } catch { /* gizli pencere: kayıtsız devam */ } };
const show = name => showNote(name, store.naming === 'solfege');
const chordName = (root, type) => show(root) + pretty(CHORDS[type].suffix);

// theory.js hesap dosyası; adları burada seçilen dile çevrilir. MODES.near veri olarak karşılaştırıldığı için kalır.
Object.values({ ...SCALES, ...MODES }).concat(Object.values(CHORDS)).forEach(item => {
  item.name = t(item.name);
  if (item.feel) item.feel = t(item.feel);
});
INTERVALS.forEach((name, i) => { INTERVALS[i] = t(name); });

// ---------- Ses ----------
let audio, output, stopCurrent = () => {};
const plucks = new Map();

function startAudio() {
  if (!audio) {
    audio = new AudioContext();
    output = audio.createDynamicsCompressor();
    const tone = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 3800 });
    const volume = new GainNode(audio, { gain: 0.5 });
    output.connect(tone).connect(volume).connect(audio.destination);
  }
  audio.resume();
  return audio;
}

// Karplus-Strong tel sesi. Tampon tam sayı uzunlukta olduğu için kalan akort farkı rate ile kapatılır.
function pluckBuffer(midi) {
  if (!plucks.has(midi)) {
    const rate = audio.sampleRate;
    const period = Math.floor(rate / frequency(midi) - 0.5);
    const buffer = audio.createBuffer(1, rate * 2.5, rate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < period; i++) data[i] = Math.random() * 2 - 1;
    for (let i = period; i < data.length; i++) data[i] = 0.498 * (data[i - period] + (data[i - period - 1] || 0));
    plucks.set(midi, { buffer, rate: frequency(midi) * (period + 0.5) / rate });
  }
  return plucks.get(midi);
}

function pluck(midi, when = 0, gain = 0.6) {
  startAudio();
  const { buffer, rate } = pluckBuffer(midi);
  const source = new AudioBufferSourceNode(audio, { buffer, playbackRate: rate });
  source.connect(new GainNode(audio, { gain })).connect(output);
  source.start(when);
  return source;
}

function click(when, accent) {
  const source = new OscillatorNode(audio, { frequency: accent ? 1600 : 1100 });
  const gain = new GainNode(audio, { gain: 0.25 });
  gain.gain.setValueAtTime(0.25, when);
  gain.gain.exponentialRampToValueAtTime(0.001, when + 0.05);
  source.connect(gain).connect(output);
  source.start(when);
  source.stop(when + 0.06);
  return source;
}

const strum = (midis, when = startAudio().currentTime) => midis.map((m, i) => pluck(m, when + i * 0.018, 0.4));

// steps: [{ beats, notes, click }]. click: 1 = vurgulu, 2 = normal.
function play(steps, { bpm = 90, loop = false, onStep = () => {}, onEnd = () => {} } = {}) {
  stopCurrent();
  startAudio();
  const timers = new Set();
  let sources = [];
  const at = (time, run) => {
    const id = setTimeout(() => { timers.delete(id); run(); }, Math.max(0, (time - audio.currentTime) * 1000));
    timers.add(id);
  };
  const finish = () => { stopCurrent = () => {}; onEnd(); };
  stopCurrent = () => {
    timers.forEach(clearTimeout);
    sources.forEach(s => s.stop());
    finish();
  };
  let time = audio.currentTime + 0.1;
  const pass = () => {
    time = Math.max(time, audio.currentTime + 0.05);
    sources = sources.slice(-60);
    steps.forEach((step, i) => {
      if (step.notes) sources.push(...strum(step.notes, time));
      if (step.click) sources.push(click(time, step.click === 1));
      at(time, () => onStep(i));
      time += step.beats * 60 / bpm;
    });
    at(loop ? time - 0.2 : time, loop ? pass : finish);
  };
  pass();
}

// Başlat/durdur düğmesi. start(onEnd) çalmayı başlatır.
function playButton(label, start) {
  const button = document.createElement('button');
  button.className = 'play';
  label = t(label);
  button.textContent = `▶ ${label}`;
  let on = false;
  button.onclick = () => {
    if (on) return stopCurrent();
    start(() => { on = false; button.textContent = `▶ ${label}`; });
    on = true;
    button.textContent = t('■ Durdur');
  };
  return button;
}

// Bas kök + bir oktav üstünde akor sesleri.
function voicing(pc, type) {
  const bass = 40 + mod12(pc - 4);
  return [bass, ...parseFormula(CHORDS[type].formula).map(s => bass + 12 + s.semis)];
}

// ---------- Ortak ----------
const degreeClass = number => ({ 1: 'd1', 3: 'd3', 5: 'd5', 7: 'd7' }[number] || 'dx');
const noteMap = (notes, label = 'note') => new Map(notes.map(n =>
  [n.pc, { cls: degreeClass(n.number), text: label === 'degree' ? pretty(n.degree) : show(n.name) }]));
const LEGEND = { 1: 'Kök (1)', 3: '3. ses', 5: '5. ses', 7: '7. ses', 2: 'Diğer sesler' };
const legend = notes => `<ul class="legend">${[1, 3, 5, 7, 2]
  .filter(d => notes.some(n => degreeClass(n.number) === degreeClass(d)))
  .map(d => `<li><i class="${degreeClass(d)}"></i>${t(LEGEND[d])}</li>`).join('')}</ul>`;
const figure = (content, caption = '') => `<figure class="fig">${content}${caption && `<figcaption>${t(caption)}</figcaption>`}</figure>`;
const FRETS = 15;

// ---------- Gitar klavyesi ----------
// notes: Map(pc -> {cls, text}); span: [ilk, son] perde dışındakiler soluk kalır.
function fretboard(notes, { span = [0, FRETS], active } = {}) {
  const x = f => (f === 0 ? 34 : 60 + (f - 0.5) * 54);
  const y = s => 22 + s * 33;
  let svg = `<rect x="60" y="8" width="${FRETS * 54}" height="193" fill="var(--wood-2)"/>`;
  for (const f of [3, 5, 7, 9, 15]) svg += `<circle cx="${x(f)}" cy="104.5" r="7" fill="#6b5a4e"/>`;
  svg += `<circle cx="${x(12)}" cy="71" r="7" fill="#6b5a4e"/><circle cx="${x(12)}" cy="138" r="7" fill="#6b5a4e"/>`;
  for (let f = 0; f <= FRETS; f++)
    svg += `<rect x="${60 + f * 54 - (f ? 1 : 5)}" y="8" width="${f ? 2 : 6}" height="193" fill="${f ? 'var(--wire)' : 'var(--dx)'}"/>`;
  TUNING.forEach((_, s) => { svg += `<rect x="55" y="${y(s) - (1 + s * 0.4) / 2}" width="815" height="${1 + s * 0.4}" fill="#cfc4b6"/>`; });
  for (let f = 1; f <= FRETS; f++) svg += `<text class="small" x="${x(f)}" y="216">${f}</text>`;
  TUNING.forEach((open, s) => {
    for (let f = 0; f <= FRETS; f++) {
      const note = notes.get(mod12(open + f));
      const inside = f >= span[0] && f <= span[1];
      const label = t`${s + 1}. tel, ${f ? t`${f}. perde` : 'boş'}${note ? `, ${note.text}` : ''}`;
      svg += `<g role="button" tabindex="${s || f ? -1 : 0}" aria-label="${label}" data-midi="${open + f}" data-s="${s}" data-f="${f}">
        <rect class="hit" x="${x(f) - 27}" y="${y(s) - 16}" width="54" height="32"/>`;
      if (note) svg += `<g class="dot ${note.cls} ${inside ? '' : 'dim'} ${active === open + f ? 'now' : ''}"><circle cx="${x(f)}" cy="${y(s)}" r="14.5"/><text x="${x(f)}" y="${y(s) + 1}">${note.text}</text></g>`;
      svg += '</g>';
    }
  });
  return `<svg class="wrap" viewBox="0 0 880 228" role="group" aria-label="${t('Gitar klavyesi, üstte 1. tel (ince Mi). Ok tuşlarıyla gezilir.')}">${svg}</svg>`;
}

// ---------- Piyano ----------
function piano(notes, only) {
  const white = [0, 2, 4, 5, 7, 9, 11];
  const lit = midi => (only ? only.includes(midi) : true) && notes.get(mod12(midi));
  const key = (midi, x, w, h, black) => {
    const note = lit(midi);
    return `<g data-midi="${midi}"><rect x="${x}" y="4" width="${w}" height="${h}" rx="3" fill="${black ? '#14100e' : '#f4efe8'}" stroke="#14100e"/>
      ${note ? `<g class="dot ${note.cls}"><circle cx="${x + w / 2}" cy="${h - 14}" r="13"/><text x="${x + w / 2}" y="${h - 13}">${note.text}</text></g>` : ''}</g>`;
  };
  let whites = '', blacks = '';
  for (let octave = 0; octave < 2; octave++) {
    white.forEach((pc, i) => {
      const x = (octave * 7 + i) * 40 + 4;
      whites += key(48 + octave * 12 + pc, x, 40, 130, false);
      if (pc !== 4 && pc !== 11) blacks += key(49 + octave * 12 + pc, x + 26, 28, 82, true);
    });
  }
  return `<svg viewBox="0 0 568 140" role="img" aria-label="${t`Piyano tuşları: ${[...notes.values()].map(n => n.text).join(', ')}`}">${whites}${blacks}</svg>`;
}

// ---------- 12 seslik saat ----------
function clock(notes, { center = '', active } = {}) {
  const point = (pc, r) => [150 + r * Math.sin(pc * Math.PI / 6), 150 - r * Math.cos(pc * Math.PI / 6)];
  const pcs = [...notes.keys()].filter(pc => notes.get(pc).cls !== 'off').sort((a, b) => a - b);
  let svg = '<circle cx="150" cy="150" r="112" fill="none" stroke="var(--wire)"/>';
  if (pcs.length > 1 && pcs.length < 12)
    svg += `<polygon points="${pcs.map(pc => point(pc, 112).join()).join(' ')}" fill="rgb(255 255 255 / .1)" stroke="var(--wood-ink)" stroke-width="2"/>`;
  for (let pc = 0; pc < 12; pc++) {
    const [x, y] = point(pc, 112);
    const note = notes.get(pc);
    const name = note?.text ?? show(SHARP_NAMES[pc]);
    svg += note && note.cls !== 'off'
      ? `<g data-midi="${60 + pc}" class="dot ${note.cls} ${active === pc ? 'now' : ''}"><circle cx="${x}" cy="${y}" r="21"/><text x="${x}" y="${y + 1}">${name}</text></g>`
      : `<g data-midi="${60 + pc}"><circle cx="${x}" cy="${y}" r="17" fill="var(--wood-2)" stroke="var(--wire)"/><text class="small" x="${x}" y="${y + 1}">${name}</text></g>`;
  }
  return `<svg viewBox="0 0 300 300" role="img" aria-label="${t('12 sesin saat gibi dizilişi')}">${svg}<text x="150" y="150" font-size="19">${t(center)}</text></svg>`;
}

// ---------- Karşılaştırma şeritleri ----------
// rows: { anahtar: {name, formula} }. base verilirse ondan farklı sesler kesik çizgiyle işaretlenir.
function strips(rows, selected, base) {
  const baseSemis = base && parseFormula(base).map(s => s.semis);
  const head = `<div class="head"><span>${t('Yarım ses')}</span>${[...Array(12).keys()].map(i => `<b>${i}</b>`).join('')}</div>`;
  return `<div class="strip">${head}${Object.entries(rows).map(([key, row]) => {
    const steps = parseFormula(row.formula);
    const cells = [...Array(12).keys()].map(i => {
      const step = steps.find(s => s.semis === i);
      return step ? `<b class="${degreeClass(step.number)} ${baseSemis && !baseSemis.includes(i) ? 'diff' : ''}">${pretty(step.degree)}</b>` : '<b></b>';
    }).join('');
    return `<button data-k="row-${key}" data-row="${key}" aria-pressed="${key === selected}"><span>${row.name}</span>${cells}</button>`;
  }).join('')}</div>`;
}

// ---------- Gam merdiveni ----------
function stairs(notes, active) {
  const steps = [...notes, { ...notes[0], semis: 12, degree: '8' }];
  const top = n => 188 - n.semis * 13;
  const svg = steps.map((n, i) => {
    const x = 20 + i * 84;
    const gap = i && n.semis - steps[i - 1].semis;
    return `<g class="dot ${degreeClass(n.number)} ${active === i ? 'now' : ''}">
      <rect x="${x}" y="${top(n)}" width="58" height="${238 - top(n)}" rx="4" fill="var(--wood-2)"/>
      <circle cx="${x + 29}" cy="${top(n)}" r="19"/><text x="${x + 29}" y="${top(n) + 1}">${show(n.name)}</text></g>
      <text class="small" x="${x + 29}" y="226">${n.degree}</text>
      ${gap ? `<text x="${x - 13}" y="${top(n) + gap * 6.5 - 22}" font-size="16" font-weight="600">${gap === 1 ? t('Y') : gap === 2 ? t('T') : gap}</text>` : ''}`;
  }).join('');
  return `<svg class="wrap" viewBox="0 0 690 240" role="img" aria-label="${t`Gam merdiveni: ${notes.map(n => show(n.name)).join(', ')}`}">${svg}</svg>`;
}

// ---------- Akor şeması ----------
function chordBox({ name, frets }, notes) {
  const fretted = frets.filter(f => f !== null);
  const first = Math.max(...fretted) <= 5 ? 1 : Math.min(...fretted);
  const x = i => 34 + i * 24;
  const y = f => 48 + (f - first) * 30;
  let svg = `<rect x="34" y="${first === 1 ? 29 : 32}" width="120" height="${first === 1 ? 5 : 2}" fill="var(--dx)"/>`;
  for (let i = 1; i <= 5; i++) svg += `<rect x="34" y="${32 + i * 30}" width="120" height="1.5" fill="var(--wire)"/>`;
  frets.forEach((f, i) => {
    svg += `<rect x="${x(i) - 0.7}" y="32" width="1.4" height="150" fill="#cfc4b6"/>`;
    if (f === null) { svg += `<text class="small" x="${x(i)}" y="15">✕</text>`; return; }
    const note = notes.get(mod12(TUNING[5 - i] + f));
    svg += `<g class="dot ${note.cls}"><circle cx="${x(i)}" cy="${f ? y(f) : 15}" r="${f ? 11.5 : 10}"/><text style="font-size:12px" x="${x(i)}" y="${(f ? y(f) : 15) + 1}">${note.text}</text></g>`;
  });
  if (first > 1) svg += `<text class="small" x="13" y="${y(first)}">${first}.</text>`;
  const label = frets.map(f => f ?? 'x').join(' ');
  name = t(name);
  return `<div><svg viewBox="0 0 170 190" role="button" tabindex="0" data-chord="${shapeMidis(frets)}" aria-label="${t`${name}, kalın telden inceye perdeler: ${label}. Çalmak için bas.`}">${svg}</svg>${name}</div>`;
}

// ---------- Beşli çemberi ----------
function fifths(selected) {
  const arc = (i, inner, outer) => {
    const p = (a, r) => `${200 + r * Math.sin(a)} ${200 - r * Math.cos(a)}`;
    const [a, b] = [(i - 0.485) * Math.PI / 6, (i + 0.485) * Math.PI / 6];
    return `M${p(a, outer)}A${outer} ${outer} 0 0 1 ${p(b, outer)}L${p(b, inner)}A${inner} ${inner} 0 0 0 ${p(a, inner)}Z`;
  };
  const center = mod12(selected * 7);
  let svg = '';
  for (let i = 0; i < 12; i++) {
    const pc = mod12(i * 7);
    const major = spellSet(pc, SCALES.major.formula);
    const offset = mod12(i - center + 1);
    const roles = offset < 3 ? [['IV', 'I', 'V'][offset], ['ii', 'vi', 'iii'][offset]] : ['', ''];
    const cls = offset === 1 ? 'd1' : offset < 3 ? 'dx' : '';
    const text = (label, role, r, size) => {
      const [x, y] = [200 + r * Math.sin(i * Math.PI / 6), 200 - r * Math.cos(i * Math.PI / 6)];
      return `<text x="${x}" y="${y - (role ? 8 : 0)}" font-size="${size}" style="fill:${cls ? 'var(--t)' : 'var(--wood-ink)'}">${label}</text>
        ${role ? `<text x="${x}" y="${y + 11}" font-size="13" style="fill:var(--t)">${role}</text>` : ''}`;
    };
    svg += `<g class="${cls}" role="button" tabindex="0" data-key="${pc}" data-k="key-${pc}" aria-pressed="${pc === selected}" aria-label="${t`${show(major[0].name)} majör`}">
      <path d="${arc(i, 128, 192)}" fill="${cls ? 'var(--f)' : 'var(--wood-2)'}"/>
      <path d="${arc(i, 74, 124)}" fill="${cls ? 'var(--f)' : 'var(--wood-2)'}" opacity="${cls ? 0.85 : 0.7}"/>
      ${text(show(major[0].name), roles[0], 160, 21)}${text(chordName(major[5].name, 'min'), roles[1], 99, 15)}</g>`;
  }
  const signs = spellSet(selected, SCALES.major.formula).filter(n => n.name.length > 1);
  const kind = signs[0]?.name[1] === 'b' ? 'bemol' : 'diyez';
  return `<svg viewBox="0 0 400 400" style="max-width:30rem" role="group" aria-label="${t('Beşli çemberi')}">${svg}
    <text x="200" y="190" font-size="30">${signs.length}</text><text x="200" y="216" font-size="15">${t(signs.length ? kind : 'işaret yok')}</text></svg>`;
}

// ---------- Tel ve dalga ----------
function wavePath(cycles, { x = 0, width = 800, y = 60, height = 40, ratio } = {}) {
  let d = '';
  for (let i = 0; i <= 800; i++) {
    const a = 2 * Math.PI * cycles * i / 800;
    const value = ratio ? (Math.sin(a) + Math.sin(a * ratio)) / 2 : Math.sin(a);
    d += `${i ? 'L' : 'M'}${(x + width * i / 800).toFixed(1)} ${(y - height * value).toFixed(1)}`;
  }
  return `<path d="${d}" fill="none" stroke-width="2" stroke="var(--c)"/>`;
}

function stringLength(fret) {
  const at = n => 30 + 740 * (1 - 2 ** (-n / 12));
  const x = at(fret);
  let svg = '<rect x="26" y="30" width="6" height="60" fill="var(--dx)"/><rect x="768" y="30" width="6" height="60" fill="var(--dx)"/>';
  for (let n = 1; n <= 12; n++)
    svg += `<rect x="${at(n)}" y="36" width="2" height="48" fill="var(--wire)"/>${n % 2 && n !== 11 || n === 12 ? `<text class="small" x="${at(n)}" y="102">${n}</text>` : ''}`;
  svg += `<line x1="30" y1="60" x2="${x}" y2="60" stroke="var(--wood-muted)" stroke-width="2" stroke-dasharray="3 4"/>
    <path d="M${x} 60Q${(x + 770) / 2} 12 770 60Q${(x + 770) / 2} 108 ${x} 60" fill="rgb(209 143 35 / .25)" stroke="var(--d1)" stroke-width="2.5"/>
    ${fret ? `<circle cx="${x}" cy="60" r="8" fill="var(--d1)"/>` : ''}
    <g style="--c:var(--d1)">${wavePath(4 * 2 ** (fret / 12), { x: 30, width: 740, y: 155, height: 28 })}</g>`;
  return `<svg class="wrap" viewBox="0 0 800 195" role="img" aria-label="${t`${fret}. perdede titreşen tel uzunluğu ve ses dalgası`}">${svg}</svg>`;
}

function twoWaves(semis) {
  return `<svg viewBox="0 0 400 120" role="img" aria-label="${t('İki sesin birleşik dalgası')}"><g style="--c:var(--d1)">${
    wavePath(8, { width: 400, y: 60, height: 50, ratio: 2 ** (semis / 12) })}</g></svg>`;
}

// ---------- Etkileşim ----------
document.addEventListener('click', event => {
  const target = event.target.closest?.('[data-midi], [data-chord]');
  if (!target) return;
  if (target.dataset.chord) strum(target.dataset.chord.split(',').map(Number));
  else pluck(Number(target.dataset.midi));
});
document.addEventListener('keydown', event => {
  const target = event.target.closest?.('svg [role=button], svg[role=button]');
  if (!target) return;
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    target.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  }
  const move = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }[event.key];
  if (!move || !target.dataset.f) return;
  event.preventDefault();
  const next = target.closest('svg').querySelector(
    `[data-s="${Number(target.dataset.s) + move[0]}"][data-f="${Number(target.dataset.f) + move[1]}"]`);
  if (!next) return;
  target.tabIndex = -1;
  next.tabIndex = 0;
  next.focus();
});

// Denetim çubuğu. fields: [{key, label, options: [[değer, yazı]]} | {key, label, min, max, unit}]
function controls(host, state, fields, onChange) {
  const bar = document.createElement('div');
  bar.className = 'bar';
  for (const field of fields) {
    const label = document.createElement('label');
    const input = document.createElement(field.options ? 'select' : 'input');
    const caption = document.createElement('span');
    const name = () => { caption.textContent = field.options ? t(field.label) : `${t(field.label)}: ${state[field.key]}${t(field.unit || '')}`; };
    if (field.options) input.innerHTML = field.options.map(([value, text]) => `<option value="${value}">${t(text)}</option>`).join('');
    else Object.assign(input, { type: 'range', min: field.min, max: field.max });
    input.value = state[field.key];
    input.oninput = () => {
      state[field.key] = typeof state[field.key] === 'number' ? Number(input.value) : input.value;
      name();
      onChange(field.key);
    };
    name();
    label.append(caption, input);
    bar.append(label);
  }
  host.append(bar);
  return bar;
}

// Yeniden çizilen alan; odak data-k ile korunur.
function canvas(host, render) {
  const box = document.createElement('div');
  host.append(box);
  const draw = () => {
    const key = box.contains(document.activeElement) && document.activeElement.dataset.k;
    box.innerHTML = render();
    if (key) box.querySelector(`[data-k="${key}"]`)?.focus();
  };
  draw();
  return { box, draw };
}

// Ana uygulama (app.js) Teori sekmesinden çıkılınca bu olayı gönderir.
addEventListener('gizlendi', () => stopCurrent());
