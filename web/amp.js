/* Yazılım amfisi: gitarın sesi rig-dsp.js'ten geçip çalınır. Ses kaydedilmez, bilgisayardan çıkmaz. */

const CHAIN = ['gate', 'wah', 'comp', 'boost', 'drive', 'amp', 'cab', 'eq', 'mod', 'delay', 'reverb']; // alışılmış sıra
const NOMINAL = 0.35; // düğmelerin göre ayarlandığı giriş tepesi
// Windows USB'li amfiye de "Mikrofon" der; yalnızca kesin mikrofon ya da sanal kablo olanlar.
const ROOM_MIC = /array|dizi|webcam|voice\.?ai|headset|kulaklık|hands-free/i;

// Yazılmayan her şey rig.json'daki başlangıç değerinde ve takılı değildir. order yoksa sıra CHAIN'deki gibidir.
const PRESETS = [
  ['Temiz, ferah', { comp: { on: true }, amp: { model: 'clean', gain: 4, treble: 6 }, cab: { model: '2x12' }, mod: { on: true, model: 'chorus', depth: 3 }, reverb: { on: true, size: 5, mix: 4 } }],
  ['Funk ritim', { comp: { on: true, amount: 6 }, amp: { model: 'clean', gain: 4, bass: 4, mid: 6, treble: 6 }, cab: { model: '1x12', mic: 6 }, reverb: { on: true, size: 2, mix: 2 } }],
  ['Blues, vurunca kırılan', { drive: { on: true, model: 'overdrive', gain: 2, level: 6 }, amp: { model: 'edge', gain: 5, mid: 6 }, cab: { model: '1x12' }, reverb: { on: true, size: 4, mix: 3 } }],
  ['Klasik rock crunch', { gate: { on: true }, amp: { model: 'crunch', gain: 5, mid: 6, treble: 6 }, cab: { model: '4x12' }, reverb: { on: true, size: 3, mix: 2 } }],
  ['Uzun solo', { gate: { on: true }, drive: { on: true, model: 'overdrive', gain: 3, level: 6 }, amp: { model: 'lead', gain: 6, mid: 7 }, cab: { model: '4x12' }, delay: { on: true, time: 4, repeats: 3, mix: 3 }, reverb: { on: true, size: 5, mix: 3 } }],
  ['Thrash ritim', { gate: { on: true, level: 5 }, drive: { on: true, model: 'overdrive', gain: 1, tone: 6, level: 7 }, amp: { model: 'modern', gain: 5, bass: 6, mid: 3, treble: 6, presence: 6 }, cab: { model: '4x12', mic: 6 } }],
  ['Modern metal, sıkı', { gate: { on: true, level: 6 }, drive: { on: true, model: 'overdrive', gain: 1, tone: 6, level: 8 }, amp: { model: 'modern', gain: 6, bass: 5, mid: 5, treble: 6 }, cab: { model: '4x12' } }],
  ['Grunge duvarı', { gate: { on: true }, drive: { on: true, model: 'distortion', gain: 6, tone: 5 }, amp: { model: 'edge', gain: 4, mid: 4 }, cab: { model: '4x12' }, mod: { on: true, model: 'chorus', rate: 2, depth: 2 } }],
  ['Fuzz, stoner', { gate: { on: true }, drive: { on: true, model: 'fuzz', gain: 6, tone: 4 }, amp: { model: 'crunch', gain: 3, bass: 7 }, cab: { model: '4x12v' } }],
  ['Van Halen tarzı, phaser önde', { gate: { on: true }, mod: { on: true, model: 'phaser', rate: 2, depth: 6 }, amp: { model: 'crunch', gain: 8, mid: 6, treble: 6 }, cab: { model: '4x12v' }, delay: { on: true, model: 'tape', time: 3, repeats: 2, mix: 2 }, reverb: { on: true, model: 'plate', size: 4, mix: 3 }, order: ['gate', 'mod', 'amp', 'cab', 'delay', 'reverb'] }],
  ['Pink Floyd tarzı solo', { gate: { on: true }, comp: { on: true }, drive: { on: true, model: 'muff', gain: 5, tone: 5 }, amp: { model: 'hiwatt', gain: 4, mid: 6 }, cab: { model: '4x12v' }, delay: { on: true, model: 'digital', time: 4, repeats: 4, mix: 4 }, reverb: { on: true, model: 'hall', size: 6, mix: 3 } }],
  ['İsveç death metali', { gate: { on: true, level: 6 }, drive: { on: true, model: 'hm2', gain: 9, tone: 7, level: 6 }, amp: { model: 'jcm', gain: 4, mid: 6 }, cab: { model: '4x12' } }],
  ['Parlak İngiliz çınlaması', { comp: { on: true, amount: 3 }, amp: { model: 'chime', gain: 5, treble: 6 }, cab: { model: '2x12' }, delay: { on: true, time: 3, repeats: 4, mix: 4 }, reverb: { on: true, model: 'plate', size: 4, mix: 3 } }],
  ['Surf', { amp: { model: 'clean', gain: 4, treble: 7 }, cab: { model: '1x12' }, mod: { on: true, model: 'tremolo', rate: 6, depth: 4 }, reverb: { on: true, model: 'spring', size: 6, mix: 7 } }],
  ['Uzay, ambient', { comp: { on: true }, amp: { model: 'clean', gain: 4 }, cab: { model: '2x12' }, mod: { on: true, model: 'phaser', rate: 1, depth: 6 }, delay: { on: true, time: 5, repeats: 6, mix: 5 }, reverb: { on: true, size: 9, mix: 7 } }],
];

