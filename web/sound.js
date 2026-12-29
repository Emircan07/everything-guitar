// Tel ve tık sesi. theory.js'ten sonra yüklenir; uygulama ve teori sayfası birlikte kullanır.
let audio, output, strings;
const plucks = new Map();

// Gerçek gitar kayıtları (tools/samples.py çıkarır). Her satır: kaydın MIDI numarası, dosyadaki başı, uzatılan yerin başı ve sonu (sn).
const SAMPLES = {
  elektro: [[40.07, 0, 0.76596, 0.8264], [45.1, 0.8777, 1.84706, 1.90134], [50.08, 1.9526, 3.32067, 3.37491], [55.04, 3.4262, 5.08791, 5.14903], [59.04, 5.2003, 6.33108, 6.39168], [64.04, 6.4429, 7.80918, 7.86366], [67.04, 7.9149, 8.94882, 9.0099], [70.03, 9.0612, 9.77556, 9.8334], [76.02, 9.8847, 11.24346, 11.3041]],
  akustik: [[40.05, 0, 0.82396, 1.13792], [44.99, 1.1886, 1.88538, 2.12954], [50, 2.1803, 2.80533, 2.91429], [55.02, 2.9651, 3.66384, 3.79122], [59, 3.8419, 4.49025, 4.84222], [64.01, 4.8929, 5.35659, 5.59894], [66.99, 5.6497, 6.10541, 6.2305], [69.99, 6.2812, 6.61569, 6.71019], [72.93, 6.7609, 7.11562, 7.22428], [75.98, 7.2752, 7.54024, 7.56766]],
};
const recordings = {};
const guitarSound = () => (localStorage.getItem('gitar-sesi') === 'akustik' ? 'akustik' : 'elektro');

// Kayıtlar yüklenemezse (teori sayfası dosyadan açılınca) hesaplanan tel sesi çalar.
const loadGuitars = () => Promise.all(Object.keys(SAMPLES).map(async name => {
  try {
    const file = await (await fetch(`/web/samples/${name}.wav`)).arrayBuffer();
    recordings[name] = await new OfflineAudioContext(1, 1, 44100).decodeAudioData(file);
  } catch { /* yedek ses çalar */ }
}));
addEventListener('DOMContentLoaded', loadGuitars);

function startAudio() {
  if (!audio) {
    audio = new AudioContext();
    output = audio.createDynamicsCompressor();
    const tone = new BiquadFilterNode(audio, { type: 'lowpass', frequency: 3800 });
    const volume = new GainNode(audio, { gain: 0.5 });
    output.connect(tone).connect(volume).connect(audio.destination);
    strings = audio.createDynamicsCompressor();
    strings.connect(new GainNode(audio, { gain: 0.8 })).connect(audio.destination);
  }
  audio.resume();
  return audio;
}

// Kaydı istenen notaya taşır; kayıt bitince tınısı sönerek sürer.
function recordedNote(context, name, midi, when, gain, target, length = 5) {
  const [root, start, loopStart, loopEnd] = SAMPLES[name].reduce((best, row) => (Math.abs(row[0] - midi) < Math.abs(best[0] - midi) ? row : best));
  const playbackRate = 2 ** ((midi - root) / 12);
  const source = new AudioBufferSourceNode(context, { buffer: recordings[name], playbackRate, loop: true, loopStart, loopEnd });
  const fade = new GainNode(context, { gain });
  const from = Math.max(when, context.currentTime);
  fade.gain.setValueAtTime(gain, from);
  fade.gain.setTargetAtTime(0, from + 0.6 * (loopStart - start) / playbackRate, 0.7);
  source.connect(fade).connect(target);
  source.start(from, start);
  if (length < 5) fade.gain.setTargetAtTime(0, from + length, 0.012); // el teli susturur
  source.stop(from + length + 0.08);
  return source;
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
  const name = guitarSound();
  if (recordings[name]) return recordedNote(audio, name, midi, when, gain, strings);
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
