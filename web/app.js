/* ---------- Bölümler ve adresler: #calisim, #calisim/kayit, #calisim/<kayıt>, #program, #program/yeni, #rank, #ton, #araclar, #temel, #teori, #ayarlar ---------- */

const SECTIONS = ['calisim', 'program', 'rank', 'ton', 'araclar', 'temel', 'teori', 'ayarlar'];
let shown; // açık olan kaydın kimliği

function route() {
  const [wanted, item] = location.hash.slice(1).split('/');
  const name = SECTIONS.includes(wanted) ? wanted : 'calisim';
  SECTIONS.forEach(id => { document.getElementById(id).hidden = id !== name; });
  document.querySelectorAll('.rail a').forEach(link => {
    if (link.hash === '#' + name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  });
  $('#analysis :is(video, audio)')?.pause();
  const recording = name === 'calisim' && item === 'kayit';
  if (!recording) {
    closeRecorder(); // başka yere geçilince mikrofon açık kalmasın
    if ($('#analysis .paper')) $('#analysis').replaceChildren();
  }
  if (name === 'calisim') {
    if (recording && !$('#analysis .paper')) location.replace('#calisim'); // sayfa yenilenince seçili tab kalmaz
    $('#home').hidden = Boolean(item);
    $('#analysis').hidden = !item;
    if (item && !recording && item !== shown) loadAnalysis(item);
  }
  if (name === 'program') {
    $('#plan-home').hidden = item === 'yeni';
    $('#plan-form').hidden = item !== 'yeni';
  }
  if (name === 'rank') openScores();
  if (name === 'ton') openTone();
  if (name === 'araclar') openTools();
  if (name === 'temel') openBasics();
  const theory = $('#teori iframe');
  if (name === 'teori') theory.src ||= '/web/teori.html';
  // Teori sayfası bunu duyunca çalan sesi durdurur.
  else theory.contentWindow?.dispatchEvent(new Event('gizlendi'));
  scrollTo(0, 0);
}

const go = hash => {
  if (location.hash === hash) route();
  else location.hash = hash;
};
const back = text => el('a', { class: 'back', href: '#calisim' }, t`← ${text}`);

/* ---------- Çal: tab seçimi ve kayıt listesi ---------- */

const NOTES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const noteName = midi => NOTES[midi % 12] + (Math.floor(midi / 12) - 1);
const LABELS = { correct: 'doğru', wrong: 'yanlış', missing: 'eksik', unsure: 'net duyulmadı' };
const FEW = 5;
const analysisForm = $('#analysis-form');

async function refreshAnalyses() {
  const records = await api('analyses');
  const row = r => el('li', {}, el('a', { href: `#calisim/${r.id}` },
    el('b', { class: 'percent' }, r.judged ? t`%${Math.round(100 * r.right / r.judged)}` : '-'),
    el('span', {}, el('strong', {}, r.title), el('small', {}, t`Ölçü ${r.first}-${r.last}, ${day(r.created)}`))));
  const list = $('#analysis-list');
  list.replaceChildren(...records.slice(0, FEW).map(row));
  if (!records.length) list.append(el('li', { class: 'muted' }, 'Henüz kayıt yok. İlk kaydından sonra puanın ve hataların burada durur.'));
  if (records.length > FEW) {
    list.append(el('li', {}, el('button', { type: 'button', onclick: event => event.currentTarget.parentElement.replaceWith(...records.slice(FEW).map(row)) },
      t`Eski ${records.length - FEW} kaydı göster`)));
  }
  const songs = records.filter(r => !r.test).length;
  $('#clear-open').hidden = !songs;
  $('#clear-old').hidden = songs <= FEW;
  $('#clear-old').textContent = t`Son ${FEW} kaydı bırak, ${songs - FEW} eskiyi sil`;
  $('#clear-all').textContent = t`Hepsini sil (${songs})`;
}

const clearDialog = $('#clear-dialog');
$('#clear-open').addEventListener('click', () => { say($('.status', clearDialog)); clearDialog.showModal(); });
$('[data-close]', clearDialog).addEventListener('click', () => clearDialog.close());
for (const [button, keep] of [['#clear-old', FEW], ['#clear-all', 0]]) {
  $(button).addEventListener('click', async () => {
    try {
      await api(`analyses?keep=${keep}`, { method: 'DELETE' });
      await refreshAnalyses();
      clearDialog.close();
    } catch (error) {
      say($('.status', clearDialog), error.message, true);
    }
  });
}

analysisForm.tab.addEventListener('change', async () => {
  const status = $('.status', analysisForm);
  const file = analysisForm.tab.files[0];
  $('#ways').hidden = true;
  say(status);
  $('#tab-name').textContent = file ? file.name.replace(/\.[^.]+$/, '') : t('Şarkının tabını seç');
  $('#tab-info').textContent = t(file ? 'Başka tab seçmek için tıkla.' : 'Guitar Pro dosyası. Tıkla ya da buraya sürükle.');
  if (!file) return;
  const data = new FormData();
  data.append('tab', file);
  try {
    const { tracks, bars } = await api('tab', { method: 'POST', body: data });
    if (analysisForm.tab.files[0] !== file) return;
    analysisForm.track.replaceChildren(el('option', { value: '' }, 'Uygulama bulsun'), ...tracks.map(({ index, name }) => el('option', { value: index }, name || t`Kanal ${index + 1}`)));
    analysisForm.first.max = analysisForm.last.max = analysisForm.last.value = bars;
    analysisForm.first.value = 1;
    $('#tab-bars').hidden = true;
    $('#ways').hidden = false;
  } catch (error) {
    say(status, error.message, true);
  }
});

analysisForm.track.addEventListener('change', () => { $('#tab-bars').hidden = !analysisForm.track.value; });
analysisForm.addEventListener('submit', event => event.preventDefault());

analysisForm.video.addEventListener('change', async () => {
  if (!analysisForm.video.files[0] || !analysisForm.reportValidity()) return;
  const data = new FormData(analysisForm);
  if (!analysisForm.track.value) ['track', 'first', 'last'].forEach(name => data.delete(name));
  analysisForm.inert = true;
  await wait($('.status', analysisForm), 'Çaldığın notalar tab ile karşılaştırılıyor', async () => {
    const record = await api('analyses', { method: 'POST', body: data });
    refreshAnalyses();
    showAnalysis(record);
    // Beklerken başka bölüme geçtiyse oradan koparılmasın; sonuç listede durur.
    if (!$('#home').hidden && !$('#calisim').hidden) go(`#calisim/${record.id}`);
  });
  analysisForm.inert = false;
  analysisForm.video.value = ''; // aynı dosya yeniden seçilebilsin
});

/* ---------- Sonuç ---------- */

async function loadAnalysis(id) {
  shown = undefined;
  $('#analysis').replaceChildren(back('Kayıtlar'), el('p', { class: 'muted' }, 'Açılıyor'));
  try {
    const record = await api('analyses/' + id);
    if (location.hash === `#calisim/${id}`) showAnalysis(record);
  } catch (error) {
    $('#analysis').replaceChildren(back('Kayıtlar'), el('p', { class: 'status error' }, error.message));
  }
}

const BADGES = { silent: '–', missing: '–', wrong: '×', notes: '×', palm: 'PM', slow: '«', fast: '»', pause: 'II', tempo: '♩' };

function mark(status, x) {
  if (status === 'correct') return el('rect', { class: status, x: x - 1, y: 26, width: 2, height: 12 });
  if (status === 'unsure') return el('rect', { class: status, x: x - 1, y: 34, width: 2, height: 4 });
  return el('rect', { class: status, x: x - 3, y: 4, width: 6, height: 34 });
}

function timeline(results, video) {
  const width = 1000;
  const strip = el('svg', { class: 'timeline', viewBox: `0 0 ${width} 42`, preserveAspectRatio: 'none', 'aria-hidden': 'true' });
  const now = el('line', { class: 'now', y1: 0, y2: 42 });
  const draw = () => {
    const length = video.duration || 1;
    strip.replaceChildren(...results.map(r => mark(r.status, r.time / length * width)), now);
  };
  video.addEventListener('loadedmetadata', draw);
  video.addEventListener('timeupdate', () => {
    const x = video.currentTime / (video.duration || 1) * width;
    now.setAttribute('x1', x);
    now.setAttribute('x2', x);
  });
  strip.addEventListener('click', event => {
    const box = strip.getBoundingClientRect();
    video.currentTime = (event.clientX - box.left) / box.width * video.duration;
  });
  return strip;
}

// Yanlış notada doğru yer ve duyulan sesin en yakın yeri birlikte gösterilir.
function resultNeck(record, media) {
  const placed = record.results.filter(r => r.expected.string);
  if (!placed.length) return undefined;
  const open = {};
  placed.forEach(({ expected: e }) => { open[e.string] = e.midi - e.fret; });
  const heardAt = ({ expected: e, played_midi: played }) => {
    const midi = played - record.shift;
    const spots = Object.entries(open).map(([string, base]) => ({ string: Number(string), fret: midi - base, midi, kind: 'heard' }))
      .filter(s => s.fret >= 0 && s.fret <= 24);
    const far = s => Math.abs(s.fret - e.fret) + 2 * Math.abs(s.string - e.string);
    return spots.sort((a, b) => far(a) - far(b)).slice(0, 1);
  };
  const dots = r => (r.status === 'wrong'
    ? [{ ...r.expected, kind: 'target' }, ...heardAt(r)]
    : [{ ...r.expected, kind: r.status }]);
  const errors = placed.filter(isError);
  const highest = Math.max(...placed.flatMap(dots).map(d => d.fret));
  const { board, show } = createNeck(Math.max(6, ...placed.map(r => r.expected.string)), Math.min(24, Math.max(7, highest + 1)), 520);
  const caption = el('p', { class: 'neck-caption' });

  const draw = () => {
    const now = media.currentTime;
    if (!now || media.ended) {
      show(errors.flatMap(dots));
      caption.textContent = t(errors.length ? 'Bütün hataların yeri. Kaydı çalınca notalar sırayla görünür.' : 'Kaydı çalınca notalar sırayla görünür.');
      return;
    }
    const past = placed.filter(r => r.time <= now + 0.03);
    const latest = Math.max(...past.map(r => r.time));
    const current = past.filter(r => latest - r.time < 0.05 && now - r.time < 1.5);
    const soon = placed.filter(r => r.time > now + 0.03 && r.time < now + 1);
    show([...soon.map(r => ({ ...r.expected, kind: 'next' })), ...current.flatMap(dots)]);
    const wrong = current.filter(isError);
    caption.textContent = wrong.length ? wrong.map(r => t`Ölçü ${r.expected.bar}, ${LABELS[r.status]}: ${describeError(r, record.shift)}`).join(' / ')
      : current.length ? t`Ölçü ${current[0].expected.bar}` : '';
  };
  const run = () => {
    draw();
    if (!media.paused && media.isConnected) requestAnimationFrame(run);
  };
  media.addEventListener('play', run);
  ['seeked', 'ended'].forEach(name => media.addEventListener(name, draw));
  draw();
  const key = (kind, text) => el('li', {}, el('svg', { viewBox: '0 0 26 26', 'aria-hidden': 'true' },
    el('g', { class: `dot ${kind}` }, el('circle', { cx: 13, cy: 13, r: 10 }))), text);
  return el('details', { class: 'more' }, el('summary', {}, 'Gitar sapında göster'),
    el('div', { class: 'stage on-result' }, board, caption, el('ul', { class: 'neck-key' },
      key('correct', 'doğru'), key('next', 'sıradaki'), key('target', 'basman gereken'), key('heard', 'duyulan (yeri tahmini)'),
      key('missing', 'eksik'), key('unsure', 'net duyulmadı'))));
}

function describeError({ expected, status, played_midi: played }, shift) {
  const place = expected.string ? t`${expected.string}. tel ${expected.fret}. perde, ` : '';
  const target = t`beklenen ${place}${noteName(expected.midi + shift)}`;
  return status === 'wrong' ? t`${target}; duyulan ${noteName(played)}` : t`${target}; duyulmadı`;
}

// Yeni başlayan onlarca hata satırı yerine önce ne yapacağını görsün.
function summary(record, places) {
  const { results } = record;
  const count = status => results.filter(r => r.status === status).length;
  const judged = results.length - count('unsure');
  const percent = judged ? Math.round(100 * count('correct') / judged) : 0;
  const advice = percent < 50 ? 'Hızı düşür ve yalnızca 1-2 ölçü çalış. Tutunca hızı artır.'
    : percent < 80 ? 'Temel oturmuş. Hızı biraz düşürüp aşağıdaki yerleri tekrarla.'
      : places.length ? 'İyi çaldın. Yalnızca aşağıdaki yerleri tekrarla.' : 'İyi çaldın, işaretlenecek hata yok.';
  const parts = Object.entries(LABELS).filter(([status]) => count(status));
  return el('section', { class: 'score' },
    el('b', { class: 'percent' }, t`%${percent}`),
    el('div', {}, el('p', { class: 'advice' }, advice),
      el('div', { class: 'share', 'aria-hidden': 'true' }, parts.map(([status]) => el('i', { class: status, style: `flex:${count(status)}` }))),
      el('ul', { class: 'counts' }, parts.map(([status, label]) => el('li', { class: status }, `${count(status)} ${t(label)}`)))),
    record.certain === false ? el('p', { class: 'notice' }, t`Çaldığın yeri kesin bulamadım, en çok benzeyen yer ölçü ${record.first}-${record.last}. Başka yer çaldıysan videoyu yüklerken yeri kendin seç.`)
      : percent < 50 ? el('p', { class: 'notice' }, 'Aslında iyi çaldıysan kanal, ölçü ya da tab başka olabilir.') : undefined,
    record.shift ? el('p', { class: 'notice' }, t`Gitarın tab'a göre ${Math.abs(record.shift)} yarım ses ${record.shift < 0 ? 'pes' : 'tiz'}. Buna göre karşılaştırdım.`) : undefined);
}

// Notaya "hata değil" denebilsin; uygulamanın isabeti bundan ölçülür.
function voteRows({ id, results, shift, votes }, indexes, listen) {
  const status = el('p', { class: 'muted', role: 'status' });
  const vote = (index, value) => el('button', {
    type: 'button', 'aria-pressed': String(votes[index] === value),
    onclick: async event => {
      const pressed = event.currentTarget;
      const before = votes[index];
      votes[index] = value;
      try {
        await sendJson(`analyses/${id}/votes`, 'PUT', votes);
        pressed.parentElement.querySelectorAll('[aria-pressed]').forEach(b => b.setAttribute('aria-pressed', b === pressed));
        const given = Object.values(votes);
        status.textContent = t`İşaretlediğin ${given.length} notadan ${given.filter(Boolean).length} tanesinde uygulama haklı.`;
      } catch (error) {
        if (before === undefined) delete votes[index]; else votes[index] = before;
        status.textContent = t`İşaret kaydedilemedi: ${error.message}`;
      }
    },
  }, value ? 'Doğru, hata' : 'Hata değil');
  return el('details', { class: 'more' }, el('summary', {}, t`Notalara tek tek bak (${indexes.length})`),
    el('ol', { class: 'notes' }, indexes.map(index => el('li', {},
      el('p', {}, t`Ölçü ${results[index].expected.bar}, ${LABELS[results[index].status]}: ${describeError(results[index], shift)}`),
      el('div', { class: 'actions' }, el('button', { type: 'button', onclick: () => listen(results[index].time) }, `▶ ${clock(results[index].time)}`),
        vote(index, true), vote(index, false))))), status);
}

// Aynı şarkıda aynı ölçüden başlayan kayıtlar, eskiden yeniye: ilerleme görünsün.
async function showEarlier({ id, title, first }, box) {
  const same = (await api('analyses').catch(() => [])).filter(r => !r.test && r.title === title && r.first === first && r.judged).slice(0, 6).reverse();
  if (same.length < 2) return;
  box.append(el('h2', {}, 'Bu yerdeki denemelerin'), el('ol', { class: 'tries' }, same.map(r => el('li', {},
    el('a', { href: `#calisim/${r.id}`, 'aria-current': r.id === id && 'true' }, el('b', { class: 'percent' }, t`%${Math.round(100 * r.right / r.judged)}`),
      el('small', {}, r.speed ? t`Ölçü ${r.first}-${r.last}, hız %${Math.round(100 * r.speed)}` : t`Ölçü ${r.first}-${r.last}`), el('small', {}, day(r.created)))))));
}

function showAnalysis(record) {
  shown = record.id;
  const { results, id } = record;
  const media = el(record.audio_only ? 'audio' : 'video', { src: `/api/analyses/${id}/video`, controls: '', preload: 'metadata' });
  const listen = time => { media.currentTime = Math.max(0, time - 1); media.play(); };
  const places = explain(record);
  const placeCard = (place, i) => card({
    group: 'hata', open: i === 0, badge: BADGES[place.kind], kind: place.kind, title: place.title, meta: placeName(record, place.from, place.to),
  }, place.lines.map(line => el('p', {}, line)),
  tabStrip(record, { ...place, text: place.title }),
  labelled('Ne yap', place.tip),
  el('div', { class: 'actions' }, el('button', { type: 'button', onclick: () => listen(place.time) }, t`▶ Burayı dinle (${clock(place.time)})`)),
  place.notes.length ? voteRows(record, place.notes, listen) : undefined);
  const SHOWN = 6;
  const earlier = el('div');
  if (!record.test) showEarlier(record, earlier);

  $('#analysis').replaceChildren(
    back('Kayıtlar'),
    el('h1', {}, record.title),
    el('p', { class: 'muted' }, t`Ölçü ${record.first}-${record.last}${record.speed ? t`, hız %${Math.round(100 * record.speed)}` : ''}, ${day(record.created)}`),
    summary(record, places),
    earlier,
    el('div', { class: 'review' },
      el('aside', { class: 'player' }, media, timeline(results, media), resultNeck(record, media)),
      tabs('Sonuç', [
        [t`Hatalar (${places.length})`, el('div', { class: 'cards' },
          places.length ? undefined : el('p', { class: 'muted' }, 'İşaretlenen hata yok.'),
          places.slice(0, SHOWN).map(placeCard),
          places.length > SHOWN ? el('details', { class: 'more' }, el('summary', {}, t`Daha küçük ${places.length - SHOWN} hatayı göster`),
            el('div', { class: 'cards' }, places.slice(SHOWN).map((p, i) => placeCard(p, i + SHOWN)))) : undefined,
          record.not_muted === null ? el('p', { class: 'muted' }, 'Palm mute bu kayıtta ölçülemedi: kıyaslayacak yeterli açık nota yok.') : undefined,
          (record.drift || record.lags) && record.timing ? undefined : timingBlock(record.timing, listen))], // tab'a göre ölçüldüyse kartlarda yazıyor
        ['Yorum', commentBlock(record, media, listen)],
      ])));
}

function timingBlock(timing, listen) {
  if (timing === undefined) return undefined; // ritim ölçümünden önceki kayıtlar
  if (!timing) return el('p', { class: 'muted' }, 'Ritmi ölçmeye yetecek kadar doğru nota yok.');
  const rows = [
    ...timing.notes.map(n => ({ ...n, text: t`${Math.abs(n.offset_ms)} ms ${n.offset_ms > 0 ? 'geç' : 'erken'}` })),
    ...timing.tempo.map(c => ({ ...c, text: t`%${Math.abs(c.change_percent)} ${c.change_percent > 0 ? 'hızlanıyorsun' : 'yavaşlıyorsun'}` })),
    ...timing.pauses.map(p => ({ ...p, text: t`${decimal((p.extra_ms / 1000).toFixed(1))} sn duraksama` })),
  ].sort((a, b) => a.time - b.time);
  return el('details', { class: 'more' }, el('summary', {}, t`Ritim ayrıntısı (${rows.length})`),
    el('p', {}, t`Tab temposunun %${timing.speed_percent} hızında çaldın. Ölçülen ${timing.measured} girişten ${timing.notes.length} tanesi belirgin erken ya da geç.`),
    el('p', { class: 'muted' }, 'Kendi tempona göre ölçülür. Tek tük olanlar ölçüm hatası olabilir.'),
    el('ol', { class: 'notes' }, rows.map(r => el('li', { class: 'actions' },
      el('button', { type: 'button', onclick: () => listen(r.time) }, `▶ ${clock(r.time)}`), t`Ölçü ${r.bar}: ${r.text}`))));
}

function commentBlock(record, media, listen) {
  const box = el('div', { class: 'cards' });
  const status = el('p', { class: 'status', role: 'status' });
  const ask = async event => {
    const button = event.currentTarget;
    button.disabled = true;
    const done = await wait(status, 'Yapay zekâ kaydını inceliyor, birkaç dakika sürebilir', async () => {
      record.comment = await api(`analyses/${record.id}/comment`, { method: 'POST' });
    });
    button.disabled = false;
    if (done) render();
  };
  const problem = (p, i) => {
    if (!p.title) { // eski biçimdeki yorumlar
      return card({ group: 'yorum', open: i === 0, badge: '!', title: p.measured, meta: t`Ölçü ${p.bar}` },
        labelled('Olası sebep', p.possible_cause), labelled('Çalış', p.exercise),
        el('div', { class: 'actions' }, el('button', { type: 'button', onclick: () => listen(p.time) }, t`▶ Burayı dinle (${clock(p.time)})`)));
    }
    const inside = ({ expected: { bar } }) => bar >= p.first && bar <= p.last;
    const hot = record.results.flatMap((r, index) => (inside(r)
      && (p.kind === 'palm' ? record.not_muted?.includes(index) : p.kind === 'notes' && isError(r)) ? [index] : []));
    const start = Math.min(...record.results.filter(inside).map(r => r.time));
    return card({ group: 'yorum', open: i === 0, badge: BADGES[p.kind], kind: p.kind, title: p.title, meta: placeName(record, p.first, p.last) },
      el('p', {}, p.what), tabStrip(record, { from: p.first, to: p.last, hot, kind: p.kind, text: p.title }),
      labelled('Nasıl düzelir', p.fix), labelled('Çalış', p.practice),
      Number.isFinite(start) ? el('div', { class: 'actions' }, el('button', { type: 'button', onclick: () => listen(start) }, t`▶ Burayı dinle (${clock(start)})`)) : undefined);
  };
  const hand = h => card({ group: 'yorum', badge: 'El', title: h.part, meta: h.certain ? t`${h.frames} karede görüldü` : t`${h.frames} karede, emin değil` },
    el('p', {}, h.seen), labelled('Etkisi', h.effect), labelled('Düzeltme', h.fix),
    el('div', { class: 'actions' }, el('button', {
      type: 'button', onclick: () => { media.pause(); media.currentTime = h.time; media.scrollIntoView({ block: 'center' }); },
    }, t`Videoda göster (${clock(h.time)})`)));
  const render = () => {
    const { comment } = record;
    if (!comment) {
      box.replaceChildren(el('p', {}, record.audio_only ? 'Yapay zekâ en önemli hatalarını, olası sebeplerini ve nasıl çalışacağını yazar. Ellerine de bakması için kamerayla kaydet.'
        : 'Yapay zekâ en önemli hatalarını, olası sebeplerini ve nasıl çalışacağını yazar. Videodan ellerine ve duruşuna da bakar.'),
      el('div', { class: 'actions' }, el('button', { type: 'button', class: 'primary', onclick: ask }, 'Yorum iste')), status);
      return;
    }
    box.replaceChildren(...[
      ...comment.problems.map(problem),
      ...(comment.hands ?? []).map(hand),
      bullets('İyi yaptıkların', comment.strengths),
      comment.next_recording ? el('section', {}, el('h3', {}, 'Sonraki kayıtta'), el('p', {}, comment.next_recording)) : undefined,
      comment.unsure || comment.observations.length ? el('details', { class: 'more' }, el('summary', {}, 'Emin olunamayanlar'),
        comment.unsure ? el('p', {}, comment.unsure) : undefined, bullets('Karelerden görülen (ölçüm değil)', comment.observations)) : undefined,
      el('div', { class: 'actions' }, el('button', { type: 'button', onclick: ask }, 'Yeniden yorumla')), status].filter(Boolean));
  };
  render();
  return box;
}

/* ---------- Program ---------- */

function showPlan({ id, plan, progress, recordings, tested }) {
  const status = el('p', { class: 'status', role: 'status' });
  const finished = (d, i) => Boolean(progress[`${d}-${i}`]?.done);
  const dayDone = d => plan.days[d].items.every((_, i) => finished(d, i));
  const next = plan.days.findIndex((_, d) => !dayDone(d));
  const board = el('div', { class: 'cards' });
  const dayButtons = plan.days.map((_, d) => el('button', { type: 'button', onclick: () => pick(d) }));
  const drawDays = chosen => dayButtons.forEach((b, d) => {
    b.replaceChildren(t`${d + 1}. gün`, el('small', {}, dayDone(d) ? '✓ bitti' : `${plan.days[d].items.filter((_, i) => finished(d, i)).length}/${plan.days[d].items.length}`));
    b.setAttribute('aria-pressed', String(d === chosen));
  });

  const exercise = (item, d, i, open) => {
    const key = `${d}-${i}`;
    const bpm = el('input', { type: 'number', min: 20, max: 400, placeholder: item.start_bpm ?? '' });
    bpm.value = progress[key]?.bpm ?? '';
    const store = async done => {
      if (!bpm.reportValidity()) return;
      progress[key] = { done, bpm: bpm.value ? Number(bpm.value) : null };
      drawDays(d);
      try {
        await sendJson(`plans/${id}/progress`, 'PUT', progress);
        say(status);
      } catch (error) {
        say(status, t`Kaydedilemedi: ${error.message}`, true);
      }
    };
    bpm.addEventListener('change', () => store(finished(d, i)));
    const done = el('button', { type: 'button', class: 'primary', onclick: async () => {
      await store(!finished(d, i));
      mark();
      if (!finished(d, i)) return;
      const following = [...board.querySelectorAll('.card')].find(c => !c.classList.contains('done'));
      if (following) following.open = true;
      else box.open = false;
    } });
    const badge = () => (finished(d, i) ? '✓' : String(i + 1));
    const box = card({ group: 'gun', open, badge: badge(), title: item.title, meta: [t`${item.minutes} dk`, item.block && t(item.block)].filter(Boolean).join(', ') },
      item.video ? videoLink(item.video) : undefined, el('p', {}, item.how), labelled('Hedef', item.goal),
      item.tab ? planTab(item, () => Number(bpm.value) || item.start_bpm || 80) : undefined,
      el('div', { class: 'actions' }, done,
        item.start_bpm ? el('label', { class: 'inline' }, 'Temiz çaldığın en yüksek hız', bpm, t`bpm (başlangıç ${item.start_bpm})`) : undefined));
    const mark = () => {
      done.textContent = t(finished(d, i) ? 'Bitmedi say' : 'Bitirdim');
      $('.badge', box).textContent = badge();
      box.classList.toggle('done', finished(d, i));
    };
    mark();
    return box;
  };

  const pick = d => {
    stopPlanTab();
    const { items } = plan.days[d];
    const first = items.findIndex((_, i) => !finished(d, i));
    drawDays(d);
    board.replaceChildren(el('p', { class: 'muted' }, t`Bugün ${items.reduce((sum, i) => sum + i.minutes, 0)} dakika. Sırayla git.`),
      ...items.map((item, i) => exercise(item, d, i, i === first)));
  };
  pick(Math.max(0, next));

  const { target, stages } = plan;
  const based = [tested && t`seviye testindeki ${tested} parçaya`, recordings && t`son ${Math.min(recordings, 8)} kaydına`].filter(Boolean).join(t(' ve '));
  const about = el('div', { class: 'cards' },
    el('p', { class: 'lead' }, plan.summary),
    el('p', { class: 'muted' }, based ? t`${based} bakılarak hazırlandı.`.replace(/^./, c => c.toLocaleUpperCase(LOCALE)) : 'Test ve kayıt olmadığı için yalnızca yazdıklarına göre hazırlandı.'),
    plan.focus.map(f => card({ group: 'odak', badge: '!', title: f.title, meta: '' }, el('p', {}, f.evidence), el('p', { class: 'muted' }, t`Dayanak: ${f.basis}`))),
    el('section', {}, el('h3', {}, 'Hafta sonu kaydı'), el('p', {}, plan.next_recording)),
    plan.sources.length ? el('details', { class: 'more' }, el('summary', {}, 'Kaynaklar'), el('ul', {}, plan.sources.map(s => el('li', {}, sourceLink(s))))) : undefined);
  const songs = el('div', { class: 'cards' }, plan.songs.map((s, i) => card({ group: 'sarki', open: i === 0, badge: '♪', title: `${s.artist}, ${s.title}`, meta: s.difficulty },
    labelled('Çalacağın yer', s.part), labelled('Geliştirdiği', s.trains),
    s.confirmed ? undefined : el('p', { class: 'muted' }, 'Bu tekniği içerdiği doğrulanamadı, tab\'ından kontrol et.'))));
  const road = stages && el('div', { class: 'cards' }, target ? el('p', { class: 'lead' }, t`Hedef: ${target.artist}, ${target.title}`) : undefined,
    stages.map((s, i) => card({ group: 'yol', open: s.status === 'şimdi', badge: String(i + 1), kind: s.status === 'şimdi' ? 'now' : '', title: s.title, meta: s.status },
      el('p', {}, s.skills), labelled('Şarkıda', s.song_part), labelled('Geçme ölçütü', s.test), (s.videos ?? []).map(videoLink))));

  $('#plan').replaceChildren(tabs('Program', [
    ['Günler', el('div', {}, el('div', { class: 'days', role: 'group', 'aria-label': 'Günler' }, dayButtons), status, board)],
    ...(road ? [['Hedefe giden yol', road]] : []), // eski programlarda aşama yok
    ['Şarkılar', songs], ['Neden bu program', about]]));
}

/* ---------- Ton ---------- */

const knobTurn = value => `rotate(${-135 + Math.min(10, Math.max(0, value)) * 27} 40 40)`;
function knobFace(value) {
  const ticks = Array.from({ length: 11 }, (_, i) => el('line', {
    x1: 40, y1: 3, x2: 40, y2: i % 5 ? 8 : 11, class: 'tick', transform: `rotate(${-135 + i * 27} 40 40)`,
  }));
  return el('svg', { viewBox: '0 0 80 72', 'aria-hidden': 'true' }, ...ticks,
    el('circle', { cx: 40, cy: 40, r: 25 }), el('line', { class: 'hand', x1: 40, y1: 32, x2: 40, y2: 17, transform: knobTurn(value) }));
}
const knob = ({ name, value, note }) => el('li', { title: note }, knobFace(value), el('b', {}, decimal(value)), el('span', {}, name));

function showTone({ request, tone }) {
  const panel = (name, setting, controls) => el('section', { class: 'panel' }, el('h2', {}, name), el('p', {}, setting), el('ul', { class: 'knobs' }, controls.map(knob)));
  const named = (name, text) => el('span', {}, el('b', {}, name + ': '), text);
  $('#tone').replaceChildren(
    el('p', { class: 'lead' }, tone.summary),
    el('div', { class: 'actions' }, el('button', { type: 'button', onclick: () => {
      $('#tone-tabs [role=tab]').click();
      buildTone([request.artist, request.song, request.part].filter(Boolean).join(', '));
    } }, 'Bu tonu yazılım amfisinde kur')),
    panel(request.amp, tone.channel, tone.amp_controls),
    panel(request.guitar, tone.pickup, tone.guitar_controls),
    el('div', { class: 'columns' }, ...[
      bullets('Beğenmezsen', tone.adjustments.map(a => named(a.problem, a.fix))),
      bullets('Efektler', tone.effects.map(e => named(e.name, e.setting)))].filter(Boolean)),
    el('details', { class: 'more' }, el('summary', {}, t`Neden bu değerler (güven: ${tone.confidence})`),
      bullets('Düğmeler', tone.amp_controls.filter(c => c.note).map(c => named(c.name, c.note))),
      el('h3', {}, 'Özgün kayıttaki ekipman'), el('p', {}, tone.original_gear),
      bullets('Varsayımlar', tone.assumptions), bullets('Kaynaklar', tone.sources.map(sourceLink))));
}

/* ---------- Program ve Ton'un ortak düzeni: liste, pencere, bekleme ---------- */

function maker({ page, path, waiting, name, show, empty, before, open, close }) {
  const list = $(`#${path === 'plans' ? 'plan' : 'tone'}-list`);
  const form = $('form', page);
  const status = $('.status', page);
  const opener = $('[data-open]', page);
  let records = [];
  list.addEventListener('change', () => show(records[list.value]));
  opener.addEventListener('click', open);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const request = Object.fromEntries(new FormData(form));
    before?.(request);
    close();
    opener.disabled = true;
    const made = await wait(status, waiting, async () => {
      await sendJson(path, 'POST', request);
      await refresh();
    });
    opener.disabled = false;
    if (made) status.scrollIntoView({ block: 'center' });
  });
  const refresh = async () => {
    records = await api(path);
    list.hidden = records.length < 2;
    list.replaceChildren(...records.map((r, i) => el('option', { value: i }, name(r))));
    if (records.length) show(records[0]);
    else {
      $(`#${path === 'plans' ? 'plan' : 'tone'}`).replaceChildren(el('div', { class: 'empty' }, el('p', { class: 'lead' }, empty),
        el('button', { type: 'button', class: 'primary', onclick: open }, opener.textContent)));
    }
    return records;
  };
  return { form, refresh };
}

