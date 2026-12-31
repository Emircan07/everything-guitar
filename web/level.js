/* Yeni program ekranı: hedef seçimi ve seviye testi. app.js ve record.js'teki yardımcıları kullanır. */

const planForm = $('#plan-form');
const REASONS = {
  notalar: 'yanlış ya da eksik nota çoğaldı', yavaşladı: 'tempoya yetişemedin', hızlandı: 'temponun önüne geçtin',
  düzensiz: 'vuruşların arası eşit değildi', susturma: 'PM notaları açık çınladı', çalınmadı: 'çalmadın', teknik: 'istenen ses yeterince tutmadı',
};

function showGoal() {
  planForm.querySelectorAll('[data-goal]').forEach(part => {
    part.hidden = part.disabled = part.dataset.goal !== planForm.goal.value;
  });
  // Tarayıcı "en az biri" kuralını bilmez.
  const boxes = [...planForm.querySelectorAll('[name=techniques]')];
  boxes[0].setCustomValidity(planForm.goal.value === 'teknik' && !boxes.some(b => b.checked) ? t('En az bir teknik seç.') : '');
}

// Son seçim: yarım kalan form ya da son program.
function fillGoal(request) {
  for (const [name, value] of Object.entries(request ?? {})) {
    if (value === undefined) continue;
    if (name === 'techniques') planForm.querySelectorAll('[name=techniques]').forEach(b => { b.checked = value.includes(b.value); });
    else if (planForm[name]) planForm[name].value = value;
  }
  showGoal();
}

planForm.addEventListener('input', () => {
  showGoal();
  localStorage.setItem('hedef', JSON.stringify({ ...Object.fromEntries(new FormData(planForm)), techniques: new FormData(planForm).getAll('techniques') }));
});

const playPiece = piece => openRecorder(new File([piece.tab], t`Seviye testi, ${piece.title}.alphatex`), { track: 0, first: 1, last: piece.bpms.length * 3 - 1 }, piece);

function pieceRow(piece, fresh, next) {
  const { result, skipped, bpms } = piece;
  const stopped = result?.steps.find(s => s.state !== 'geçti');
  const skip = async () => {
    try {
      drawLevel(await sendJson(`level/${piece.id}/skip`, 'PUT', !skipped));
    } catch (error) {
      say($('#level-status'), error.message, true);
    }
  };
  const row = el('li', { class: fresh ? 'fresh' : '' },
    el('div', {}, el('strong', {}, piece.title), el('p', { class: 'muted' }, piece.tests)),
    el('ol', { class: 'steps', 'aria-hidden': 'true' }, bpms.map((bpm, i) => el('li', { class: result && i < result.passed ? 'passed' : '' }, bpm))),
    result || skipped ? el('p', { class: 'found' }, skipped ? 'Çalamadığını söyledin.' : [
      result.bpm ? t`${result.bpm} BPM'e kadar temiz.` : 'İlk hız henüz temiz değil.',
      stopped ? t` ${stopped.bpm} BPM'de ${REASONS[stopped.state]}.` : ' Bütün hızları geçtin.',
      result.palm_measured === false ? ' Palm mute bu kayıtta ölçülemedi.' : '', ' '].map(part => t(part)).join(''),
    result ? el('a', { href: `#calisim/${result.record}` }, 'Hatalarını gör') : undefined) : undefined,
    el('div', { class: 'actions' },
      el('button', { type: 'button', class: next ? 'primary' : '', onclick: () => playPiece(piece) }, result ? 'Tekrar çal' : 'Çal'),
      result ? undefined : el('button', { type: 'button', 'aria-pressed': String(skipped), onclick: skip }, 'Çalamıyorum')));
  return row;
}

function drawLevel({ pieces, done, needed, level }, fresh) {
  const next = pieces.find(p => !p.result && !p.skipped);
  $('#level-list').replaceChildren(...pieces.map(p => pieceRow(p, p.id === fresh, p === next)));
  $('#level-sum').textContent = level ? t`Seviyen: ${level}` : done ? t`Seviyen için ${needed - done} parça daha çal.` : '';
  $('#level-label').textContent = t(level ? 'Seviye (testten, değiştirebilirsin)' : 'Seviye (testi çalmazsan kendin seç)');
  if (level) planForm.level.value = level;
}

// fresh: az önce çalınan parça; ekranda ona dönülür.
async function refreshLevel(fresh) {
  drawLevel(await api('level'), fresh);
}
addEventListener('hashchange', () => $('.pieces .fresh')?.scrollIntoView({ block: 'center' }));

openPlans().catch(error => say($('#plan-home .status'), error.message, true));
refreshLevel().catch(error => say($('#level-status'), error.message, true));
