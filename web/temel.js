/* ---------- Temeller: manyetikler, düğmeler, metronom, teknikler ---------- */

const video = (id, title, channel, second) => ({ url: `https://www.youtube.com/watch?v=${id}${second ? `&t=${second}` : ''}`, title, channel });

/* Manyetikler. Dizide soldaki sapa, sağdaki köprüye en yakındır. */
const GUITARS = [
  { name: '3 tekli', like: 'Stratocaster tipi', pickups: ['tek', 'tek', 'tek'], switch: [[0], [0, 1], [1], [1, 2], [2]] },
  { name: '2 humbucker', like: 'Les Paul tipi', pickups: ['çift', undefined, 'çift'], switch: [[0], [0, 2], [2]] },
  { name: '2 tekli', like: 'Telecaster tipi', pickups: ['tek', undefined, 'tek'], switch: [[0], [0, 2], [2]] },
  { name: '1 humbucker, 2 tekli', like: 'HSS, çok amaçlı', pickups: ['tek', 'tek', 'çift'], switch: [[0], [0, 1], [1], [1, 2], [2]] },
];
const PLACES = ['Sap', 'Orta', 'Köprü'];
const VOICES = {
  0: ['Dolgun, yuvarlak, sıcak', 'Temiz akorlar, blues, yumuşak ve şarkı söyler gibi sololar.'],
  1: ['Dengeli, sade', 'Temiz ritim. Sap ile köprünün arasında kalır.'],
  2: ['Parlak, sert, net', 'Distortion\'lı rifler, palm mute, öne çıkması gereken sololar.'],
  '0,1': ['İnce, camsı, yumuşak', 'Temiz arpejler, funk, blues. İki tekli birlikte çalışır, çoğu gitarda uğultu da azalır.'],
  '1,2': ['Camsı ama daha parlak', 'Temiz funk ritmi, country. Çoğu gitarda uğultu da azalır.'],
  '0,2': ['Açık, çınlayan', 'Temiz akorlar ve hafif kirli ritim. Sapın dolgunluğu ile köprünün parlaklığı birleşir.'],
};
const PICKUP_X = [232, 322, 412];

function guitarBody({ pickups }, on, angle) {
  const strings = Array.from({ length: 6 }, (_, i) => 125 + i * 10);
  const coil = (x, lit) => el('g', { class: lit ? 'coil on' : 'coil' }, el('rect', { x, y: 116, width: 17, height: 68, rx: 7 }),
    ...strings.map(y => el('circle', { cx: x + 8.5, cy: y, r: 2.6 })));
  return el('svg', { viewBox: '0 0 640 310', class: 'body', role: 'img', 'aria-label': t`Gitar gövdesi. Açık manyetik: ${on.map(i => t(PLACES[i])).join(' + ')}` },
    el('path', { class: 'wood', d: 'M176 112C120 92 122 34 176 36c44 2 58 36 104 38 52 2 84-38 158-44 100-8 172 48 172 120s-72 134-172 126c-70-6-104-42-158-40-46 2-66 34-108 34-52 0-54-54 4-82z' }),
    el('rect', { class: 'fretboard', x: 0, y: 116, width: 208, height: 68 }),
    ...[22, 62, 99, 133, 164, 192].map(x => el('line', { class: 'wire', x1: x, x2: x, y1: 116, y2: 184 })),
    ...pickups.flatMap((kind, i) => {
      if (!kind) return [];
      const x = PICKUP_X[i], lit = on.includes(i);
      return [...(kind === 'çift' ? [coil(x - 18, lit), coil(x + 1, lit)] : [coil(x - 8, lit)]),
        el('text', { class: lit ? 'place on' : 'place', x, y: 104 }, PLACES[i])];
    }),
    el('rect', { class: 'bridge', x: 462, y: 112, width: 24, height: 76, rx: 4 }),
    ...strings.map((y, i) => el('line', { class: 'string', x1: 0, x2: 474, y1: y, y2: y, 'stroke-width': 1 + i * .35 })),
    el('text', { class: 'place', x: 60, y: 104 }, 'Klavye'), el('text', { class: 'place', x: 500, y: 104 }, 'Tel köprüsü'),
    el('line', { class: 'slot', x1: 384, y1: 226, x2: 428, y2: 226 }),
    el('line', { class: 'lever', x1: 406, y1: 226, x2: 406 + angle * 20, y2: 206 }),
    el('text', { class: 'place', x: 406, y: 250 }, 'Seçici'),
    ...[[468, 'Ses'], [530, 'Ton']].flatMap(([x, name]) => [el('circle', { class: 'pot', cx: x, cy: 222, r: 15 }), el('text', { class: 'place', x, y: 254 }, name)]));
}

