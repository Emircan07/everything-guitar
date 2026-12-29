// Teori alıştırma sayfaları: günlük tekrar ve sap oyunu. lessons.js'ten önce yüklenir; oradaki yardımcıları sayfa açılınca kullanır.

/* Günlük tekrar: bilinen ders gittikçe seyrek, takılınan ertesi gün sorulur. */

const GAPS = [1, 3, 7, 14, 30, 60]; // gün
const SESSION = 5; // bir tekrarda en çok ders, her dersten iki soru
const today = () => { const now = new Date(); return Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5); };

function reschedule(entry, right, day) {
  const box = right ? Math.min((entry?.box ?? -1) + 1, GAPS.length - 1) : 0;
  return { box, due: day + GAPS[box] };
}

// Tamamlanmış (5 doğru) derslerden günü gelenler, en çok bekleyen önce.
const dueLessons = (ids, { done, review }, day) => ids
  .filter(id => (done[id] || 0) >= 5 && (review[id]?.due ?? 0) <= day)
  .sort((a, b) => (review[a]?.due ?? 0) - (review[b]?.due ?? 0));

/* Sap oyunu: her yerin 0-5 arası bir düzeyi var; düşük olan daha sık sorulur. */

const SLOW = 6; // saniye; bundan geç bulunan nota "düşünerek buldun" sayılır
const nextLevel = (level = 0, right, seconds) => (right ? Math.max(level, Math.min(level + 1, seconds > SLOW ? 3 : 5)) : Math.max(0, level - 2));
const levelClass = level => (level === undefined ? 'mx' : level < 2 ? 'm0' : level < 4 ? 'm1' : 'm2');

function pickWeak(pool, levels, random = Math.random) {
  const weights = pool.map(key => 6 - (levels[key] ?? 2));
  let left = random() * weights.reduce((a, b) => a + b);
  return pool[Math.max(0, weights.findIndex(w => (left -= w) < 0))];
}

const DEGREES = ['1', '♭2', '2', '♭3', '3', '4', '♭5', '5', '♭6', '6', '♭7', '7', '8'];

function mountReview(main) {
  const box = document.createElement('div');
  main.append(box);
  const title = id => t(LESSONS.find(l => l.id === id).title);
  const lessonLink = id => `<a href="#${id}">${title(id)}</a>`;

  const start = ids => {
    const due = new Set(dueLessons(ids, store, today()));
    const queue = shuffle([...ids, ...ids]).map(id => ({ id, item: LESSONS.find(l => l.id === id).quiz() }));
    const missed = new Set();
    let asked = 0, right = 0, current;
    box.innerHTML = '';
    mountQuiz(box, {
      next: () => { current = queue[asked++]; return current?.item; },
      score: () => `${t`Soru ${asked}/${queue.length}`} · ${title(current.id)}`,
      settled: good => {
        if (good) { right += !current.again; return; }
        missed.add(current.id);
        if (!current.again) queue.push({ ...current, again: true }); // yanlış soru sonda bir kez daha gelir
      },
      finish: () => {
        // Günü gelmeden yapılan doğru tekrar aralığı uzatmaz.
        for (const id of ids) if (due.has(id) || missed.has(id)) store.review[id] = reschedule(store.review[id], !missed.has(id), today());
        save();
        renderNav('tekrar');
        box.innerHTML = `<section><h2 tabindex="-1">${t`${right}/${ids.length * 2} soruyu ilk seferde bildin`}</h2>
          <p>${missed.size ? `${t('Yarın yeniden sorulacak:')} ${[...missed].map(lessonLink).join(', ')}` : t('Hiç takılmadın. Bu dersler daha geç sorulacak.')}</p></section>`;
        overview();
        box.querySelector('h2').focus();
      },
    });
  };

  const overview = () => {
    const learned = LESSONS.map(l => l.id).filter(id => (store.done[id] || 0) >= GOAL);
    const due = dueLessons(learned, store, today());
    const section = document.createElement('section');
    box.append(section);
    if (!learned.length) {
      const first = LESSONS.find(l => (store.done[l.id] || 0) < GOAL);
      section.innerHTML = `<p>${t('Burada tamamladığın dersler sorulur. Bir dersi tamamlamak için sonundaki sorulardan beşini doğru yap.')}</p><p>${t('Sıradaki dersin:')} ${lessonLink(first.id)}</p>`;
      return;
    }
    const when = id => { const days = (store.review[id]?.due ?? 0) - today(); return days <= 0 ? t('bugün') : days === 1 ? t('yarın') : t`${days} gün sonra`; };
    section.innerHTML = `<p>${due.length ? t`Bugün ${due.length} dersin tekrarı var.` : t('Bugünlük tekrar bitti. İstersen yine de çalışabilirsin.')}</p>
      <p><button class="play">${t(due.length ? 'Tekrara başla' : 'Yine de çalış')}</button></p>
      <div class="scroll"><table><thead><tr><th scope="col">${t('Ders')}</th><th scope="col">${t('Sıradaki tekrar')}</th></tr></thead>
      <tbody>${learned.map(id => `<tr><td>${lessonLink(id)}</td><td>${when(id)}</td></tr>`).join('')}</tbody></table></div>`;
    section.querySelector('.play').onclick = () => start(due.length ? due.slice(0, SESSION) : shuffle(learned).slice(0, SESSION));
  };
  overview();
}

