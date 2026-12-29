/* Amfi ve pedalların ses hesabı. Tarayıcıda AudioWorklet olarak, testte doğrudan Node'da çalışır.
   Tek örnek gecikmesi yoktur: bütün gecikme ses kartının tamponundan gelir. Ayar biçimi rig.json'dadır, düğmeler 0-10. */

const dB = value => 10 ** (value / 20);

// RBJ biquad. Katsayılar düğme dönünce yeniden hesaplanır, durum korunur.
class Biquad {
  constructor() { this.b0 = 1; this.b1 = this.b2 = this.a1 = this.a2 = this.x = this.y = 0; }
  set(type, hertz, rate, q = 0.707, gain = 0) {
    const w = 2 * Math.PI * Math.min(hertz, rate * 0.45) / rate;
    const [cos, alpha, A] = [Math.cos(w), Math.sin(w) / (2 * q), 10 ** (gain / 40)];
    const root = 2 * Math.sqrt(A) * alpha;
    const [b0, b1, b2, a0, a1, a2] = {
      low: () => [(1 - cos) / 2, 1 - cos, (1 - cos) / 2, 1 + alpha, -2 * cos, 1 - alpha],
      high: () => [(1 + cos) / 2, -1 - cos, (1 + cos) / 2, 1 + alpha, -2 * cos, 1 - alpha],
      band: () => [alpha, 0, -alpha, 1 + alpha, -2 * cos, 1 - alpha],
      peak: () => [1 + alpha * A, -2 * cos, 1 - alpha * A, 1 + alpha / A, -2 * cos, 1 - alpha / A],
      lowshelf: () => [A * (A + 1 - (A - 1) * cos + root), 2 * A * (A - 1 - (A + 1) * cos), A * (A + 1 - (A - 1) * cos - root),
        A + 1 + (A - 1) * cos + root, -2 * (A - 1 + (A + 1) * cos), A + 1 + (A - 1) * cos - root],
      highshelf: () => [A * (A + 1 + (A - 1) * cos + root), -2 * A * (A - 1 + (A + 1) * cos), A * (A + 1 + (A - 1) * cos - root),
        A + 1 - (A - 1) * cos + root, 2 * (A - 1 - (A + 1) * cos), A + 1 - (A - 1) * cos - root],
    }[type]();
    Object.assign(this, { b0: b0 / a0, b1: b1 / a0, b2: b2 / a0, a1: a1 / a0, a2: a2 / a0 });
    return this;
  }
  run(v) {
    const out = this.b0 * v + this.x;
    this.x = this.b1 * v - this.a1 * out + this.y;
    this.y = this.b2 * v - this.a2 * out;
    return out;
  }
}

// Lamba gibi yumuşak kırpma. Türevin ortalaması alındığı için dijital cızırtı (aliasing) azalır, gecikme eklenmez.
const area = v => { const a = Math.abs(v); return a + Math.log1p(Math.exp(-2 * a)) - Math.LN2; };
class Clip {
  constructor(bias = 0) { this.bias = bias; this.rest = Math.tanh(bias); this.last = bias; this.sum = area(bias); }
  run(v) {
    const now = v + this.bias;
    const sum = area(now);
    const step = now - this.last;
    const out = Math.abs(step) > 1e-4 ? (sum - this.sum) / step : Math.tanh((now + this.last) / 2);
    this.last = now;
    this.sum = sum;
    return out - this.rest;
  }
}

