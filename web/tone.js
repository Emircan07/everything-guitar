/* Kendi amfine ayar: şarkının bölümlerine göre düğmeler, duyduğuna göre düzeltme. */

// Yazarken çıkan öneriler; listede olmayan ekipman da yazılabilir.
const GEAR_NAMES = {
  guitar: ['Fender Stratocaster SSS', 'Fender Stratocaster HSS', 'Fender Telecaster', 'Fender Jazzmaster', 'Fender Jaguar', 'Fender Mustang',
    'Squier Stratocaster SSS', 'Squier Stratocaster HSS', 'Squier Telecaster', 'Squier Jazzmaster', 'Gibson Les Paul Standard', 'Gibson Les Paul Junior', 'Gibson SG',
    'Gibson ES-335', 'Gibson Explorer', 'Gibson Flying V', 'Epiphone Les Paul Standard', 'Epiphone SG', 'Epiphone Casino', 'Ibanez RG HSH', 'Ibanez RG HH',
    'Ibanez GRG HSH', 'Ibanez S HSH', 'Ibanez AZ HSS', 'PRS SE Custom 24', 'PRS SE Standard 24', 'ESP LTD EC-1000 (EMG)', 'ESP LTD EC-256', 'ESP LTD M-1000',
    'Jackson Dinky HH', 'Jackson Soloist HSS', 'Jackson King V', 'Schecter Omen-6', 'Schecter C-1 Hellraiser (EMG)', 'Charvel Pro-Mod HSS', 'Yamaha Pacifica 112V HSS',
    'Yamaha Revstar', 'Cort X100', 'Cort G200 SSS', 'Cort KX300', 'Gretsch Streamliner', 'Rickenbacker 330', 'Harley Benton ST-20 SSS', 'Harley Benton SC-450'],
  amp: ['Blackstar ID:Core 10 V4', 'Blackstar ID:Core 20 V4', 'Blackstar ID:Core 40 V4', 'Blackstar HT-5R', 'Blackstar HT Club 40', 'Blackstar Fly 3',
    'Boss Katana 50 MkII', 'Boss Katana 50 Gen 3', 'Boss Katana 100 MkII', 'Boss Katana Mini', 'Boss Katana Air', 'Fender Mustang LT25', 'Fender Mustang GTX50',
    'Fender Mustang Micro', 'Fender Frontman 10G', 'Fender Frontman 20G', 'Fender Champion 20', 'Fender Champion 40', 'Fender Blues Junior IV', "Fender '65 Twin Reverb",
    "Fender '65 Deluxe Reverb", 'Fender Hot Rod Deluxe IV', 'Marshall MG10G', 'Marshall MG15GFX', 'Marshall MG30GFX', 'Marshall DSL1CR', 'Marshall DSL20CR',
    'Marshall DSL40CR', 'Marshall Origin 20C', 'Marshall JCM800 2203', 'Marshall Code 25', 'Orange Crush 12', 'Orange Crush 20', 'Orange Crush 20RT', 'Orange Crush 35RT',
    'Orange Rocker 15', 'Vox AC15C1', 'Vox AC30C2', 'Vox Pathfinder 10', 'Vox VT20X', 'Vox Cambridge50', 'Peavey 6505+ 112', 'Peavey Backstage', 'EVH 5150 III 15W',
    'Mesa/Boogie Dual Rectifier', 'Mesa/Boogie Mark Five', 'Laney Ironheart IRT15H', 'Laney LX15', 'Line 6 Spider V 20 MkII', 'Line 6 Catalyst 60', 'Line 6 Helix',
    'Line 6 HX Stomp', 'Line 6 POD Go', 'Yamaha THR10II', 'Positive Grid Spark 40', 'Positive Grid Spark Mini', 'Roland JC-22', 'Roland JC-40', 'Roland Micro Cube GX',
    'Boss GT-1000', 'Boss GX-100', 'Boss ME-90', 'Zoom G1X Four', 'NUX Mighty Plug Pro', 'Mooer GE150', 'Kemper Profiler', 'Neural DSP Quad Cortex'],
};

const toneDialog = $('#tone-dialog');
$('[data-close]', toneDialog).addEventListener('click', () => toneDialog.close());
let shownSection = 0; // düzeltmeden sonra aynı bölüm açık kalsın

