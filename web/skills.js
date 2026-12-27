/* Rank sayfası: rank, genel puan, beceriler ve bütün rank'lar. app.js ve level.js'teki yardımcıları kullanır. */

const PICK = 'M60 6C80 6 94 12 94 27C94 47 75 73 60 80C45 73 26 47 26 27C26 12 40 6 60 6Z';
const PICK_HALF = 'M60 6C80 6 94 12 94 27C94 47 75 73 60 80Z';
// Bronz, Gümüş ve Altın'da çizgi sayısı; sonra yıldız, elmas ve taç.
const MARKS = [
  { d: 'M45 33l15 12l15-12' },
  { d: 'M45 26l15 12l15-12M45 40l15 12l15-12' },
  { d: 'M45 19l15 12l15-12M45 32l15 12l15-12M45 45l15 12l15-12' },
  { d: 'M60 16L66 34L83 40L66 46L60 65L54 46L37 40L54 34Z', full: true },
  { d: 'M47 23H73L83 36L60 63L37 36ZM37 36H83M52 36L60 63L68 36', full: true },
  { d: 'M41 48L37 25L50 35L60 19L70 35L83 25L79 48ZM42 56H78', full: true },
];

/* Pena biçiminde amblem; tier null ise boş (henüz kazanılmamış). Adı hep yanında yazdığı için ekran okuyucudan gizli. */
function emblem(tier) {
  if (tier === null) {
    return el('svg', { class: 'emblem unranked', viewBox: '0 0 120 86', 'aria-hidden': 'true' }, el('path', { d: PICK }), el('path', { d: 'M52 32a8 8 0 1 1 11 7.5q-3 1.5-3 6M60 55v.5', class: 'ask' }));
  }
  const wings = Array.from({ length: Math.max(0, tier - 2) }, (_, i) => `M36 ${28 + 13 * i}L${3 + 7 * i} ${12 + 15 * i}L${9 + 7 * i} ${27 + 15 * i}L38 ${41 + 12 * i}Z`).join('');
  const inner = 'translate(60 40) scale(.8) translate(-60 -40)';
  return el('svg', { class: `emblem t${tier}`, viewBox: '0 0 120 86', 'aria-hidden': 'true' },
    wings ? el('g', { class: 'wings' }, el('path', { d: wings }), el('path', { d: wings, transform: 'matrix(-1 0 0 1 120 0)' })) : undefined,
    el('path', { d: PICK, class: 'rim' }), el('path', { d: PICK, class: 'face', transform: inner }), el('path', { d: PICK_HALF, class: 'shade', transform: inner }),
    el('path', { d: MARKS[tier].d, class: MARKS[tier].full ? 'sign full' : 'sign' }));
}

const tierOf = (points, { step, ranks }) => (points === null ? null : Math.min(Math.floor(points / step), ranks.length - 1));

function skillCard(skill, pieces, scores) {
  const { id, title, tests, value, points, unit, limit, sure, score } = skill;
  const piece = pieces.find(p => p.id === id);
  const tier = tierOf(points, scores);
  const weakest = id === scores.weakest;
  const found = value === null ? [piece ? 'Henüz ölçülmedi' : 'İki şarkıyı doğru notalarla çalınca ölçülür']
    : [unit === 'percent' ? t`Notaların %${value}'i vaktinde` : value ? t`${value} BPM'e kadar temiz` : 'İlk hız henüz temiz değil',
      limit ? t`${limit} BPM'de bozuluyor` : undefined, sure ? undefined : 'Sınırın henüz bilinmiyor, ortalamaya katılmadı'].filter(Boolean);
  return el('li', { class: `t${tier ?? ''}${weakest ? ' weakest' : score === null ? ' unmeasured' : ''}` },
    emblem(tier),
    el('div', { class: 'what' }, el('h3', {}, title), el('p', { class: 'muted' }, tier === null ? tests : `${t(scores.ranks[tier])} · ${t`${points} puan`}`)),
    score === null ? undefined : el('p', { class: 'mark' }, el('b', {}, String(score)), ' / 10'),
    score === null ? undefined : el('div', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: 10 }, (_, i) => el('i', { class: i < score ? 'on' : '' }))),
    el('p', { class: 'found' }, found.map(part => t(part)).join(' · ')),
    piece && (!sure || weakest) ? el('button', { type: 'button', onclick: () => playPiece(piece) }, 'Test et') : undefined);
}