const plans = maker({
  page: $('#program'), path: 'plans', show: showPlan, name: r => t`${day(r.created)}, ${r.plan.days.length} gün`,
  waiting: 'Yapay zekâ kayıtlarına bakıp programını hazırlıyor, birkaç dakika sürer',
  empty: 'Hedefini seç, kısa bir seviye testi çal. Sonucuna göre gün gün bir program hazırlanır.',
  open: () => go('#program/yeni'), close: () => go('#program'),
  before: request => { request.techniques = new FormData($('#plan-form')).getAll('techniques'); },
});
const GEAR = ['guitar', 'amp', 'pedals'];
const toneDialog = $('#tone-dialog');
$('[data-close]', toneDialog).addEventListener('click', () => toneDialog.close());
const tones = maker({
  page: $('#ton'), path: 'tones', show: showTone,
  name: ({ request: r }) => `${r.artist}, ${r.song}${r.part ? ` (${r.part})` : ''}`,
  waiting: 'Yapay zekâ amfini ve şarkıyı araştırıyor, yaklaşık 1 dakika',
  empty: 'Şarkıyı, gitarını ve amfini yaz. Amfindeki düğmelere göre başlangıç ayarı hazırlanır.',
  open: () => toneDialog.showModal(), close: () => toneDialog.close(),
  before: request => GEAR.forEach(name => localStorage.setItem('gear.' + name, request[name])),
});
GEAR.forEach(name => { tones.form[name].value = localStorage.getItem('gear.' + name) ?? ''; });

async function openPlans() {
  const [last] = await plans.refresh();
  const { artist, title: song } = last?.plan.target ?? {}; // eski programlarda hedef serbest yazıydı
  fillGoal(JSON.parse(localStorage.getItem('hedef')) ?? (last && { artist, song, ...last.request }));
}

/* ---------- Başlangıç: record.js de yüklenince ---------- */

addEventListener('hashchange', route);
addEventListener('DOMContentLoaded', route);
[[refreshAnalyses, analysisForm], [tones.refresh, $('#song-tone')]]
  .forEach(([load, page]) => load().catch(error => say($('.status', page), error.message, true)));
