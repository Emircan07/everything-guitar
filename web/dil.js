// Arayüz dili. Kaynak metin Türkçedir; İngilizcesi en.js'teki EN sözlüğünden bulunur, bulunamazsa Türkçesi kalır.
const LANG = globalThis.localStorage?.getItem('dil') ?? (/^tr\b/i.test(globalThis.navigator?.language ?? 'tr') ? 'tr' : 'en');
const LOCALE = LANG === 'tr' ? 'tr-TR' : 'en-GB';

// t('metin') ya da t`Ölçü ${n}` (sözlükteki anahtarı 'Ölçü {0}'). Araya giren metinler de sözlükten geçer.
function t(text, ...values) {
  const key = typeof text === 'string' ? text : text.reduce((all, part, i) => `${all}{${i - 1}}${part}`);
  const found = LANG === 'tr' || !Object.hasOwn(EN, key) ? key : EN[key];
  const said = values.map(v => (typeof v === 'string' ? t(v) : v));
  if (typeof found === 'function') return found(...said);
  return said.length ? found.replace(/\{(\d+)\}/g, (_, i) => said[i]) : found;
}

// Sunucunun hata metninde araya giren değerler hazır gelir; hangi kalıptan çıktığı aranır.
function serverText(text) {
  if (LANG === 'tr' || Object.hasOwn(EN, text)) return t(text);
  for (const [key, english] of Object.entries(SERVER_EN)) {
    const pattern = key.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{\d+\}/g, '([^]*)');
    const found = new RegExp(`^${pattern}$`).exec(text);
    if (found) return english.replace(/\{(\d+)\}/g, (_, i) => serverText(found[Number(i) + 1]));
  }
  return text;
}

const decimal = value => (LANG === 'tr' ? String(value).replace('.', ',') : String(value));

const WORDED = ['aria-label', 'placeholder', 'title', 'alt'];

// Sayfanın HTML'inde yazılı metinler açılışta bir kez çevrilir.
if (globalThis.document && LANG !== 'tr') {
  document.documentElement.lang = LANG;
  const texts = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const node = texts.currentNode;
    const text = node.data.trim().replace(/\s+/g, ' ');
    if (text) node.data = node.data.replace(/\S[^]*\S|\S/, () => t(text));
  }
  WORDED.forEach(name => document.querySelectorAll(`[${name}]`).forEach(node => node.setAttribute(name, t(node.getAttribute(name)))));
}