function showTone(record) {
  if (!record) return;
  const { request, tone } = record;
  const status = $('#song-tone > .status');
  const knobs = controls => el('ul', { class: 'knobs' }, controls.map(knob));
  const named = (name, text) => el('span', {}, el('b', {}, name + ': '), text);
  const { original, refined } = tone;

  const again = () => {
    for (const name of ['song', 'artist', 'part', 'guitar', 'amp', 'pedals']) tones.form[name].value = request[name];
    toneDialog.showModal();
    tones.form.amp.select();
  };
  const remove = async () => {
    if (!confirm(t('Bu ayar silinsin mi? Geri alınamaz.'))) return;
    try {
      await api(`tones/${record.id}`, { method: 'DELETE' });
      await tones.refresh();
    } catch (error) { say(status, error.message, true); }
  };

  const sectionView = (section, index) => {
    const fix = async heard => {
      view.inert = true;
      await wait(status, 'Yapay zekâ ayarı duyduğuna göre düzeltiyor', async () => {
        await sendJson(`tones/${record.id}/refine`, 'POST', { section: index, heard });
        shownSection = index;
        await tones.refresh();
      });
      view.inert = false;
      status.scrollIntoView({ block: 'center' });
    };
    const heard = el('input', { name: 'heard', required: '', maxlength: 300, placeholder: 'Örnek: çok bulanık, solo arkada kalıyor' });
    const form = el('form', { class: 'actions hear' }, field('Çaldın, nasıl duyuldu?', heard), el('button', {}, 'Ayarı düzelt'));
    form.addEventListener('submit', event => { event.preventDefault(); if (heard.value.trim()) fix(heard.value.trim()); });
    const at = place => section.effects.filter(e => e.place === place).map(e => e.name);
    const chain = [request.guitar, ...at('pedal'), request.amp, ...at('amfi')];
    const view = el('div', { class: 'cards' },
      section.character ? el('p', {}, section.character) : undefined,
      refined?.section === index ? el('div', { class: 'fixed' },
        el('p', {}, el('b', {}, t`Duyduğun: ${refined.heard}`)), el('p', {}, refined.why),
        refined.changes.length ? el('ul', {}, refined.changes.map(c => el('li', {}, `${c.name}: ${decimal(c.from)} → ${decimal(c.to)}`))) : undefined) : undefined,
      el('ol', { class: 'chain', 'aria-label': 'Sinyal sırası' }, chain.map(name => el('li', {}, name))),
      el('section', { class: 'panel' }, el('h2', {}, request.amp), el('p', {}, section.channel), knobs(section.amp_controls),
        section.switches.length ? el('ul', { class: 'switches' }, section.switches.map(s => el('li', {}, named(s.name, s.setting)))) : undefined),
      el('section', { class: 'panel' }, el('h2', {}, request.guitar), el('p', {}, section.pickup), knobs(section.guitar_controls)),
      el('div', { class: 'columns' }, ...[
        bullets('Efektler', section.effects.map(e => named(e.name, e.setting))), bullets('Nasıl çal', section.playing)].filter(Boolean)),
      el('div', { class: 'actions' }, el('button', { type: 'button', onclick: () => {
        $('#tone-tabs [role=tab]').click();
        buildTone([`${request.artist}, ${request.song}`, section.name || request.part, section.character.replace(/\.$/, ''), original.documented && `${original.guitar}, ${original.amp}`]
          .filter(Boolean).join('. ').slice(0, 400));
      } }, 'Bu tonu yazılım amfisinde dinle')),
      form,
      tone.adjustments.length ? el('section', {}, el('h3', {}, 'Beğenmezsen'), el('ul', { class: 'fixes' }, tone.adjustments.map(a =>
        el('li', {}, named(a.problem, a.fix), el('button', { type: 'button', 'aria-label': `${t('Uygula')}: ${a.problem}`, onclick: () => fix(`${a.problem}: ${a.fix}`.slice(0, 300)) }, 'Uygula'))))) : undefined,
      el('details', { class: 'more' }, el('summary', {}, 'Neden bu değerler'),
        bullets('Düğmeler', section.amp_controls.filter(c => c.note).map(c => named(c.name, c.note))),
        bullets('Düğmeler ne yapar', tone.panel.controls.filter(c => c.does).map(c => named(c.name, c.does)))));
    return view;
  };

  const panelForm = () => {
    const extra = el('input', { maxlength: 60, placeholder: 'Örnek: Contour' });
    const form = el('form', { class: 'fixed' },
      el('p', {}, el('b', {}, 'Amfine bak: bu düğmeler var mı?')),
      el('p', {}, 'Olmayanın işaretini kaldır. Onaylarsan sonraki ayarlar daha doğru ve hızlı hazırlanır.'),
      el('div', { class: 'actions' }, tone.panel.controls.map(c => el('label', { class: 'check' }, el('input', { type: 'checkbox', name: 'knob', value: c.name, checked: '' }), c.name))),
      el('div', { class: 'actions hear' }, field('Eksik düğme (isteğe bağlı)', extra), el('button', {}, 'Düğmeler doğru')));
    form.addEventListener('submit', async event => {
      event.preventDefault();
      const controls = [...new FormData(form).getAll('knob'), extra.value.trim()].filter(Boolean);
      if (!controls.length) { extra.focus(); return; }
      try {
        await sendJson(`tones/${record.id}/panel`, 'PUT', { controls });
        await tones.refresh();
      } catch (error) { say(status, error.message, true); }
    });
    return form;
  };

  const views = tone.sections.map((s, i) => [s.name || t`Bölüm ${i + 1}`, sectionView(s, i)]);
  const body = views.length > 1 ? tabs('Şarkının bölümleri', views) : views[0][1];
  $('#tone').replaceChildren(
    el('p', { class: 'lead' }, tone.summary),
    el('div', { class: 'actions' },
      el('button', { type: 'button', onclick: again }, 'Bu şarkıyı başka ekipmanla hazırla'),
      el('button', { type: 'button', onclick: remove }, 'Sil')),
    tone.panel.verified ? '' : panelForm(),
    body,
    ...[bullets('Sende eksik olan', tone.missing.map(m => named(m.need, m.instead)))].filter(Boolean),
    el('details', { class: 'more' }, el('summary', {}, t`Özgün kayıttaki ekipman ve kaynaklar (güven: ${tone.confidence})`),
      original.documented ? el('ul', {}, [['Gitar', original.guitar], ['Amfi', original.amp], ['Efektler', original.effects]]
        .filter(([, text]) => text).map(([name, text]) => el('li', {}, named(t(name), text)))) : el('p', {}, 'Kayıttaki ekipman bir kaynakla doğrulanamadı.'),
      original.note ? el('p', {}, original.note) : undefined,
      original.controls.length ? el('p', {}, named(t('Kaynakta yazan değerler'), original.controls.map(c => `${c.name} ${decimal(c.value)}`).join(', '))) : undefined,
      bullets('Varsayımlar', tone.assumptions), bullets('Kaynaklar', tone.sources.map(sourceLink))));
  if (views.length > 1 && shownSection) body.querySelectorAll('[role=tab]')[shownSection]?.click();
  shownSection = 0;
}

