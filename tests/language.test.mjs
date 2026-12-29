// Arayüzdeki Türkçe metinlerin İngilizcesi en.js'te var mı? node --test tests/language.test.mjs
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const web = new URL('../web/', import.meta.url);
const read = name => readFileSync(new URL(name, web), 'utf8');
const load = lang => vm.runInContext(`${read('en.js')}\n${read('dil.js')}\n({ t, EN, SERVER_EN, serverText, decimal })`,
  vm.createContext({ localStorage: { getItem: () => lang } }));

// Dosyadaki metinleri toplar; şablonlar t()'nin kullandığı 'Ölçü {0}' biçimine çevrilir.
const turkish = /[çğışöüÇĞİŞÖÜ]/;
function strings(code) {
  const found = [], bare = [];
  let i = 0;
  const run = end => {
    while (i < code.length && code[i] !== end) {
      const two = code.slice(i, i + 2);
      if (two === '//') i = code.indexOf('\n', i);
      else if (two === '/*') i = code.indexOf('*/', i) + 2;
      else if (code[i] === '/' && /[(,=:?&|]\s*$/.test(code.slice(0, i))) { // düzenli ifade
        const line = /^\/(?:\\.|\[(?:\\.|[^\]])*\]|[^/\\[])+\//.exec(code.slice(i));
        i += line[0].length;
      } else if (code[i] === "'" || code[i] === '"') {
        const [whole] = /^(['"])(?:\\.|(?!\1).)*\1/s.exec(code.slice(i));
        found.push(vm.runInNewContext(whole));
        i += whole.length;
      } else if (code[i] === '`') {
        const tagged = /\bt$/.test(code.slice(0, i));
        let text = '', n = 0;
        for (i += 1; code[i] !== '`';) {
          if (code.slice(i, i + 2) === '${') {
            i += 2;
            run('}');
            text += `{${n++}}`;
          } else {
            text += code[i] === '\\' ? code[++i] : code[i];
          }
          i += 1;
        }
        i += 1;
        found.push(text);
        if (turkish.test(text) && !tagged) bare.push(text);
      } else if (code[i] === '{') { i += 1; run('}'); i += 1; } else i += 1;
    }
  };
  run();
  return { found, bare };
}

const { EN, SERVER_EN } = load('en');

test('seçilen dil kullanılır, çevrilmemiş metin olduğu gibi kalır', () => {
  const en = load('en'), tr = load('tr');
  assert.equal(en.t`Ölçü ${3}`, 'Bar 3');
  assert.equal(tr.t`Ölçü ${3}`, 'Ölçü 3');
  assert.equal(en.t('Bohemian Rhapsody'), 'Bohemian Rhapsody');
  assert.equal(en.t('toString'), 'toString');
  assert.equal(en.decimal(1.5) + tr.decimal(1.5), '1.51,5');
});

test('sunucu hataları araya giren değerle çevrilir', () => {
  const { serverText } = load('en');
  assert.equal(serverText('Yapay zekâ 10 dakikada yanıt vermedi. Tekrar dene.'), 'The AI did not answer within 10 minutes. Try again.');
  assert.equal(serverText("5-9 ölçü aralığı tab'da yok"), 'Bars 5-9 are not in the tab');
  assert.equal(serverText('bilinmeyen {0} [hata'), 'bilinmeyen {0} [hata');
  assert.equal(load('tr').serverText('Kayıt bulunamadı.'), 'Kayıt bulunamadı.');
});

// İngilizce cümlede unutulan değer kalmasın.
test('araya giren değerler iki dilde aynı', () => {
  const slots = text => [...new Set(text.match(/\{\d+\}/g))].sort().join();
  for (const [key, value] of [...Object.entries(EN), ...Object.entries(SERVER_EN)])
    if (typeof value === 'string') assert.equal(slots(value), slots(key), key);
});

// Sunucuya giden ya da kayıttan gelen değerler; ekranda gösterilmez.
const DATA = new Set(['iki-dört', 'çift', 'geçti']);
for (const file of readdirSync(web).filter(name => name.endsWith('.js') && !/^(en|dil|texts|texts\.en)\.js$/.test(name))) {
  test(`${file} çevrildi`, () => {
    const { found, bare } = strings(read(file));
    const missing = found.filter(s => turkish.test(s) && !DATA.has(s) && !Object.hasOwn(EN, s));
    assert.deepEqual([...new Set(missing)], []);
    assert.deepEqual(bare, [], 't ile yazılmamış şablon');
  });
}

test('index.html ve teori.html çevrildi', () => {
  for (const page of ['index.html', 'teori.html']) {
    const html = read(page).replace(/<(script|style)[^]*?<\/\1>|<!--[^]*?-->/g, '');
    const found = [...html.matchAll(/>([^<]+)</g), ...html.matchAll(/(?:placeholder|title|aria-label)="([^"]+)"/g)]
      .map(m => m[1].trim().replace(/\s+/g, ' '));
    assert.deepEqual(found.filter(s => turkish.test(s) && s !== 'Türkçe' && !Object.hasOwn(EN, s)), [], page);
  }
});

// Teori dersleri iki dilde de sorunsuz çizilir; bölüm, örnek ve ses sayıları aynıdır.
test('teori dersleri iki dilde aynı yapıda', () => {
  const lessons = language => {
    const files = ['en.js', 'dil.js', 'theory.js', 'sound.js', 'visuals.js', 'texts.js', 'texts.en.js'].map(read);
    const helpers = read('lessons.js').split('const RHYTHMS')[0]; // sayfa çizimi tarayıcı ister, yalnızca yardımcılar
    const page = { addEventListener() {} };
    return JSON.parse(vm.runInNewContext(`${files.join('\n')}\n${helpers}
JSON.stringify(Object.fromEntries(Object.entries(TEXTS).map(([id, l]) => [id, {
  goals: l.goals, before: l.before(), after: l.after(), practice: l.practice(), summary: l.summary() }])))`,
    { localStorage: { getItem: key => (key === 'dil' ? language : null) }, document: { ...page, createTreeWalker: () => ({ nextNode: () => null }), querySelectorAll: () => [], documentElement: {} }, addEventListener() {}, NodeFilter: {} }));
  };
  const [tr, en] = [lessons('tr'), lessons('en')];
  assert.deepEqual(Object.keys(en), Object.keys(tr));
  // Şekil, tablo satırı, liste maddesi ve çalınan notalar anlatımın dilinden bağımsızdır.
  const shape = html => ({
    sounds: html.match(/data-play="[^"]*"/g), tabs: html.match(/<pre[^>]*>[^]*?<\/pre>/g),
    ...Object.fromEntries(['<svg', '<tr', '<td', '<li', '<p', '<details', 'class="example"'].map(tag => [tag, html.split(tag).length])),
  });
  for (const id of Object.keys(tr)) {
    for (const part of ['goals', 'practice', 'summary']) assert.equal(en[id][part].length, tr[id][part].length, `${id} ${part}`);
    for (const part of ['before', 'after']) {
      assert.equal(en[id][part].length, tr[id][part].length, `${id} ${part}`);
      en[id][part].forEach((s, i) => assert.deepEqual(shape(s.html), shape(tr[id][part][i].html), `${id}: ${s.title}`));
    }
    assert.doesNotMatch(JSON.stringify(en[id]), turkish, `${id}: Türkçe kalmış`);
    assert.doesNotMatch(JSON.stringify(en[id]), /undefined|NaN/, id);
  }
});

test('öğe özellikleri çevrilir, sayı da verilebilir', () => {
  const seen = {};
  vm.runInNewContext(`${read('en.js')}\n${read('dil.js').split('// Sayfanın HTML')[0]}\n${read('ui.js').split('async function api')[0]}
    el('input', { placeholder: 80, title: 'Kayıtlar' })`, {
    localStorage: { getItem: () => 'en' },
    document: { createElement: () => ({ setAttribute: (key, value) => { seen[key] = value; }, append() {} }) },
  });
  assert.deepEqual(seen, { placeholder: '80', title: 'Recordings' });
});

// Klasik betikler tek bir kapsamı paylaşır; aynı ad iki dosyada olursa ikinci dosya hiç çalışmaz.
test('aynı sayfadaki dosyalarda ad çakışması yok', () => {
  for (const page of ['index.html', 'teori.html']) {
    const files = [...read(page).matchAll(/<script src="(?:\/web\/)?([\w.-]+\.js)"/g)].map(m => m[1]);
    assert.ok(files.length > 5, page);
    new vm.Script(files.map(read).map(code => code.replace(/^'use strict';/, '')).join('\n;'), { filename: page });
  }
});
