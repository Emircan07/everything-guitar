/* Pedal panosu: yazılım amfisinin bölümleri kablolarla bağlı durur. Bir jaktan ötekine çekilen kablo sırayı değiştirir. */

// Gövde rengi ve üstündeki yazının rengi: önce modele, yoksa bölüme göre.
const PAINT = {
  gate: ['#4a4f58', '#fff'], comp: ['#2f6fb3', '#fff'], wah: ['#2b2d31', '#fff'], eq: ['#d8dbe0', '#16181b'], amp: ['#1f2125', '#f1e6c8'], cab: ['#26282c', '#f1e6c8'],
  overdrive: ['#2f9e5b', '#08130c'], klon: ['#c9a24a', '#1c1607'], blues: ['#2c63b8', '#fff'], distortion: ['#e8772e', '#1d0d03'], rat: ['#1d1e21', '#fff'],
  hm2: ['#3a3634', '#ffb27a'], metal: ['#565b63', '#fff'], fuzz: ['#c23b34', '#fff'], muff: ['#b9bcc2', '#5a0f0c'], boost: ['#ece7db', '#26231c'],
  chorus: ['#6db4dd', '#07161f'], phaser: ['#ee8a2c', '#1d0f02'], tremolo: ['#4d8f7c', '#fff'], flanger: ['#8a93a0', '#0e1115'], vibe: ['#3c3f46', '#fff'], vibrato: ['#7a6bc0', '#fff'],
  analog: ['#1f5b3a', '#fff'], digital: ['#dfe3e8', '#16181b'], tape: ['#7d6a45', '#fff'],
  room: ['#5f7f8f', '#fff'], hall: ['#34506e', '#fff'], plate: ['#a9b0b8', '#14171a'], spring: ['#8d3f3a', '#fff'],
};
const SPACES = ['mod', 'delay', 'reverb'];

// Sıraya bölümü alışılmış yerine ekler.
function placed(order, id) {
  if (order.includes(id)) return order;
  const at = order.findIndex(other => CHAIN.indexOf(other) > CHAIN.indexOf(id));
  return at < 0 ? [...order, id] : order.toSpliced(at, 0, id);
}
// from'un çıkışından to'nun girişine kablo: to, from'un hemen arkasına geçer. 'in' gitar, 'out' çıkıştır.
function wired(order, from, to) {
  if (from === to || from === 'out' || to === 'in' || (from === 'in' && to === 'out')) return order;
  if (to === 'out') return [...order.filter(id => id !== from), from];
  const rest = order.filter(id => id !== to);
  return rest.toSpliced(rest.indexOf(from) + 1, 0, to);
}