function mountNeck(main) {
  const state = { game: 'find', strings: '45', frets: '0-4', sharps: 'no', gaps: '3 4 5 7 12', ...store.game };
  let target, askedAt, settled, missed, ringing, timer, good = 0, total = 0;
  const intervals = () => state.game.startsWith('gap');
  const finding = () => state.game === 'find' || state.game === 'gapFind';

  controls(main, state, [
    { key: 'game', label: 'Oyun', options: [['find', 'Notayı bul'], ['name', 'Notayı adlandır'], ['gapFind', 'Aralığı bul'], ['gapName', 'Aralığı adlandır']] },
    { key: 'strings', label: 'Teller', options: [['45', '6. ve 5. tel'], ['345', '6, 5 ve 4. tel'], ['012345', 'Bütün teller']] },
    { key: 'frets', label: 'Perdeler', options: [['0-4', 'İlk 5 perde (0-4)'], ['5-12', 'Yukarısı (5-12)'], ['0-12', 'Bütün sap (0-12)']] },
    { key: 'sharps', label: 'Notalar', options: [['no', 'Yalnızca doğal notalar'], ['yes', 'Diyezliler de']] },
    { key: 'gaps', label: 'Aralıklar', options: [['3 4 5 7 12', 'Temel: 3, 4, 5 ve oktav'], ['1 2 3 4 5 6 7 8 9 10 11 12', 'Hepsi']] },
  ], () => { store.game = { ...state }; save(); good = total = 0; ask(); });
  const [, stringsField, fretsField, sharpsField, gapsField] = main.querySelectorAll('.bar label');

  const game = document.createElement('section');
  game.className = 'game';
  game.innerHTML = `<p class="score"></p><p class="q" tabindex="-1"></p><p class="answer" role="status"></p><div data-board></div><div class="options"></div><p><button data-next>${t('Sıradaki')}</button></p>`;
  const map = document.createElement('section');
  main.append(game);
  const part = name => game.querySelector(name);

  const cells = () => {
    const [from, to] = state.frets.split('-').map(Number);
    return [...state.strings].flatMap(s => range(from, to).map(f => `${s}:${f}`))
      .filter(key => state.sharps === 'yes' || SHARP_NAMES[pcAt(key)].length === 1);
  };
  const midiAt = key => { const [s, f] = key.split(':').map(Number); return TUNING[s] + f; };
  const pcAt = key => mod12(midiAt(key));
  const noteAt = key => show(SHARP_NAMES[pcAt(key)]);
  const levels = () => (intervals() ? store.gaps : store.neck);
  const gapText = semis => `${INTERVALS[semis]} (${DEGREES[semis]})`;
  // Aynı ses birkaç telde vardır; hepsi doğru yer olarak gösterilir.
  const places = midi => TUNING.flatMap((open, s) => (midi - open >= 0 && midi - open <= FRETS ? [`${s}:${midi - open}`] : []));
  const board = spots => { part('[data-board]').innerHTML = figure(fretboard(new Map(), { spots: new Map(spots) })); };

  const ask = focus => {
    clearTimeout(timer);
    settled = missed = false;
    askedAt = performance.now();
    const last = target?.key;
    if (intervals()) {
      const pool = state.gaps.split(' ');
      const key = pickWeak(pool.filter(k => k !== last), store.gaps);
      // Kök kalın üç telden biri; üstündeki oktav hep sapın içinde kalır.
      const root = `${pick([3, 4, 5])}:${pick(range(1, 9))}`;
      target = { key, root, midi: midiAt(root) + Number(key) };
      part('.q').textContent = finding() ? t`${noteAt(root)} kökünden yukarı: ${gapText(Number(key))}` : t('Kökten işaretli notaya hangi aralık var?');
      const spots = [[root, { cls: 'd1', text: finding() ? noteAt(root) : '1' }]];
      if (!finding()) {
        const near = places(target.midi).sort((a, b) => Math.abs(a.split(':')[1] - root.split(':')[1]) - Math.abs(b.split(':')[1] - root.split(':')[1]))[0];
        spots.push([near, { cls: 'dx', text: '?' }]);
      }
      board(spots);
    } else {
      const key = pickWeak(cells().filter(k => k !== last), store.neck);
      target = { key, midi: midiAt(key) };
      part('.q').textContent = finding() ? t`${Number(key[0]) + 1}. telde ${noteAt(key)}` : t('İşaretli nota hangisi?');
      board(finding() ? [] : [[key, { cls: 'dx', text: '?' }]]);
    }
    const names = intervals() ? state.gaps.split(' ').map(k => [k, gapText(Number(k))])
      : SHARP_NAMES.flatMap((name, pc) => (state.sharps === 'yes' || name.length === 1 ? [[pc, show(name)]] : []));
    part('.options').innerHTML = finding() ? '' : names.map(([value, text]) => `<button data-value="${value}">${text}</button>`).join('');
    part('.answer').textContent = '';
    part('[data-next]').hidden = true;
    [stringsField, fretsField, sharpsField].forEach(f => { f.hidden = intervals(); });
    gapsField.hidden = !intervals();
    bar.hidden = !finding();
    if (!finding()) stopListening();
    showScore();
    drawMap();
    if (focus) part('.q').focus({ preventScroll: true });
  };
  const showScore = () => { part('.score').textContent = total ? t`${good}/${total} doğru` : ''; };

  const record = right => {
    if (missed) return; // ilk yanlıştan sonra bulunan sayılmaz
    total += 1;
    good += right;
    missed = !right;
    levels()[target.key] = nextLevel(levels()[target.key], right, (performance.now() - askedAt) / 1000);
    save();
    showScore();
    drawMap();
  };
  const reply = (right, text) => {
    part('.answer').className = `answer ${right ? 'good' : 'bad'}`;
    part('.answer').textContent = `${right ? '✓' : '✗'} ${text}`;
  };
  const solution = () => {
    const spots = (intervals() ? places(target.midi) : [target.key]).map(key => [key, { cls: 'd3', text: intervals() ? DEGREES[target.key] : noteAt(target.key) }]);
    board(intervals() ? [...spots, [target.root, { cls: 'd1', text: noteAt(target.root) }]] : spots);
  };
  const settle = right => {
    record(right);
    settled = true;
    solution();
    reply(right, t(right ? 'Doğru.' : intervals() ? t`Doğrusu ${gapText(Number(target.key))}, işaretli yerde.` : t`Doğrusu ${noteAt(target.key)}, işaretli yerde.`));
    part('[data-next]').hidden = false;
    if (right) timer = setTimeout(() => { if (game.isConnected) ask(); }, 1100);
    else part('[data-next]').focus({ preventScroll: true });
  };
  // Boş tel ile 12. perde aynı notadır; ikisi de sayılır.
  const matches = (s, f) => (intervals() ? TUNING[s] + f === target.midi : s === Number(target.key[0]) && mod12(TUNING[s] + f) === pcAt(target.key));

  part('[data-board]').addEventListener('click', event => {
    const spot = event.target.closest('[data-f]');
    if (spot && finding() && !settled) settle(matches(Number(spot.dataset.s), Number(spot.dataset.f)));
  });
  part('.options').addEventListener('click', event => {
    const button = event.target.closest('[data-value]');
    if (button && !settled) settle(Number(button.dataset.value) === (intervals() ? Number(target.key) : pcAt(target.key)));
  });
  part('[data-next]').onclick = () => ask(true);

  // Gitarla yanıt: doğru nota gelene kadar bekler, ilk yanlış kaydedilir.
  const bar = listenBar(midi => {
    if (midi === null) { ringing = undefined; return; }
    const near = Math.round(midi);
    if (near === ringing || settled || !finding()) return;
    ringing = near;
    const right = intervals() ? near === target.midi : matches(Number(target.key[0]), near - TUNING[target.key[0]]) && near >= TUNING[target.key[0]];
    if (right) settle(true);
    else {
      record(false);
      reply(false, t`${show(SHARP_NAMES[mod12(near)])} duydum, yeniden dene.`);
    }
  });
  game.before(bar);

  const drawMap = () => {
    const count = Object.values(levels()).filter(level => level >= 4).length;
    const key = `<ul class="legend">${[['m2', 'Hemen biliyorsun'], ['m1', 'Oturuyor'], ['m0', 'Takılıyorsun'], ['mx', 'Henüz sorulmadı']].map(([cls, text]) => `<li><i class="${cls}"></i>${t(text)}</li>`).join('')}</ul>`;
    if (intervals()) {
      map.innerHTML = `<h2>${t('Aralık haritan')}</h2><p>${t`${count}/12 aralığı hemen biliyorsun.`}</p><div class="chips">${range(1, 12).map(semis =>
        `<div class="${levelClass(store.gaps[semis])}"><strong>${DEGREES[semis]}</strong><small>${INTERVALS[semis]}</small></div>`).join('')}</div>${figure(key)}`;
      return;
    }
    // Sorulan notanın adı haritadan okunmasın: yalnızca renk ve düzey görünür.
    const spots = TUNING.flatMap((_, s) => range(0, 12).map(f => `${s}:${f}`)).map(k => [k, { cls: levelClass(store.neck[k]), text: store.neck[k] === undefined ? '·' : String(store.neck[k]) }]);
    map.innerHTML = `<h2>${t('Sap haritan')}</h2><p>${t`${count}/78 yeri hemen biliyorsun. Sayılar 0-5 arası düzeydir; zayıf yerler daha sık sorulur.`}</p>${figure(fretboard(new Map(), { spots: new Map(spots) }) + key)}`;
  };
  main.append(map);
  addEventListener('hashchange', () => clearTimeout(timer), { once: true });
  ask();
}

const PRACTICE = {
  tekrar: { title: 'Günlük tekrar', lead: 'Tamamladığın dersler unutmaya başlayacağın günlerde yeniden sorulur. Bildiğin seyrekleşir, takıldığın ertesi gün geri gelir.', mount: mountReview },
  sap: { title: 'Sap oyunu', lead: 'Notaları ve aralıkları sapta düşünmeden bul. Ekrana basabilir ya da gitarınla çalarak yanıtlayabilirsin.', mount: mountNeck },
};