function pickupView() {
  let guitar = GUITARS[0];
  let at = 4;
  const stage = el('div', { class: 'neck-box' });
  const answer = el('div', { class: 'voice', role: 'status' });
  const types = GUITARS.map(g => el('button', { type: 'button', onclick: () => { guitar = g; at = g.switch.length - 1; draw(); } }, el('span', {}, g.name), el('small', {}, g.like)));
  const places = el('div', { class: 'places', role: 'group', 'aria-label': 'Seçicinin yeri' });
  const label = on => on.map(i => t(PLACES[i])).join(' + ');
  const draw = () => {
    const on = guitar.switch[at];
    const [sound, use] = VOICES[on];
    types.forEach((b, i) => b.setAttribute('aria-pressed', String(GUITARS[i] === guitar)));
    // Düğmeler yeniden çizilmezse klavye odağı kaybolmaz.
    if (places.children.length !== guitar.switch.length || places.dataset.of !== guitar.name) {
      places.dataset.of = guitar.name;
      places.replaceChildren(...guitar.switch.map((set, i) => el('button', { type: 'button', onclick: () => { at = i; draw(); } }, label(set))));
    }
    [...places.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === at)));
    stage.replaceChildren(guitarBody(guitar, on, at / (guitar.switch.length - 1) * 2 - 1));
    answer.replaceChildren(el('strong', {}, label(on)), el('p', {}, sound), el('p', { class: 'muted' }, use));
  };
  draw();
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Manyetik, telin titreşimini elektriğe çeviren mıknatıstır. Aynı notayı çalarsın ama seçtiğin manyetiğe göre ses değişir.'),
    el('div', { class: 'types', role: 'group', 'aria-label': 'Gitar tipi' }, types),
    el('div', { class: 'stage' }, stage, places, answer),
    el('section', {}, el('h3', {}, 'Neden yeri önemli?'),
      el('p', {}, 'Tel köprünün yanında az, sapa doğru daha geniş sallanır. Köprü manyetiği bu yüzden ince ve parlak, sap manyetiği dolgun ve yumuşak duyar.'),
      el('p', { class: 'muted' }, 'Seçicinin hangi ucunun köprü olduğu gitardan gitara değişir. Emin değilsen amfi açıkken manyetiklere tornavidayla hafifçe dokun: tık sesi açık olandan gelir.')),
    el('div', { class: 'columns' },
      el('section', {}, el('h3', {}, 'Tekli (single coil)'), el('p', {}, 'Tek bobin, ince kutu. Parlak ve ayrıntılı duyar. Yüksek distortion\'da uğultu yapabilir.')),
      el('section', {}, el('h3', {}, 'Humbucker'), el('p', {}, 'Yan yana iki bobin. Uğultuyu yok eder, sesi daha kalın ve güçlüdür. Rock ve metalde en çok bu kullanılır.'))),
    videoLink(video('y_zrgJIgmA4', 'Neck vs Bridge Pickup: EASY Guide', 'Conor Rocks')));
}

/* Düğmeler */