// Örnek çalışlar gerçek kayıtlarla çalınır: [vuruş, notalar, uzunluk].
const chordOf = (pc, type) => shapeMidis(chordShapes(pc, type)[0].frets);
const DEMOS = {
  riff: { name: 'Riff', bpm: 112, beats: 8, notes: () => [[0, [40], 0.4], [0.5, [40], 0.4], [1, [43, 50], 0.45], [1.5, [40], 0.4], [2, [45, 52], 0.9], [3, [40], 0.4], [3.5, [46, 53], 0.45],
    [4, [40], 0.4], [4.5, [40], 0.4], [5, [45, 52], 0.45], [5.5, [40], 0.4], [6, [43, 50], 1.9]] },
  kesik: { name: 'Kısa vuruşlar', bpm: 100, beats: 8, notes: () => [0, 4].flatMap(at => [[at, [40, 47, 52], 0.3], [at + 0.5, [40, 47, 52], 0.3], [at + 1, [43, 50, 55], 0.5]]) },
  akor: { name: 'Akorlar', bpm: 92, beats: 8, notes: () => [[0, chordOf(9, 'min'), 1.9], [2, chordOf(5, 'maj'), 1.9], [4, chordOf(0, 'maj'), 1.9], [6, chordOf(7, 'maj'), 1.9]] },
  solo: { name: 'Solo', bpm: 88, beats: 8, notes: () => [[0, [64], 0.5], [0.5, [67], 0.5], [1, [69], 1], [2, [72], 0.5], [2.5, [74], 0.5], [3, [76], 1.4], [4.5, [74], 0.5], [5, [72], 0.5], [5.5, [69], 0.5], [6, [67], 0.5], [6.5, [69], 1.5]] },
};