// tight: kazançtan önce kesilen bas. gain: düğme 0 ve 10'dayken ilk kat (dB). second, power: sonraki katlar. mid: ton katının ortası. trim: modeller aynı yükseklikte.
const AMPS = {
  clean: { tight: 60, gain: [0, 17], second: 0, power: 2, bias: 0.15, smooth: 9000, mid: [450, -5], low: 2, high: 3, trim: 9 },
  edge: { tight: 80, gain: [6, 27], second: 4, power: 6, bias: 0.3, smooth: 7000, mid: [600, 1], low: 1, high: 0, trim: -2.5 },
  crunch: { tight: 110, gain: [12, 36], second: 8, power: 6, bias: 0.25, smooth: 7500, mid: [700, 3], low: 0, high: 2, trim: -9.5 },
  lead: { tight: 130, gain: [20, 44], second: 12, power: 5, bias: 0.25, smooth: 6000, mid: [800, 4], low: 1, high: 0, trim: -12.5 },
  modern: { tight: 190, gain: [24, 48], second: 16, power: 3, bias: 0.12, smooth: 7500, mid: [550, -3], low: 4, high: 2, trim: -9 },
};
// Hoparlör: gövde tınısı, çukur, parlak tepe ve üstünün kesilmesi.
const CABS = {
  '1x12': { low: 90, body: [130, 3], dip: [450, -2], peak: [2800, 4], top: 5200 },
  '2x12': { low: 80, body: [115, 3], dip: [420, -3], peak: [2500, 4], top: 5000 },
  '4x12': { low: 72, body: [105, 4.5], dip: [400, -4], peak: [2900, 5], top: 4700 },
  '4x12v': { low: 70, body: [110, 5], dip: [500, -2], peak: [2100, 3], top: 3900 },
};
const DRIVES = {
  overdrive: { cut: 520, gain: [8, 34], body: 0.35, bias: 0.05, trim: 0 },
  distortion: { cut: 180, gain: [20, 48], body: 0, bias: 0.02, trim: -5 },
  fuzz: { cut: 60, gain: [30, 60], body: 0, bias: 0.6, trim: -7 },
};

class Line {
  constructor(size) { this.data = new Float32Array(size); this.at = 0; }
  read(delay) { // küsuratlı gecikme
    let at = this.at - delay;
    if (at < 0) at += this.data.length;
    const i = Math.floor(at);
    const next = i + 1 < this.data.length ? i + 1 : 0;
    return this.data[i] + (at - i) * (this.data[next] - this.data[i]);
  }
  write(v) { this.data[this.at] = v; if (++this.at === this.data.length) this.at = 0; }
}

// Hoparlör ve kulak için son sınır; 0.7'nin altında sese dokunmaz.
const limit = x => (Math.abs(x) < 0.7 ? x : Math.sign(x) * (0.7 + 0.28 * Math.tanh((Math.abs(x) - 0.7) / 0.28)));
const STEP = 16; // düğme geçişleri bu kadar örnekte bir ilerler

class Rig {
  constructor(rate) {
    this.rate = rate;
    const many = n => Array.from({ length: n }, () => new Biquad());
    this.f = { floor: many(1), wah: many(1), drive: many(3), amp: many(8), cab: many(6), echo: many(2), send: many(2) };
    this.clips = { drive: new Clip(), first: new Clip(), second: new Clip(), power: new Clip(), out: new Clip() };
    this.dc = new Biquad().set('high', 20, rate);
    this.echo = new Line(Math.ceil(rate * 1.3));
    this.chorus = new Line(Math.ceil(rate * 0.05));
    this.room = [1499, 1931, 2399, 2851].map(n => new Line(Math.round(n * rate / 48000) + 2)); // birbirinin katı olmayan boylar
    this.damp = [0, 0, 0, 0];
    this.phase = [0, 0, 0, 0];
    this.envelope = this.follow = this.slow = this.wave = 0;
    this.open = this.reduction = 1;
    this.mix = Object.fromEntries(['gate', 'comp', 'wah', 'drive', 'cab', 'mod', 'delay', 'reverb'].map(name => [name, 0]));
    this.trim = this.trimmed = 1;
  }