function toneView() {
  const picture = el('ul', { class: 'knobs' });
  const bars = el('div', { class: 'spectrum', 'aria-hidden': 'true' });
  const said = el('p', { role: 'status' });
  const slider = el('input', { type: 'range', min: 0, max: 10, value: 10, 'aria-label': 'Ton düğmesi' });
  const draw = () => {
    const value = Number(slider.value);
    picture.replaceChildren(knob({ name: 'Ton', value }));
    // Kabaca bir çizim: düğme kısıldıkça yalnızca tizler azalır.
    bars.replaceChildren(...Array.from({ length: 12 }, (_, i) => el('i', { style: `height:${Math.max(6, 100 - Math.max(0, i - 2) * (10 - value) * 1.15)}%` })));
    said.textContent = t(value >= 9 ? 'Bütün tizler geçer. Parlak ve net, distortion\'da cırtlak gelebilir.'
      : value >= 6 ? 'Sivrilik gider, ses hâlâ net. Köprü manyetiği cırtlaksa ilk deneyeceğin yer.'
        : value >= 3 ? 'Yumuşak ve koyu. Caz ve sakin blues için.' : 'Tizlerin çoğu gitti, ses boğuk. Solo için bilerek kullanılır.');
  };
  slider.addEventListener('input', draw);
  draw();
  const row = (name, text) => el('li', {}, el('b', {}, name), el('span', {}, text));
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Ton düğmesi ses eklemez, yalnızca tizleri kısar. 10 tamamen açık demektir.'),
    el('div', { class: 'stage tone-try' }, picture,
      el('div', {}, bars, el('div', { class: 'ends muted', 'aria-hidden': 'true' }, el('span', {}, 'Bas'), el('span', {}, 'Tiz')), slider, said)),
    el('section', {}, el('h3', {}, 'Gitardaki düğmeler'), el('ul', { class: 'terms' },
      row('Ses', 'Yalnızca yüksekliği değil, kirliliği de ayarlar. Distortion açıkken 10\'dan 6-7\'ye kısarsan ses temizlenir; pedala basmadan ritimden soloya geçebilirsin.'),
      row('Ton', 'Tizleri kısar. Bazı gitarlarda her manyetiğin ayrı ton düğmesi vardır, Stratocaster\'larda köprü manyetiğine bağlı olmayabilir.'),
      row('Seçici', 'Hangi manyetiğin çalışacağını seçer.'))),
    el('section', {}, el('h3', {}, 'Amfideki düğmeler'), el('ul', { class: 'terms' },
      row('Gain', 'Sesin ne kadar kirleneceği. Fazlası notaları birbirine karıştırır; hatalarını duymak istiyorsan kıs.'),
      row('Bass', 'Kalınlık. Çok açılırsa ses bulanıklaşır, palm mute gümbürder.'),
      row('Middle', 'Gitarın asıl duyulduğu yer. Kısarsan evde güzel gelir ama grupla çalarken kaybolursun.'),
      row('Treble', 'Parlaklık ve pena sesi. Fazlası kulağı tırmalar.'),
      row('Master / Volume', 'Son ses yüksekliği. Kirliliği değil, ne kadar bağırdığını ayarlar.'),
      row('Reverb', 'Oda yankısı. Az kullan, çoğu hataları saklar.'))),
    el('p', {}, 'Bilmiyorsan hepsini 5\'e getir, sonra tek tek çevirip farkı dinle. Belli bir şarkı için ', el('a', { href: '#ton' }, 'Ton bölümü'), ' amfine göre değer verir.'),
    videoLink(video('vaqWlCP_qIs', 'Stratocaster Knobs Explained: Volume, Tone, and Pickup Selector', 'Conor Rocks')),
    videoLink(video('Prgfsf-6Dn8', 'Electric Guitar Controls Explained – Volume, Tone & Pickups (Les Paul Style)', 'MJS Guitar Lessons')));
}

/* Metronom */

let stopMetronome = () => {};
addEventListener('hashchange', () => stopMetronome());

