// Ölçümü "şurada geç kalıyorsun" gibi cümlelere çevirir. Ekrana dokunmaz.

// [4, 5, 6, 9] -> "4-6, 9"
const spans = bars => {
  const found = [];
  for (const bar of [...new Set(bars)].sort((a, b) => a - b)) {
    const last = found.at(-1);
    if (last && bar === last[1] + 1) last[1] = bar;
    else found.push([bar, bar]);
  }
  return found.map(([a, b]) => (a === b ? `${a}` : `${a}-${b}`)).join(', ');
};

const spot = note => (note.string ? t`${note.string}. tel ${note.fret ? t`${note.fret}. perde` : 'boş'}` : noteName(note.midi));
const seconds = ms => t`${decimal((Math.abs(ms) / 1000).toFixed(1))} saniye`;

// Aynı yer tekrarlanınca bir kez yazılır: "6. tel boş (3 kez)".
const listSpots = notes => {
  const counts = new Map();
  notes.forEach(n => counts.set(spot(n), (counts.get(spot(n)) ?? 0) + 1));
  return [...counts].map(([text, n]) => (n > 1 ? t`${text} (${n} kez)` : text)).join(', ');
};

function explainWrong({ expected, played_midi: played }, shift) {
  const away = played - expected.midi - shift;
  const guess = Math.abs(away) <= 3
    ? t`${Math.abs(away)} perde ${away > 0 ? 'ileri' : 'geri'} basmış olabilirsin`
    : 'başka bir tele vurmuş olabilirsin';
  return t`Yanlış nota: ${spot(expected)} (${noteName(expected.midi + shift)}) yerine ${noteName(played)} duyuldu; ${guess}.`;
}

const PROBLEMS = {
  silent: ['Ses yok', 'Burayı atlamış olabilirsin. Çaldıysan penayı daha belirgin vur.'],
  missing: ['Eksik nota', 'Bu ölçüyü yavaşlat ve her vuruşu tek tek duyana kadar tekrarla.'],
  wrong: ['Yanlış nota', 'Önce ritimsiz, yalnızca doğru perdelere basarak geç; sonra tempoyu ekle.'],
  palm: ['Palm mute yok', 'Pena elinin kenarını köprünün hemen önünde tellere hafifçe yasla. Ses kısa ve tok çıkmalı.'],
  slow: ['Tempodan düşüyorsun', 'Hızı biraz azalt ve buraya bir ölçü öncesinden başlayarak gir.'],
  fast: ['Acele ediyorsun', 'Metronomu aç, vuruşu beklemeye çalış. Notaları erken atma.'],
  pause: ['Duraksıyorsun', 'Bir önceki ölçünün son notasıyla buranın ilk notasını birlikte çalış.'],
};
const isError = r => r.status === 'wrong' || r.status === 'missing';

// Art arda gelen ölçüler tek yer olur: [{ from, to, notes }]
function runs(notes) {
  const found = [];
  for (const n of notes) {
    const { bar } = n.expected;
    const last = found.at(-1);
    if (last && bar >= last.from && bar <= last.to + 1) {
      last.to = Math.max(last.to, bar);
      last.notes.push(n);
    } else found.push({ from: bar, to: bar, notes: [n] });
  }
  return found;
}

// Her sorun bir yer: { kind, title, tip, from, to, time, lines, notes, hot, weight }.
// notes: işaretlenebilecek hataların sırası, hot: tab'da boyanacak notalar.
function explain(record) {
  const { results, shift, timing } = record;
  const all = results.map((r, index) => ({ ...r, index }));
  const inBars = (from, to) => all.filter(n => n.expected.bar >= from && n.expected.bar <= to);
  const found = [];
  const add = (kind, from, to, lines, hot, weight, notes = []) => {
    const [title, tip] = PROBLEMS[kind];
    const time = Math.max(0, Math.min(...inBars(from, to).map(n => n.time)));
    found.push({ kind, title, tip, from, to, time: Number.isFinite(time) ? time : 0, lines, hot, weight, notes });
  };

  const silent = new Set(all.map(n => n.expected.bar).filter((bar, i, bars) => bars.indexOf(bar) === i
    && inBars(bar, bar).every(n => n.status === 'missing')));
  const missing = all.filter(n => n.status === 'missing');
  const indexes = notes => notes.map(n => n.index);
  runs(missing.filter(n => silent.has(n.expected.bar))).forEach(({ from, to, notes }) =>
    add('silent', from, to, ['Burada hiç ses duyulmuyor.'], indexes(notes), notes.length, indexes(notes)));
  runs(missing.filter(n => !silent.has(n.expected.bar))).forEach(({ from, to, notes }) =>
    add('missing', from, to, [t`${notes.length} nota duyulmuyor: ${listSpots(notes.map(n => n.expected))}.`], indexes(notes), notes.length, indexes(notes)));
  runs(all.filter(n => n.status === 'wrong')).forEach(({ from, to, notes }) =>
    add('wrong', from, to, notes.map(n => explainWrong(n, shift)), indexes(notes), 2 * notes.length, indexes(notes)));
  runs((record.not_muted ?? []).map(i => all[i])).forEach(({ from, to, notes }) =>
    add('palm', from, to, [t`Tab'da PM yazıyor ama ${notes.length} notada tel açık çınlıyor.`], indexes(notes), 2 * notes.length));

  // Ölçü ölçü kayma; lags: bu ölçümden önceki kayıtlar.
  const moves = record.drift
    ?? record.lags?.map(({ bar, lag_ms: lag }) => ({ first: bar, last: bar, change_ms: lag }))
    ?? [];
  moves.forEach(({ first, last, change_ms: ms }) => add(ms > 0 ? 'slow' : 'fast', first, last,
    [ms > 0 ? t`Burada tabın ${seconds(ms)} gerisine düşüyorsun.` : t`Burada tabın ${seconds(ms)} önüne geçiyorsun.`], [], Math.abs(ms) / 100));
  if (!record.drift && !record.lags) {
    // Videoda tab'ın hızı bilinmez; çalanın kendi temposuna göre.
    timing?.tempo.filter(t => Math.abs(t.change_percent) >= 10).forEach(t => add(t.change_percent > 0 ? 'fast' : 'slow', t.bar, t.bar,
      [t.change_percent > 0 ? 'Kendi tempona göre burada hızlanıyorsun.' : 'Kendi tempona göre burada yavaşlıyorsun.'], [], Math.abs(t.change_percent) / 5));
  }
  timing?.pauses.filter(p => !found.some(f => f.kind === 'slow' && f.from <= p.bar && p.bar <= f.to)).forEach(p =>
    add('pause', p.bar, p.bar, [t`Buraya gelirken ${seconds(p.extra_ms)} bekliyorsun.`], [], p.extra_ms / 100));
  return found.sort((a, b) => b.weight - a.weight);
}

const sectionOf = (record, bar) => record.sections?.filter(s => s.bar <= bar).at(-1)?.name.replace(/\s*-?\s*\d+:\d+$/, '');
const placeName = (record, from, to) => [sectionOf(record, from), t`ölçü ${from}${to > from ? `-${to}` : ''}`].filter(Boolean).join(', ');
