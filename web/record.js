/* Gitar kaydı (ses kartı, amfi ya da mikrofon): tab akarken sesi alır, bitince analize gönderir. app.js'teki yardımcıları kullanır. */

const WEAK = -30; // dB; altında kalan gitar sesi zayıf sayılır
const SILENT = 0.003; // bu seviyenin altı kablo gürültüsü sayılır
const EDGE = 48; // piksel; başlangıç ölçüsünün solunda kalan pay

const isGuitar = track => !track.staves[0].isPercussion && track.playbackInfo.program >= 24 && track.playbackInfo.program <= 31;

// Ses işleme kapalı olmalı: tarayıcının gürültü engelleme ve otomatik seviyesi gitarı bozar.
const openInput = (deviceId, more) => navigator.mediaDevices.getUserMedia({
  audio: {
    deviceId: deviceId ? { exact: deviceId } : undefined,
    echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...more,
  },
});

const listInputs = async () => (await navigator.mediaDevices.enumerateDevices())
  .filter(d => d.kind === 'audioinput' && !['default', 'communications'].includes(d.deviceId));

let closeRecorder = () => {};
let pressRecord; // boşluk tuşunun yapacağı iş; yoksa tuş sayfayı kaydırır

// again: çalınacak kanal ve ölçüler; start varsa ekran hazır olunca kayıt hemen başlar.
// test: seviye testi parçası { id, how }; hız ve ölçüler sabittir, bitince teste dönülür.
function openRecorder(tabFile, again, test) {
  closeRecorder();
  pressRecord = () => { if (!go.disabled) go.click(); };
  const settings = JSON.parse(localStorage.getItem('kayit') ?? '{}');
  const remember = change => localStorage.setItem('kayit', JSON.stringify(Object.assign(settings, change)));

  const input = el('select', {});
  const inputField = el('label', { class: 'input-field' }, 'Ses girişi', input);
  const track = el('select', {});
  const part = el('select', {});
  const first = el('input', { type: 'number', min: 1, value: 1 });
  const last = el('input', { type: 'number', min: 1 });
  const speed = el('input', { type: 'range', min: 30, max: 110, step: 5, value: test ? 100 : settings.speed ?? 100 });
  const speedText = el('output', {}, t`%${speed.value}`);
  const metronome = el('input', { type: 'checkbox' });
  metronome.checked = settings.metronome ?? true;
  const backing = el('input', { type: 'checkbox' });
  backing.checked = settings.backing ?? true;
  const backingChoice = el('label', { class: 'check', hidden: '' }, backing, 'Backing track (kendi gitarın susar)');
  const loop = el('input', { type: 'checkbox' });
  loop.checked = !test && (settings.loop ?? false);
  const faster = el('input', { type: 'checkbox' });
  faster.checked = settings.faster ?? false;
  const fasterChoice = el('label', { class: 'check', hidden: !loop.checked && '' }, faster, 'Her turda %5 hızlan');
  const volume = el('input', { type: 'range', min: 0, max: 100, step: 5, value: settings.tabSound ?? 40 });
  const output = el('select', {});
  const film = el('input', { type: 'checkbox' });
  const camera = el('select', {});
  const cameraChoice = el('label', { hidden: '' }, 'Kamera', camera);
  const view = el('video', { muted: '', playsinline: '', autoplay: '' });
  const viewBox = el('div', { class: 'camera', hidden: '' }, view,
    el('p', { class: 'muted' }, 'İki elin de görünsün: kamera yaklaşık 1 metre uzakta, göğüs hizasında dursun, ışık önden gelsin.'));
  const volumeText = el('output', {}, t`%${volume.value}`);
  const level = el('meter', { min: -60, max: 0, low: WEAK, high: -1, optimum: -12, value: -60, 'aria-label': 'Giriş sesi' });
  const levelText = el('span', { class: 'muted' });
  const status = el('p', { class: 'status', role: 'status' }, 'Tab hazırlanıyor');
  const go = el('button', { type: 'button', class: 'primary rec', disabled: '' }, 'Kaydı başlat');
  const hear = el('button', { type: 'button', disabled: '' }, 'Önce dinle');
  const paper = el('div', { class: 'paper' });
  const section = el('strong', {});
  const chord = el('span', { class: 'chord' });
  const tempo = el('span', {});
  const left = el('span', { class: 'left' });
  const neckBox = el('div', { class: 'neck-box' });
  const counter = el('div', { class: 'counter', 'aria-hidden': 'true', hidden: '' });
  const stage = el('div', { class: 'stage' }, el('div', { class: 'stage-head' }, section, chord, tempo, left), counter, paper, neckBox);
  const actions = el('div', { class: 'actions' }, go, hear);
  const soundFields = el('div', { class: 'fields' },
    el('label', { hidden: test && '' }, 'Gitar kanalı', track),
    el('div', { class: 'pair', hidden: test && '' }, el('label', {}, 'İlk ölçü', first), el('label', {}, 'Son ölçü', last)),
    el('label', {}, el('span', {}, 'Tab sesi ', volumeText), volume),
    el('label', {}, 'Tab nereden çalsın', output), cameraChoice);
  const soundSettings = el('details', { class: 'more boxed' }, el('summary', {}, 'Ses, kanal ve ölçü ayarları'), soundFields);
  const choices = el('fieldset', { class: 'record-choices' },
    el('div', { class: 'main-choices' },
      el('label', { hidden: test && '' }, 'Çalışacağın bölüm', part),
      el('label', { hidden: test && '' }, el('span', {}, 'Hız ', speedText), speed),
      el('label', { class: 'check', hidden: test && '' }, loop, 'Döngü'),
      fasterChoice,
      el('label', { class: 'check' }, metronome, 'Metronom'),
      el('label', { class: 'check' }, film, 'Ellerimi de çek'),
      backingChoice),
    inputField, soundSettings);

  $('#analysis').replaceChildren(...[
    test ? el('a', { class: 'back', href: '#program/yeni' }, '← Teste dön') : back('Vazgeç'),
    el('div', { class: 'head' }, el('h1', {}, tabFile.name.replace(/\.[^.]+$/, '')), el('div', { class: 'level' }, level, levelText)),
    test ? el('p', { class: 'lead test-how' }, test.how) : undefined, choices, viewBox, stage,
    test ? undefined : el('p', { class: 'muted tab-hint' }, 'Sarı ölçüden başlar. Başka yerden başlamak için tabı kaydır ya da bir ölçüye tıkla.'),
    el('div', { class: 'dock' }, actions, el('span', { class: 'muted' }, 'ya da boşluk tuşu'), status)].filter(Boolean));
  shown = undefined;
  window.location.hash = '#calisim/kayit';

  let picture; // açık kameranın görüntüsü
  let filming = false; // kamera açılıyor; kayıt onu beklesin
  let wanted, stream, context, frame, recorder, score, reached, result, heard, picked;
  let ready = false;
  let closed = false;
  const say = (text, error = false) => {
    status.textContent = t(text);
    status.classList.toggle('error', error);
  };

  const allow = () => {
    go.disabled = !(ready && stream) || filming;
    hear.disabled = !ready;
    if (again?.start && !go.disabled) {
      again.start = false;
      start();
    }
  };

  /* ----- Ses girişi ----- */

  const stopInput = () => {
    cancelAnimationFrame(frame);
    stream?.getTracks().forEach(t => t.stop());
    context?.close();
    stream = context = undefined;
    allow();
  };

  async function listen(deviceId) {
    stopInput();
    const opened = await openInput(deviceId);
    if (closed) {
      opened.getTracks().forEach(t => t.stop());
      return;
    }
    stream = opened;
    allow();
    context = new AudioContext();
    const analyser = new AnalyserNode(context, { fftSize: 2048 });
    context.createMediaStreamSource(stream).connect(analyser);
    const samples = new Float32Array(analyser.fftSize);
    let peak = 0;
    let heardAt = performance.now();
    let loudest = 0;
    const draw = () => {
      analyser.getFloatTimeDomainData(samples);
      const now = samples.reduce((most, x) => Math.max(most, Math.abs(x)), 0);
      peak = Math.max(now, peak * 0.95);
      // Kulak gibi dB ile gösterilir; doğrusal ölçekte normal gitar sesi neredeyse görünmez.
      const db = 20 * Math.log10(Math.max(peak, 0.001));
      level.value = db;
      loudest = Math.max(now, loudest * 0.998);
      if (now > SILENT) {
        heardAt = performance.now();
        heard = true;
      }
      levelText.textContent = t(peak > 0.98 ? 'Çok yüksek, ses bozuluyor. Giriş seviyesini kıs; mikrofonsa biraz uzaklaştır.'
        : performance.now() - heardAt > 3000 ? 'Ses gelmiyor. Gitarı çal; hâlâ yoksa ses girişini değiştir.'
          : loudest > SILENT && 20 * Math.log10(loudest) < WEAK ? 'Ses zayıf geliyor. Giriş seviyesini biraz aç; mikrofonsa yaklaştır. Olmazsa böyle de kaydedebilirsin.' : `${Math.round(db)} dB`);
      frame = requestAnimationFrame(draw);
    };
    draw();
  }

  /* ----- Kamera ----- */

  const stopCamera = () => {
    picture?.getTracks().forEach(t => t.stop());
    picture = view.srcObject = null;
    viewBox.hidden = cameraChoice.hidden = true;
  };

  async function openCamera(deviceId) {
    filming = true;
    allow();
    stopCamera();
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ video: {
        deviceId, // tam eşleşme istenmez: seçilen kamera sökülmüşse başkası açılsın
        width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 },
      } });
      if (closed || !film.checked) {
        opened.getTracks().forEach(t => t.stop());
        return;
      }
      picture = opened;
      const [track] = opened.getVideoTracks();
      track.addEventListener('ended', () => {
        if (picture !== opened) return;
        film.checked = false;
        stopCamera();
        say('Kamera bağlantısı koptu. Ses kaydı sürüyorsa devam eder.', true);
      });
      const cameras = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
      camera.replaceChildren(...cameras.map(d => el('option', { value: d.deviceId }, d.label || 'Adsız kamera')));
      camera.value = track.getSettings().deviceId ?? '';
      view.srcObject = opened;
      viewBox.hidden = cameraChoice.hidden = false;
      remember({ film: true, camera: camera.value });
      if (stream) say('Kamera açık. Görüntü ve gitar sesi birlikte kaydedilir.');
    } catch (error) {
      film.checked = false;
      say(error.name === 'NotAllowedError' ? 'Kamera izni verilmedi. Adres çubuğundan izin ver ya da yalnızca sesle kaydet.'
        : error.name === 'NotReadableError' ? 'Kamerayı başka bir program kullanıyor. Onu kapatıp yeniden dene ya da yalnızca sesle kaydet.'
          : t`Kamera açılamadı, yalnızca ses kaydedilir: ${error.message}`, true);
    } finally {
      filming = false;
      if (!closed) allow();
    }
  }
  film.addEventListener('change', () => {
    if (film.checked) openCamera();
    else {
      stopCamera();
      remember({ film: false });
    }
  });
  camera.addEventListener('change', () => openCamera(camera.value));

  // Son seçilen giriş hatırlanır. O takılı değilse başkasına sessizce geçilmez; ilk açılışta tek giriş varsa o seçilir.
  async function connect() {
    try {
      let inputs = await listInputs();
      if (!inputs.some(d => d.label)) {
        // Tarayıcı cihaz adlarını ancak izin verildikten sonra gösterir.
        (await openInput()).getTracks().forEach(t => t.stop());
        inputs = await listInputs();
      }
      if (closed) return;
      const chosen = inputs.find(d => d.deviceId === picked) ?? inputs.find(d => d.label && d.label === settings.input)
        ?? (!settings.input && inputs.length === 1 ? inputs[0] : undefined);
      input.replaceChildren(
        el('option', { value: '' }, 'Giriş seç'),
        ...inputs.map(d => el('option', { value: d.deviceId }, d.label || 'Adsız giriş')));
      input.value = chosen?.deviceId ?? '';
      inputField.classList.toggle('waiting', !chosen);
      if (!chosen) {
        stopInput();
        level.value = -60;
        levelText.textContent = '';
        say(settings.input ? t`Son kullandığın giriş bağlı değil: ${settings.input}. Onu bağla ya da yukarıdan başka bir giriş seç.`
          : 'Gitarının sesinin geldiği girişi yukarıdan seç: ses kartı, USB ile bağlı amfi ya da mikrofon.');
        return;
      }
      await listen(chosen.deviceId);
      say('Seçtiğin giriş kaydedilecek. Mikrofonsa kulaklık tak, yoksa tab sesi de kayda karışır.');
    } catch (error) {
      say(error.name === 'NotAllowedError' ? 'Ses girişi izni verilmedi. Tarayıcı ses kartı ve amfi için de mikrofon izni ister; adres çubuğundan izin ver ve kaydı yeniden aç.'
        : t`Ses girişi açılamadı. Başka bir program kullanıyor olabilir: ${error.message}`, true);
    }
  }

  input.addEventListener('change', () => {
    picked = input.value;
    remember({ input: picked ? input.selectedOptions[0].textContent : undefined });
    inputField.classList.toggle('waiting', !picked);
    if (!picked) connect();
    else {
      listen(picked).then(() => say('Seçtiğin giriş kaydedilecek. Mikrofonsa kulaklık tak, yoksa tab sesi de kayda karışır.'),
      error => say(t`Ses girişi açılamadı: ${error.message}`, true));
    }
  });
  async function listOutputs() {
    const outputs = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'audiooutput' && d.label);
    const real = outputs.filter(d => !['default', 'communications'].includes(d.deviceId));
    const usual = outputs.find(d => d.deviceId === 'default');
    const chosen = real.find(d => d.label === settings.output);
    output.replaceChildren(el('option', { value: '' }, usual ? usual.label : 'Windows\'un seçtiği çıkış'),
      ...real.map(d => el('option', { value: d.deviceId }, d.label)));
    output.value = chosen?.deviceId ?? '';
    await sendSound();
  }
  const sendSound = async () => {
    try {
      await player.setOutputDevice(output.value ? { deviceId: output.value, label: '', isDefault: false } : null);
    } catch (error) {
      say(t`Tab sesi bu çıkışa verilemedi: ${error.message}`, true);
    }
  };
  output.addEventListener('change', () => {
    remember({ output: output.value ? output.selectedOptions[0].textContent : undefined });
    sendSound();
  });

  // Kayıt sırasında giriş değiştirilmez, kayıt yarıda kesilirdi.
  const plugged = () => { if (!recorder) connect().then(listOutputs); };
  navigator.mediaDevices.addEventListener('devicechange', plugged);

  /* ----- Akan tab ----- */

  const player = new alphaTab.AlphaTabApi(paper, {
    core: { includeNoteBounds: true, fontDirectory: '/alphatab/font/', scriptFile: location.origin + '/alphatab/alphaTab.min.js' },
    display: { layoutMode: alphaTab.LayoutMode.Horizontal, staveProfile: alphaTab.StaveProfile.Tab, scale: 1.3,
      resources: {
        staffLineColor: '#59625e', barSeparatorColor: '#8a948f', barNumberColor: '#b9c2bd',
        mainGlyphColor: '#f1ead7', secondaryGlyphColor: '#b9c2bd', scoreInfoColor: '#f1ead7',
      } },
    // Uzun açıklamalar ölçüyü ekrana sığmayacak kadar genişletiyor.
    notation: { elements: new Map([[alphaTab.NotationElement.EffectText, false], [alphaTab.NotationElement.EffectLyrics, false]]) },
    player: {
      playerMode: alphaTab.PlayerMode.EnabledSynthesizer,
      soundFont: '/web/soundfont/GeneralUser-GS.sf2',
      scrollElement: paper, scrollMode: alphaTab.ScrollMode.Off,
      enableUserInteraction: false,
    },
  });

  // Çalınan nota hep soldan dörtte birde durur, gelecek notalar sağda görünür.
  let playing = false;
  let placedAt = 0; // kendi kaydırmamız; kullanıcınınkinden ayırmak için
  const scrollTab = x => {
    paper.scrollLeft = x;
    placedAt = paper.scrollLeft;
  };
  const follow = () => {
    if (closed) return;
    const cursor = $('.at-cursor-beat', paper);
    if (playing && !paper.classList.contains('counting') && cursor) {
      const ahead = cursor.getBoundingClientRect().left - paper.getBoundingClientRect().left - paper.clientWidth / 4;
      if (Math.abs(ahead) > 1) scrollTab(paper.scrollLeft + ahead);
    }
    requestAnimationFrame(follow);
  };
  follow();

  /* ----- Sayım ----- */

  // Kütüphanenin çizgisi sayım bitmeden akmaya başlar. O sırada gizlenir; yerine ilk vuruşa tam zamanında varan çizgi yürür.
  let counting; // sayım sürerken { beat: kütüphanenin erken bildirdiği vuruş }
  const countLine = el('div', { class: 'count-line' });
  const countIn = () => {
    const bar = score.masterBars[first.value - 1];
    let marked = bar;
    while (marked.previousMasterBar && !marked.tempoAutomations.length) marked = marked.previousMasterBar;
    const bpm = (marked === bar ? marked.tempoAutomations[0] : marked.tempoAutomations.at(-1))?.value ?? score.tempo;
    const beats = bar.timeSignatureNumerator;
    const each = 60000 / bpm / player.playbackSpeed * 4 / bar.timeSignatureDenominator;
    const target = player.boundsLookup?.findBeat(staffOf().bars[bar.index].voices[0].beats[0])?.onNotesX ?? 0;
    scrollTab(Math.max(0, target - paper.clientWidth / 4));
    const from = paper.scrollLeft;
    const mine = counting = { target };
    paper.append(countLine);
    paper.classList.add('counting');
    counter.hidden = false;
    const step = () => {
      if (counting !== mine || closed) return;
      // Ses ilk çalışta geç açılabilir; sayı saate değil, duyulan son tıka bakar.
      const { click = 0, at = performance.now() } = mine;
      const passed = click + Math.min(1, (performance.now() - at) / each);
      countLine.style.left = `${from + (target - from) * Math.min(1, passed / beats)}px`;
      counter.textContent = beats - click;
      requestAnimationFrame(step);
    };
    step();
  };
  player.midiEventsPlayedFilter = [alphaTab.midi.MidiEventType.AlphaTabMetronome];
  player.midiEventsPlayed.on(({ events }) => {
    if (counting) Object.assign(counting, { click: Math.max(...events.map(e => e.metronomeNumerator)), at: performance.now() });
  });
  const hideCount = () => {
    countLine.remove();
    paper.classList.remove('counting');
  };
  const endCount = started => {
    const { beat, target } = counting ?? {};
    counting = undefined;
    counter.hidden = true;
    if (!started) hideCount();
    else if (target !== undefined) {
      // Kütüphane kendi çizgisini ilk vuruşa üç karede geri getirir; o zamana kadar bizimki yerinde bekler.
      countLine.style.left = `${target}px`;
      let frames = 3;
      const wait = () => {
        if (counting) return; // bu arada durdurulup yeniden başlatıldı
        if (frames--) requestAnimationFrame(wait);
        else hideCount();
      };
      wait();
    }
    return beat;
  };

  /* ----- Başlanacak yeri seçme ----- */

  const barBounds = () => player.boundsLookup?.staffSystems.flatMap(s => s.bars) ?? [];
  const startMark = el('div', { class: 'start-mark' });
  const markStart = () => {
    const box = barBounds().find(b => b.index === first.value - 1)?.realBounds;
    if (!box) return;
    Object.assign(startMark.style, { left: `${box.x}px`, top: `${box.y}px`, width: `${box.w}px`, height: `${box.h}px` });
    paper.append(startMark);
  };
  const showFirstBar = () => {
    const bar = barBounds().find(b => b.index === first.value - 1);
    if (bar && !playing) scrollTab(Math.max(0, bar.realBounds.x - EDGE));
  };
  const startFrom = bar => {
    if (!score || playing || recorder || !bar || test) return;
    if (bar.index >= last.value) last.value = score.masterBars.length;
    first.value = bar.index + 1;
    part.value = '';
    applyRange();
  };
  let settle;
  paper.addEventListener('scroll', () => {
    clearTimeout(settle);
    if (playing || Math.abs(paper.scrollLeft - placedAt) < 2) return;
    settle = setTimeout(() => {
      placedAt = paper.scrollLeft;
      startFrom(barBounds().find(b => b.realBounds.x + EDGE >= paper.scrollLeft));
    }, 200);
  });
  // Fareyle tutup sürükleme; dokunmatikte tarayıcı kendisi kaydırır.
  paper.addEventListener('pointerdown', down => {
    if (playing || down.button || down.offsetY > paper.clientHeight && down.target === paper) return;
    const from = paper.scrollLeft;
    let moved = false;
    const move = event => {
      moved ||= Math.abs(event.clientX - down.clientX) > 5;
      if (moved && down.pointerType === 'mouse') paper.scrollLeft = from + down.clientX - event.clientX;
    };
    const up = event => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      if (moved || event.type === 'pointercancel') return;
      const x = event.clientX - paper.getBoundingClientRect().left + paper.scrollLeft;
      startFrom(barBounds().find(b => x >= b.realBounds.x && x < b.realBounds.x + b.realBounds.w));
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  });
  // Döngü kapalıyken bölüm yalnızca başlangıçtır, şarkı sonuna kadar sürer.
  const setEnd = () => {
    const bars = score.masterBars;
    const next = loop.checked && part.value ? bars.findIndex((b, i) => i >= part.value && b.section) : -1;
    if (next >= 0) last.value = next;
    else if (part.value || !loop.checked) last.value = bars.length;
  };
  part.addEventListener('change', () => {
    if (!part.value) return;
    first.value = part.value;
    setEnd();
    applyRange();
    showFirstBar();
  });
  loop.addEventListener('change', () => {
    remember({ loop: loop.checked });
    fasterChoice.hidden = !loop.checked;
    if (!score) return;
    const at = player.tickPosition;
    setEnd();
    applyRange();
    player.isLooping = loop.checked;
    // Dinlerken değişirse başa dönmesin.
    if (playing && !counting && at >= range.startTick && at < range.endTick) player.tickPosition = at;
  });

  /* ----- Sap ve renkli notalar ----- */

  let neck;
  let range;
  const staffOf = () => score.tracks[track.value].staves[0];
  const place = note => ({
    string: staffOf().tuning.length - note.string + 1, fret: note.fret, midi: note.realValue, label: note.isDead ? 'x' : undefined,
  });
  // shortcut: tekrar işaretinde geri dönüş önceden gösterilmez, gerekirse tickCache'ten okunur.
  const ahead = (beat, count) => {
    const found = [];
    for (; beat && found.length < count && beat.voice.bar.index < last.value; beat = beat.nextBeat) {
      if (beat.notes.some(n => !n.isTieDestination)) found.push(beat);
    }
    return found.flatMap((b, i) => b.notes.filter(n => !n.isTieDestination)
      .map(n => ({ ...place(n), kind: 'next', fade: 1 - i * 0.22 }))).reverse();
  };
  const describe = bar => {
    let named = bar;
    while (named && !named.section) named = named.previousMasterBar;
    section.textContent = named ? t`${named.section.text || named.section.marker}, ölçü ${bar.index + 1}` : t`Ölçü ${bar.index + 1}`;
  };
  // Kanal girişte susuyorsa kayıt, çalacağı ilk ölçüden başlar.
  const plays = bar => bar.voices.some(v => v.beats.some(b => b.notes.length));
  const toFirstNote = () => {
    first.value = Math.max(0, staffOf().bars.findIndex(plays)) + 1;
    last.value = Math.max(first.value, last.value);
  };
  const newNeck = () => {
    const used = staffOf().bars.flatMap(b => b.voices).flatMap(v => v.beats).flatMap(b => b.notes).map(n => n.fret);
    neck = createNeck(staffOf().tuning.length, Math.min(24, used.reduce((most, f) => Math.max(most, f), 12)));
    neckBox.replaceChildren(neck.board);
  };
  const showStart = () => {
    const bar = staffOf().bars[first.value - 1];
    neck.show(ahead(bar.voices[0].beats[0], 4));
    describe(bar.masterBar);
    chord.textContent = '';
  };
  // Rakamların arkasına telin rengini koyar; sapla aynı renkler.
  const tint = () => {
    $('.tints', paper)?.remove();
    const boxes = el('div', { class: 'tints' });
    for (const beat of staffOf().bars.flatMap(b => b.voices).flatMap(v => v.beats)) {
      for (const { note, noteHeadBounds: b } of player.boundsLookup?.findBeat(beat)?.notes ?? []) {
        boxes.append(el('i', { class: `s${place(note).string}`, style: `left:${b.x - 3}px;top:${b.y - 1}px;width:${b.w + 6}px;height:${b.h + 2}px` }));
      }
    }
    paper.append(boxes);
  };
  player.postRenderFinished.on(() => {
    if (closed || !score) return;
    tint();
    markStart();
    showFirstBar();
  });
  player.playerPositionChanged.on(at => {
    if (!range) return;
    tempo.textContent = `${Math.round(at.modifiedTempo)} BPM`;
    left.textContent = t`Kalan ${clock(Math.max(0, range.endTick - at.currentTick) / 960 * 60 / at.modifiedTempo)}`;
  });

  const applySound = () => {
    speedText.textContent = t`%${speed.value}`;
    player.playbackSpeed = speed.value / 100;
    player.masterVolume = 4; // ses paketi kulaklıkta çok kısık kalıyor
    player.metronomeVolume = metronome.checked ? 1 : 0;
    player.countInVolume = 1;
    volumeText.textContent = t`%${volume.value}`;
    if (score) {
      // Çalınacak gitar susar, davul, bas ve öteki gitarlar sürer. Tek kanallı tabda ve testte eşlik yoktur.
      const muted = !backingChoice.hidden && backing.checked;
      for (const one of score.tracks) player.changeTrackVolume([one], muted && one.index === Number(track.value) ? 0 : volume.value / 100);
    }
    remember({ speed: test ? settings.speed : Number(speed.value), metronome: metronome.checked, backing: backing.checked, tabSound: Number(volume.value) });
  };

  const applyRange = () => {
    const bars = score.masterBars;
    first.value = Math.min(Math.max(1, Math.round(first.value) || 1), bars.length);
    last.value = Math.min(Math.max(first.value, Math.round(last.value) || bars.length), bars.length);
    const end = bars[last.value - 1];
    range = { startTick: player.tickCache.getMasterBarStart(bars[first.value - 1]),
      endTick: player.tickCache.getMasterBarStart(end) + end.calculateDuration() };
    player.playbackRange = range;
    player.tickPosition = range.startTick;
    showStart();
    markStart();
  };

  player.scoreLoaded.on(loaded => {
    score = loaded;
    const playable = score.tracks.filter(t => !t.staves[0].isPercussion);
    track.replaceChildren(...playable.map(({ index, name }) => el('option', { value: index }, name || t`Kanal ${index + 1}`)));
    track.value = (playable.find(isGuitar) ?? playable[0])?.index;
    backingChoice.hidden = Boolean(test) || score.tracks.length < 2;
    first.max = last.max = last.value = score.masterBars.length;
    part.replaceChildren(el('option', { value: '' }, 'Kendim seçeceğim'),
      ...score.masterBars.filter(b => b.section).map(b => el('option', { value: b.index + 1 }, t`${b.section.text || b.section.marker} (ölçü ${b.index + 1})`)));
    if (again) {
      track.value = again.track;
      first.value = again.first;
      last.value = again.last;
    } else toFirstNote();
    newNeck();
  });
  player.midiLoad.on(midi => fixPitch(midi, score, alphaTab));
  // Çok kanalın birlikte çaldığı yerde ses sınırı aşıp cızırdıyor; hoparlörden önce tepeleri sınırlanır.
  // shortcut: kütüphane araya düğüm koydurmuyor, bu yüzden bağlamın çıkışı değiştirilir. alphaTab güncellenince yeniden dene.
  const limitPeaks = () => {
    const sound = player.player?.output.context;
    if (!sound || Object.hasOwn(sound, 'destination')) return;
    const limiter = new DynamicsCompressorNode(sound, { threshold: -3, knee: 0, ratio: 20, attack: 0.002, release: 0.1 });
    const level = new GainNode(sound, { gain: 0.82 }); // sınırlayıcının kendi yükseltmesini geri alır
    limiter.connect(level).connect(sound.destination);
    Object.defineProperty(sound, 'destination', { value: limiter });
  };
  player.playerReady.on(() => {
    if (closed || recorder) return;
    limitPeaks();
    applySound();
    applyRange();
    ready = true;
    allow();
  });
  player.error.on(error => say(t`Tab açılamadı: ${error.message}`, true));
  const showBeat = beat => {
    if (recorder) reached = Math.max(reached ?? 0, beat.voice.bar.index + 1);
    neck.show([...ahead(beat.nextBeat, 4), ...beat.notes.map(n => ({ ...place(n), kind: 'now' }))]);
    describe(beat.voice.bar.masterBar);
    if (beat.chord) chord.textContent = beat.chord.name;
  };
  player.playedBeatChanged.on(beat => {
    if (counting) counting.beat = beat;
    else showBeat(beat);
  });
  player.playerFinished.on(() => {
    if (recorder) finish();
    // Döngüde her turun sonunda da bildirilir. Şarkının kendi hızında durur.
    else if (player.isLooping && faster.checked && speed.value < 100) {
      speed.value = Number(speed.value) + 5;
      applySound();
    }
  });
  faster.addEventListener('change', () => remember({ faster: faster.checked }));
  player.playerStateChanged.on(({ state }) => {
    const on = state === alphaTab.synth.PlayerState.Playing;
    // "Çalıyor" iki kez bildirilir: sayım başlarken ve sayım bitip tab başlarken.
    if (on && !playing) countIn();
    else {
      const early = endCount(on);
      if (on && early) showBeat(early);
    }
    playing = on;
    paper.classList.toggle('playing', playing);
    if (!playing && range) showFirstBar();
    hear.textContent = t(playing ? 'Durdur' : 'Önce dinle');
  });
  hear.addEventListener('click', () => {
    if (playing) player.stop();
    else {
      applyRange();
      player.isLooping = loop.checked;
      player.play();
    }
  });

  track.addEventListener('change', () => {
    if (!staffOf().bars.slice(first.value - 1, last.value).some(plays)) toFirstNote();
    newNeck();
    applySound();
    applyRange();
    player.renderTracks([score.tracks[track.value]]);
  });
  [first, last].forEach(field => field.addEventListener('change', () => {
    part.value = '';
    applyRange();
    showFirstBar();
  }));
  [speed, volume, metronome, backing].forEach(field => field.addEventListener('input', applySound));

  tabFile.arrayBuffer().then(data => {
    if (closed) return;
    const { ScoreLoader } = alphaTab.importer;
    const loaded = tabFile.name.toLowerCase().endsWith('.alphatex')
      ? ScoreLoader.loadAlphaTex(new TextDecoder().decode(data), player.settings)
      : ScoreLoader.loadScoreFromBytes(new Uint8Array(data), player.settings);
    // Renkli kutunun üstünde okunsun diye rakamlar koyu.
    const dark = alphaTab.model.Color.fromJson('#14181a');
    for (const note of loaded.tracks.flatMap(t => t.staves).flatMap(t => t.bars).flatMap(b => b.voices).flatMap(v => v.beats).flatMap(b => b.notes)) {
      note.style ??= new alphaTab.model.NoteStyle();
      note.style.colors.set(alphaTab.model.NoteSubElement.GuitarTabFretNumber, dark);
    }
    const shown = loaded.tracks[again?.track] ?? loaded.tracks.find(isGuitar) ?? loaded.tracks[0];
    player.renderScore(loaded, [shown.index]);
  }).catch(() => say('Tab dosyası okunamadı, Guitar Pro dosyası olmayabilir.', true));

  /* ----- Kayıt ----- */

  function start() {
    player.stop(); // dinleme sürüyorsa
    // Döngü yalnızca dinlemek içindir; kayıt bölüm sonunda kesilmez, "Bitir"e kadar sürer.
    if (loop.checked) {
      loop.checked = false;
      fasterChoice.hidden = true;
      setEnd();
    }
    applyRange();
    if (!staffOf().bars.slice(first.value - 1, last.value).some(plays)) {
      say(t`Bu kanal ${first.value}-${last.value}. ölçülerde çalmıyor. Başka ölçü ya da kanal seç.`, true);
      return;
    }
    const chunks = [];
    reached = undefined;
    result = undefined;
    heard = false;
    recorder = new MediaRecorder(new MediaStream([...stream.getAudioTracks(), ...(picture?.getVideoTracks() ?? [])]),
      { audioBitsPerSecond: 256000, videoBitsPerSecond: 4000000 });
    recorder.addEventListener('dataavailable', event => chunks.push(event.data));
    recorder.addEventListener('stop', () => {
      const sound = new Blob(chunks, { type: recorder.mimeType });
      recorder = undefined;
      choices.hidden = false;
      viewBox.hidden = !picture;
      actions.replaceChildren(go, hear);
      go.classList.remove('on');
      go.textContent = t('Kaydı başlat');
      if (closed) return;
      if (!reached) {
        say('Kayıt sayım bitmeden durduruldu, saklanmadı.');
        return;
      }
      if (!heard) {
        say('Kayıtta hiç ses yok, saklanmadı. Ses girişini ve bağlantıyı kontrol et.', true);
        return;
      }
      wanted = { track: Number(track.value), first: first.value, last: last.value, start: true };
      result = { sound, track: track.value, first: first.value, last: Math.min(reached, last.value), speed: speed.value, ...(test && { test: test.id }) };
      send();
    });
    choices.hidden = viewBox.hidden = true; // sap ve tab çalarken birlikte ekrana sığsın
    actions.replaceChildren(go);
    go.classList.add('on');
    go.textContent = t('Bitir');
    say('Kaydediliyor. Sayım bitince çizgi ilk vuruşa gelir, çalmaya o anda başla.');
    stage.scrollIntoView({ block: 'center' });
    recorder.start();
    player.isLooping = false;
    player.play();
  }

  function finish() {
    player.stop();
    if (recorder?.state === 'recording') recorder.stop();
  }

  async function send() {
    const { sound, ...place } = result;
    const data = new FormData();
    data.append('video', sound, 'kayit.webm');
    data.append('tab', tabFile);
    Object.entries(place).forEach(([name, value]) => data.append(name, value));
    go.disabled = true;
    actions.replaceChildren(go);
    say('Çaldığın notalar tab ile karşılaştırılıyor');
    try {
      const record = await api('analyses', { method: 'POST', body: data });
      refreshAnalyses();
      if (closed) return;
      closeRecorder();
      if (test) {
        await refreshLevel(test.id);
        window.location.hash = '#program/yeni';
        return;
      }
      showAnalysis(record);
      const repeat = el('button', { type: 'button', class: 'primary rec', onclick: () => openRecorder(tabFile, wanted) }, 'Aynı ayarlarla tekrar çal');
      $('#analysis .score').after(el('div', { class: 'actions again' }, repeat, el('span', { class: 'muted' }, 'ya da boşluk tuşu')));
      window.location.hash = `#calisim/${record.id}`;
      pressRecord = () => { if (repeat.isConnected) repeat.click(); };
    } catch (error) {
      // Çalınan kayıt boşa gitmesin.
      say(error.message, true);
      const link = el('a', { href: URL.createObjectURL(sound), download: 'kayit.webm' }, 'Kaydı indir');
      actions.replaceChildren(go, hear, el('button', { onclick: send }, 'Yeniden karşılaştır'), link);
      allow();
    }
  }

  go.addEventListener('click', () => (recorder ? finish() : start()));

  closeRecorder = () => {
    if (closed) return;
    closed = true;
    pressRecord = undefined;
    navigator.mediaDevices.removeEventListener('devicechange', plugged);
    if (recorder?.state === 'recording') recorder.stop();
    player.destroy();
    stopInput();
    stopCamera();
  };
  film.checked = settings.film ?? false;
  if (film.checked) openCamera(settings.camera);
  connect().then(listOutputs);
}

$('#record-open').addEventListener('click', () => openRecorder(analysisForm.tab.files[0]));

addEventListener('keydown', event => {
  if (event.code !== 'Space' || event.repeat || !pressRecord || $('#calisim').hidden || $('#analysis').hidden) return;
  // Yazı alanı ve ses oynatıcı boşluğu kendisi kullanır.
  if (event.target.matches('input:not([type=range], [type=checkbox]), textarea, audio, video')) return;
  event.preventDefault();
  if (event.target.matches('button, input, select, summary')) event.target.blur(); // tuş bırakılınca ayrıca tıklanmasın
  pressRecord();
});