// Hangi vuruşların duyulacağı: ders videosundaki gibi azaltılarak tempoyu içinde tutman istenir.
const CLICKS = { hepsi: () => true, 'iki-dört': beat => beat % 2 === 1, bir: beat => beat === 0 };

// Birer ölçü; x vuruş. each: vuruş başına adım.
const GROOVES = {
  rock: { name: 'Rock', each: 4, kick: 'x.......x.x.....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' },
  metal: { name: 'Metal', each: 4, kick: 'x.xxx.xxx.xxx.xx', snare: '....x.......x...', hat: 'x...x...x...x...' },
  blues: { name: 'Blues (shuffle)', each: 3, kick: 'x.....x.x...', snare: '...x.....x..', hat: 'x.xx.xx.xx.x' },
  funk: { name: 'Funk', each: 4, kick: 'x.x.......x..x..', snare: '....x..x.x..x...', hat: 'xxxxxxxxxxxxxxxx' },
  balad: { name: 'Yavaş balad', each: 4, kick: 'x.........x.....', snare: '........x.......', hat: 'x.x.x.x.x.x.x.x.' },
};

function metronome() {
  const pick = (name, options) => el('select', { 'aria-label': name }, options.map(([value, text]) => el('option', { value }, text)));
  const bpm = el('input', { type: 'number', min: 30, max: 240, value: 80, 'aria-label': 'Tempo, BPM' });
  const slide = el('input', { type: 'range', min: 30, max: 240, value: 80, 'aria-label': 'Tempo, BPM' });
  const beats = pick('Ölçüdeki vuruş', [[4, '4/4'], [3, '3/4'], [2, '2/4']]);
  const parts = pick('Vuruş başına nota', [[1, '1 (dörtlük)'], [2, '2 (sekizlik)'], [3, '3 (üçleme)'], [4, '4 (on altılık)']]);
  const clicks = pick('Duyulan vuruşlar', [['hepsi', 'Hepsi'], ['iki-dört', 'Yalnızca 2 ve 4'], ['bir', 'Yalnızca 1']]);
  const groove = pick('Çalan ses', [['', 'Metronom tıkı'], ...Object.entries(GROOVES).map(([key, { name }]) => [key, name])]);
  const ramp = pick('Kendiliğinden hızlan', [[0, 'Kapalı'], [2, '2 ölçüde bir 5 BPM'], [4, '4 ölçüde bir 5 BPM'], [8, '8 ölçüde bir 5 BPM']]);
  const top = el('input', { type: 'number', min: 30, max: 240, value: 120, 'aria-label': 'En çok, BPM' });
  const lights = el('div', { class: 'lights', 'aria-hidden': 'true' });
  const button = el('button', { type: 'button', class: 'primary' }, '▶ Başlat');
  let sound, timer, step, next, noise;

  const tempo = () => Math.min(240, Math.max(30, Number(bpm.value) || 80));
  const drawLights = () => lights.replaceChildren(...Array.from({ length: Number(beats.value) }, (_, i) => el('i', {}, i + 1)));
  const click = (when, pitch, volume) => {
    const tone = sound.createOscillator(), gain = sound.createGain();
    tone.frequency.value = pitch;
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(.001, when + .05);
    tone.connect(gain).connect(sound.destination);
    tone.start(when);
    tone.stop(when + .06);
  };
  const drum = {
    kick: when => {
      const tone = sound.createOscillator(), gain = sound.createGain();
      tone.frequency.setValueAtTime(150, when);
      tone.frequency.exponentialRampToValueAtTime(45, when + .12);
      gain.gain.setValueAtTime(.9, when);
      gain.gain.exponentialRampToValueAtTime(.001, when + .25);
      tone.connect(gain).connect(sound.destination);
      tone.start(when);
      tone.stop(when + .26);
    },
    snare: when => { hiss(when, 1500, .45, .16); click(when, 190, .35); },
    hat: when => hiss(when, 8000, .15, .05),
  };
  const hiss = (when, above, volume, length) => {
    if (!noise) {
      noise = sound.createBuffer(1, sound.sampleRate / 4, sound.sampleRate);
      noise.getChannelData(0).forEach((_, i, data) => { data[i] = Math.random() * 2 - 1; });
    }
    const source = new AudioBufferSourceNode(sound, { buffer: noise });
    const gain = sound.createGain();
    gain.gain.setValueAtTime(volume, when);
    gain.gain.exponentialRampToValueAtTime(.001, when + length);
    source.connect(new BiquadFilterNode(sound, { type: 'highpass', frequency: above })).connect(gain).connect(sound.destination);
    source.start(when);
    source.stop(when + length);
  };
  const speedUp = () => {
    const most = Math.min(240, Number(top.value) || 0);
    if (tempo() >= most) return;
    bpm.value = slide.value = Math.min(most, tempo() + 5);
  };
  // Vuruşlar ses kartının saatine önceden yazılır; sayfa takılsa da tempo kaymaz.
  const plan = () => {
    while (next < sound.currentTime + .15) {
      const drums = GROOVES[groove.value];
      const each = drums?.each ?? Number(parts.value);
      const bar = each * Number(beats.value);
      if (step && step % (bar * (Number(ramp.value) || Infinity)) === 0) speedUp();
      if (drums) Object.entries(drum).forEach(([name, hit]) => { if (drums[name][step % bar] === 'x') hit(next); });
      const beat = Math.floor(step / each) % Number(beats.value);
      const main = step % each === 0;
      if (main) {
        if (!drums && CLICKS[clicks.value](beat)) click(next, beat ? 1000 : 1500, .5);
        setTimeout(() => [...lights.children].forEach((light, i) => light.classList.toggle('on', Boolean(timer) && i === beat)), (next - sound.currentTime) * 1000);
      } else if (!drums && clicks.value === 'hepsi') click(next, 700, .15);
      next += 60 / tempo() / each;
      step += 1;
    }
  };
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    sound?.suspend();
    button.textContent = t('▶ Başlat');
    [...lights.children].forEach(light => light.classList.remove('on'));
    stopMetronome = () => {};
  };
  button.addEventListener('click', async () => {
    if (timer) { stop(); return; }
    stopMetronome(); // iki sayfadaki metronom birlikte çalmasın
    sound ??= new AudioContext();
    await sound.resume();
    step = 0;
    next = sound.currentTime + .1;
    timer = setInterval(plan, 25);
    stopMetronome = stop;
    button.textContent = t('■ Durdur');
  });
  slide.addEventListener('input', () => { bpm.value = slide.value; });
  bpm.addEventListener('input', () => { slide.value = tempo(); });
  bpm.addEventListener('change', () => { bpm.value = tempo(); });
  beats.addEventListener('change', () => { step = 0; drawLights(); });
  parts.addEventListener('change', () => { step = 0; });
  groove.addEventListener('change', () => {
    step = 0;
    // Davul ritimleri 4/4'tür ve kendi bölünmelerini çalar.
    if (groove.value) beats.value = 4;
    [beats, parts, clicks].forEach(field => { field.disabled = Boolean(groove.value); });
    drawLights();
  });
  drawLights();
  return el('div', { class: 'stage metronome' }, lights,
    el('div', { class: 'tempo' }, bpm, el('span', {}, 'BPM'), slide, button),
    el('div', { class: 'choices' }, ...[['Çalan ses', groove], ['Kendiliğinden hızlan', ramp], ['En çok, BPM', top], ['Ölçüdeki vuruş', beats], ['Vuruş başına nota', parts], ['Duyulan vuruşlar', clicks]].map(([name, field]) => el('label', {}, el('span', {}, name), field))));
}

