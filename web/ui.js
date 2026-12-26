// Bütün ekranların ortak parçaları. Diğer dosyalardan önce yüklenir.
const $ = (selector, root = document) => root.querySelector(selector);

// el('p', {class: 'x', onclick: fn}, 'metin', altEleman) — metin düz metin olarak eklenir ve seçilen dile çevrilir.
function el(tag, props = {}, ...children) {
  const svg = ['svg', 'g', 'text', 'rect', 'circle', 'line', 'path'].includes(tag);
  const node = svg ? document.createElementNS('http://www.w3.org/2000/svg', tag) : document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value !== undefined && value !== false) node.setAttribute(key, WORDED.includes(key) ? t(String(value)) : value);
  }
  node.append(...children.flat().filter(child => child !== undefined).map(child => (typeof child === 'string' ? t(child) : child)));
  return node;
}

async function api(path, options) {
  let response;
  try {
    response = await fetch('/api/' + path, { ...options, headers: { ...options?.headers, 'Accept-Language': LANG } });
  } catch {
    throw new Error('Uygulamaya ulaşılamadı. Uygulamayı açtığın pencere hâlâ açık mı?');
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(typeof body.detail === 'string' ? serverText(body.detail) : 'İstek tamamlanamadı, alanları kontrol et.');
  }
  return body;
}

const sendJson = (path, method, data) =>
  api(path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });

const clock = seconds => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
const day = iso => new Date(iso).toLocaleString(LOCALE, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

const say = (status, text = '', error = false) => {
  status.textContent = t(text);
  status.classList.toggle('error', error);
};

// Uzun süren işte geçen süreyi gösterir. Hata olursa yazar ve false döner.
async function wait(status, text, work) {
  const started = Date.now();
  const show = () => say(status, t`${text} (${Math.round((Date.now() - started) / 1000)} sn)`);
  show();
  status.classList.add('busy');
  const timer = setInterval(show, 1000);
  try {
    await work();
    say(status);
    return true;
  } catch (error) {
    say(status, error.message, true);
    return false;
  } finally {
    clearInterval(timer);
    status.classList.remove('busy');
  }
}

// Açılır kart; aynı gruptan yalnızca biri açık durur.
const card = ({ group, open, badge, kind = '', title, meta, after }, ...body) => el('details', { class: 'card', name: group, open: open ? '' : undefined },
  el('summary', {}, el('span', { class: `badge is-${kind}`, 'aria-hidden': 'true' }, badge),
    el('span', { class: 'card-title' }, el('strong', {}, title), el('small', {}, meta)), after),
  el('div', { class: 'card-body' }, ...body));

let sets = 0;
// Sayfa içi sekmeler: views = [[ad, içerik], ...]
function tabs(label, views) {
  const id = `sekme${++sets}`;
  const buttons = views.map(([name], i) => el('button', {
    type: 'button', role: 'tab', id: `${id}-${i}`, 'aria-controls': `${id}-p${i}`, onclick: () => pick(i),
  }, name));
  const panels = views.map(([, content], i) => el('div', { role: 'tabpanel', id: `${id}-p${i}`, 'aria-labelledby': `${id}-${i}` }, content));
  const pick = chosen => {
    buttons.forEach((b, i) => {
      b.setAttribute('aria-selected', String(i === chosen));
      b.tabIndex = i === chosen ? 0 : -1;
      panels[i].hidden = i !== chosen;
    });
  };
  const list = el('div', { class: 'tabs', role: 'tablist', 'aria-label': label }, buttons);
  list.addEventListener('keydown', event => {
    const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
    if (!step) return;
    const next = (buttons.indexOf(document.activeElement) + step + buttons.length) % buttons.length;
    pick(next);
    buttons[next].focus();
  });
  pick(0);
  return el('div', {}, list, panels);
}

const bullets = (title, items) => (items.length ? el('section', {}, el('h3', {}, title), el('ul', {}, items.map(i => el('li', {}, i)))) : undefined);
const labelled = (name, text) => el('p', {}, el('b', {}, `${t(name)}: `), text);
const sourceLink = ({ title, url }) => (/^https?:\/\//.test(url) ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, title) : title);