// Eksik ya da bozuk ayarı geçerli hale getirir.
function fitRig(spec, wanted = {}) {
  const rig = Object.fromEntries(CHAIN.map(id => {
    const { fixed, models, knobs } = spec[id];
    const given = wanted?.[id] ?? {};
    const stage = { on: Boolean(fixed || given.on) };
    if (models) stage.model = Object.hasOwn(models, given.model) ? given.model : Object.keys(models)[0];
    for (const [name, [, normal]] of Object.entries(knobs)) stage[name] = Number.isFinite(given[name]) ? Math.min(10, Math.max(0, given[name])) : normal;
    return [id, stage];
  }));
  rig.order = Array.isArray(wanted?.order) ? [...new Set(wanted.order)].filter(id => CHAIN.includes(id)) : CHAIN.filter(id => rig[id].on);
  rig.wet = wanted?.wet === true && !rig.order.includes('amp');
  rig.out = Number.isFinite(wanted?.out) ? Math.min(10, Math.max(0, wanted.out)) : 5;
  return rig;
}
// Ton nereden geliyor: 'panel' buradaki amfi, 'usb' kendi amfin (bütün ses buradan), 'wet' kendi amfin (buradan yalnızca efekt).
const sourceOf = rig => (rig.order.includes('amp') ? 'panel' : rig.wet ? 'wet' : 'usb');
function withSource(rig, source) {
  if (source === sourceOf(rig)) return rig;
  const order = source === 'panel' ? placed(placed(rig.order, 'amp'), 'cab') : rig.order.filter(id => !['amp', 'cab'].includes(id));
  return { ...rig, order, wet: source === 'wet', cab: { ...rig.cab, on: source === 'panel' || rig.cab.on } };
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
  const channels = kept.channels ?? {}; // girişin adı -> yalnızca bu kanal
  const own = read('tonlarim', {});
  let context, node, stream, inputName, demo, plug;

  const remember = () => localStorage.setItem('amfi', JSON.stringify({ rig, trims, output: output.value, channels }));
  const send = () => {
    if (demo?.turns) stopDemo(); // karşılaştırılan sıra artık eski
    node?.port.postMessage({ rig });
    remember();
  };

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
  inputField.classList.add('input-field');
  inputField.hidden = outputField.hidden = true;
  const level = el('meter', { min: -60, max: 0, low: -30, high: -4, optimum: -12, value: -60, 'aria-label': 'Giriş seviyesi' });
  const calibrate = el('button', { type: 'button' }, 'Giriş seviyesini ölç');
  const delayText = el('span', { class: 'muted' });
  const channel = picker([['', 'Hepsi karışık']], () => { tap(); remember(); });
  channel.setAttribute('aria-label', t('Giriş kanalı'));
  const lively = el('div', { class: 'actions', hidden: '' }, level, channel, calibrate, delayText);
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

  // USB'li amfi ham ve işlenmiş sesi ayrı kanallardan verebilir; seçilen kanal çalınır.
  const tap = () => {
    if (!stream) return;
    plug?.disconnect();
    plug = context.createMediaStreamSource(stream);
    const wanted = channel.value;
    channels[inputName] = wanted;
    if (wanted === '') { plug.connect(node); return; }
    const split = context.createChannelSplitter(channel.options.length - 1);
    plug.connect(split);
    split.connect(node, Number(wanted));
  };
  const mark = () => {
    live.textContent = t(stream ? '■ Gitarı kapat' : 'Gitarını bağla');
    lively.hidden = !stream;
    pedals.box.classList.toggle('playing', Boolean(stream || demo));
    $('.rail a[href="#ton"]').classList.toggle('live', Boolean(stream));
  };
  const disconnect = () => {
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
    plug?.disconnect();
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
      const { stream: opened, inputs, chosen } = await openChosen(deviceId, { latency: { ideal: 0 }, channelCount: { ideal: 8 } }, true);
      input.replaceChildren(el('option', { value: '' }, 'Giriş seç'), ...inputs.map(d => el('option', { value: d.deviceId }, d.label || 'Adsız giriş')));
      input.value = chosen?.deviceId ?? '';
      inputField.hidden = false;
      inputField.classList.toggle('waiting', !chosen);
      if (!chosen) {
        live.disabled = false;
        rest();
        const last = read('kayit', {}).input;
        say(status, last ? t`Son kullandığın giriş bağlı değil: ${last}. Onu bağla ya da listeden başka bir giriş seç.` : 'Gitarının takılı olduğu girişi listeden seç: ses kartı ya da USB ile bağlı amfi.', true);
        return;
      }
      stream = opened;
      const track = stream.getAudioTracks()[0];
      track.addEventListener('ended', () => {
        if (stream !== opened) return;
        disconnect();
        say(status, 'Ses girişinin bağlantısı koptu. Yeniden bağlayıp tekrar dene.', true);
      });
      inputName = chosen.label;
      const count = track.getSettings().channelCount ?? 1;
      channel.replaceChildren(el('option', { value: '' }, 'Hepsi karışık'), ...Array.from({ length: count }, (_, i) => el('option', { value: i }, t`Yalnızca ${i + 1}. kanal`)));
      channel.value = Number(channels[inputName]) < count ? channels[inputName] : '';
      channel.hidden = count < 2;
      tap();
      node.port.postMessage({ trim: trims[inputName] ?? 1 });
      await listOutputs();
      mark();
      const wait = 1000 * ((track.getSettings().latency ?? 0) + context.baseLatency + (context.outputLatency || 0));
      delayText.textContent = t`Gecikme yaklaşık ${Math.round(wait)} ms`;
      if (ROOM_MIC.test(inputName)) say(status, t`Bu bir mikrofon: ${inputName}. Gitarın değil odanın sesi gelir, amfiden geçince uğultu ve cızırtı olur. Amfini ya da ses kartını bağlayıp listeden onu seç.`, true);
      else say(status, trims[inputName] ? t`Dinlenen giriş: ${inputName}` : t`Dinlenen giriş: ${inputName}. Şimdi "Giriş seviyesini ölç"e bas, ton gitarına göre otursun.`);
      let loudest = 0;
      const watch = heard = peak => { loudest = Math.max(loudest, peak / (trims[inputName] ?? 1)); };
      setTimeout(() => {
        if (stream === opened && heard === watch && !ROOM_MIC.test(inputName) && loudest < 0.01) say(status, t`${inputName} girişinden gitar sesi gelmiyor. Gitarın sesini aç, kablosuna ve doğru girişi seçtiğine bak.`, true);
      }, 8000);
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
    if (!input.value) { disconnect(); return; }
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
      if (loudest < 0.01) { say(status, 'Ses gelmedi. Gitarın sesini aç ve doğru girişi seçtiğine bak.', true); return; } // yalnızca dip gürültüsü
      trims = { ...trims, [inputName]: Math.min(30, Math.max(0.1, NOMINAL / loudest)) };
      node.port.postMessage({ trim: trims[inputName] });
      remember();
      say(status, loudest > 0.98 ? 'Giriş çok yüksek, ses bozuluyor. Ses kartında ya da amfide seviyeyi kıs ve yeniden ölç.' : 'Seviye ayarlandı.', loudest > 0.98);
    }, 5000);
  });

  const stopDemo = () => {
    clearTimeout(demo?.timer);
    if (demo?.turns) {
      clearTimeout(demo.flip);
      node?.port.postMessage({ rig });
      say(status);
    }
    demo?.sources.forEach(s => s.stop());
    demo = undefined;
    demoButton.textContent = t('▶ Örnek çal');
    mark();
    rest();
  };
  // turns: [[ad, ton], ...] verilirse örnek her turda sıradaki tonla çalınır.
  const playDemo = async (turns, kind = demoKind.value) => {
    stopDemo();
    const mine = demo = { sources: [], turns };
    demoButton.textContent = t('■ Örneği durdur');
    mark();
    try {
      await open();
      if (!recordings.elektro) await loadGuitars();
      if (!recordings.elektro) throw new Error(t('Gitar kaydı yüklenemedi.'));
    } catch (error) {
      if (demo === mine) stopDemo();
      say(status, error.message, true);
      return;
    }
    const { bpm, beats, notes } = DEMOS[kind];
    const beat = 60 / bpm;
    let count = 0;
    let at = context.currentTime + 0.1;
    const round = () => {
      if (demo !== mine) return;
      if (turns) {
        const [name, sounding] = turns[count++ % turns.length];
        mine.flip = setTimeout(() => { node.port.postMessage({ rig: sounding }); say(status, t`Şimdi çalan: ${t(name)}`); }, (at - context.currentTime - 0.08) * 1000);
      }
      mine.sources = notes().flatMap(([time, midis, length]) => midis.map((midi, i) =>
        recordedNote(context, 'elektro', midi, at + time * beat + i * 0.012, midis.length > 2 ? 0.28 : 0.42, node, length * beat)));
      at += beats * beat;
      mine.timer = setTimeout(round, (at - context.currentTime - 0.3) * 1000);
    };
    if (demo === mine) round();
  };
  demoButton.addEventListener('click', () => { if (demo) stopDemo(); else playDemo(); });

  /* Düğmeler */

  const source = picker([['panel', 'Buradaki amfi'], ['usb', 'Kendi amfim, bütün ses buradan duyulsun'], ['wet', 'Kendi amfim çalsın, buradan yalnızca efekt gelsin']],
    () => use(rig, source.value));
  const guide = el('p', { class: 'muted' });
  const GUIDES = {
    panel: 'Gitarın sesi temiz gelmeli. USB\'li amfi kullanıyorsan amfiyi temiz kanala al ve efektlerini kapat.',
    usb: 'Tonu amfinde ya da onun programında kur, USB\'den bağla. Pedallar amfiden sonra gelir: delay, reverb, chorus ve ekolayzer iyi gider. Drive pedalları amfinin önüne geçemez, temiz tonda dene. Kulaklığı bilgisayara tak ve amfinin hoparlörünü kıs.',
    wet: 'Amfinin hoparlörü asıl sesi gecikmeden verir, bilgisayar yalnızca chorus, delay ve reverb\'ü ekler. Bilgisayarın sesini ayrı bir hoparlöre ver. Ses büyüyüp dönmeye başlarsa çıkışı kıs ve amfini çıkış olarak seçme.',
  };
  const pedals = pedalBoard({ spec, get: () => rig, change: send, listen: playDemo, reorder: order => { rig = { ...rig, order }; for (const id of order) if (!plugged.includes(id)) rig[id].on = true; draw(); send(); } });
  let plugged;
  const draw = () => {
    plugged = rig.order;
    source.value = sourceOf(rig);
    guide.textContent = t(GUIDES[source.value]);
    pedals.draw();
  };
  // Hazır ton ve yapay zekâ, seçili ton kaynağını değiştirmez.
  const use = (next, from = sourceOf(rig)) => { rig = withSource(fitRig(spec, next), from); draw(); send(); };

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
    if (!list.value.startsWith('own:')) { use(presetRig(spec, PRESETS[list.value][1])); return; }
    const mine = fitRig(spec, own[list.value.slice(4)]);
    use(mine, sourceOf(mine));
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
  const undo = el('button', { type: 'button', hidden: '', onclick: () => { use(before, sourceOf(before)); fill(); undo.hidden = reason.hidden = true; } }, 'Geri al');
  const asked = el('form', { class: 'cards' }, field('Nasıl bir ton istiyorsun?', words),
    el('div', { class: 'actions' }, el('button', { class: 'primary', value: 'new' }, 'Tonu kur'), el('button', { value: 'change' }, 'Şu anki tonu buna göre değiştir'), undo), asking, reason);
  const make = async (text, change) => {
    asked.inert = true;
    await wait(asking, 'Yapay zekâ düğmeleri ayarlıyor', async () => {
      const made = await sendJson('rigs', 'POST', { text, rig: change ? rig : null, own: sourceOf(rig) !== 'panel' });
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
    field('Ton nereden gelsin?', source), guide,
    el('div', { class: 'actions tones' }, field('Tonlar', list), remove, saver),
    pedals.box,
    asked,
    el('details', {}, el('summary', {}, 'Ses gecikiyor, ötüyor ya da çift duyuluyor'), el('ul', {},
      el('li', {}, 'Kulaklık tak. Mikrofonla ve hoparlörle çalarsan ses döner, öter.'),
      el('li', {}, 'Buradaki amfiyi seçtiysen USB\'li amfini temiz kanala al ve efektlerini kapat; yoksa iki amfi üst üste biner.'),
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
