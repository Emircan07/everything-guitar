/* ---------- Ayarlar: dil ---------- */

$('#language').value = LANG;
$('#language').addEventListener('change', event => {
  localStorage.setItem('dil', event.target.value);
  location.reload();
});

/* ---------- Ayarlar: kullanıcının kendi yapay zekâsı ---------- */

const aiForm = $('#ai-form');
const aiStatus = $('.status', aiForm);
let savedAi;

function drawAi() {
  const api = aiForm.provider.value === 'api';
  const fields = $('fieldset', aiForm);
  fields.hidden = !api;
  fields.disabled = !api;
  aiForm.model.required = api;
  aiForm.model.placeholder = t(api ? 'Sağlayıcının verdiği model adı' : 'Boşsa programın kendi seçtiği model');
  // Kayıtlı anahtar başka bir adrese gönderilmez, orada yenisi istenir.
  aiForm.key.placeholder = t(savedAi.has_key && aiForm.url.value === savedAi.url ? 'Kayıtlı. Değiştirmek için yenisini yaz' : 'Yerel modelde boş bırak');
}

function fillAi(settings) {
  savedAi = settings;
  if (settings.provider) aiForm.provider.value = settings.provider;
  aiForm.url.value = settings.url;
  aiForm.model.value = settings.model;
  aiForm.key.value = '';
  $('#ai-preset').value = settings.url;
  if ($('#ai-preset').selectedIndex < 0) $('#ai-preset').value = '';
  aiForm.querySelectorAll('[data-found]').forEach(note => {
    note.textContent = t(settings.installed[note.dataset.found] ? 'Bu bilgisayarda kurulu' : 'Kurulu değil');
  });
  drawAi();
}

aiForm.addEventListener('change', event => {
  // Model adı sağlayıcıya özeldir, başkasına geçince geçersiz kalır.
  if (event.target.name === 'provider') aiForm.model.value = event.target.value === savedAi.provider ? savedAi.model : '';
  drawAi();
});
$('#ai-preset').addEventListener('change', event => { aiForm.url.value = event.target.value; });

aiForm.addEventListener('submit', async event => {
  event.preventDefault();
  const button = $('button', aiForm);
  const { provider, url = savedAi.url, model, key = '' } = Object.fromEntries(new FormData(aiForm));
  button.disabled = true;
  const works = await wait(aiStatus, 'Bağlantı deneniyor', async () => {
    fillAi(await sendJson('ai', 'PUT', { provider, url: url.trim(), model: model.trim(), key: key.trim() }));
    await api('ai/test', { method: 'POST' });
  });
  button.disabled = false;
  if (works) say(aiStatus, 'Bağlandı ve yanıt verdi.');
});

api('ai').then(fillAi).catch(error => say(aiStatus, error.message, true));
