// Tel ve tık sesi. theory.js'ten sonra yüklenir; uygulama ve teori sayfası birlikte kullanır.
let audio, output;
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