  set(rig) {
    const { rate, f } = this;
    this.rig = rig;
    const [amp, cab, drive] = [AMPS[rig.amp.model], CABS[rig.cab.model], DRIVES[rig.drive.model]];
    const span = ([low, high], knob) => low + (high - low) * knob / 10;
    const knob = (value, range) => (value - 5) / 5 * range; // ortası düz
    f.floor[0].set('high', 35, rate);
    f.drive[0].set('high', drive.cut, rate, 0.5);
    f.drive[1].set('low', 900 * 2 ** (rig.drive.tone / 10 * 3), rate, 0.6);
    f.drive[2].set('high', 30, rate);
    f.amp[0].set('high', amp.tight, rate, 0.6);
    f.amp[1].set('low', amp.smooth, rate, 0.6);
    f.amp[2].set('high', 60, rate, 0.6);
    f.amp[3].set('lowshelf', 160, rate, 0.7, amp.low + knob(rig.amp.bass, 11));
    f.amp[4].set('peak', amp.mid[0], rate, 0.6, amp.mid[1] + knob(rig.amp.mid, 9));
    f.amp[5].set('highshelf', 2200, rate, 0.7, amp.high + knob(rig.amp.treble, 11));
    f.amp[6].set('highshelf', 3800, rate, 0.7, knob(rig.amp.presence, 7));
    f.amp[7].set('high', 25, rate);
    f.cab[0].set('high', cab.low, rate, 0.8);
    f.cab[1].set('peak', cab.body[0], rate, 1.2, cab.body[1]);
    f.cab[2].set('peak', cab.dip[0], rate, 0.8, cab.dip[1]);
    f.cab[3].set('peak', cab.peak[0], rate, 1.1, cab.peak[1] + knob(rig.cab.mic, 5));
    const top = cab.top * 2 ** (knob(rig.cab.mic, 0.4));
    f.cab[4].set('low', top, rate, 0.54);
    f.cab[5].set('low', top, rate, 1.31);
    f.echo[0].set('low', 3500, rate, 0.6);
    f.echo[1].set('high', 180, rate, 0.6);
    f.send[0].set('high', 220, rate, 0.6);
    f.send[1].set('low', 5500, rate, 0.6);
    for (const [clip, bias] of [['first', amp.bias], ['second', -amp.bias], ['drive', drive.bias]]) {
      if (this.clips[clip].bias !== bias) this.clips[clip] = new Clip(bias);
    }
    this.k = {
      gate: dB(-74 + rig.gate.level * 4.8),
      comp: dB(-16 - rig.comp.amount * 2.4), ratio: 1 - 1 / (1.5 + rig.comp.amount * 0.65), makeup: dB(rig.comp.amount * 1.1 + knob(rig.comp.level, 12)),
      drive: dB(span(drive.gain, rig.drive.gain)), body: drive.body, driveOut: 0.32 * dB(drive.trim + knob(rig.drive.level, 14)),
      first: dB(span(amp.gain, rig.amp.gain)), second: dB(amp.second), power: dB(amp.power),
      volume: rig.amp.volume ? 0.5 * dB(amp.trim + knob(rig.amp.volume, 18)) : 0,
      rateHz: 0.1 * 2 ** (rig.mod.rate * 0.65), depth: rig.mod.depth / 10,
      echo: rate * (0.06 + rig.delay.time * 0.094), repeats: rig.delay.repeats * 0.08, echoMix: rig.delay.mix * 0.08,
      decay: 0.62 + rig.reverb.size * 0.034, roomMix: rig.reverb.mix * 0.07,
    };
    this.echoAt ??= this.k.echo;
    return this;
  }