function metronomeView() {
  const lesson = 'Tighten Your Timing! Essential Rhythm Practice for Guitarists (3 Metronome Challenges)';
  const steps = [
    ['Önce dinle', 'Başlat ve hiç çalmadan dört vuruş say: 1, 2, 3, 4. Ayağınla da vur. Tempo kafana oturmadan gitara başlama.'],
    ['Tek notayla otur', 'Her vuruşta bir nota çal. Tam üstüne basarsan tık sesi notanın içinde kaybolur. Tık notadan önce geliyorsa geç, sonra geliyorsa erken çalıyorsun.'],
    ['Vuruşu böl', 'Aynı tempoda vuruş başına 2, sonra 3, sonra 4 nota çal ve geri dön. Tempo değişmez, yalnızca araya sığan nota artar.'],
    ['Çalacağın yeri yavaş al', 'Takılmadan çalabildiğin hızı bul; çoğu zaman şarkının hızının yarısıdır. Hata yapıyorsan hız fazladır, inat etme.'],
    ['Küçük küçük hızlan', 'Art arda birkaç kez temiz çalınca 5 BPM artır. Bozulursa 10 BPM geri in, oturunca yeniden çık.'],
    ['Tıkları azalt', 'Duyulan vuruşlarda önce yalnızca 2 ve 4\'ü, sonra yalnızca 1\'i seç. Aradaki tempoyu artık sen tutarsın; 1 geldiğinde birlikteyseniz zamanlaman sağlamdır.'],
  ];
  return el('div', { class: 'cards basics' },
    el('p', { class: 'lead' }, 'Metronom düzenli tık sesi verir. BPM dakikadaki vuruş sayısıdır: 60 BPM saniyede bir tık. Görevi seni hızlandırmak değil, nerede kaydığını göstermektir.'),
    metronome(),
    el('section', {}, el('h3', {}, 'Nasıl çalışılır?'), el('ol', { class: 'how' }, steps.map(([name, text]) => el('li', {}, el('b', {}, name), el('p', {}, text))))),
    el('section', {}, el('h3', {}, 'Sık yapılan hatalar'), el('ul', {},
      el('li', {}, 'Hızlı başlamak. Yavaşta temiz olmayan yer hızlıda hiç temiz olmaz.'),
      el('li', {}, 'Tıkı takip etmeye çalışmak. Tıkı bekleyip çalarsan hep geç kalırsın, onunla aynı anda vur.'),
      el('li', {}, 'Zor yerde yavaşlayıp kolay yerde hızlanmak. Bütün bölümü zor yerin hızında çal.'))),
    el('section', {}, el('h3', {}, 'Bu adımları videoda gör')),
    videoLink(video('73_5bZB_Ly4', lesson, 'Pow Music', 220)),
    videoLink(video('73_5bZB_Ly4', lesson, 'Pow Music', 582)));
}

