/* Amfi ve pedalların ses hesabı. Tarayıcıda AudioWorklet olarak, testte doğrudan Node'da çalışır.
   Tek örnek gecikmesi yoktur: bütün gecikme ses kartının tamponundan gelir. Ayar biçimi rig.json'dadır, düğmeler 0-10.
   order: kabloyla takılı bölümler, sinyal sırasıyla. wet: yalnızca efekt sesi (asıl sesi amfinin hoparlörü verir). out: çıkış düğmesi.
   Adı geçen cihazların kopyası değil; bilinen tını özelliklerinden (kesim, orta tepesi, kırpma biçimi) kurulmuş benzerleridir. */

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
  clean: { tight: 60, gain: [0, 17], second: 0, power: 2, bias: 0.15, smooth: 9000, mid: [450, -5], low: 2, high: 3, trim: 13 },
  jazz: { tight: 50, gain: [-4, 10], second: -2, power: -2, bias: 0.02, smooth: 12000, mid: [500, -3], low: 1, high: 4, trim: 22.5 },
  chime: { tight: 130, gain: [6, 28], second: 3, power: 6, bias: 0.35, smooth: 9500, mid: [1100, 1], low: -1, high: 5, trim: -1.5 },
  edge: { tight: 80, gain: [6, 27], second: 4, power: 6, bias: 0.3, smooth: 7000, mid: [600, 1], low: 1, high: 0, trim: -2 },
  hiwatt: { tight: 70, gain: [2, 24], second: 3, power: 4, bias: 0.1, smooth: 10000, mid: [800, 2], low: 2, high: 3, trim: 1 },
  crunch: { tight: 110, gain: [12, 36], second: 8, power: 6, bias: 0.25, smooth: 7500, mid: [700, 3], low: 0, high: 2, trim: -8.5 },
  orange: { tight: 75, gain: [12, 38], second: 8, power: 7, bias: 0.4, smooth: 5200, mid: [550, 5], low: 2, high: -2, trim: -9.5 },
  jcm: { tight: 160, gain: [16, 40], second: 11, power: 5, bias: 0.2, smooth: 8000, mid: [850, 5], low: -1, high: 3, trim: -10.5 },
  lead: { tight: 130, gain: [20, 44], second: 12, power: 5, bias: 0.25, smooth: 6000, mid: [800, 4], low: 1, high: 0, trim: -10.5 },
  mark: { tight: 240, gain: [20, 45], second: 13, power: 3, bias: 0.15, smooth: 7000, mid: [750, -6], low: 5, high: 3, trim: -6.5 },
  recto: { tight: 100, gain: [24, 49], second: 15, power: 5, bias: 0.3, smooth: 6500, mid: [600, -4], low: 5, high: 1, trim: -9.5 },
  modern: { tight: 190, gain: [24, 48], second: 16, power: 3, bias: 0.12, smooth: 7500, mid: [550, -3], low: 4, high: 2, trim: -8 },
};
// Hoparlör: gövde tınısı, çukur, parlak tepe ve üstünün kesilmesi.
const CABS = {
  '1x12': { low: 90, body: [130, 3], dip: [450, -2], peak: [2800, 4], top: 5200 },
  '2x12': { low: 80, body: [115, 3], dip: [420, -3], peak: [2500, 4], top: 5000 },
  '4x10': { low: 85, body: [140, 2], dip: [550, -2], peak: [3200, 4], top: 5800 },
  '4x12': { low: 72, body: [105, 4.5], dip: [400, -4], peak: [2900, 5], top: 4700 },
  '4x12v': { low: 70, body: [110, 5], dip: [500, -2], peak: [2100, 3], top: 3900 },
};
// cut: kırpmadan önce kesilen bas. body: kırpılmadan karışan ses. bias: kırpmanın yamukluğu. eq: kırpmadan sonraki renk [Hz, Q, dB].
const DRIVES = {
  boost: { cut: 40, gain: [-14, 6], body: 0, bias: 0, trim: 18, eq: [] },
  overdrive: { cut: 520, gain: [8, 34], body: 0.35, bias: 0.05, trim: -6.5, eq: [[720, 0.8, 4]] },
  klon: { cut: 300, gain: [2, 30], body: 0.7, bias: 0.03, trim: -6, eq: [[1000, 0.7, 3]] },
  blues: { cut: 120, gain: [8, 38], body: 0.1, bias: 0.25, trim: -9, eq: [[2500, 0.7, 2]] },
  distortion: { cut: 180, gain: [20, 48], body: 0, bias: 0.02, trim: -9.5, eq: [[500, 0.7, -6]] },
  rat: { cut: 110, gain: [18, 54], body: 0, bias: 0.01, trim: -15.5, eq: [[1000, 0.6, 3]] },
  hm2: { cut: 90, gain: [32, 56], body: 0, bias: 0.05, trim: -22, eq: [[95, 1, 7], [1150, 1, 12]] },
  metal: { cut: 220, gain: [32, 58], body: 0, bias: 0.02, trim: -11.5, eq: [[110, 1, 6], [700, 0.8, -9]] },
  fuzz: { cut: 60, gain: [30, 60], body: 0, bias: 0.6, trim: -15, eq: [] },
  muff: { cut: 80, gain: [30, 58], body: 0, bias: 0.05, trim: -11.5, eq: [[900, 0.7, -8]] },
};
// low, high: her tekrarda kesilen tiz ve bas. wow: bandın dalgalanması. dirt: tekrarların doyması.
const ECHOES = {
  analog: { low: 3500, high: 180, wow: 0.0002, dirt: 0 },
  digital: { low: 11000, high: 60, wow: 0, dirt: 0 },
  tape: { low: 4500, high: 130, wow: 0.0009, dirt: 1 },
};
// span: hatların kullanılan boyu. damp: tizin sönme hızı. chirp: yayın dağıtması.
const ROOMS = {
  room: { span: 0.5, decay: 0, damp: 0.45, low: 220, high: 5500, chirp: 0 },
  hall: { span: 1, decay: 0.05, damp: 0.35, low: 180, high: 4800, chirp: 0 },
  plate: { span: 0.42, decay: 0.03, damp: 0.8, low: 300, high: 9000, chirp: 0 },
  spring: { span: 0.62, decay: -0.04, damp: 0.5, low: 260, high: 3600, chirp: 0.62 },
};
const SPACE = ['mod', 'delay', 'reverb'];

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
    this.f = { floor: many(1), wah: many(1), boost: many(5), drive: many(5), amp: many(8), cab: many(6), eq: many(3), echo: many(2), send: many(2) };
    this.clips = { boost: new Clip(), drive: new Clip(), first: new Clip(), second: new Clip(), power: new Clip() };
    this.echo = new Line(Math.ceil(rate * 1.3));
    this.chorus = new Line(Math.ceil(rate * 0.05));
    this.room = [1499, 1931, 2399, 2851].map(n => new Line(2 * Math.round(n * rate / 48000) + 2)); // birbirinin katı olmayan boylar
    this.damp = [0, 0, 0, 0];
    this.phase = [0, 0, 0, 0];
    this.chirp = new Float64Array(12);
    this.envelope = this.slow = this.squeeze = this.wave = this.wow = 0;
    this.open = this.reduction = this.trim = this.trimmed = 1;
    this.master = 0;
    this.mix = {};
    // Bölümler sesi 16 örneklik parçalar halinde yerinde değiştirir.
    [this.l, this.r, this.dryL, this.dryR, this.keys] = Array.from({ length: 5 }, () => new Float64Array(STEP));
    [this.fast, this.release, this.slowly] = [0.002, 0.06, 0.12].map(s => 1 - Math.exp(-1 / (s * rate)));
    this.glide = 1 - Math.exp(-STEP / (0.008 * rate)); // aç kapa ve düğmeler çıtlamasın
  }

  set(rig) {
    const { rate, f } = this;
    this.rig = rig;
    const [amp, cab, echo, room] = [AMPS[rig.amp.model], CABS[rig.cab.model], ECHOES[rig.delay.model], ROOMS[rig.reverb.model]];
    const span = ([low, high], knob) => low + (high - low) * knob / 10;
    const knob = (value, range) => (value - 5) / 5 * range; // ortası düz
    f.floor[0].set('high', 35, rate);
    const drives = {};
    for (const slot of ['boost', 'drive']) {
      const pedal = DRIVES[rig[slot].model];
      f[slot][0].set('high', pedal.cut, rate, 0.5);
      f[slot][1].set('low', 900 * 2 ** (rig[slot].tone / 10 * 3) * (rig[slot].model === 'boost' ? 3 : 1), rate, 0.6);
      f[slot][2].set('high', 30, rate);
      for (const n of [0, 1]) { const [hertz, q, gain] = pedal.eq[n] ?? [1000, 1, 0]; f[slot][3 + n].set('peak', hertz, rate, q, gain); }
      if (this.clips[slot].bias !== pedal.bias) this.clips[slot] = new Clip(pedal.bias);
      drives[`${slot}Gain`] = dB(span(pedal.gain, rig[slot].gain));
      drives[`${slot}Body`] = pedal.body;
      drives[`${slot}Out`] = 0.32 * dB(pedal.trim + knob(rig[slot].level, 14));
    }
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
    f.eq[0].set('lowshelf', 150, rate, 0.7, knob(rig.eq.bass, 12));
    f.eq[1].set('peak', 700, rate, 0.7, knob(rig.eq.mid, 12));
    f.eq[2].set('highshelf', 2600, rate, 0.7, knob(rig.eq.treble, 12));
    f.echo[0].set('low', echo.low, rate, 0.6);
    f.echo[1].set('high', echo.high, rate, 0.6);
    f.send[0].set('high', room.low, rate, 0.6);
    f.send[1].set('low', room.high, rate, 0.6);
    for (const [clip, bias] of [['first', amp.bias], ['second', -amp.bias]]) {
      if (this.clips[clip].bias !== bias) this.clips[clip] = new Clip(bias);
    }
    this.k = {
      ...drives,
      gate: dB(-74 + rig.gate.level * 4.8),
      comp: dB(-16 - rig.comp.amount * 2.4), ratio: 1 - 1 / (1.5 + rig.comp.amount * 0.65), makeup: dB(rig.comp.amount * 1.1 + knob(rig.comp.level, 12)),
      first: dB(span(amp.gain, rig.amp.gain)), second: dB(amp.second), power: dB(amp.power),
      volume: rig.amp.volume ? 0.5 * dB(amp.trim + knob(rig.amp.volume, 18)) : 0, eq: dB(knob(rig.eq.level, 12)),
      rateHz: 0.1 * 2 ** (rig.mod.rate * 0.65), depth: rig.mod.depth / 10,
      repeats: rig.delay.repeats * 0.08, echoMix: rig.delay.mix * 0.08, wow: echo.wow * rate,
      decay: Math.min(0.965, 0.62 + room.decay + rig.reverb.size * 0.034), roomMix: rig.reverb.mix * 0.07, damp: room.damp,
      out: rig.out ? dB(knob(rig.out, 18)) : 0,
    };
    this.echoTo = rate * (0.06 + rig.delay.time * 0.094);
    this.echoAt ??= this.echoTo;
    this.now ??= { ...this.k };
    this.span = this.room.map(line => Math.round((line.data.length - 1) * room.span));
    // Yalnızca efekt sesi isteniyorsa yer efektleri sonda olmalı ki asıl ses çıkarılabilsin.
    const wanted = rig.wet ? [...rig.order.filter(id => !SPACE.includes(id)), ...rig.order.filter(id => SPACE.includes(id))] : rig.order;
    this.next = { order: wanted, wet: Boolean(rig.wet), key: `${wanted}${Boolean(rig.wet)}` };
    this.plug ??= this.next;
    return this;
  }

  // input: tek kanal; left ve right aynı uzunlukta doldurulur. Dönen: girişin tepe değeri.
  run(input, left, right) {
    if (!this.rig) { left.fill(0); right.fill(0); return 0; }
    const { k, now, mix, l, r, dryL, dryR, keys, glide, fast, slowly, release } = this;
    let peak = 0;
    for (let start = 0; start < input.length; start += STEP) {
      const n = Math.min(STEP, input.length - start);
      // Kablo sökülüp takılırken ses kısılır, sıra sessizken değişir.
      const moving = this.next.key !== this.plug.key;
      this.master += glide * ((moving ? 0 : 1) - this.master);
      if (moving && this.master < 0.02) this.plug = this.next;
      for (const name in now) now[name] += glide * (k[name] - now[name]);
      this.trimmed += glide * (this.trim - this.trimmed);
      for (let i = 0; i < n; i++) {
        const v = l[i] = this.f.floor[0].run(input[start + i] * this.trimmed);
        const size = Math.abs(v);
        if (size > peak) peak = size;
        this.envelope += (size > this.envelope ? fast : release) * (size - this.envelope);
        this.slow += (size > this.slow ? fast * 0.4 : slowly) * (size - this.slow);
        keys[i] = this.envelope; // kapı her yerde gitarın kendi sesine bakar
      }
      this.wide = false;
      let split = false;
      const { order, wet } = this.plug;
      for (const id of order) {
        const space = SPACE.includes(id);
        const on = this.rig[id].on || id === 'amp' ? 1 : 0;
        mix[id] = (mix[id] ?? on) + glide * (on - (mix[id] ?? on));
        if (wet && space && !split) { this.spread(n); dryL.set(l); dryR.set(r); split = true; }
        if (space) this.spread(n);
        else if (this.wide) { for (let i = 0; i < n; i++) l[i] = 0.5 * (l[i] + r[i]); this.wide = false; }
        if (id === 'delay' || id === 'reverb' || mix[id] > 0.001) this[id](n, mix[id]); // yankının kuyruğu kapatılınca da söner
      }
      this.spread(n);
      const level = now.out * this.master * (order.includes('amp') ? 1 : 2);
      for (let i = 0; i < n; i++) {
        left[start + i] = limit((l[i] - (wet ? (split ? dryL[i] : l[i]) : 0)) * level);
        right[start + i] = limit((r[i] - (wet ? (split ? dryR[i] : r[i]) : 0)) * level);
      }
    }
    return peak;
  }

  spread(n) {
    if (!this.wide) for (let i = 0; i < n; i++) this.r[i] = this.l[i];
    this.wide = true;
  }

  gate(n, m) {
    for (let i = 0; i < n; i++) {
      // Kapanış eşiği açılışın 6 dB altında: sönen notada titremez.
      const target = this.keys[i] > this.now.gate * (this.open > 0.5 ? 0.5 : 1) ? 1 : 0;
      this.open += (target ? this.fast : this.release) * (target - this.open);
      this.l[i] *= 1 + m * (this.open - 1);
    }
  }

  comp(n, m) {
    const { now, fast, release } = this;
    for (let i = 0; i < n; i++) {
      const size = Math.abs(this.l[i]);
      this.squeeze += (size > this.squeeze ? fast : release) * (size - this.squeeze);
      const target = this.squeeze > now.comp ? (now.comp / this.squeeze) ** now.ratio : 1;
      this.reduction += (target < this.reduction ? fast : release) * (target - this.reduction);
      this.l[i] *= 1 + m * (this.reduction * now.makeup - 1);
    }
  }

  wah(n, m) {
    const { model, position, depth } = this.rig.wah;
    const touch = model === 'touch';
    const place = Math.min(1, position / 10 * (touch ? 0.4 : 1) + (touch ? Math.min(1, this.slow * depth) : 0));
    const filter = this.f.wah[0].set('band', 420 * 2 ** (place * 2.3), this.rate, 3.5);
    for (let i = 0; i < n; i++) this.l[i] += m * (filter.run(this.l[i]) * 2.6 - this.l[i]);
  }

  dirt(slot, n, m) {
    const [cut, tone, dc, one, two] = this.f[slot];
    const clip = this.clips[slot];
    const [gain, body, out] = [this.now[`${slot}Gain`], this.now[`${slot}Body`] * 3, this.now[`${slot}Out`]];
    for (let i = 0; i < n; i++) {
      const v = this.l[i];
      const dirty = two.run(one.run(dc.run(tone.run(clip.run(cut.run(v) * gain) + body * v))));
      this.l[i] = v + m * (dirty * out - v);
    }
  }
  boost(n, m) { this.dirt('boost', n, m); }
  drive(n, m) { this.dirt('drive', n, m); }

  amp(n) {
    const { now, clips, f: { amp: f } } = this;
    for (let i = 0; i < n; i++) {
      let v = clips.first.run(f[0].run(this.l[i]) * now.first);
      v = clips.second.run(f[2].run(f[1].run(v)) * now.second);
      v = f[5].run(f[4].run(f[3].run(v)));
      this.l[i] = f[6].run(clips.power.run(f[7].run(v) * 0.5 * now.power)) * now.volume;
    }
  }

  cab(n, m) {
    const f = this.f.cab;
    for (let i = 0; i < n; i++) {
      const v = this.l[i];
      this.l[i] = v + m * (1.25 * f[5].run(f[4].run(f[3].run(f[2].run(f[1].run(f[0].run(v)))))) - v);
    }
  }

  eq(n, m) {
    const f = this.f.eq;
    for (let i = 0; i < n; i++) {
      const v = this.l[i];
      this.l[i] = v + m * (f[2].run(f[1].run(f[0].run(v))) * this.now.eq - v);
    }
  }

  mod(n, m) {
    const { rate, now, l, r, chorus, phase } = this;
    const { model } = this.rig.mod;
    // Bunlar asıl sesi değiştirir; asıl ses hoparlörden geliyorsa uygulanamaz.
    if (this.plug.wet && !['chorus', 'flanger'].includes(model)) return;
    for (let i = 0; i < n; i++) {
      this.wave += now.rateHz / rate;
      if (this.wave >= 1) this.wave -= 1;
      const a = Math.sin(2 * Math.PI * this.wave);
      const b = Math.cos(2 * Math.PI * this.wave);
      const v = 0.5 * (l[i] + r[i]);
      let ml, mr;
      if (model === 'tremolo') {
        const g = 1 - now.depth * (0.5 + 0.5 * a);
        [ml, mr] = [l[i] * g, r[i] * g];
      } else if (model === 'phaser' || model === 'vibe') {
        const vibe = model === 'vibe';
        let p = v;
        for (let s = 0; s < 4; s++) {
          const center = vibe ? 90 * 3.1 ** s : 300;
          const g = Math.tan(Math.PI * Math.min(0.4 * rate, center * 2 ** ((a + 1) * 1.6 * (0.3 + 0.7 * now.depth))) / rate);
          const c = (g - 1) / (g + 1);
          const y = c * p + phase[s];
          phase[s] = p - c * y;
          p = y;
        }
        ml = mr = 0.7 * (v + p);
      } else if (model === 'flanger') {
        const swing = rate * 0.0028 * now.depth;
        const wet = chorus.read(rate * 0.0036 + swing * a);
        const other = chorus.read(rate * 0.0036 + swing * b);
        chorus.write(v + 0.55 * wet);
        [ml, mr] = [0.75 * l[i] + 0.6 * wet, 0.75 * r[i] + 0.6 * other];
      } else {
        chorus.write(v);
        const swing = rate * 0.004 * now.depth;
        const wet = chorus.read(rate * 0.012 + swing * a);
        if (model === 'vibrato') ml = mr = wet;
        else [ml, mr] = [0.75 * l[i] + 0.6 * wet, 0.75 * r[i] + 0.6 * chorus.read(rate * 0.012 + swing * b)];
      }
      l[i] += m * (ml - l[i]);
      r[i] += m * (mr - r[i]);
    }
  }

  delay(n, m) {
    const { now, l, r, rate, f: { echo: f } } = this;
    const dirt = ECHOES[this.rig.delay.model].dirt;
    for (let i = 0; i < n; i++) {
      this.echoAt += (this.echoTo - this.echoAt) * 0.0002;
      this.wow += 0.7 / rate;
      if (this.wow >= 1) this.wow -= 1;
      const back = this.echo.read(this.echoAt + now.wow * (1 + Math.sin(2 * Math.PI * this.wow)));
      const again = f[1].run(f[0].run(back)) * now.repeats;
      this.echo.write(0.5 * (l[i] + r[i]) * m + (dirt ? Math.tanh(again * 2) / 2 : again));
      l[i] += back * now.echoMix;
      r[i] += back * now.echoMix;
    }
  }

  reverb(n, m) {
    const { now, l, r, room, damp, span, chirp, f: { send: f } } = this;
    const spring = ROOMS[this.rig.reverb.model].chirp;
    for (let i = 0; i < n; i++) {
      let send = f[1].run(f[0].run(0.5 * (l[i] + r[i]))) * m;
      if (spring) {
        for (let s = 0; s < 12; s++) { const y = spring * send + chirp[s]; chirp[s] = send - spring * y; send = y; }
      }
      const a = room[0].read(span[0]);
      const b = room[1].read(span[1]);
      const c = room[2].read(span[2]);
      const d = room[3].read(span[3]);
      const half = (a + b + c + d) * 0.5;
      for (let s = 0; s < 4; s++) {
        const x = s === 0 ? a : s === 1 ? b : s === 2 ? c : d;
        damp[s] += now.damp * ((x - half) * now.decay - damp[s]);
        room[s].write(send * 0.5 + damp[s]);
      }
      l[i] += (a + c) * now.roomMix;
      r[i] += (b + d) * now.roomMix;
    }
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