function hero({ skills, points, rank, ranks, step, measured, needed, weakest, learning }) {
  const learned = learning ? el('p', { class: 'soft' }, t`Son kaydında ${learning} yer henüz öğrenme aşamasında; puanına katılmadı.`) : undefined;
  if (rank === null) {
    return el('section', { class: 'rank' }, emblem(null), el('div', {},
      el('h2', {}, t`Rank için ${needed - measured} beceri daha ölçülmeli`),
      el('div', { class: 'pips', 'aria-hidden': 'true' }, Array.from({ length: needed }, (_, i) => el('i', { class: i < measured ? 'on' : '' }))),
      el('p', { class: 'soft' }, 'Seviye testinden bir parça çalmak bir beceriyi ölçer.'), learned));
  }
  const next = ranks[rank + 1];
  const worst = skills.find(s => s.id === weakest);
  return el('section', { class: `rank t${rank}` }, emblem(rank), el('div', {},
    el('h2', {}, ranks[rank]),
    el('p', { class: 'total' }, t`${points} puan`),
    el('div', { class: 'climb', 'aria-hidden': 'true' }, el('div', { class: 'bar' }, el('i', { style: `width: ${next ? (points - rank * step) * 100 / step : 100}%` })), next ? emblem(rank + 1) : undefined),
    el('p', { class: 'soft' }, next ? t`${t(next)} rank'ına ${(rank + 1) * step - points} puan kaldı` : 'En yüksek rank'),
    worst ? el('p', { class: 'worst' }, t`Seni en çok aşağı çeken: ${t(worst.title)}`) : undefined, learned));
}

const ladder = ({ rank, ranks, step }) => el('section', { class: 'ladder' },
  el('h2', {}, "Rank'lar"),
  el('ol', {}, ranks.map((name, i) => el('li', { class: `t${i}`, 'aria-current': i === rank ? 'true' : undefined },
    i === rank ? el('span', { class: 'here' }, 'Buradasın') : undefined, emblem(i),
    el('div', { class: 'stair', style: `--rise: ${i}` }, el('strong', {}, name), el('span', {}, `${i * step}+`))))));

const scoring = $('#rank .scoring'); // Puanlama sekmesine taşınır

const needs = ({ skills, ranks, step }) => [
  el('h2', {}, "Her rank'ın istediği hız"),
  el('p', { class: 'muted' }, 'Becerinin o seviyede sayılması için temiz çalman gereken BPM. Zamanlamada notaların yüzde kaçının vaktinde olduğu. Dolu kutular ulaştıkların.'),
  el('div', { class: 'needs', tabindex: 0, role: 'region', 'aria-label': "Her rank'ın istediği hız" }, el('table', {},
    el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Beceri'), ranks.slice(1).map((name, i) => el('th', { scope: 'col' }, emblem(i + 1), name)))),
    el('tbody', {}, skills.map(s => el('tr', {}, el('th', { scope: 'row' }, s.title), s.needs.map((need, i) => {
      const reached = need !== null && s.points !== null && s.points >= (i + 1) * step;
      return el('td', { class: `t${i + 1}${reached ? ' reached' : ''}` }, el('span', {}, need === null ? '–' : s.unit === 'percent' ? t`%${need}` : String(need)),
        reached ? el('span', { class: 'visually-hidden' }, 'ulaştın') : undefined);
    })))))),
  scoring];

function drawScores(scores, pieces) {
  // En zayıf üstte; ölçülmeyenler sonda.
  const order = s => (s.points === null ? Infinity : s.sure ? s.points : 1e6 + s.points);
  const cards = [...scores.skills].sort((a, b) => order(a) - order(b)).map(s => skillCard(s, pieces, scores));
  $('#scores').replaceChildren(hero(scores), ladder(scores),
    tabs('Rank', [['Becerilerin', el('ul', { class: 'skills' }, cards)], ['Puanlama', needs(scores)]]));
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
