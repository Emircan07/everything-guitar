/* Çalınan tek notayı canlı duyar: akort, sap ve nota bulma kullanır. Ses kaydedilmez, bilgisayardan çıkmaz. */

// YIN yöntemi: dalganın kendini tekrarladığı en kısa süre. Ses yoksa ya da belli bir nota değilse null.
function pitchOf(samples, rate) {
  const size = samples.length >> 1;
  const longest = Math.min(size, Math.floor(rate / 38)); // bas gitarın kalın Mi'si 41 Hz
  let power = 0;
  for (const x of samples) power += x * x;
  if (Math.sqrt(power / samples.length) < 0.003) return null;
  const spread = new Float32Array(longest + 1);
  let sum = 0;
  for (let lag = 1; lag <= longest; lag++) {
    let difference = 0;
    for (let i = 0; i < size; i++) difference += (samples[i] - samples[i + lag]) ** 2;
    sum += difference;
    spread[lag] = sum ? difference * lag / sum : 1;
  }
  let lag = Math.floor(rate / 1400); // 24. perde, ince Mi: 1319 Hz
  while (lag < longest && spread[lag] >= 0.15) lag++;
  while (lag < longest && spread[lag + 1] < spread[lag]) lag++;
  if (lag >= longest) return null;
  const [before, here, after] = [spread[lag - 1], spread[lag], spread[lag + 1]];
  const bend = before + after - 2 * here;
  return rate / (lag + (bend > 0 ? (before - after) / (2 * bend) : 0));
}

// Ses işleme kapalı olmalı: tarayıcının gürültü engelleme ve otomatik seviyesi gitarı bozar.
const openInput = (deviceId, more) => navigator.mediaDevices.getUserMedia({
  audio: {
    deviceId: deviceId ? { exact: deviceId } : undefined,
    echoCancellation: false, noiseSuppression: false, autoGainControl: false, ...more,
  },
});

const listInputs = async () => (await navigator.mediaDevices.enumerateDevices())
  .filter(d => d.kind === 'audioinput' && !['default', 'communications'].includes(d.deviceId));

const midiOf = hertz => 69 + 12 * Math.log2(hertz / 440);

let stopListening = () => {};
addEventListener('hashchange', () => stopListening());

// Seçilen, yoksa kayıt sayfasında son kullanılan girişi açar. sure: ikisi de yoksa tahmin etmez, chosen boş döner.
async function openChosen(deviceId, more, sure = false) {
  let inputs = await listInputs();
  if (!inputs.some(d => d.label)) {
    // Tarayıcı cihaz adlarını ancak izin verildikten sonra gösterir.
    (await openInput()).getTracks().forEach(track => track.stop());
    inputs = await listInputs();
  }
  const wanted = JSON.parse(localStorage.getItem('kayit') ?? '{}').input;
  const chosen = inputs.find(d => d.deviceId === deviceId) ?? inputs.find(d => d.label && d.label === wanted) ?? (sure ? undefined : inputs[0]);
  if (sure && !chosen) return { inputs };
  if (!chosen) throw new Error(t('Bağlı ses girişi yok.'));
  return { inputs, chosen, stream: await openInput(chosen.deviceId, more) };
}

// Giriş seçimi ve dinleme düğmesi. heard(midi): küsuratlı MIDI numarası; ses yoksa null.
function listenBar(heard, started = () => {}) {
  const settings = () => JSON.parse(localStorage.getItem('kayit') ?? '{}'); // kayıt sayfasıyla aynı giriş
  const input = el('select', { 'aria-label': 'Ses girişi', hidden: '' });
  const status = el('p', { class: 'status', role: 'status' });
  const button = el('button', { type: 'button', class: 'primary' }, 'Dinlemeyi başlat');
  const bar = el('div', { class: 'listen-bar' }, button, input, status);
  let stop;

  const start = async deviceId => {
    stopListening();
    let stream, context, timer;
    let over = false;
    stop = stopListening = () => {
      over = true;
      clearInterval(timer);
      stream?.getTracks().forEach(track => track.stop());
      context?.close();
      stop = undefined;
      stopListening = () => {};
      button.textContent = t('Dinlemeyi başlat');
      say(status);
      heard(null);
    };
    const mine = stop;
    button.textContent = t('■ Durdur');
    say(status, 'Ses girişi açılıyor');
    try {
      const { inputs, chosen, stream: opened } = await openChosen(deviceId);
      stream = opened;
      if (over) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }
      input.replaceChildren(...inputs.map(d => el('option', { value: d.deviceId }, d.label || 'Adsız giriş')));
      input.value = chosen.deviceId;
      input.hidden = false;
      stream.getTracks()[0].addEventListener('ended', () => {
        if (over) return;
        mine();
        say(status, 'Ses girişinin bağlantısı koptu. Yeniden bağlayıp tekrar dene.', true);
      });
      context = new AudioContext();
      const analyser = new AnalyserNode(context, { fftSize: 4096 });
      context.createMediaStreamSource(stream).connect(analyser);
      const samples = new Float32Array(analyser.fftSize);
      let last = null;
      let quiet = performance.now();
      timer = setInterval(() => {
        if (!bar.offsetParent) { mine(); return; } // başka sekmeye geçildi
        analyser.getFloatTimeDomainData(samples);
        const hertz = pitchOf(samples, context.sampleRate);
        const midi = hertz && midiOf(hertz);
        // Pena vuruşunda bir anlık yanlış nota çıkabilir; iki ölçüm tutmalı.
        if (midi && last && Math.abs(midi - last) < 0.5) heard(midi);
        else if (!midi && !last) heard(null);
        last = midi;
        if (midi) quiet = performance.now();
        const text = t(performance.now() - quiet > 4000 ? 'Ses gelmiyor. Bir tel çal; hâlâ yoksa ses girişini değiştir.' : 'Dinliyor. Tek tel çal.');
        if (status.textContent !== text) say(status, text);
      }, 60);
      started();
    } catch (error) {
      if (over) return;
      mine();
      say(status, error.name === 'NotAllowedError' ? 'Ses girişi izni verilmedi. Adres çubuğundan izin ver ve yeniden dene.'
        : t`Ses girişi açılamadı. Başka bir program kullanıyor olabilir: ${error.message}`, true);
    }
  };
  button.addEventListener('click', () => {
    if (stop) stop();
    else start();
  });
  input.addEventListener('change', () => {
    localStorage.setItem('kayit', JSON.stringify({ ...settings(), input: input.selectedOptions[0].textContent }));
    start(input.value);
  });
  return bar;
}
