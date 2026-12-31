/* Gitar sapı: üstte 1. tel (ince Mi), solda baş eşik; tab ile aynı düzen. app.js'teki el() ve NOTES'u kullanır. */

const NUT = 44;
const GAP = 26;

// show(notes): {string, fret, midi, kind}; kind: now, next, correct, unsure, missing, target, heard
function createNeck(strings, frets, width = 800) {
  // Perdeler gerçek sapta olduğu gibi gövdeye doğru sıklaşır.
  const scale = (width - NUT - 8) / (1 - 2 ** (-frets / 12));
  const wire = fret => NUT + scale * (1 - 2 ** (-fret / 12));
  const middle = fret => (fret ? (wire(fret - 1) + wire(fret)) / 2 : NUT / 2 - 2);
  const y = string => GAP * (string - 0.5) + 4;
  const height = GAP * strings + 8;
  const board = el('svg', { class: 'neck', viewBox: `0 0 ${width} ${height + 20}`, 'aria-hidden': 'true' },
    el('rect', { class: 'wood', x: NUT, y: 4, width: width - NUT - 8, height: height - 8 }));
  for (let fret = 1; fret <= frets; fret++) {
    const inlay = fret % 12 === 0 ? [height / 3, height * 2 / 3] : [3, 5, 7, 9].includes(fret % 12) ? [height / 2] : [];
    board.append(
      el('line', { class: 'wire', x1: wire(fret), x2: wire(fret), y1: 4, y2: height - 4 }),
      ...inlay.map(cy => el('circle', { class: 'inlay', cx: middle(fret), cy, r: 4 })),
      el('text', { class: 'fret', x: middle(fret), y: height + 14 }, String(fret)));
  }
  board.append(el('rect', { class: 'nut', x: NUT - 5, y: 4, width: 5, height: height - 8 }));
  for (let string = 1; string <= strings; string++) {
    board.append(el('line', { class: 'string', x1: NUT - 5, x2: width - 8, y1: y(string), y2: y(string), 'stroke-width': 0.8 + string * 0.35 }));
  }
  const lines = [...board.querySelectorAll('.string')];
  const layer = el('g');
  board.append(layer);
  const show = notes => {
    const playing = new Set(notes.filter(n => n.kind === 'now').map(n => n.string));
    lines.forEach((line, i) => line.classList.toggle('lit', playing.has(i + 1)));
    layer.replaceChildren(...notes
    .filter(n => n.fret >= 0 && n.fret <= frets && n.string >= 1 && n.string <= strings)
    .map(n => el('g', { class: `dot ${n.kind} s${n.string}`, style: n.fade && `opacity:${n.fade}` },
      el('circle', { cx: middle(n.fret), cy: y(n.string), r: 11 }),
      el('text', { x: middle(n.fret), y: y(n.string) + 4 }, n.label ?? NOTES[((n.midi % 12) + 12) % 12]))));
  };
  return { board, show, middle, height };
}

const DEEP = 1500; // sapın kendi ölçüsündeki boyu; app.css'teki .deep .neck genişliği bundan büyüktür
const REACH = 90; // el bu kadar kaymadan görüntü yerinden oynamaz

// Aynı sap, eğik ve yakından: çalınan nota parlar, görüntü eli izler.
function deepNeck(strings, frets) {
  const { board, show, middle, height } = createNeck(strings, frets, DEEP);
  board.prepend(el('rect', { class: 'side', x: NUT - 5, y: height - 6, width: DEEP - NUT - 3, height: 16 }));
  const box = el('div', { class: 'deep' }, board);
  let hand;
  return { board: box, show: notes => {
    show(notes);
    const pressed = kind => notes.filter(n => n.kind === kind && n.fret > 0).map(n => middle(n.fret));
    const spots = pressed('now').length ? pressed('now') : pressed('next');
    if (!spots.length) return; // boş tel: el olduğu yerde
    const to = spots.reduce((sum, x) => sum + x, 0) / spots.length;
    if (hand !== undefined && Math.abs(to - hand) < REACH) return;
    hand = to;
    board.style.setProperty('--hand', hand / DEEP);
  } };
}