// get: şu anki ayar. change: düğme değişti. reorder: sıra değişti, yeni sıra verilir.
function pedalBoard({ spec, get, change, reorder }) {
  let chosen = get().order.includes('amp') ? 'amp' : get().order[0] ?? 'out';
  let cable; // çekilen kablo: { from, x, y } ya da tıklanıp ucu bekleyen { from }
  const wires = el('svg', { class: 'wires', 'aria-hidden': 'true' });
  const row = el('div', { class: 'floor' });
  const shelf = el('div', { class: 'shelf' });
  const panel = el('div', { class: 'panel-unit' });
  const hint = el('p', { class: 'muted hint', role: 'status' });
  const stage = el('div', { class: 'stage-floor' }, wires, row);
  const box = el('div', { class: 'cards pedalboard' }, stage, hint, shelf, panel);

  const label = id => t(id === 'in' ? (get().order.includes('amp') ? 'Gitar' : 'Amfin (USB)') : id === 'out' ? (get().wet ? 'Çıkış: yalnızca efekt' : 'Kulaklık / hoparlör') : spec[id].name);
  const model = id => spec[id]?.models?.[get()[id].model];
  const text = value => { const node = el('span'); node.textContent = value; return node; };

  const connect = (from, to) => {
    cable = undefined;
    const next = wired(get().order, from, to);
    if (next !== get().order) { chosen = to === 'out' ? from : to; reorder(next); } else draw();
  };
  const jack = (id, side) => {
    const node = el('button', { type: 'button', class: `jack ${side}`, 'data-jack': id, 'data-side': side,
      'aria-label': `${label(id)}: ${t(side === 'plug-out' ? 'çıkış jakı' : 'giriş jakı')}` });
    node.addEventListener('pointerdown', event => {
      if (side !== 'plug-out') return;
      node.setPointerCapture(event.pointerId);
      cable = { from: id, start: [event.clientX, event.clientY] };
    });
    node.addEventListener('pointermove', event => {
      if (!cable?.start) return;
      const base = stage.getBoundingClientRect();
      if (Math.hypot(event.clientX - cable.start[0], event.clientY - cable.start[1]) > 6) [cable.x, cable.y] = [event.clientX - base.left, event.clientY - base.top];
      wire();
    });
    const drop = event => {
      if (!cable?.start) return;
      const pulled = cable.x !== undefined;
      const target = event.type === 'pointerup' && document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-unit]');
      cable = pulled ? undefined : cable;
      if (cable) delete cable.start;
      if (pulled && target) connect(id, target.dataset.unit);
      else if (pulled) wire();
    };
    for (const end of ['pointerup', 'pointercancel']) node.addEventListener(end, drop);
    // Sürüklemeden: önce çıkışa, sonra bağlanacak girişe bas (klavyeyle de).
    node.addEventListener('click', () => {
      if (side === 'plug-out') {
        cable = { from: id };
        say(hint, t`${label(id)} çıkışı seçildi. Şimdi bağlanacak pedalın giriş jakına bas.`);
        stage.classList.add('waiting');
      } else if (cable) connect(cable.from, id);
      else say(hint, 'Önce bir çıkış jakına (sağdaki) bas.');
    });
    return node;
  };

  const pedal = (id, plugged) => {
    const end = id === 'in' || id === 'out';
    const unit = end ? undefined : get()[id];
    const [paint, ink] = PAINT[unit?.model] && !['amp', 'cab'].includes(id) ? PAINT[unit.model] : PAINT[id] ?? ['transparent', 'inherit'];
    const knobs = end ? [] : Object.keys(spec[id].knobs);
    const body = el('button', { type: 'button', class: 'case', draggable: plugged && !end ? 'true' : undefined, 'aria-pressed': plugged ? String(chosen === id) : undefined,
      onclick: () => {
        if (!plugged) { chosen = id; reorder(placed(get().order, id)); } else if (id !== 'in') { chosen = id; draw(); }
      } },
    knobs.length ? el('span', { class: 'minis', 'aria-hidden': 'true' }, knobs.map(name => el('i', { 'data-knob': name, style: `rotate:${-135 + unit[name] * 27}deg` }))) : undefined,
    el('b', {}, text(label(id))), model(id) ? el('small', {}, model(id)) : undefined);
    const node = el('div', { class: `pedal ${end ? 'end' : id}${plugged ? '' : ' loose'}${unit && !unit.on && plugged ? ' off' : ''}`, 'data-unit': id, style: `--paint:${paint};--ink:${ink}` },
      plugged && id !== 'in' ? jack(id, 'plug-in') : undefined, body, plugged && id !== 'out' ? jack(id, 'plug-out') : undefined);
    if (plugged && !end && !['amp', 'cab'].includes(id)) {
      node.append(el('button', { type: 'button', class: 'stomp', 'aria-pressed': String(unit.on), 'aria-label': t`${label(id)}: aç / kapat`, onclick: () => { unit.on = !unit.on; change(); draw(); } }));
    }
    body.addEventListener('dragstart', event => { event.dataTransfer.setData('text/plain', id); event.dataTransfer.effectAllowed = 'move'; });
    return node;
  };
  // Pedalı gövdesinden tutup bırakma: bırakılan pedalın hangi yarısıysa o yanına geçer.
  stage.addEventListener('dragover', event => event.preventDefault());
  stage.addEventListener('drop', event => {
    event.preventDefault();
    const id = event.dataTransfer.getData('text/plain');
    const target = event.target.closest('[data-unit]');
    if (!target || !get().order.includes(id) || target.dataset.unit === id) return;
    const { left, width } = target.getBoundingClientRect();
    const chain = ['in', ...get().order.filter(other => other !== id), 'out'];
    const at = chain.indexOf(target.dataset.unit);
    connect(chain[Math.min(chain.length - 2, Math.max(0, event.clientX > left + width / 2 ? at : at - 1))], id);
  });

  // Kabloları jakların ekrandaki yerine göre çizer; satır sonundaki kablo alt satıra dolanır.
  const wire = () => {
    stage.classList.toggle('pulling', cable?.x !== undefined);
    const base = stage.getBoundingClientRect();
    if (!base.width) return;
    const spot = (id, side) => {
      const r = $(`[data-jack="${id}"][data-side="${side}"]`, row).getBoundingClientRect();
      return [r.left + r.width / 2 - base.left, r.top + r.height / 2 - base.top];
    };
    const chain = ['in', ...get().order, 'out'];
    const path = ([ax, ay], [bx, by], floor) => {
      if (bx > ax && Math.abs(by - ay) < 60) return `M${ax} ${ay}C${ax + 14} ${ay + 26} ${bx - 14} ${by + 26} ${bx} ${by}`;
      const mid = floor ?? (ay + by) / 2;
      return `M${ax} ${ay}C${ax + 34} ${ay} ${ax + 34} ${mid} ${ax - 10} ${mid}L${bx + 10} ${mid}C${bx - 34} ${mid} ${bx - 34} ${by} ${bx} ${by}`;
    };
    const paths = chain.slice(1).map((id, i) => {
      const from = chain[i];
      const next = $(`[data-unit="${id}"]`, row).getBoundingClientRect();
      const d = cable?.x !== undefined && cable.from === from ? `M${spot(from, 'plug-out')}L${cable.x} ${cable.y}` : path(spot(from, 'plug-out'), spot(id, 'plug-in'), next.top - base.top - 14);
      return [el('path', { d, class: 'cord' }), el('path', { d, class: 'signal' })];
    });
    wires.replaceChildren(...paths.flat());
  };

  const move = step => {
    const order = [...get().order];
    const at = order.indexOf(chosen);
    [order[at], order[at + step]] = [order[at + step], order[at]];
    reorder(order);
  };
  const detail = () => {
    const rig = get();
    if (chosen === 'out') {
      return el('section', { class: 'unit' }, el('header', {}, el('h3', {}, 'Çıkış seviyesi')),
        el('div', { class: 'dials' }, dial('Seviye', rig.out, value => { rig.out = value; change(); })));
    }
    const { fixed, models, knobs } = spec[chosen];
    const unit = rig[chosen];
    const at = rig.order.indexOf(chosen);
    const pick = models && picker(Object.entries(models), () => { unit.model = pick.value; change(); draw(); });
    if (pick) { pick.value = unit.model; pick.setAttribute('aria-label', `${label(chosen)}: ${t('Model')}`); }
    const useless = rig.wet && (!SPACES.includes(chosen) || (chosen === 'mod' && !['chorus', 'flanger'].includes(unit.model)));
    return el('section', { class: `unit ${chosen}${unit.on ? '' : ' off'}` },
      el('header', {}, fixed ? el('h3', {}, label(chosen)) : el('button', { type: 'button', class: 'foot', 'aria-pressed': String(unit.on), onclick: () => { unit.on = !unit.on; change(); draw(); } }, spec[chosen].name), pick),
      useless ? el('p', {}, SPACES.includes(chosen) ? 'Bu model asıl sesi değiştirir; ses amfinden geldiği için burada duyulmaz. Chorus ya da flanger seç.'
        : 'Asıl ses amfinden geldiği için bu pedal yalnızca efektlere giden sesi değiştirir.') : undefined,
      el('div', { class: 'dials' }, Object.entries(knobs).map(([key, [name]]) => dial(name, unit[key], value => {
        unit[key] = value;
        $(`[data-unit="${chosen}"] [data-knob="${key}"]`, row)?.style.setProperty('rotate', `${-135 + value * 27}deg`);
        change();
      }))),
      el('div', { class: 'actions' },
        el('button', { type: 'button', disabled: at === 0 && '', onclick: () => move(-1) }, '← Öne al'),
        el('button', { type: 'button', disabled: at === rig.order.length - 1 && '', onclick: () => move(1) }, 'Arkaya al →'),
        ['amp', 'cab'].includes(chosen) ? undefined : el('button', { type: 'button', onclick: () => { const id = chosen; chosen = 'out'; unit.on = false; reorder(get().order.filter(other => other !== id)); } }, 'Sök')));
  };

  const draw = () => {
    const { order } = get();
    if (chosen !== 'out' && !order.includes(chosen)) chosen = order.includes('amp') ? 'amp' : order[0] ?? 'out';
    // Yeniden çizimde klavye odağı kaybolmasın.
    const active = box.contains(document.activeElement) && document.activeElement;
    const key = active && [active.closest('[data-unit]')?.dataset.unit, active.classList[0], active.textContent];
    row.replaceChildren(...['in', ...order, 'out'].map(id => pedal(id, true)));
    const loose = CHAIN.filter(id => !order.includes(id) && !['amp', 'cab'].includes(id));
    shelf.replaceChildren(...(loose.length ? [el('span', { class: 'muted' }, 'Takılı olmayanlar, eklemek için bas:'), ...loose.map(id => pedal(id, false))] : []));
    panel.replaceChildren(detail());
    stage.classList.remove('waiting');
    if (!cable) say(hint, 'Pedala bas, düğmeleri aşağıda açılsın. Sırayı değiştirmek için sağdaki jaktan başka bir pedala kablo çek ya da pedalı sürükle.');
    wire();
    if (key) {
      const again = key[0] ? $(`[data-unit="${key[0]}"] .${key[1]}`, box) : [...panel.querySelectorAll('button')].find(b => b.textContent === key[2]) ?? $('.foot', panel);
      again?.focus({ preventScroll: true });
    }
  };
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && cable) { cable = undefined; draw(); } });
  new ResizeObserver(wire).observe(stage);
  draw();
  return { box, draw };
}
