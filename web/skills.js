/* Puan sayfası: rank, genel puan ve beceriler. app.js ve level.js'teki yardımcıları kullanır. */

function skillRow(skill, pieces, weakest) {
  const { id, title, tests, value, points, unit, limit, sure, score } = skill;
  const piece = pieces.find(p => p.id === id);
  const found = value === null ? [piece ? 'Henüz ölçülmedi' : 'İki şarkıyı doğru notalarla çalınca ölçülür']
    : [unit === 'percent' ? t`Notaların %${value}'i vaktinde` : value ? t`${value} BPM'e kadar temiz` : 'İlk hız henüz temiz değil',
      limit ? t`${limit} BPM'de bozuluyor` : undefined, sure ? undefined : 'Sınırın henüz bilinmiyor, ortalamaya katılmadı'].filter(Boolean);
  return el('li', { class: id === weakest ? 'weakest' : '' },
    el('div', {}, el('strong', {}, title), el('p', { class: 'muted' }, tests)),
    el('p', { class: 'mark' }, el('b', {}, score === null ? '–' : t`${score} / 10`), points === null ? undefined : el('small', {}, t`${points} puan`)),
    score === null ? undefined : el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: `width: ${score * 10}%` })),
    el('p', { class: 'found' }, found.map(part => t(part)).join(' · ')),
    piece && (!sure || id === weakest) ? el('div', { class: 'actions' }, el('button', { type: 'button', onclick: () => playPiece(piece) }, 'Test et')) : undefined);
}

function drawScores({ skills, points, rank, ranks, step, measured, needed, weakest, learning }, pieces) {
  const next = rank === null ? undefined : ranks[rank + 1];
  const worst = skills.find(s => s.id === weakest);
  // En zayıf üstte; ölçülmeyenler sonda.
  const order = s => (s.points === null ? Infinity : s.sure ? s.points : 1e6 + s.points);
  $('#scores').replaceChildren(
    el('section', { class: 'rank' },
      rank === null ? el('h2', {}, t`Rank için ${needed - measured} beceri daha ölçülmeli`) : el('h2', {}, ranks[rank]),
      rank === null ? el('p', {}, 'Seviye testinden bir parça çalmak bir beceriyi ölçer.') : el('p', { class: 'lead' }, t`${points} puan`),
      rank === null ? undefined : el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: `width: ${next ? (points - rank * step) * 100 / step : 100}%` })),
      rank === null ? undefined : el('p', { class: 'muted' }, next ? t`${t(next)} rank'ına ${(rank + 1) * step - points} puan kaldı` : 'En yüksek rank'),
      worst ? el('p', {}, el('strong', {}, t`Seni en çok aşağı çeken: ${t(worst.title)}`)) : undefined,
      learning ? el('p', {}, t`Son kaydında ${learning} yer henüz öğrenme aşamasında; puanına katılmadı.`) : undefined),
    el('ul', { class: 'pieces skills' }, [...skills].sort((a, b) => order(a) - order(b)).map(s => skillRow(s, pieces, weakest))));
}

async function openScores() {
  const status = $('#puan .status');
  try {
    const [scores, level] = await Promise.all([api('skills'), api('level')]);
    say(status);
    drawScores(scores, level.pieces);
  } catch (error) {
    say(status, error.message, true);
  }
}
