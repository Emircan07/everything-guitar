/* Rank sayfası: rank, genel puan, beceriler ve bütün rank'lar. app.js ve level.js'teki yardımcıları kullanır. */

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

const how = $('#rank .scoring'); // Rank'lar sekmesine taşınır

function ladder({ skills, points, rank, ranks, step }) {
  const range = i => (i === ranks.length - 1 ? `${i * step}+` : `${i * step}–${(i + 1) * step - 1}`);
  return [
    el('ol', { class: 'ladder' }, ranks.map((name, i) => el('li', { 'aria-current': i === rank ? 'true' : undefined },
      el('strong', {}, name), i === rank ? el('span', {}, t`Buradasın, ${points} puan`) : undefined, el('span', { class: 'range' }, t`${range(i)} puan`))).reverse()),
    el('h2', {}, "Her rank'ın istediği hız"),
    el('p', { class: 'muted' }, 'Becerinin o seviyede sayılması için temiz çalman gereken BPM. Zamanlamada notaların yüzde kaçının vaktinde olduğu.'),
    el('div', { class: 'needs', tabindex: 0, role: 'region', 'aria-label': t("Her rank'ın istediği hız") }, el('table', {},
      el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Beceri'), ranks.slice(1).map((name, i) => el('th', { scope: 'col', class: i + 1 === rank ? 'mine' : '' }, name)))),
      el('tbody', {}, skills.map(s => el('tr', {}, el('th', { scope: 'row' }, s.title),
        s.needs.map((need, i) => el('td', { class: i + 1 === rank ? 'mine' : '' }, need === null ? '–' : s.unit === 'percent' ? t`%${need}` : String(need)))))))),
    how];
}

function drawScores(scores, pieces) {
  const { skills, points, rank, ranks, step, measured, needed, weakest, learning } = scores;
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
    tabs('Rank', [['Becerilerin', el('ul', { class: 'pieces skills' }, [...skills].sort((a, b) => order(a) - order(b)).map(s => skillRow(s, pieces, weakest)))], ["Rank'lar", ladder(scores)]]));
}

async function openScores() {
  const status = $('#rank .status');
  try {
    const [scores, level] = await Promise.all([api('skills'), api('level')]);
    say(status);
    drawScores(scores, level.pieces);
  } catch (error) {
    say(status, error.message, true);
  }
}