  // input: tek kanal; left ve right aynı uzunlukta doldurulur. Dönen: girişin tepe değeri.
  run(input, left, right) {
    const { rig, k, f, mix, clips, rate } = this;
    if (!rig) { left.fill(0); right.fill(0); return 0; }
    const glide = 1 - Math.exp(-STEP / (0.008 * rate)); // aç kapa ve düğmeler çıtlamasın
    const on = Object.fromEntries(Object.keys(mix).map(name => [name, rig[name].on ? 1 : 0]));
    this.now ??= { ...k };
    const { now } = this;
    const [fast, release, slowly] = [0.002, 0.06, 0.12].map(s => 1 - Math.exp(-1 / (s * rate)));
    // Aralık hesabı blok başına bir kez yeter.
    if (on.wah || mix.wah > 0.001) {
      const sweep = rig.wah.model === 'touch' ? Math.min(1, this.slow * 5 * rig.wah.depth / 5) : 0;
      f.wah[0].set('band', 420 * 2 ** (Math.min(1, rig.wah.position / 10 * (rig.wah.model === 'touch' ? 0.4 : 1) + sweep) * 2.3), rate, 3.5);
    }
    let peak = 0;
    for (let i = 0; i < input.length; i++) {
      if (i % STEP === 0) {
        for (const name in now) now[name] += glide * (k[name] - now[name]);
        for (const name in mix) mix[name] += glide * (on[name] - mix[name]);
        this.trimmed += glide * (this.trim - this.trimmed);
      }
      let v = f.floor[0].run(input[i] * this.trimmed);
      const size = Math.abs(v);
      peak = Math.max(peak, size);
      this.envelope += (size > this.envelope ? fast : release) * (size - this.envelope);
      this.slow += (size > this.slow ? fast * 0.4 : slowly) * (size - this.slow);

      if (mix.gate > 0.001) {
        // Kapanış eşiği açılışın 6 dB altında: sönen notada titremez.
        const target = this.envelope > now.gate * (this.open > 0.5 ? 0.5 : 1) ? 1 : 0;
        this.open += (target ? fast : release) * (target - this.open);
        v *= 1 + mix.gate * (this.open - 1);
      }
      if (mix.comp > 0.001) {
        const target = this.envelope > now.comp ? (now.comp / this.envelope) ** now.ratio : 1;
        this.reduction += (target < this.reduction ? fast : release) * (target - this.reduction);
        v *= 1 + mix.comp * (this.reduction * now.makeup - 1);
      }
      if (mix.wah > 0.001) v += mix.wah * (f.wah[0].run(v) * 2.6 - v);
      if (mix.drive > 0.001) {
        const cut = f.drive[0].run(v);
        const dirty = f.drive[2].run(f.drive[1].run(clips.drive.run(cut * now.drive) + now.body * 3 * v));
        v += mix.drive * (dirty * now.driveOut - v);
      }

      v = clips.first.run(f.amp[0].run(v) * now.first);
      v = clips.second.run(f.amp[2].run(f.amp[1].run(v)) * now.second);
      v = f.amp[5].run(f.amp[4].run(f.amp[3].run(v)));
      v = f.amp[6].run(clips.power.run(f.amp[7].run(v) * 0.5 * now.power));
      if (mix.cab > 0.001) {
        let c = v;
        for (const filter of f.cab) c = filter.run(c);
        v += mix.cab * (c * 1.25 - v);
      }
      v *= now.volume;

      let l = v;
      let r = v;
      if (mix.mod > 0.001) {
        this.wave += now.rateHz / rate;
        if (this.wave >= 1) this.wave -= 1;
        const a = Math.sin(2 * Math.PI * this.wave);
        const b = Math.cos(2 * Math.PI * this.wave);
        this.chorus.write(v);
        let ml = v;
        let mr = v;
        if (rig.mod.model === 'chorus') {
          const swing = rate * 0.004 * now.depth;
          const base = rate * 0.012;
          ml = 0.75 * v + 0.6 * this.chorus.read(base + swing * a);
          mr = 0.75 * v + 0.6 * this.chorus.read(base + swing * b);
        } else if (rig.mod.model === 'tremolo') {
          ml = mr = v * (1 - now.depth * (0.5 + 0.5 * a));
        } else {
          const g = Math.tan(Math.PI * 300 * 2 ** ((a + 1) * 1.6 * (0.3 + 0.7 * now.depth)) / rate);
          const c = (g - 1) / (g + 1);
          let p = v;
          for (let n = 0; n < 4; n++) { const y = c * p + this.phase[n]; this.phase[n] = p - c * y; p = y; }
          ml = mr = 0.7 * (v + p);
        }
        l += mix.mod * (ml - v);
        r += mix.mod * (mr - v);
      }
      // Kapatılınca kuyruk kendiliğinden söner.
      this.echoAt += (k.echo - this.echoAt) * 0.0002;
      const back = this.echo.read(this.echoAt);
      this.echo.write(0.5 * (l + r) * mix.delay + f.echo[1].run(f.echo[0].run(back)) * now.repeats);
      l += back * now.echoMix;
      r += back * now.echoMix;

      const send = f.send[1].run(f.send[0].run(0.5 * (l + r))) * mix.reverb;
      const { room, damp } = this;
      const a = room[0].read(room[0].data.length - 1);
      const b = room[1].read(room[1].data.length - 1);
      const c = room[2].read(room[2].data.length - 1);
      const d = room[3].read(room[3].data.length - 1);
      const half = (a + b + c + d) * 0.5;
      for (let n = 0; n < 4; n++) {
        const x = n === 0 ? a : n === 1 ? b : n === 2 ? c : d;
        damp[n] += 0.45 * ((x - half) * now.decay - damp[n]);
        room[n].write(send * 0.5 + damp[n]);
      }
      l += (a + c) * now.roomMix;
      r += (b + d) * now.roomMix;

      left[i] = limit(l);
      right[i] = limit(r);
    }
    return peak;
  }
}

if (globalThis.registerProcessor) {
  registerProcessor('rig', class extends AudioWorkletProcessor {
    constructor() {
      super();
      this.rig = new Rig(sampleRate);
      this.peak = this.blocks = 0;
      this.port.onmessage = ({ data }) => {
        if (data.rig) this.rig.set(data.rig);
        if (data.trim) this.rig.trim = data.trim;
      };
    }
    process([[input]], [[left, right]]) {
      this.peak = Math.max(this.peak, this.rig.run(input ?? new Float32Array(left.length), left, right));
      if (++this.blocks % 12 === 0) { this.port.postMessage(this.peak); this.peak = 0; }
      return true;
    }
  });
}