const GEAR = ['guitar', 'amp', 'pedals'];
const tones = maker({
  page: $('#song-tone'), path: 'tones', show: showTone,
  name: ({ request: r, tone }) => `${r.artist}, ${r.song}${r.part ? ` (${r.part})` : ''}, ${r.amp}${tone.refined ? ` · ${t('düzeltilmiş')}` : ''}`,
  waiting: 'Yapay zekâ amfini ve şarkıyı araştırıyor, 1-2 dakika. Aynı şarkı ve amfi sonra çok daha hızlı',
  empty: 'Şarkıyı, gitarını ve amfini yaz. Amfindeki düğmelere göre başlangıç ayarı hazırlanır.',
  open: () => { tones.form.reset(); recallGear(); suggestNames(); toneDialog.showModal(); }, close: () => toneDialog.close(),
  before: request => GEAR.forEach(name => localStorage.setItem('gear.' + name, request[name])),
});
const recallGear = () => GEAR.forEach(name => { tones.form[name].value = localStorage.getItem('gear.' + name) ?? ''; });

// Önce kendi yazdıkların, sonra bilinen modeller. Şarkılar programından ve eski ayarlarından gelir.
async function suggestNames() {
  const [made, planned] = await Promise.all(['tones', 'plans'].map(path => api(path).catch(() => [])));
  const mine = made.map(r => r.request);
  const songs = [...mine.map(r => [r.song, r.artist]), ...planned.flatMap(p => [
    ...(p.plan.target?.title ? [[p.plan.target.title, p.plan.target.artist]] : []), ...p.plan.songs.map(s => [s.title, s.artist])])];
  const fill = (name, values) => $(`#names-${name}`).replaceChildren(...[...new Set(values.filter(Boolean))].map(value => {
    const option = el('option');
    option.value = value;
    return option;
  }));
  fill('song', songs.map(([song]) => song));
  fill('artist', songs.map(([, artist]) => artist));
  for (const name of ['guitar', 'amp']) fill(name, [...mine.map(r => r[name]), ...GEAR_NAMES[name]]);
  fill('pedals', mine.map(r => r.pedals));
  tones.form.song.onchange = () => {
    const found = songs.find(([song]) => song === tones.form.song.value);
    if (found && !tones.form.artist.value) tones.form.artist.value = found[1];
  };
}

tones.refresh().catch(error => say($('#song-tone > .status'), error.message, true));
