// Hatanın tab'daki yeri: ölçüler ve bir öncesi/sonrası, kayıttaki nota listesinden çizilir.
const STRING_GAP = 16;
const NOTE_GAP = 28;

function tabStrip(record, { from, to, hot = [], kind = '', text = '' }) {
  const marked = new Set(hot);
  const strings = Math.max(6, ...record.results.map(r => r.expected.string ?? 0));
  const top = 48;
  const bottom = top + (strings - 1) * STRING_GAP;
  const bars = [];
  record.results.map((r, index) => ({ ...r, index })).sort((a, b) => a.expected.start - b.expected.start).forEach(r => {
    const { bar, start } = r.expected;
    if (bar < from - 1 || bar > to + 1 || !r.expected.string) return;
    if (bars.at(-1)?.bar !== bar) {
      // Notasız ölçü de yerinde dursun.
      for (let b = (bars.at(-1)?.bar ?? bar) + 1; b < bar; b++) bars.push({ bar: b, strokes: [] });
      bars.push({ bar, strokes: [] });
    }
    const { strokes } = bars.at(-1);
    if (strokes.at(-1)?.start !== start) strokes.push({ start, notes: [] });
    strokes.at(-1).notes.push(r);
  });

  const drawn = [];
  let x = 1;
  for (const { bar, strokes } of bars) {
    const width = Math.max(56, strokes.length * NOTE_GAP + 16);
    const inside = bar >= from && bar <= to;
    const parts = [];
    if (inside) parts.push(el('rect', { class: 'part', x, y: top - 10, width, height: bottom - top + 20 }));
    for (let s = 0; s < strings; s++) parts.push(el('line', { class: 'string', x1: x, x2: x + width, y1: top + s * STRING_GAP, y2: top + s * STRING_GAP }));
    parts.push(el('line', { class: 'edge', x1: x, x2: x, y1: top, y2: bottom }), el('text', { class: 'number', x: x + 4, y: top - 14 }, bar));
    const section = record.sections?.find(s => s.bar === bar);
    if (section) parts.push(el('text', { class: 'section', x: x + 4, y: 14 }, section.name));
    strokes.forEach(({ notes }, i) => {
      const cx = x + 22 + i * NOTE_GAP;
      if (notes.some(n => n.expected.palm_mute)) parts.push(el('text', { class: 'pm', x: cx, y: bottom + 22 }, 'PM'));
      notes.forEach(n => {
        const y = top + (n.expected.string - 1) * STRING_GAP;
        parts.push(el('g', { class: marked.has(n.index) ? 'fret hot' : 'fret' },
          el('rect', { x: cx - 10, y: y - 8, width: 20, height: 16, rx: 3 }), el('text', { x: cx, y: y + 4.5 }, n.expected.fret)));
      });
    });
    drawn.push(el('g', { class: inside ? 'bar-in' : 'bar-out' }, ...parts));
    x += width;
  }
  drawn.push(el('line', { class: 'edge', x1: x, x2: x, y1: top, y2: bottom }));
  const label = t`Tab, ölçü ${from}${to > from ? `-${to}` : ''}. ${text}`;
  return el('div', { class: `tab-strip is-${kind}`, tabindex: 0, role: 'group', 'aria-label': label },
    el('svg', { width: x + 1, height: bottom + 28, viewBox: `0 0 ${x + 1} ${bottom + 28}`, 'aria-hidden': 'true' }, ...drawn));
}
