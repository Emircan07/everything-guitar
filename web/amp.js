/* Yazılım amfisi: gitarın sesi rig-dsp.js'ten geçip çalınır. Ses kaydedilmez, bilgisayardan çıkmaz. */

const CHAIN = ['gate', 'comp', 'wah', 'drive', 'amp', 'cab', 'mod', 'delay', 'reverb'];
const NOMINAL = 0.35; // düğmelerin göre ayarlandığı giriş tepesi

// Yazılmayan her şey rig.json'daki başlangıç değerinde ve kapalıdır.
const PRESETS = [
  ['Temiz, ferah', { comp: { on: true }, amp: { model: 'clean', gain: 4, treble: 6 }, cab: { model: '2x12' }, mod: { on: true, model: 'chorus', depth: 3 }, reverb: { on: true, size: 5, mix: 4 } }],
  ['Funk ritim', { comp: { on: true, amount: 6 }, amp: { model: 'clean', gain: 4, bass: 4, mid: 6, treble: 6 }, cab: { model: '1x12', mic: 6 }, reverb: { on: true, size: 2, mix: 2 } }],
  ['Blues, vurunca kırılan', { drive: { on: true, model: 'overdrive', gain: 2, level: 6 }, amp: { model: 'edge', gain: 5, mid: 6 }, cab: { model: '1x12' }, reverb: { on: true, size: 4, mix: 3 } }],
  ['Klasik rock crunch', { amp: { model: 'crunch', gain: 5, mid: 6, treble: 6 }, cab: { model: '4x12' }, reverb: { on: true, size: 3, mix: 2 } }],
  ['Uzun solo', { gate: { on: true }, drive: { on: true, model: 'overdrive', gain: 3, level: 6 }, amp: { model: 'lead', gain: 6, mid: 7 }, cab: { model: '4x12' }, delay: { on: true, time: 4, repeats: 3, mix: 3 }, reverb: { on: true, size: 5, mix: 3 } }],
  ['Thrash ritim', { gate: { on: true, level: 5 }, drive: { on: true, model: 'overdrive', gain: 1, tone: 6, level: 7 }, amp: { model: 'modern', gain: 5, bass: 6, mid: 3, treble: 6, presence: 6 }, cab: { model: '4x12', mic: 6 } }],
  ['Modern metal, sıkı', { gate: { on: true, level: 6 }, drive: { on: true, model: 'overdrive', gain: 1, tone: 6, level: 8 }, amp: { model: 'modern', gain: 6, bass: 5, mid: 5, treble: 6 }, cab: { model: '4x12' } }],
  ['Grunge duvarı', { gate: { on: true }, drive: { on: true, model: 'distortion', gain: 6, tone: 5 }, amp: { model: 'edge', gain: 4, mid: 4 }, cab: { model: '4x12' }, mod: { on: true, model: 'chorus', rate: 2, depth: 2 } }],
  ['Fuzz, stoner', { gate: { on: true }, drive: { on: true, model: 'fuzz', gain: 6, tone: 4 }, amp: { model: 'crunch', gain: 3, bass: 7 }, cab: { model: '4x12v' } }],
  ['Uzay, ambient', { comp: { on: true }, amp: { model: 'clean', gain: 4 }, cab: { model: '2x12' }, mod: { on: true, model: 'phaser', rate: 1, depth: 6 }, delay: { on: true, time: 5, repeats: 6, mix: 5 }, reverb: { on: true, size: 9, mix: 7 } }],
];

// Örnek çalışlar gerçek kayıtlarla çalınır: [vuruş, notalar, uzunluk].
const chordOf = (pc, type) => shapeMidis(chordShapes(pc, type)[0].frets);
const DEMOS = {
  riff: { name: 'Riff', bpm: 112, beats: 8, notes: () => [[0, [40], 0.4], [0.5, [40], 0.4], [1, [43, 50], 0.45], [1.5, [40], 0.4], [2, [45, 52], 0.9], [3, [40], 0.4], [3.5, [46, 53], 0.45],
    [4, [40], 0.4], [4.5, [40], 0.4], [5, [45, 52], 0.45], [5.5, [40], 0.4], [6, [43, 50], 1.9]] },
  akor: { name: 'Akorlar', bpm: 92, beats: 8, notes: () => [[0, chordOf(9, 'min'), 1.9], [2, chordOf(5, 'maj'), 1.9], [4, chordOf(0, 'maj'), 1.9], [6, chordOf(7, 'maj'), 1.9]] },
  solo: { name: 'Solo', bpm: 88, beats: 8, notes: () => [[0, [64], 0.5], [0.5, [67], 0.5], [1, [69], 1], [2, [72], 0.5], [2.5, [74], 0.5], [3, [76], 1.4], [4.5, [74], 0.5], [5, [72], 0.5], [5.5, [69], 0.5], [6, [67], 0.5], [6.5, [69], 1.5]] },
};

