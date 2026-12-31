/* Kayıt üstü ders: o anki nota, küçük sap, sesin notadan farkı ve akan tab. Görüntü yoksa aynı çizim boş sahnede durur. */

const HOP = 0.02; // saniye
const LISTEN_RATE = 22050;
const SPAN = 1024; // bir ölçümün örnek sayısı, 46 ms

// at(n): n. adımda duyulan sesin beklenen notadan yarım ses olarak farkı. Akorda, sessizlikte ve başka notada null.
function pitchTrack(samples, rate, notes, shift = 0) {
  const starts = [];
  [...notes].sort((a, b) => a.time - b.time).forEach(({ time, expected }) => {
    const last = starts.at(-1);
    if (last && time - last.time < 0.03) last.midi = null; // akorun tek bir sesi yok
    else starts.push({ time, midi: expected.midi + shift });
  });
  const known = new Map();
  return step => {
    if (known.has(step)) return known.get(step);
    const time = step * HOP;
    const from = Math.round(time * rate) - SPAN / 2;
    const midi = starts.findLast(s => s.time <= time)?.midi;
    const hertz = midi != null && from >= 0 && from + SPAN <= samples.length && pitchOf(samples.subarray(from, from + SPAN), rate);
    const off = hertz ? midiOf(hertz) - midi : null;
    const answer = off !== null && off > -1.5 && off < 3.5 ? off : null;
    known.set(step, answer);
    return answer;
  };
}

// shortcut: kaydın tamamı tarayıcıda açılır, 8 dakikalık videoda yüzlerce MB; kayıt sınırı uzarsa ses sunucudan ayrı verilmeli.
async function soundOf(address) {
  const answer = await fetch(address);
  if (!answer.ok) throw new Error(answer.statusText);
  const sound = await new OfflineAudioContext(1, 1, LISTEN_RATE).decodeAudioData(await answer.arrayBuffer());
  const samples = sound.getChannelData(0);
  for (let c = 1; c < sound.numberOfChannels; c++) sound.getChannelData(c).forEach((x, i) => { samples[i] += x; });
  return samples;
}

function lessonOver(record, media) {
  const { placed, dotsOf, around, neck } = neckOf(record, 340);
  if (!placed.length) return media;
  const strings = Math.max(6, ...placed.map(r => r.expected.string));
  const name = el('strong', {});
  const place = el('span', {});
  const off = el('span', { class: 'off' });
  const strip = el('svg', { 'aria-hidden': 'true' });
  const over = el('div', { class: 'lesson-over' }, el('div', { class: 'lesson-top' }, neck.board, el('p', { class: 'lesson-note' }, name, place, off)), strip);
  let pitch;

  const draw = () => {
    const now = media.currentTime || placed[0].time - 0.3; // başlamadan ilk notalar görünsün
    const { current, soon } = around(now);
    neck.show([...soon.map(r => ({ ...r.expected, kind: 'next' })), ...current.flatMap(dotsOf)]);
    const { expected, status } = current[0] ?? {};
    name.textContent = expected ? current.map(r => NOTES[r.expected.midi % 12]).join(' ') : '';
    name.className = status ?? '';
    place.textContent = !expected ? '' : current.length > 1 ? t`Ölçü ${expected.bar}` : t`${expected.string}. tel, ${expected.fret}. perde`;
    const heard = pitch?.(Math.round(now / HOP));
    off.textContent = heard == null ? '' : t`${(heard < 0 ? '−' : '+') + Math.abs(Math.round(100 * heard))} sent`;

    const width = strip.clientWidth;
    if (!width) return;
    const size = Math.min(2, Math.max(1, width / 560));
    const x = time => width * 0.3 + (time - now) * 170 * size;
    const [first, last] = [now - width * 0.3 / 170 / size, now + width * 0.7 / 170 / size];
    const level = step => (4 + (3 - step) * 13) * size; // ses çizgisinin yarım sesleri
    const top = 68 * size;
    const y = string => top + (string - 1) * 10 * size;
    const height = y(strings) + 8 * size;
    let path = '';
    let before = null;
    for (let step = Math.ceil(first / HOP); pitch && step * HOP <= last; step++) {
      const value = pitch(step);
      if (value !== null) path += `${before !== null && Math.abs(value - before) < 1 ? 'L' : 'M'}${x(step * HOP).toFixed(1)} ${level(value).toFixed(1)}`;
      before = value;
    }
    const shownNotes = placed.filter(r => r.time > first - 0.2 && r.time < last + 0.2);
    const bars = shownNotes.filter(r => placed[placed.indexOf(r) - 1]?.expected.bar !== r.expected.bar);
    strip.setAttribute('height', height);
    strip.setAttribute('font-size', 11 * size);
    strip.replaceChildren(
      el('path', { class: 'pitch', d: path }),
      ...[2, 1, 0].flatMap(step => [
        el('line', { class: step ? 'step' : 'step target', x1: 0, x2: width, y1: level(step), y2: level(step) }),
        el('text', { class: 'step', x: 4, y: level(step) - 2 }, step ? t`+${step} yarım ses` : 'hedef nota')]),
      ...Array.from({ length: strings }, (_, i) => el('line', { class: 'string', x1: 0, x2: width, y1: y(i + 1), y2: y(i + 1) })),
      ...bars.map(r => el('text', { class: 'step', x: x(r.time) - 4, y: top - 9 * size }, String(r.expected.bar))),
      el('line', { class: 'now', x1: x(now), x2: x(now), y1: 0, y2: height }),
      ...shownNotes.map(r => el('g', { class: `fret ${r.status}` },
        el('rect', { x: x(r.time) - 8 * size, y: y(r.expected.string) - 5 * size, width: 16 * size, height: 10 * size, rx: 3 }),
        el('text', { x: x(r.time), y: y(r.expected.string) + 4 * size }, `${r.expected.fret}${r.expected.bend ? 'b' : ''}`))));
  };
  const run = () => {
    draw();
    if (!media.paused && media.isConnected) requestAnimationFrame(run);
  };
  const listen = () => {
    ['play', 'seeking'].forEach(event => media.removeEventListener(event, listen));
    soundOf(media.src).then(samples => {
      pitch = pitchTrack(samples, LISTEN_RATE, placed, record.shift);
      draw();
    }).catch(() => {}); // ses çözülemezse yalnızca ses çizgisi eksik kalır
  };
  media.addEventListener('play', run);
  ['play', 'seeking'].forEach(event => media.addEventListener(event, listen));
  ['seeked', 'ended'].forEach(event => media.addEventListener(event, draw));
  new ResizeObserver(draw).observe(over);

  const stage = el('div', { class: record.audio_only ? 'lesson' : 'lesson filmed' }, ...(record.audio_only ? [over, media] : [media, over]));
  if (!record.audio_only) media.setAttribute('controlslist', 'nofullscreen'); // videonun kendi tam ekranında çizim görünmez
  const hide = el('button', { type: 'button', 'aria-pressed': 'false', onclick: () => {
    over.hidden = !over.hidden;
    hide.setAttribute('aria-pressed', over.hidden);
  } }, 'Çizimi gizle');
  return el('div', {}, stage, el('div', { class: 'actions lesson-tools' },
    el('button', { type: 'button', onclick: () => stage.requestFullscreen() }, 'Tam ekran'), record.audio_only ? undefined : hide));
}