/* Teknikler. İlk değer tab'da göreceğin işarettir. */

const TECHNIQUES = [
  ['V', 'Sırayla pena', 'Pena bir aşağı bir yukarı gider.', 'Penanın yalnızca ucu tele değsin. Hareket kolundan değil bileğinden gelsin ve küçük kalsın.', 'Penayı sıkmak. Düşürmeyecek kadar tut yeter.', video('vKlTVtoVM7k', 'Best 5 MIN Alternate Picking WORKOUT! (Hand Synchronization, Speed, Endurance)', 'BERNTH', 111)],
  ['↓↑', 'Tarama (strumming)', 'Akorun bütün tellerini tek harekette çalmak.', 'Elin vuruşla birlikte hiç durmadan aşağı yukarı sallansın; çalmayacağın vuruşta tele değmeden geç.', 'Boşlukta eli durdurmak. Ritim orada kayar.', video('hCLp1g8KilA', '5 Minute Beginner Strumming Workout & Technique Lesson! (How to Strum/Tutorial)', 'Pow Music')],
  ['5', 'Güç akoru (power chord)', 'İki üç notalık, distortion\'da temiz kalan akor. Rock ve metal riflerinin temeli.', 'İşaret parmağın kök notayı basar ve alttaki telleri de hafifçe susturur. Şekli bozmadan sapta kaydır.', 'Çalınmaması gereken tellerin de çınlaması.', video('kX-q2pdZj5E', 'How to Play Power Chords: Easy Beginner Guide', 'Conor Rocks', 18)],
  ['PM', 'Palm mute', 'Pena elinin avuç kenarıyla telleri hafifçe susturmak. Tok, kesik ses verir.', 'Avucunun kenarını tellerin tam köprüden çıktığı yere koy. Ses boğulursa köprüye doğru, açık çınlarsa sapa doğru azıcık kay.', 'Fazla bastırmak. Nota hâlâ duyulmalı.', video('C-CgCEYO6bc', 'My best muting exercise - Guitar mastery lesson', 'guitarmastery', 374)],
  ['h', 'Hammer-on', 'Penaya vurmadan, sol el parmağını perdeye çekiç gibi indirerek ses çıkarmak.', 'Parmak ucuyla, perde telinin hemen arkasına hızlı ve kesin in.', 'Sertçe bastırmak. Güç değil hız gerekir.', video('XpwGXwBVKDo', 'Legato Exercises on Guitar - 10 minute workout for Hammer-On', 'Guitar Lessons with Bazok')],
  ['p', 'Pull-off', 'Hammer-on\'un tersi: parmağı çekerken alttaki notayı duyurmak.', 'Parmağı düz kaldırma, teli hafifçe aşağı çekerek bırak. Alttaki parmak önceden yerinde olsun.', 'Parmağı yalnızca kaldırmak. O zaman ikinci nota duyulmaz.', video('GV5Gyh9253E', 'Best 5-Minute LEGATO WORKOUT! (For Intermediate Players)', 'BERNTH', 105)],
  ['/', 'Slide', 'Basılı parmağı bir perdeden ötekine kaydırmak.', 'Kaydırırken teli bırakma ama gereğinden fazla da bastırma. Gözün varacağın perdede olsun.', 'Yolda basıncı bırakmak. Ses kesilir.', video('BXAocpU6rZ4', 'That’s How to Slide on Guitar', 'Ahsan’s Guitar')],
  ['b', 'Bend', 'Teli iterek sesi inceltmek.', 'Tek parmakla değil, arkasındaki parmaklarla birlikte it ve bileğini çevir. Önce varacağın notayı normal çalıp kulağına yerleştir.', 'Hedef sese varmadan durmak. Kulağa detone gelir.', video('_5SN2qz1ly0', 'Does Your Bending SUCK? Practice This For 2 Mins A Day', 'Bradley Hall\'s Guitar School', 16)],
  ['~', 'Vibrato', 'Uzayan notayı küçük ve düzenli bend\'lerle canlandırmak.', 'Hareket bilekten gelsin. Her seferinde başlangıç sesine geri dön, hızı eşit tut.', 'Titrek ve hızlı yapmak. Yavaş ve geniş başla.', video('byuJQdMtkX0', 'Fix Your VIBRATO Quick! (Proven Method)', 'The-Art-of-Guitar', 128)],
];

const techniqueView = () => el('div', { class: 'cards basics' },
  el('p', { class: 'lead' }, 'Soldaki kutu, tekniğin tab\'da nasıl yazıldığını gösterir. Yukarıdan aşağı gitmen kolaydan zora sıradır.'),
  TECHNIQUES.map(([sign, title, what, how, wrong, lesson], i) => card({ group: 'teknik', open: i === 0, badge: sign, title, meta: what },
    labelled('Nasıl', how), labelled('Sık hata', wrong), videoLink(lesson))));

// Bölüm ilk açıldığında bir kez kurulur.
function openBasics() {
  if ($('#basics').children.length) return;
  $('#basics').append(tabs('Gitar temelleri', [['Manyetikler', pickupView()], ['Düğmeler', toneView()], ['Metronom', metronomeView()], ['Teknikler', techniqueView()]]));
}