// Eksik ya da bozuk ayarı geçerli hale getirir.
function fitRig(spec, wanted = {}) {
  return Object.fromEntries(CHAIN.map(id => {
    const { fixed, models, knobs } = spec[id];
    const given = wanted?.[id] ?? {};
    const stage = { on: Boolean(fixed || given.on) };
    if (models) stage.model = Object.hasOwn(models, given.model) ? given.model : Object.keys(models)[0];
    for (const [name, [, normal]] of Object.entries(knobs)) stage[name] = Number.isFinite(given[name]) ? Math.min(10, Math.max(0, given[name])) : normal;
    return [id, stage];
  }));
}
const presetRig = (spec, preset) => fitRig(spec, { cab: { on: true }, ...preset, ...(preset.cab && { cab: { on: true, ...preset.cab } }) });

// Dokunarak, sürükleyerek ya da klavyeyle çevrilen düğme.
function dial(name, value, change) {
  const face = knobFace(value);
  const text = el('output', {}, decimal(value));
  const range = el('input', { type: 'range', min: 0, max: 10, step: 0.1, value });
  const update = () => {
    $('.hand', face).setAttribute('transform', knobTurn(range.value));
    text.textContent = decimal(Math.round(range.value * 10) / 10);
    change(Number(range.value));
  };
  range.addEventListener('input', update);
  let from;
  face.addEventListener('pointerdown', event => {
    from = [event.clientY, Number(range.value)];
    face.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  face.addEventListener('pointermove', event => {
    if (!from) return;
    range.value = from[1] + (from[0] - event.clientY) / 15;
    update();
  });
  for (const end of ['pointerup', 'pointercancel']) face.addEventListener(end, () => { from = undefined; });
  return el('label', { class: 'dial' }, face, text, el('span', {}, name), range);
}

let buildTone; // ton sayfasındaki şarkı ayarı da buradan kurdurur

async function ampView() {
  const spec = await (await fetch('/web/rig.json')).json();
  const read = (key, empty) => { try { return JSON.parse(localStorage.getItem(key)) ?? empty; } catch { return empty; } };
  const kept = read('amfi', {});
  let rig = kept.rig ? fitRig(spec, kept.rig) : presetRig(spec, PRESETS[3][1]);
  let trims = kept.trims ?? {}; // girişin adı -> kazanç
  const own = read('tonlarim', {});
  let context, node, stream, inputName, demo;

  const remember = () => localStorage.setItem('amfi', JSON.stringify({ rig, trims, output: output.value }));
  const send = () => { node?.port.postMessage({ rig }); remember(); };

  /* Ses */

  const status = el('p', { class: 'status', role: 'status' });
  const live = el('button', { type: 'button', class: 'primary' }, 'Gitarını bağla');
  const demoButton = el('button', { type: 'button' }, '▶ Örnek çal');
  const demoKind = picker(Object.entries(DEMOS).map(([id, d]) => [id, d.name]), () => { if (demo) playDemo(); });
  demoKind.setAttribute('aria-label', t('Örnek'));
  const input = el('select', {});
  const inputField = field('Ses girişi', input);
  const output = el('select', {}, el('option', { value: '' }, 'Varsayılan çıkış'));
  const outputField = field('Ses çıkışı', output);
  inputField.hidden = outputField.hidden = true;
  const level = el('meter', { min: -60, max: 0, low: -30, high: -4, optimum: -12, value: -60, 'aria-label': 'Giriş seviyesi' });
  const calibrate = el('button', { type: 'button' }, 'Giriş seviyesini ölç');
  const delayText = el('span', { class: 'muted' });
  const lively = el('div', { class: 'actions', hidden: '' }, level, calibrate, delayText);
  let heard = () => {};

  const open = async () => {
    if (!context) {
      const made = new AudioContext({ latencyHint: 0 });
      await made.audioWorklet.addModule('/web/rig-dsp.js');
      node = new AudioWorkletNode(made, 'rig', { numberOfInputs: 1, outputChannelCount: [2], channelCount: 1, channelCountMode: 'explicit' });
      node.connect(made.destination);
      let peak = 0;
      node.port.onmessage = ({ data }) => {
        peak = Math.max(data, peak * 0.93);
        level.value = 20 * Math.log10(Math.max(peak, 0.001));
        heard(data);
      };
      context = made;
      node.port.postMessage({ rig });
      await useOutput();
    }
    await context.resume();
  };
  const rest = () => { // hiçbir şey çalmıyorsa ses kartını bırak; yankı önce sönsün
    if (!stream && !demo) setTimeout(() => { if (!stream && !demo) context?.suspend(); }, 3000);
  };
  const useOutput = async () => {
    if (!context?.setSinkId) return;
    try { await context.setSinkId(output.value); } catch { output.value = ''; await context.setSinkId(''); }
  };
  const listOutputs = async () => {
    if (!('setSinkId' in AudioContext.prototype)) return;
    const found = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput' && d.label && !['default', 'communications'].includes(d.deviceId));
    const wanted = output.value || kept.output;
    output.replaceChildren(el('option', { value: '' }, 'Varsayılan çıkış'), ...found.map(d => el('option', { value: d.deviceId }, d.label)));
    output.value = found.some(d => d.deviceId === wanted) ? wanted : '';
    outputField.hidden = !found.length;
    await useOutput();
  };
  output.addEventListener('change', () => { useOutput(); remember(); });

  const mark = () => {
    live.textContent = t(stream ? '■ Gitarı kapat' : 'Gitarını bağla');
    lively.hidden = !stream;
    $('.rail a[href="#ton"]').classList.toggle('live', Boolean(stream));
  };
  const disconnect = () => {
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    heard = () => {};
    mark();
    rest();
  };
  const connect = async deviceId => {
    disconnect();
    live.disabled = true;
    say(status, 'Ses girişi açılıyor');
    try {
      await open();
      const { stream: opened, inputs, chosen } = await openChosen(deviceId, { latency: { ideal: 0 } });
      stream = opened;
      const track = stream.getAudioTracks()[0];
      track.addEventListener('ended', () => {
        if (stream !== opened) return;
        disconnect();
        say(status, 'Ses girişinin bağlantısı koptu. Yeniden bağlayıp tekrar dene.', true);
      });
      input.replaceChildren(...inputs.map(d => el('option', { value: d.deviceId }, d.label || 'Adsız giriş')));
      input.value = chosen.deviceId;
      inputField.hidden = false;
      inputName = chosen.label;
      context.createMediaStreamSource(stream).connect(node);
      node.port.postMessage({ trim: trims[inputName] ?? 1 });
      await listOutputs();
      mark();
      const wait = 1000 * ((track.getSettings().latency ?? 0) + context.baseLatency + (context.outputLatency || 0));
      delayText.textContent = t`Gecikme yaklaşık ${Math.round(wait)} ms`;
      say(status, trims[inputName] ? '' : 'Bağlandı. Şimdi "Giriş seviyesini ölç"e bas, ton gitarına göre otursun.');
    } catch (error) {
      disconnect();
      say(status, error.name === 'NotAllowedError' ? 'Ses girişi izni verilmedi. Adres çubuğundan izin ver ve yeniden dene.'
        : t`Ses girişi açılamadı. Başka bir program kullanıyor olabilir: ${error.message}`, true);
    }
    live.disabled = false;
  };
  live.addEventListener('click', () => {
    if (stream) { disconnect(); say(status); } else connect();
  });
  input.addEventListener('change', () => {
    localStorage.setItem('kayit', JSON.stringify({ ...read('kayit', {}), input: input.selectedOptions[0].textContent }));
    connect(input.value);
  });

  calibrate.addEventListener('click', () => {
    const before = trims[inputName] ?? 1;
    let loudest = 0;
    calibrate.disabled = true;
    say(status, 'Dinliyorum: 5 saniye boyunca normalde vurduğun gibi, kuvvetli çal.');
    heard = peak => { loudest = Math.max(loudest, peak / before); };
    const mine = stream;
    setTimeout(() => {
      calibrate.disabled = false;
      if (stream !== mine) return;
      heard = () => {};
      if (loudest < 0.004) { say(status, 'Ses gelmedi. Gitarın sesini aç ve doğru girişi seçtiğine bak.', true); return; }
      trims = { ...trims, [inputName]: Math.min(30, Math.max(0.1, NOMINAL / loudest)) };
      node.port.postMessage({ trim: trims[inputName] });
      remember();
      say(status, loudest > 0.98 ? 'Giriş çok yüksek, ses bozuluyor. Ses kartında ya da amfide seviyeyi kıs ve yeniden ölç.' : 'Seviye ayarlandı.', loudest > 0.98);
    }, 5000);
  });

  const stopDemo = () => {
    clearTimeout(demo?.timer);
    demo?.sources.forEach(s => s.stop());
    demo = undefined;
    demoButton.textContent = t('▶ Örnek çal');
    rest();
  };
  const playDemo = async () => {
    stopDemo();
    const mine = demo = { sources: [] };
    demoButton.textContent = t('■ Örneği durdur');
    try {
      await open();
      if (!recordings.elektro) await loadGuitars();
      if (!recordings.elektro) throw new Error(t('Gitar kaydı yüklenemedi.'));
    } catch (error) {
      if (demo === mine) stopDemo();
      say(status, error.message, true);
      return;
    }
    const { bpm, beats, notes } = DEMOS[demoKind.value];
    const beat = 60 / bpm;
    let at = context.currentTime + 0.1;
    const round = () => {
      if (demo !== mine) return;
      mine.sources = notes().flatMap(([time, midis, length]) => midis.map((midi, i) =>
        recordedNote(context, 'elektro', midi, at + time * beat + i * 0.012, midis.length > 2 ? 0.28 : 0.42, node, length * beat)));
      at += beats * beat;
      mine.timer = setTimeout(round, (at - context.currentTime - 0.3) * 1000);
    };
    if (demo === mine) round();
  };
  demoButton.addEventListener('click', () => { if (demo) stopDemo(); else playDemo(); });

  /* Düğmeler */

  const board = el('div', { class: 'rig' });
  const draw = () => {
    board.replaceChildren(...CHAIN.map(id => {
      const { name, fixed, models, knobs } = spec[id];
      const stage = rig[id];
      const foot = el('button', { type: 'button', class: 'foot', 'aria-pressed': String(stage.on), onclick: () => {
        stage.on = !stage.on;
        foot.setAttribute('aria-pressed', String(stage.on));
        box.classList.toggle('off', !stage.on);
        send();
      } }, name);
      const model = models && picker(Object.entries(models), () => { stage.model = model.value; send(); });
      if (model) {
        model.value = stage.model;
        model.setAttribute('aria-label', `${t(name)}: ${t('Model')}`);
      }
      const box = el('section', { class: `unit ${id}${stage.on ? '' : ' off'}` },
        el('header', {}, fixed ? el('h3', {}, name) : foot, model),
        el('div', { class: 'dials' }, Object.entries(knobs).map(([key, [label]]) => dial(label, stage[key], value => { stage[key] = value; send(); }))));
      return box;
    }));
  };
  const use = next => { rig = fitRig(spec, next); draw(); send(); };

  /* Hazır ve kayıtlı tonlar */

  const list = el('select', {});
  const remove = el('button', { type: 'button', hidden: '' }, 'Sil');
  const fill = chosen => {
    const group = (label, options) => el('optgroup', { label: t(label) }, options);
    const mine = Object.keys(own).map(name => { const o = el('option', { value: `own:${name}` }); o.textContent = name; return o; }); // ad çevrilmesin
    list.replaceChildren(el('option', { value: '' }, 'Seç'), ...(mine.length ? [group('Kaydettiklerin', mine)] : []),
      group('Hazır tonlar', PRESETS.map(([name], i) => el('option', { value: i }, name))));
    list.value = chosen ?? '';
    remove.hidden = !list.value.startsWith('own:');
  };
  list.addEventListener('change', () => {
    remove.hidden = !list.value.startsWith('own:');
    if (list.value === '') return;
    use(list.value.startsWith('own:') ? own[list.value.slice(4)] : presetRig(spec, PRESETS[list.value][1]));
  });
  const title = el('input', { maxlength: 60, placeholder: 'Tonun adı', 'aria-label': 'Tonun adı' });
  const saver = el('form', { class: 'actions' }, title, el('button', {}, 'Bu tonu kaydet'));
  const saveOwn = () => localStorage.setItem('tonlarim', JSON.stringify(own));
  saver.addEventListener('submit', event => {
    event.preventDefault();
    const name = title.value.trim();
    if (!name) { title.focus(); return; }
    own[name] = structuredClone(rig);
    saveOwn();
    title.value = '';
    fill(`own:${name}`);
  });
  remove.addEventListener('click', () => { delete own[list.value.slice(4)]; saveOwn(); fill(); });

  /* Yazıyla ton */

  const words = el('textarea', { rows: 2, maxlength: 400, required: '', placeholder: 'Örnek: 80\'ler thrash ritmi, palm mute sıkı olsun, az reverb' });
  const reason = el('p', { hidden: '' });
  const asking = el('p', { class: 'status', role: 'status' });
  let before;
  const undo = el('button', { type: 'button', hidden: '', onclick: () => { use(before); fill(); undo.hidden = reason.hidden = true; } }, 'Geri al');
  const asked = el('form', { class: 'cards' }, field('Nasıl bir ton istiyorsun?', words),
    el('div', { class: 'actions' }, el('button', { class: 'primary', value: 'new' }, 'Tonu kur'), el('button', { value: 'change' }, 'Şu anki tonu buna göre değiştir'), undo), asking, reason);
  const make = async (text, change) => {
    asked.inert = true;
    await wait(asking, 'Yapay zekâ düğmeleri ayarlıyor', async () => {
      const made = await sendJson('rigs', 'POST', { text, rig: change ? rig : null });
      before = structuredClone(rig);
      use(made.rig);
      fill();
      if (!title.value) title.value = made.title;
      reason.textContent = made.why;
      reason.hidden = undo.hidden = false;
    });
    asked.inert = false;
  };
  asked.addEventListener('submit', event => {
    event.preventDefault();
    if (words.value.trim()) make(words.value.trim(), event.submitter?.value === 'change');
  });
  buildTone = text => { words.value = text; make(text, false); };

  draw();
  fill();
  navigator.mediaDevices?.addEventListener('devicechange', () => { if (stream) listOutputs(); });
  return el('div', { class: 'cards amp-page' },
    el('p', { class: 'lead' }, 'Amfin ve pedalların bilgisayarın içinde. Gitarını ses kartına ya da USB\'li amfine tak, bu tonla çal.'),
    el('div', { class: 'actions' }, live, demoButton, demoKind),
    el('div', { class: 'pair' }, inputField, outputField), lively, status,
    asked,
    el('div', { class: 'actions tones' }, field('Tonlar', list), remove, saver),
    board,
    el('details', {}, el('summary', {}, 'Ses gecikiyor, ötüyor ya da çift duyuluyor'), el('ul', {},
      el('li', {}, 'Kulaklık tak. Mikrofonla ve hoparlörle çalarsan ses döner, öter.'),
      el('li', {}, 'USB\'li amfiden bağlanıyorsan amfiyi temiz kanala al ve efektlerini kapat; yoksa iki amfi üst üste biner.'),
      el('li', {}, 'Bluetooth kulaklık sesi çok geciktirir, kablolu kullan. En düşük gecikme için girişi ve çıkışı aynı ses kartından seç.'),
      el('li', {}, 'Amfi açıkken başka sayfaya geçebilirsin; tab çalışırken de bu tonu duyarsın. Kayda gitarının işlenmemiş sesi girer.'))));
}

// Ton bölümü ilk açıldığında bir kez kurulur.
let toneOpened;
function openTone() {
  toneOpened ??= ampView().then(amp => $('#tone-tabs').append(tabs('Ton', [['Yazılım amfisi', amp], ['Kendi amfine ayar', $('#song-tone')]])))
    .catch(error => { toneOpened = undefined; $('#song-tone').hidden = false; say($('#song-tone .status'), error.message, true); });
  return toneOpened;
}
