// Ders anlatımları. Her ders: goals, before (laboratuvardan önce), after (sonra), practice, summary.
// İngilizcesi texts.en.js'te. Her ders uzun anlatımdır ve "Kendini yokla" ile biter. lessons.js'ten önce yüklenir; işlevler sayfa çizilirken çalıştığı için oradaki yardımcıları kullanabilir.
const n = name => show(name);
const list = (...items) => items.map(n).join(', ');

// Dinleme düğmesi. Adımlar: [[midi...], vuruş]
const listen = (label, ...steps) => `<button class="listen" data-play="${JSON.stringify(steps)}">▶ ${label}</button>`;
const listens = (...buttons) => `<p class="listens">${buttons.join(' ')}</p>`;
const example = html => `<div class="example"><h4>${t('Örnek')}</h4>${html}</div>`;
const warn = html => `<div class="example"><h4>${t('Sık yapılan hata')}</h4>${html}</div>`;
const think = (question, answer) => `<details><summary>${t('Düşün:')} ${question}</summary><p>${answer}</p></details>`;
const table = (head, rows) => `<div class="scroll"><table><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join('')}</tr></thead>
  <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
// Hece adlarında yalnızca Do ünlü uyumunu değiştirir: C'den, ama Do'dan.
const DO_SUFFIX = { den: 'dan', de: 'da', nin: 'nun', yi: 'yu', ye: 'ya', dir: 'dur' };
const step = (title, html) => ({ title, html: html.replace(/Do'(den|de|nin|yi|ye|dir)(?![a-zçğıöşü])/g, (_, s) => `Do'${DO_SUFFIX[s]}`) });

const chordMidis = (root, type = 'maj') => shapeMidis(chordShapes(pitchClass(root), type)[0].frets);
const chordStep = (root, type, beats = 2) => [chordMidis(root, type), beats];
const scaleSteps = (root, key) => climb(scaleOf(pitchClass(root), key)).map(m => [[m], 0.7]);
const map1 = (name, cls = 'd1') => new Map([[pitchClass(name), { cls, text: n(name) }]]);

// Kısa tab: "tel.perde+tel.perde/vuruş", r sus, | ölçü çizgisi. Yazı ve ses aynı satırdan çıkar.
// chords verilirse her ölçünün ilk vuruşunda o akor da çalar.
function riff(label, text, chords) {
  const rows = ['e', 'B', 'G', 'D', 'A', 'E'].map(s => `${s}|`);
  const steps = [];
  const chordAt = bar => (chords?.[bar] ? chordMidis(...chords[bar]) : []);
  let bar = 0, opening = true;
  for (const token of text.split(' ')) {
    if (token === '|') {
      rows.forEach((row, i) => { rows[i] = `${row}|`; });
      bar++;
      opening = true;
      continue;
    }
    const [what, beats = 1] = token.split('/');
    const spots = what === 'r' ? [] : what.split('+').map(s => s.split('.').map(Number));
    const width = Math.max(2, ...spots.map(([, fret]) => String(fret).length + 1), Math.min(11, Math.round(beats * 5)));
    rows.forEach((row, i) => { rows[i] = row + String(spots.find(([s]) => s === i + 1)?.[1] ?? '').padEnd(width, '-'); });
    const midis = [...spots.map(([s, fret]) => TUNING[s - 1] + fret), ...(opening ? chordAt(bar) : [])];
    steps.push([midis.length ? midis : null, Number(beats)]);
    opening = false;
  }
  return `<div class="riff"><p>${label} ${listen(t('Dinle'), ...steps)}</p><pre tabindex="0">${rows.map(r => `${r}|`).join('\n')}</pre></div>`;
}
const review = (...pairs) => `<p>${t('Cevabı açmadan önce kendin söyle. Takıldığın sorunun bölümüne geri dön.')}</p>
  ${pairs.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}`;

const TEXTS = {
  ses: {
    goals: ['Bir sesin neden ince ya da kalın olduğunu açıklamak', 'Yarım sesi ve tam sesi perde sayarak bulmak', '12 notanın adını sırayla söylemek'],
    before: () => [
      step('Teori ne işe yarar, bu derslere nasıl çalışılır?', `
        <p>Müzik teorisi bir kurallar kitabı değildir. Önce müzik vardı; insanlar hoşlarına giden şeyin neden hoş duyulduğunu merak etti ve ona adlar verdi. Teori bu adların toplamıdır. Sana ne çalacağını söylemez, <strong>çaldığın şeyin ne olduğunu</strong> söyler. Bunu bilince bir riffi daha çabuk ezberler, bir şarkıyı başka yerden çalabilir, soloda nereye basacağını tahmin etmek yerine seçersin.</p>
        <p>Dersler birbirinin üstüne kurulu. Bu ilk derste tek bir şeyin peşindeyiz: <strong>ses nedir ve gitarda neden tam 12 farklı nota var?</strong> Sonraki derslerin hepsi buradaki "yarım ses" kavramını kullanacak, o yüzden acele etme.</p>
        <p>Şöyle çalış: bir bölümü oku, dinleme düğmelerine bas, sonra gitarını alıp aynısını kendi tellerinde yap. Anlamadığın yerde ilerleme, başa dön. Bir dersi iki üç güne bölmek gayet normaldir. En sonda alıştırma soruları var; beş doğru yapınca ders tamamlanmış sayılır.</p>`),
      step('Ses titreşimdir', `
        <p>Tele vurduğunda tel ileri geri titrer, havayı iter ve kulağın bunu ses olarak duyar. Saniyedeki titreşim sayısına <dfn>frekans</dfn> denir, birimi hertz'dir (Hz). Kural basit: <strong>hızlı titreşim ince, yavaş titreşim kalın ses verir.</strong></p>
        <p>Boş 5. tel saniyede 110 kez titrer. Bir perdeye bastığında telin titreşen kısmını kısaltırsın. Kısa tel daha hızlı titrer, bu yüzden ses incelir. Gitarda perdeye basmanın bütün anlamı budur.</p>
        ${listens(listen('Boş 5. tel (110 Hz)', [[45], 2]), listen('5. perde (147 Hz)', [[50], 2]), listen('12. perde (220 Hz)', [[57], 2]))}`),
      step('Teli incelten üç şey', `
        <p>Bir telin ne kadar hızlı titreyeceğini üç şey belirler. Üçünü de gitarında zaten kullanıyorsun:</p>
        <ul>
          <li><strong>Uzunluk.</strong> Tel kısaldıkça hızlanır. Perdeye basmak bunun içindir: parmağın teli perde teline dayar, artık yalnızca perde teli ile köprü arası titrer.</li>
          <li><strong>Gerginlik.</strong> Tel gerildikçe hızlanır. Akort burgusunu sıkmak ve <dfn>bend</dfn> yapmak (teli yana itmek) aynı işi görür: teli gerersin, ses incelir.</li>
          <li><strong>Kalınlık.</strong> Ağır tel yavaş titrer. 6. tel ile 1. tel aynı uzunluktadır, ama 6. tel çok daha kalın olduğu için çok daha kalın ses verir.</li>
        </ul>
        <p>Uzunluk ile frekans arasındaki ilişki çok temizdir: <strong>teli yarıya indirirsen titreşim iki katına çıkar.</strong> Üçte ikisine indirirsen bir buçuk katına çıkar. Gitarın 12. perde teli bu yüzden tam ortadadır; üst eşikten 12. perdeye olan uzaklık ile 12. perdeden köprüye olan uzaklık neredeyse eşittir. Bir cetvelle kendin ölçebilirsin.</p>
        <p>Perdelerin gövdeye yaklaştıkça sıklaşmasının sebebi de aynıdır. Her perde, <em>kalan</em> telin yaklaşık yüzde 5,6'sını keser. Kalan tel kısaldıkça yüzde 5,6'sı da küçülür, perdeler birbirine yaklaşır.</p>
        ${figure(stringLength(7), 'Örnek: 7. perdeye basınca telin yaklaşık üçte ikisi titrer. Frekans bir buçuk katına çıkar.')}`),
      step('İncelik, gürlük ve tını aynı şey değil', `
        <p>Günlük konuşmada "sesi yükselt" deriz ve gürlüğü kastederiz. Müzikte bu üçünü ayırmak gerekir:</p>
        ${table(['Özellik', 'Ne belirler', 'Gitarda nasıl değişir'], [['İncelik (perde)', 'Titreşimin hızı', 'Başka perdeye basmak, bend'], ['Gürlük', 'Titreşimin büyüklüğü', 'Tele daha sert vurmak, volume düğmesi'], ['Tını', 'Titreşimin şekli', 'Manyetik seçimi, pena yeri, distortion']])}
        <p>Aynı notayı piyanoda, kemanda ve gitarda ayırt edebilmeni sağlayan şey tınıdır. Peki "titreşimin şekli" ne demek? Tel yalnızca bütün olarak sallanmaz. Aynı anda iki yarısı, üç üçte biri, dört çeyreği de kendi içinde titrer. Bu ek titreşimlere <dfn>doğuşkan</dfn> denir. 110 Hz'lik bir telde 220, 330, 440 Hz'lik zayıf sesler de vardır. Kulağın bunları ayrı nota olarak duymaz, hepsini tek bir sesin "rengi" olarak birleştirir.</p>
        <p>Bunu gitarında yakalayabilirsin: 12. perde telinin tam üstünde tele <strong>basmadan, yalnızca dokunarak</strong> vur ve parmağını hemen çek. Bütün telin titreşimini susturdun, yarımların titreşimi kaldı. Çan gibi duyulan o ses telin doğuşkanıdır (harmonik).</p>
        <p>Pena ile köprüye yakın vurunca sesin daha sivri, sapa yakın vurunca daha yuvarlak olmasının nedeni de budur: doğuşkanların oranı değişir, nota değişmez. Bu bilgiyi aklında tut, 4. derste bazı notaların neden birbirine yakıştığını doğuşkanlar açıklayacak.</p>`),
      step('Oktav: aynı nota, daha ince', `
        <p>Az önce dinlediğin 110 ile 220 Hz arasında özel bir ilişki var: biri ötekinin tam iki katı. Kulağımız bu iki sesi <strong>aynı notanın kalın ve ince hali</strong> olarak algılar. Bu uzaklığa <dfn>oktav</dfn> denir ve iki notaya da aynı ad verilir.</p>
        <p>Bir kadınla bir erkeğin aynı şarkıyı birlikte söylemesini düşün: çoğu zaman aynı notaları bir oktav arayla söylerler, yine de "aynı melodi" duyarsın.</p>
        ${listens(listen('Bir oktav: önce ayrı, sonra birlikte', [[45], 1], [[57], 1], [[45, 57], 2]))}`),
      step('Yarım ses ve tam ses', `
        <p>Bir oktavın içi 12 eşit adıma bölünmüştür. Gitarda 12. perdede başa dönmenin sebebi budur. Bu en küçük adıma <dfn>yarım ses</dfn>, iki tanesine <dfn>tam ses</dfn> denir.</p>
        ${table(['Ad', 'Gitarda', 'Nasıl duyulur'], [['Yarım ses', '1 perde (yan perde)', 'Çok yakın, gergin'], ['Tam ses', '2 perde (bir perde atla)', 'Sıradan bir adım']])}
        ${listens(listen('Yarım ses', [[45], 1], [[46], 2]), listen('Tam ses', [[45], 1], [[47], 2]))}
        <p>Bundan sonraki bütün dersler bu iki adımı saymak üzerine kurulu. Aşağıdaki araçta perdeyi kaydır: telin kısalmasını, dalganın sıklaşmasını ve notanın saat üzerinde ilerlemesini aynı anda izle.</p>`),
      step('Neden 10 ya da 20 değil de 12?', `
        <p>Oktavı istediğimiz kadar parçaya bölebilirdik. 12 sayısı bir uzlaşmadır. Kulağın oktavdan sonra en çok sevdiği uzaklık, frekansların 3:2 oranında olduğu uzaklıktır. Oktavı 12 <em>eşit</em> parçaya bölünce, 7 adım sonra neredeyse tam bu orana gelinir (1,498). 5 adım sonrası da 4:3 oranına çok yakındır (1,335). Yani 12 parça, hem az sayıda perdeyle yetinmeyi hem de en güzel uzaklıkları elde etmeyi sağlar.</p>
        <p>"Eşit" kelimesi burada toplama değil <strong>çarpma</strong> anlamındadır. Her perdede frekans aynı sayıyla, yaklaşık 1,0595 ile çarpılır. 12 kez çarpınca 2 eder. 5. telde bu şöyle görünür:</p>
        ${table(['Perde', 'Frekans', 'Bir öncekinden fark'], [0, 1, 2, 5, 7, 11, 12].map(f => [f, `${frequency(45 + f).toFixed(1)} Hz`, f ? `${(frequency(45 + f) - frequency(44 + f)).toFixed(1)} Hz` : '']))}
        <p>Farkın yukarı çıktıkça büyüdüğüne dikkat et. Yine de kulağın bütün perdeleri <em>aynı büyüklükte</em> adımlar olarak duyar. Çünkü kulak farkı değil oranı ölçer. Bu yüzden bir melodiyi klavyenin neresinden çalarsan çal, adım sayılarını korursan aynı melodi duyulur. Müzik teorisinin tamamı bu gerçeğe dayanır: <strong>önemli olan hangi perdede olduğun değil, kaç perde gittiğindir.</strong></p>`),
    ],
    after: () => [
      step('Notaların adları', `
        <p>12 notanın yedisinin yalın bir adı vardır. Tab ve akor yazılarında harfler, okul müziğinde heceler kullanılır; ikisi aynı şeydir:</p>
        ${table(['C', 'D', 'E', 'F', 'G', 'A', 'B'], [['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']])}
        <p>Kalan beş nota bunların arasında durur ve komşusuna göre adlandırılır. <dfn>Diyez (♯)</dfn> "yarım ses yukarısı", <dfn>bemol (♭)</dfn> "yarım ses aşağısı" demektir.</p>
        ${example(`<p>5. telde 3. perde ${n('C')}, 5. perde ${n('D')} notasıdır. Aradaki 4. perdeye ${n('C')}'nin üstü diye bakarsan <strong>${n('C#')}</strong>, ${n('D')}'nin altı diye bakarsan <strong>${n('Db')}</strong> dersin. Perde de ses de aynıdır, yalnızca adı değişir. Hangi adın ne zaman seçildiğini 5. derste göreceksin.</p>`)}`),
      step('Aynı ada sahip notaları ayırmak', `
        <p>Gitarında birkaç tane ${n('E')} var: boş 6. tel, 4. telin 2. perdesi, boş 1. tel, 1. telin 12. perdesi. Hepsinin adı aynı, incelikleri farklı. Karışmasın diye adın yanına oktav numarası yazılır. Standart akortta boş teller şunlardır:</p>
        ${table(['Tel', 'Nota', 'Frekans'], [6, 5, 4, 3, 2, 1].map(s => [`${s}. tel`, n(SHARP_NAMES[mod12(TUNING[s - 1])]) + (Math.floor(TUNING[s - 1] / 12) - 1), `${Math.round(frequency(TUNING[s - 1]))} Hz`]))}
        <p>Numara ${n('A')} notasında değil ${n('C')} notasında artar. Yani ${n('B')}2'den bir perde sonra ${n('C')}3 gelir. Bu tarihsel bir alışkanlıktır, mantığını aramana gerek yok.</p>
        <p>Akort aletlerinde gördüğün <strong>440 Hz</strong>, ${n('A')}4 notasıdır: 1. telin 5. perdesi. Bütün çalgılar birbirini tutsun diye dünyada ortak ayar noktası olarak bu ses seçilmiştir.</p>
        ${listens(listen(`${n('A')}2, ${n('A')}3, ${n('A')}4`, [[45], 1.5], [[57], 1.5], [[69], 2]))}`),
      step('Tek istisna: iki yerde ara nota yok', `
        <p>Yalın notaların çoğu arasında bir tam ses vardır. Ama <strong>${n('E')}–${n('F')}</strong> ve <strong>${n('B')}–${n('C')}</strong> yan yanadır, aralarında yalnızca yarım ses bulunur. Piyanoda bu iki yerde siyah tuş olmadığını yukarıda görebilirsin.</p>
        <p>Zincirin tamamı:</p>
        <p class="chain">${SHARP_NAMES.map(n).join(' · ')} · ${n('C')}</p>
        ${think(`${n('E')} notasından iki perde yukarı çıkarsan nereye gelirsin?`, `${n('F#')}. İlk perde ${n('F')} (ara nota yok), ikinci perde ${n('F#')}. "${n('E')}'den sonra ${n('F')}, demek ki iki perde sonra ${n('F')}" demek en sık yapılan sayma hatasıdır.`)}`),
      step('Baştan sona bir örnek: 5. teli adlandırmak', `
        <p>Şimdi öğrendiklerimizi tek bir telde birleştirelim. Boş 5. tel ${n('A')}. Her perdede zincirde bir adım ilerliyoruz. İki yerde durup düşünmemiz gerekiyor: ${n('B')}'den sonra ve ${n('E')}'den sonra.</p>
        ${table(['Perde', 'Diyezli ad', 'Bemollü ad', 'Not'], range(0, 12).map(f => {
          const pc = mod12(45 + f);
          const note = { 2: 'Dikkat: sonraki perdede ara nota yok', 3: 'Hemen yan perde', 7: 'Dikkat: sonraki perdede ara nota yok', 8: 'Hemen yan perde', 12: 'Oktav, başa döndük' }[f] || '';
          return [f, n(SHARP_NAMES[pc]), n(FLAT_NAMES[pc]), note];
        }))}
        <p>Tabloyu ezberleme. Kendin kurabildiğini gör: 2. perde ${n('B')}, ara nota olmadığı için 3. perde doğrudan ${n('C')}. 7. perde ${n('E')}, 8. perde doğrudan ${n('F')}. Kalan bütün yalın notalar arasında birer ara perde var. Yalnızca bu iki istisnayı bilerek <strong>altı telin tamamını</strong> çıkarabilirsin; bir sonraki derste yapacağımız şey budur.</p>
        ${riff(`5. telde yalın notalar`, '5.0 5.2 5.3 5.5 | 5.7 5.8 5.10 5.12')}`),
      step('Kendini yokla', review(
        ['Bend yaptığında ses neden incelir?', 'Teli yana iterken gerersin. Gergin tel daha hızlı titrer, hızlı titreşim ince ses demektir.'],
        ['12. perdedeki ses neden boş telle aynı adı taşır?', '12. perde teli tam ortadan böler, titreşim iki katına çıkar. İki kat titreşim bir oktavdır ve oktavlar aynı adı alır.'],
        ['Bir melodiyi 2. perdeden değil 7. perdeden başlatırsan ne değişir, ne değişmez?', 'Bütün notalar 5 yarım ses incelir. Aralarındaki uzaklıklar değişmediği için melodi aynı melodi olarak duyulur.'],
        [`${n('G')} notasının yarım ses altı nedir? İki farklı adla söyle.`, `${n('F#')} ya da ${n('Gb')}. İkisi aynı perdedir.`],
        [`${n('B')} notasının yarım ses üstü nedir?`, `${n('C')}. Aralarında ara nota olmadığı için ${n('B#')} demene gerek kalmaz.`])),
    ],
    practice: () => [
      `5. teli (${n('A')}) boş çal ve adını söyle.`,
      'Perde perde 12\'ye kadar çık, her notanın adını yüksek sesle söyle. Takılırsan yukarıdaki zincire bak.',
      `12. perdede yine ${n('A')} duyduğunu doğrula: boş tel ile art arda çal.`,
      'Aynısını bu kez inerek, bemol adlarıyla yap.',
    ],
    summary: () => ['Hızlı titreşim ince ses demektir; perdeye basmak teli kısaltır.', 'Bir oktav 12 yarım sestir, 1 perde = 1 yarım ses.', '♯ yarım ses yukarı, ♭ yarım ses aşağı.', `${n('E')}–${n('F')} ve ${n('B')}–${n('C')} arasında ara nota yoktur.`],
  },

  klavye: {
    goals: ['Boş tellerin adlarını bilmek', 'Herhangi bir perdenin notasını sayarak bulmak', 'Bir notanın oktavını şekille bulmak'],
    before: () => [
      step('Klavyeyi ve tab\'ı okumak', `
        <p>Önce ortak bir dil kuralım. Teller <strong>inceden kalına</strong> numaralanır: 1. tel en ince, 6. tel en kalındır. Perdeler üst eşikten (akort burgularının yanı) gövdeye doğru sayılır. "3. perdeye bas" demek, 2. ile 3. perde telinin arasına, <strong>3. perde teline yakın</strong> basmak demektir. Tele tam bu noktada basınca az güçle temiz ses çıkar; perde telinden uzaklaştıkça tel cızırdar.</p>
        <p>Klavyedeki noktalar süs değil, yol işaretidir. Çoğu gitarda 3, 5, 7, 9, 12 ve 15. perdelerdedir. 12'de çift nokta olur, çünkü orası oktavdır.</p>
        <p><dfn>Tab</dfn>, bu haritanın yazıya dökülmüş halidir. Altı çizgi altı teldir, <strong>en üstteki çizgi en ince teldir.</strong> Çizginin üstündeki sayı basılacak perdeyi, 0 boş teli gösterir. Soldan sağa okunur; alt alta duran sayılar aynı anda çalınır:</p>
        ${riff('Tab örneği: önce tek tek, sonra birlikte', '6.0 5.2 4.2 | 6.0+5.2+4.2/3')}
        <p>Burada 6. teli boş, 5. telin 2. perdesini ve 4. telin 2. perdesini önce sırayla, sonra aynı anda çaldın. Tab sana nereye basacağını söyler ama <strong>ne çaldığını söylemez.</strong> Bu dersin konusu o eksik parça: sayının arkasındaki nota.</p>`),
      step('Altı tel, altı başlangıç noktası', `
        <p>Geçen derste tek bir telde yürüdün. Gitarda bu zincirden altı tane var. Hepsinde sıra aynıdır, yalnızca <strong>başladıkları nota</strong> farklıdır.</p>
        ${table(['6. tel', '5. tel', '4. tel', '3. tel', '2. tel', '1. tel'], [['E', 'A', 'D', 'G', 'B', 'E'].map(n), ['en kalın', '', '', '', '', 'en ince']])}
        ${listens(listen('Boş teller, kalından inceye', ...[...TUNING].reverse().map(m => [[m], 0.8])))}
        <p>6. ve 1. tel ikisi de ${n('E')}'dir, aralarında iki oktav vardır. Birini öğrenince ötekini de öğrenmiş olursun.</p>`),
      step('Perdenin notasını bulmak', `
        <p>Yöntem hep aynı: boş telin adından başla, her perde için zincirde bir adım ilerle.</p>
        ${example(`<p>6. telde 5. perde hangi nota? Boş tel ${n('E')}. Say: 1. perde ${n('F')}, 2. ${n('F#')}, 3. ${n('G')}, 4. ${n('G#')}, 5. <strong>${n('A')}</strong>.</p>`)}
        <p>Aşağıdaki haritada bir nota seç. Aynı notanın klavyenin birçok yerinde çıktığını göreceksin. Bu yüzden aynı melodi farklı pozisyonlarda çalınabilir.</p>
        ${warn('<p>Harita tab gibi çizilir: <strong>en üstte ince tel</strong> vardır. Gitar kucağındayken yukarıdan baktığında ise kalın tel sana daha yakındır. Karıştırırsan tel numarasına bak, 1 her zaman en incedir.</p>')}`),
      step('İki teli tam öğrenmek yeter', `
        <p>Altı telin 12'şer perdesi 72 nokta eder. Hepsini tek tek ezberlemek hem sıkıcı hem gereksizdir. İşin püf noktası <strong>6. ve 5. teli</strong> iyi bilmektir: akorların kökleri çoğunlukla bu iki telde durur, öteki teller de birazdan göreceğin kısayollarla bu ikisinden bulunur.</p>
        ${table(['Perde', '0', '1', '2', '3', '5', '7', '8', '10', '12'], [
          ['6. tel', ...[0, 1, 2, 3, 5, 7, 8, 10, 12].map(f => f === 2 ? '·' : n(SHARP_NAMES[mod12(40 + f)]))],
          ['5. tel', ...[0, 1, 2, 3, 5, 7, 8, 10, 12].map(f => f === 1 ? '·' : n(SHARP_NAMES[mod12(45 + f)]))]])}
        <p>Tabloya sayı ezberler gibi bakma, <strong>desen</strong> ara. Noktalı perdelerin (3, 5, 7) altında iki telde de yalın notalar var. Ara nota olmayan yerler (${n('E')}–${n('F')} ve ${n('B')}–${n('C')}) yan yana iki perdedir: 6. telde 0–1 ve 7–8, 5. telde 2–3 ve 7–8. Kalan yalın notalar arasında birer perde boşluk var.</p>
        ${example(`<p>5. telde 6. perde hangi nota? 5. perde ${n('D')}, 7. perde ${n('E')}. Ortası ikisinin arasındaki nota: ${n('D#')} ya da ${n('Eb')}. Boş telden altı kez saymak yerine <strong>en yakın bildiğin notadan</strong> bir adım attın. Zamanla bütün klavyeyi böyle bulacaksın.</p>`)}`),
    ],
    after: () => [
      step('Saymayı kısaltan iki yol', `
        <p>Her seferinde boş telden saymak yavaştır. İki kural işi hızlandırır.</p>
        <p><strong>5. perde kuralı.</strong> Bir telin 5. perdesi, bir ince telin boş sesiyle aynıdır. Tek istisna 3. teldir, orada 4. perde 2. telin boş sesini verir. Kulakla akort da bu kuralla yapılır.</p>
        ${listens(listen('6. tel 5. perde, sonra boş 5. tel', [[45], 1.2], [[45], 1.2]), listen('3. tel 4. perde, sonra boş 2. tel', [[59], 1.2], [[59], 1.2]))}
        <p><strong>Oktav kalıbı.</strong> 6. veya 5. telde bir notan varsa, iki tel ince ve iki perde yukarı git: aynı notanın oktavı oradadır.</p>
        ${example(`<p>6. telde 3. perde ${n('G')}. İki ince tel 4. teldir, iki perde yukarısı 5. perdedir: orası da ${n('G')}. Aynı şekilde 5. telde 3. perde ${n('C')}, 3. telde 5. perde yine ${n('C')}.</p>`)}
        ${figure(fretboard(map1('G'), { span: [3, 5] }), `Parlak noktalara bak: 6. tel 3. perde, 4. tel 5. perde ve 1. tel 3. perde. Üçü de ${n('G')}.`)}`),
      step('Teller neden böyle akort ediliyor?', `
        <p>Komşu teller arasında 5 perde fark var; 3. ile 2. tel arasında ise 4. Neden düzenli değil? Akordun iki işi aynı anda görmesi gerekiyor. Gam çalarken elin fazla kaymadan her telde birkaç nota bulabilmeli. Akor çalarken de dört parmakla altı telden uyumlu sesler çıkabilmeli.</p>
        <p>Bütün teller 5'er perde aralıklı olsaydı 1. tel ${n('E')} değil ${n('F')} olurdu. Kalın ${n('E')} ile ince ${n('F')} birlikte çok gergin duyulur ve bildiğin açık akorların çoğu çalınamaz hale gelirdi. Bir yerde bir perde kısarak iki dış tel de ${n('E')} yapılmış, akorlar kurtarılmış.</p>
        <p>Bunun bedeli, <strong>3. telden 2. tele geçen her şeklin bir perde kaymasıdır.</strong> Oktav kalıbında da bunu görürsün:</p>
        ${table(['Başladığın tel', 'Oktavı nerede?', 'Örnek'], [
          ['6. ve 5. tel', '2 ince tel, 2 perde yukarı', `6. tel 5 (${n('A')}) → 4. tel 7 (${n('A')})`],
          ['4. ve 3. tel', '2 ince tel, 3 perde yukarı', `4. tel 7 (${n('A')}) → 2. tel 10 (${n('A')})`],
          ['6. tel', '1. telde aynı perde (iki oktav)', `6. tel 5 (${n('A')}) → 1. tel 5 (${n('A')})`]])}
        ${riff(`Aynı şekil zinciri: bütün ${n('A')} notaları`, '6.5 4.7 2.10 | 6.5 4.7 1.5')}
        <p>4. telden başlayan kalıbın 3 perde olmasının sebebi, yolda 3–2 tel sınırını geçmesidir. Ayrı bir kural gibi ezberlemene gerek yok; "sınırı geçince bir perde ekle" demen yeter.</p>`),
      step('Aynı ses, farklı yer', `
        <p>Piyanoda her sesin tek bir tuşu vardır. Gitarda ise aynı ses birkaç yerde bulunur. Boş 1. telin verdiği ses, tam aynı incelikte şuralarda da vardır:</p>
        ${riff(`Aynı ${n('E')}, dört ayrı yerde`, '1.0/1.5 2.5/1.5 3.9/1.5 4.14/1.5')}
        <p>Gitarında dene: incelik aynı, ama <strong>tını farklı.</strong> Kalın telde yüksek perdeden çalınan ses daha koyu ve dolgun, boş ince tel daha parlaktır. Bu yüzden iki gitarist aynı melodiyi aynı notalarla çalıp farklı duyulabilir.</p>
        <p>Pratik sonucu şudur: bir riff elini zorluyorsa, aynı notaların daha yakın bir yeri olup olmadığına bak. Teli değiştirip perdeyi 5 (3–2 sınırında 4) kaydırmak aynı sesi verir. İnternette bir şarkının birbirinden farklı iki tab'ını görürsen ikisi de doğru olabilir; notalar aynı, seçilen yer farklıdır.</p>`),
      step('12. perdeden sonrası', `
        <p>12. perdede bütün teller başa döner. 13. perde 1. perdeyle, 15. perde 3. perdeyle, 17. perde 5. perdeyle aynı adı taşır. Yüksek bir perdenin adını bulmak için <strong>12 çıkar</strong>: 2. telde 15. perde, 2. telde 3. perde demektir, yani ${n('D')}.</p>
        <p>Bu, öğreneceğin her şeklin (gam kutusu, akor, solo cümlesi) klavyede en az iki yerde durduğu anlamına gelir. 5. perdede öğrendiğin kutuyu 17. perdede de aynı notalarla çalarsın.</p>`),
      step('Bunu neden öğreniyorsun?', `
        <p>Barre akorların ve power chord'ların adını <strong>kalın teldeki nota</strong> verir. 6. telin notalarını bilirsen tek bir şekille 12 farklı akor çalarsın. Solo gamlarında da nereden başlayacağını yine bu notalar söyler.</p>
        <p>Hepsini bugün ezberlemen gerekmiyor. Önce 6. ve 5. telin yalın notalarını öğren, gerisini oktav kalıbıyla bul.</p>
        ${think('5. telde 7. perde hangi nota? Boş telden saymadan bul.', `${n('E')}. 5. telin 5. perdesi ${n('D')}'dir (boş 4. tel). İki perde yukarısı ${n('E')} eder.`)}`),
      step('İki haftalık öğrenme planı', `
        <p>Klavye bilgisi okuyarak değil, her gün birkaç dakika dokunarak yerleşir. Uzun ve seyrek çalışmaktansa kısa ve sık çalış:</p>
        ${table(['Gün', 'Ne yap', 'Süre'], [
          ['1–3', '6. telde yalın notaları çıkarken ve inerken söyleyerek çal', '3 dk'],
          ['4–6', 'Aynısını 5. telde yap', '3 dk'],
          ['7–9', 'Rastgele bir nota söyle, 6. ve 5. telde 2 saniye içinde bul', '3 dk'],
          ['10–12', 'Bulduğun notanın oktavını kalıpla 4. ve 3. telde bul', '4 dk'],
          ['13–14', 'Bir nota seç, altı telin hepsinde sırayla çal', '5 dk']])}
        <p>Bildiğin bir riff üzerinde de uygulayabilirsin: tab'daki sayıları notaya çevir. Her sayıyı değil, yalnızca <strong>riffin başladığı ve bittiği notayı</strong> bul. Bu iki nota çoğu zaman sana şarkının tonunu da fısıldar.</p>`),
      step('Kendini yokla', review(
        ['6. telde 8. perde hangi nota?', `${n('C')}. 7. perde ${n('B')}, ondan sonra ara nota yok.`],
        ['4. telde 5. perde hangi boş telle aynıdır?', `3. telle, yani ${n('G')}. 5. perde kuralı.`],
        [`${n('F')} notasını 6. telde buldun (1. perde). Oktavı nerede?`, '4. telde 3. perde: iki ince tel, iki perde yukarı.'],
        ['1. telde 14. perde hangi nota?', `14 − 12 = 2. 1. telin 2. perdesi ${n('F#')}.`],
        ['3. telde 9. perdedeki sesi 2. telde nerede bulursun?', '5. perdede. 3. telden 2. tele geçerken 4 perde geri gidersin.'])),
    ],
    practice: () => [
      `6. telde yalın notaları bul: ${list('E', 'F', 'G', 'A', 'B', 'C', 'D', 'E')} (0, 1, 3, 5, 7, 8, 10, 12).`,
      '5. telde aynısını kendin çıkar.',
      `Bir nota seç, örneğin ${n('C')}. Altı telin her birinde bul ve çal.`,
      'Haritaya bakmadan 30 saniyede bitirmeyi hedefle. Günde bir nota yeter.',
    ],
    summary: () => [`Boş teller: ${['E', 'A', 'D', 'G', 'B', 'E'].map(n).join(' ')}.`, 'Perdenin notası: boş telden başla, zincirde say.', '5. perde = bir ince telin boşu (3. telde 4. perde).', 'Oktav: iki tel ince, iki perde yukarı (6. ve 5. telden).'],
  },

  ritim: {
    goals: ['Vuruş, tempo ve ölçünün farkını açıklamak', 'Nota değerlerini sayarak çalmak', 'Bir vuruş kalıbını elini durdurmadan çalmak'],
    before: () => [
      step('Nabız: vuruş ve tempo', `
        <p>Bir şarkı dinlerken ayağını yere vurursun. O düzenli hareket şarkının nabzıdır ve her birine <dfn>vuruş</dfn> denir. Vuruş çoğu zaman çalınan bir ses değildir; sessizlikte bile içinden akmaya devam eder.</p>
        <p><dfn>Tempo</dfn> bu nabzın hızıdır ve dakikadaki vuruş sayısıyla (BPM) ölçülür. 60 BPM'de her vuruş bir saniye, 120 BPM'de yarım saniyedir.</p>`),
      step('Metronomla barışmak', `
        <p>Metronom seni sınamak için değil, sana sabit bir zemin vermek için vardır. Çoğu kişi onu yanlış kullanır: şarkıyı doğrudan son hızında açar, yetişemez, metronomu suçlar. Doğrusu, <strong>hatasız çalabildiğin en yüksek hızı</strong> bulup oradan küçük adımlarla çıkmaktır.</p>
        <ol>
          <li>Pasajı, düşünmeden doğru çalabildiğin bir hızda aç. Bu hız sana utanç verici derecede yavaş gelebilir, sorun değil.</li>
          <li>Art arda beş kez temiz çal. Dördüncüde hata yaptıysan sayacı sıfırla.</li>
          <li>5 BPM artır ve tekrarla. Bozulduğu yerde 10 BPM geri dön, orada birkaç kez daha çal ve bırak. Ertesi gün o sınır genellikle biraz ilerlemiş olur.</li>
        </ol>
        <p>Çalarken yalnızca doğru notaya değil, <strong>tık sesinin kaybolup kaybolmadığına</strong> da kulak ver. Tam üstüne bastığında tık senin sesinin içinde erir. Sürekli tık duyuyorsan ya erken ya geç vuruyorsun demektir.</p>`),
      step('Ölçü: vuruşları gruplamak', `
        <p>Vuruşlar art arda aksaydı nerede olduğunu kaybederdin. Bu yüzden gruplanırlar. Bir gruba <dfn>ölçü</dfn> denir, tab'daki dikey çizgiler ölçüleri ayırır. İlk vuruş biraz daha güçlü hissedilir: <strong>BİR</strong> iki üç dört, <strong>BİR</strong> iki üç dört.</p>
        <p>Başta yazan <strong>4/4</strong>'ü şöyle oku: üstteki sayı "ölçüde kaç vuruş var", alttaki "bir vuruş hangi nota değeri". 4/4 dört tane dörtlük, 3/4 üç tane dörtlük demektir. Rock, pop ve metalde en sık 4/4 görürsün.</p>`),
      step('Güçlü ve zayıf vuruşlar', `
        <p>Dört vuruş kâğıt üzerinde eşittir, ama kulakta değildir. 4/4'lük ölçüde 1 en ağır, 3 ondan hafif, 2 ve 4 zayıf vuruştur. Bas davul çoğunlukla 1 ve 3'e, trampet 2 ve 4'e vurur. Rock'a o tanıdık "bum-ÇAK-bum-ÇAK" hissini veren, normalde zayıf olan 2 ve 4'ün trampetle vurgulanmasıdır. Buna <dfn>backbeat</dfn> denir.</p>
        <p>Kaybolduğunda yolunu bulmanın en kolay yolu budur: trampeti dinle, o sana 2'yi ve 4'ü söyler. Trampetten hemen sonraki vuruş ya 3'tür ya 1. Akorlar çoğunlukla 1'de değişir, bu da hangisi olduğunu ele verir.</p>
        <p>Ölçüler de gruplanır. Şarkılar çoğunlukla 4 ya da 8 ölçülük cümlelerle ilerler. Bir riff dört kez çalınıp sonra değişiyorsa bu rastlantı değildir. Şarkı dinlerken parmaklarınla ölçü say; bölümlerin 8, 16 gibi sayılarda değiştiğini fark edeceksin.</p>`),
      step('Nota değerleri: ölçüyü dilimlemek', `
        <p>Bir ölçüyü pizza gibi düşün. Adlar dilimin büyüklüğünü söyler: dörtlük, 4/4'lük ölçünün dörtte biridir. Dilim küçüldükçe aynı süreye daha çok nota sığar.</p>
        <p>Buradaki önemli nokta: <strong>tempo değişmez.</strong> Dörtlükten sekizliğe geçince şarkı hızlanmaz, sen aynı nabzın içine iki kat nota koyarsın. Aşağıda satırları değiştirerek çal; tık sesinin hep aynı kaldığına dikkat et.</p>`),
    ],
    after: () => [
      step('Yüksek sesle saymak', `
        <p>Ritim gözle değil ağızla öğrenilir. Sayabildiğin şeyi çalabilirsin.</p>
        ${table(['Değer', 'Vuruş başına', 'Say'], [['Dörtlük', '1', '1 &nbsp; 2 &nbsp; 3 &nbsp; 4'], ['Sekizlik', '2', '1 ve 2 ve 3 ve 4 ve'], ['Üçleme', '3', '1-la-li 2-la-li 3-la-li 4-la-li'], ['Onaltılık', '4', '1 e ve a, 2 e ve a, ...']])}
        ${example('<p>80 BPM\'de bir vuruş 60 / 80 = 0,75 saniyedir. Sekizlik bunun yarısı, yani 0,375 saniye. Hızlı bir solo sana zor geliyorsa sebep çoğu zaman tempo değil, vuruşa düşen nota sayısıdır.</p>')}`),
      step('Rakamların arkasındaki süre', `
        <p>Nota değerleri mutlak süre değil <strong>oran</strong>dır. "Sekizlik kaç saniye?" sorusunun cevabı tempoya bağlıdır. Hesap hep aynıdır: 60'ı BPM'e böl, bir vuruşun süresini bul, sonra vuruşa düşen nota sayısına böl.</p>
        ${table(['Tempo', 'Dörtlük', 'Sekizlik', 'Üçleme', 'Onaltılık'], [60, 100, 120, 180, 212].map(b => [`${b} BPM`, ...[1, 2, 3, 4].map(k => `${Math.round(60000 / b / k)} ms`)]))}
        <p>Bu tablo iki önemli şey anlatır. Birincisi: 212 BPM'de sekizlik çalmak (142 ms), 106 BPM'de onaltılık çalmakla aynı el hızıdır. Hızlı bir şarkıyı yarı tempoda onaltılık olarak düşünmek onu daha az korkutucu yapar.</p>
        <p>İkincisi: 60'tan 100 BPM'e çıkmak elini epey hızlandırır, 180'den 212'ye çıkmak daha küçük bir süre farkıdır, ama elin sınırına yakın olduğun için daha zor gelir. Yüksek hızda bu yüzden daha küçük adımlarla ilerle.</p>`),
      step('Nokta, bağ ve sus', `
        <p>Tab'larda üç işaretle daha karşılaşacaksın:</p>
        <ul>
          <li><dfn>Nokta</dfn> notayı yarısı kadar uzatır. Noktalı dörtlük 1 + ½ = 1,5 vuruştur.</li>
          <li><dfn>Bağ</dfn> iki notayı birleştirir: ikincisine yeniden vurmazsın, tınlamaya devam eder.</li>
          <li><dfn>Sus</dfn> çalmadığın süredir. Riff'lere havasını veren çoğu zaman bu boşluklardır, bu yüzden susturmayı da nota gibi zamanında yap.</li>
        </ul>`),
      step('Üç kalıp: düz, gallop, ters gallop', `
        <p>Metal ve hard rock ritimlerinin büyük kısmı bir vuruşun içini birkaç farklı biçimde doldurmaktan ibarettir. Bir vuruşu dört onaltılık yuvaya böl: <strong>1 · e · ve · a</strong>. Hangi yuvalara vurduğun kalıbı belirler:</p>
        ${table(['Kalıp', '1', 'e', 've', 'a', 'Yapısı'], [
          ['Düz sekizlik', '●', '', '●', '', 'iki sekizlik'],
          ['Düz onaltılık', '●', '●', '●', '●', 'dört onaltılık'],
          ['Gallop', '●', '', '●', '●', 'bir sekizlik, iki onaltılık'],
          ['Ters gallop', '●', '●', '●', '', 'iki onaltılık, bir sekizlik']])}
        ${riff('Düz sekizlik', '6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5')}
        ${riff('Gallop', '6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25')}
        ${riff('Ters gallop', '6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5')}
        <p>Üçü de aynı tempoda, aynı notada. Yalnızca vuruşun içindeki yerleşim değişti ve karakter tümüyle farklılaştı. Çalışırken önce tek vuruşu döngüye al, "bir-ve-a, bir-ve-a" diye söyle, sonra ölçüye yay.</p>
        ${warn('<p>Gallop\'u üçleme gibi çalmak. Üçlemede üç nota <strong>eşit</strong> uzunluktadır. Gallop\'ta ilki ötekilerin iki katıdır. Yavaşta farkı duymazsan hızda hiç oturmaz.</p>')}`),
      step('Senkop: vurguyu beklenmeyen yere koymak', `
        <p>Kulak vurguyu sayılarda bekler. Notayı "ve"ye koyarsan küçük bir sürpriz olur. Buna <dfn>senkop</dfn> denir ve bir riffin insanı sallamasının en yaygın sebebidir. İki örneği karşılaştır, ikisinde de dört nota var:</p>
        ${riff('Hepsi vuruşta', '6.0 6.3 6.5 6.3')}
        ${riff('Aynı notalar, senkoplu', '6.0/1.5 6.3 6.5 6.3/0.5')}
        <p>İkincide ilk nota yarım vuruş uzadı, sonraki üç nota "ve"lere düştü. Say: <strong>BİR</strong> ve iki <strong>VE</strong> üç <strong>VE</strong> dört <strong>VE</strong>. Büyük yazılanlarda vuruyorsun. Senkop çalarken ayağın sayılara vurmayı sürdürmeli. Ayağın notalarla birlikte kayarsa senkop kaybolur, yalnızca yanlış saymış olursun.</p>`),
      step('3/4, 6/8 ve shuffle', `
        <p>Her şey dörtlü gruplardan oluşmaz.</p>
        <ul>
          <li><strong>3/4:</strong> ölçüde üç vuruş. <em>BİR iki üç, BİR iki üç</em>: vals hissi.</li>
          <li><strong>6/8:</strong> altı sekizlik, ama iki büyük vuruş halinde: <em>BİR iki üç DÖRT beş altı</em>. Ağır rock baladlarında sık duyarsın. 3/4 ile aynı sayıda sekizlik içerir; fark vurgunun nerede olduğudur.</li>
          <li><strong>Shuffle:</strong> 4/4'te vuruşu üçe böl ve ortadakini çalma. Sekizlikler "uzun-kısa, uzun-kısa" olur. Blues'un yürüyüşü budur.</li>
        </ul>
        ${riff('Düz sekizlikler', '5.0/0.5 5.0/0.5 5.4/0.5 5.0/0.5 5.0/0.5 5.0/0.5 5.4/0.5 5.0/0.5')}
        ${riff('Aynı notalar, shuffle', '5.0/0.667 5.0/0.333 5.4/0.667 5.0/0.333 5.0/0.667 5.0/0.333 5.4/0.667 5.0/0.333')}
        <p>Tab'ın üstünde "swing" ya da "shuffle" yazıyorsa sekizlikler düz yazılmış olsa bile uzun-kısa çalınır.</p>`),
      step('Vuruş kalıbı: elin bir sarkaç', `
        <p>Ritim gitarda pena elin sürekli aşağı yukarı sallanır. Sayılar (1, 2, 3, 4) hep <strong>aşağı</strong>, "ve"ler hep <strong>yukarı</strong> denk gelir. Kalıp dediğimiz şey, elin hangi geçişlerde tele değdiğidir. Yukarıdaki kutularda kapalı olanlarda elin yine hareket eder ama tele değmez.</p>
        ${warn('<p>Çalınmayan vuruşta eli durdurmak. Durunca bir sonrakine geç kalırsın ve kalıp tökezler. Önce bütün teller susturulmuşken yalnızca hareketi çalış.</p>')}
        ${think('4/4\'lük bir ölçüde iki dörtlük çaldın. Kalan yeri sekizliklerle doldurursan kaç sekizlik gerekir?', 'Dört. İki dörtlük iki vuruş eder, geriye iki vuruş kalır. Her vuruşa iki sekizlik sığar.')}`),
      step('Yeni bir riffin ritmini çözmek', `
        <p>Tab'da perde sayıları kolay okunur, asıl zorluk çoğu zaman ritimdedir. Şu sırayla ilerle:</p>
        <ol>
          <li><strong>Notaları unut.</strong> Bütün telleri sol elinle sustur, yalnızca ritmi çalacaksın.</li>
          <li><strong>En küçük değeri bul.</strong> Ölçüde onaltılık varsa her şeyi "1 e ve a" ile say. Yoksa "1 ve" yeter.</li>
          <li><strong>Vuruşlara ayır.</strong> Her vuruşun başladığı notayı işaretle. Bir ölçüde dört tane bulmalısın.</li>
          <li><strong>Tek vuruş çal, dur.</strong> Sonra iki vuruş. Sonra ölçünün tamamı.</li>
          <li><strong>Şimdi perdeleri ekle.</strong> Ritim ağzında hazır olduğu için sol elin yalnızca onu izler.</li>
        </ol>
        ${riff('Birlikte çözelim', '6.0/0.5 6.0/0.25 6.0/0.25 6.3 6.0/0.5 6.0/0.25 6.0/0.25 6.5/0.5 6.3/0.5')}
        <p>En küçük değer onaltılık. Vuruşlar: <em>gallop · uzun nota · gallop · iki sekizlik</em>. "Bir-ve-a, iki, üç-ve-a, dört-ve". Dört vuruş, dört tanıdık parça. Karmaşık görünen riffler de neredeyse hep böyle, bildiğin parçaların sırasıdır.</p>`),
      step('Kendini yokla', review(
        ['90 BPM\'de bir vuruş kaç saniyedir?', '60 / 90 = yaklaşık 0,67 saniye.'],
        ['Şarkı aynı tempoda kalıp dörtlükten onaltılığa geçerse ne olur?', 'Nabız aynı kalır, vuruş başına 1 yerine 4 nota çalarsın. Elin 4 kat hızlanır, şarkı hızlanmaz.'],
        ['Noktalı ikilik kaç vuruştur?', '2 + 1 = 3 vuruş. Nokta notanın yarısını ekler.'],
        ['Gallop hangi yuvalara vurur?', '1, "ve" ve "a". Yalnızca "e" boş kalır.'],
        ['Bir şarkıda 1\'in nerede olduğunu kaybettin. Nasıl bulursun?', 'Trampet genellikle 2 ve 4\'tedir. Akorun değiştiği yer de çoğunlukla 1\'dir.'])),
    ],
    practice: () => [
      'Yukarıda tempoyu 70 BPM yap, telleri sustur, yalnızca ritme odaklan.',
      'Dörtlük, sekizlik, üçleme ve onaltılığı sırayla dörder ölçü çal, yüksek sesle say.',
      'Sekizlikten üçlemeye geçişte durma; en zor yer orasıdır.',
      'Son olarak bir akor bas ve kutularda kurduğun kalıbı döngüyle birlikte çal.',
    ],
    summary: () => ['Vuruş nabızdır, tempo nabzın hızı, ölçü vuruşların grubudur.', 'Küçük değer daha hızlı şarkı değil, vuruş başına daha çok nota demektir.', 'Sus da sayılır.', 'Sayılar aşağı, "ve"ler yukarı; el hiç durmaz.'],
  },

  aralik: {
    goals: ['İki nota arasını doğru saymak', 'Aralık adlarının nereden geldiğini açıklamak', 'Üçlü, beşli ve oktavı kulakla ayırmak'],
    before: () => [
      step('Müzik notalarda değil, aralarındadır', `
        <p>Bir melodiyi üç perde yukarıdan çalsan yine tanırsın. Bütün notalar değişti, ama aralarındaki <strong>uzaklıklar</strong> aynı kaldı. Tanıdığın şey o uzaklıklardır. İki nota arasındaki uzaklığa <dfn>aralık</dfn> denir.</p>
        ${listens(listen('Bir melodi', [[52], 1], [[55], 1], [[57], 2]), listen('Aynı melodi, 3 perde yukarıda', [[55], 1], [[58], 1], [[60], 2]))}`),
      step('Yan yana ve üst üste', `
        <p>İki notayı <strong>art arda</strong> çalarsan melodinin bir adımını, <strong>aynı anda</strong> çalarsan akorun bir parçasını duyarsın. Aralık ikisinde de aynıdır, ama kulak farklı şeyler fark eder.</p>
        ${listens(listen('5 perde, art arda', [[45], 1], [[50], 2]), listen('5 perde, birlikte', [[45, 50], 3]))}
        <p>Art arda çalınan aralıkta <em>hareketi</em> duyarsın: küçük aralıklar yürümek, büyük aralıklar sıçramak gibidir. Söylenmesi kolay melodiler çoğunlukla küçük adımlarla ilerler, en dikkat çeken yerde bir kez sıçrar. Birlikte çalınan aralıkta ise <em>rengi</em> duyarsın: uyumlu mu, sürtünüyor mu?</p>
        <p>Bu dersin sonunda bir tab'a bakıp yalnızca sayılar değil, "burada küçük üçlü çıkıyor, burada beşliye sıçrıyor" görmeye başlayacaksın. Şekiller tekrar ettiği için ezber de kısalır.</p>`),
      step('Aralığın adı nasıl konur?', `
        <p>Ad iki parçadan oluşur: bir <strong>sayı</strong> (ikili, üçlü, beşli) ve bir <strong>tür</strong> (büyük, küçük, tam).</p>
        <p><strong>Sayı</strong> için harfleri say, başlangıcı da dahil et. ${n('C')}'den ${n('E')}'ye: ${list('C', 'D', 'E')}, üç harf, demek ki <em>üçlü</em>.</p>
        <p><strong>Tür</strong> için perdeleri say, bu kez başlangıcı sayma. ${n('C')}–${n('E')} 4 perde, ${n('D')}–${n('F')} ise 3 perdedir. İkisi de üçlüdür ama biri geniş biri dardır: <strong>büyük üçlü</strong> ve <strong>küçük üçlü</strong>.</p>
        ${warn(`<p>Perde sayarken başlangıç notasına "1" demek. Basılı olduğun perde 0'dır, saymaya bir sonrakinden başla. ${n('A')}'dan ${n('E')}'ye 7 perde vardır, 8 değil.</p>`)}
        <p>Aşağıda uzaklığı 0'dan 12'ye kaydır. Her durakta dinle ve bir kelimeyle tarif et: tatlı mı, boş mu, gergin mi?</p>`),
      step('"Büyük, küçük, tam" ne demek?', `
        <p>Türleri ezberlemeden önce neden üç ayrı kelime olduğunu görelim. İkili, üçlü, altılı ve yedilinin <strong>iki sıradan hali</strong> vardır, geniş olana <dfn>büyük</dfn>, bir perde dar olana <dfn>küçük</dfn> denir. Dörtlü, beşli ve oktavın ise tek bir sıradan hali vardır, bunlara <dfn>tam</dfn> denir.</p>
        ${table(['Sayı', 'Küçük', 'Büyük', 'Tam'], [['İkili', '1', '2', ''], ['Üçlü', '3', '4', ''], ['Dörtlü', '', '', '5'], ['Beşli', '', '', '7'], ['Altılı', '8', '9', ''], ['Yedili', '10', '11', ''], ['Oktav', '', '', '12']])}
        <p>Tabloda yalnızca 6 eksik. 6 perdelik aralık oktavın tam ortasıdır ve <dfn>triton</dfn> adıyla anılır. Harflere göre iki adı olabilir: ${n('F')}–${n('B')} dört harf kapsar, tam dörtlüden bir perde geniştir, <strong>artık dörtlü</strong> denir. ${n('B')}–${n('F')} beş harf kapsar, tam beşliden bir perde dardır, <strong>eksik beşli</strong> denir. İkisi de 6 perdedir.</p>
        ${example(`<p>${n('A')} ile üstündeki ${n('F')} arası nedir?</p>
          <ol><li>Harfleri say: ${list('A', 'B', 'C', 'D', 'E', 'F')}. Altı harf, demek ki altılı.</li>
          <li>Perdeleri say: ${n('A')}'dan ${n('E')}'ye 7, bir de ${n('F')} için 1. Toplam 8.</li>
          <li>Altılının küçüğü 8, büyüğü 9. Sonuç: <strong>küçük altılı</strong>.</li></ol>`)}`),
    ],
    after: () => [
      step('Neden bazıları uyumlu, bazıları gergin?', `
        <p>İki ses birlikte çalınca titreşimleri üst üste biner. Titreşimlerin oranı basitse ortak dalga sık sık aynı noktaya döner ve kulak bunu <strong>kaynaşmış</strong> duyar: oktavda oran 2:1, tam beşlide yaklaşık 3:2, tam dörtlüde yaklaşık 4:3. Oran karmaşıklaştıkça dalga düzensizleşir ve <strong>gerilim</strong> duyarsın.</p>
        <p>Gerilim kötü değildir. Müzik, gerilim yaratıp çözmekle ilerler. Yalnızca uyumlu aralıklardan oluşan bir şarkı düz duyulurdu.</p>`),
      step('Uyumun arkasındaki sebep: doğuşkanlar', `
        <p>İlk derste bir telin tek bir ses değil, bir ses <em>demeti</em> ürettiğini gördün: 110 Hz'lik telde 220, 330, 440, 550 Hz'lik doğuşkanlar da var. Şimdi üstüne tam beşlisini (yaklaşık 165 Hz) ekle. Onun doğuşkanları 330, 495, 660 Hz'dir.</p>
        <p><strong>330 iki listede de var.</strong> 660 da öyle. İki sesin parçaları birbirinin üstüne oturur, kulak "bunlar birbirine ait" der. Yarım ses arayla çalınan iki notada ise doğuşkanlar birbirine çok yakın ama farklı yerlere düşer ve birbirini dalgalandırır. O pürüzlü, titreşen his buradan gelir.</p>
        ${figure(twoWaves(7), 'Tam beşli: birleşik dalga düzenli aralıklarla aynı şekle dönüyor.')}
        ${figure(twoWaves(1), 'Küçük ikili: dalga uzun süre tekrar etmiyor, şişip sönüyor.')}
        <p>Distortion doğuşkanları güçlendirir ve yenilerini ekler. Bu yüzden temiz tonda tatlı gelen bir üçlü, yüksek gain'de çamurlaşabilir. Beşli ise zaten iyi örtüştüğü için ayakta kalır. Metal ritim gitarının power chord üstüne kurulmasının sebebi alışkanlık değil, fiziktir.</p>`),
      step('Tanıman gereken altı aralık', `
        ${table(['Aralık', 'Perde', 'Karakter', 'Dinle'], [[3, 'hüzünlü, koyu'], [4, 'parlak, mutlu'], [5, 'açık, askıda'], [6, 'gergin, tekinsiz'], [7, 'güçlü, boş'], [12, 'aynı nota']]
          .map(([s, feel]) => [INTERVALS[s], s, feel, listen('Dinle', [[45], 1], [[45 + s], 1], [[45, 45 + s], 2])]))}
        <p>Tatları kelimeyle ezberlemek yerine tanıdık bir şarkının ilk iki notasına bağlamak çok işe yarar. Kendi bildiğin şarkılardan bul.</p>`),
      step('On iki aralığın tamamı', `
        <p>Altısını tanımak günlük iş için yeter, ama bütün resmi bir kez görmende yarar var. Her birini dinle, tek kelimelik kendi tanımını bul:</p>
        ${table(['Perde', 'Ad', 'Nerede duyarsın', 'Dinle'], [
          'Metal ve film müziğinde tehdit havası', 'Gamda sıradan yürüyüş adımı', 'Minör akorun rengi', 'Majör akorun rengi', 'Akort farkı, açık riffler', 'Gergin, karanlık riffler; dominant 7 akorunun içi', 'Power chord', 'Hüzünlü, geniş sıçrama', 'Sıcak, geniş sıçrama', 'Blues ve dominant 7 akoru', 'Maj7 akorunun buğulu rengi', 'Aynı nota, bir kat yukarıda',
        ].map((use, i) => [i + 1, INTERVALS[i + 1], use, listen('Dinle', [[45], 0.8], [[46 + i], 0.8], [[45, 46 + i], 2])]))}`),
      step('Ters çevirme: bir öğren, iki bil', `
        <p>${n('C')} aşağıda, ${n('E')} yukarıdaysa ara 4 perdedir, büyük üçlü. Şimdi alttaki ${n('C')}'yi bir oktav yukarı al: ${n('E')} aşağıda, ${n('C')} yukarıda kalır. Aynı iki nota, ama ara artık 8 perde, yani küçük altılı. Buna aralığın <dfn>çevrimi</dfn> denir.</p>
        ${listens(listen(`${n('C')}–${n('E')}: büyük üçlü`, [[48], 1], [[52], 1], [[48, 52], 2]), listen(`${n('E')}–${n('C')}: küçük altılı`, [[52], 1], [[60], 1], [[52, 60], 2]))}
        <p>İki kural her zaman geçerlidir: <strong>perdelerin toplamı 12</strong>, <strong>sayıların toplamı 9</strong> eder. Büyük küçüğe döner, tam ise tam kalır.</p>
        ${table(['Aralık', 'Çevrimi', 'Perdeler'], [['Büyük üçlü', 'Küçük altılı', '4 + 8'], ['Küçük üçlü', 'Büyük altılı', '3 + 9'], ['Tam dörtlü', 'Tam beşli', '5 + 7'], ['Triton', 'Triton', '6 + 6']])}
        <p>Ne işe yarar? Tam dörtlü, ters çevrilmiş power chord'dur. Aynı perdede yan yana iki tele birden basınca (örneğin 5. ve 4. tel, 5. perde) dörtlü çıkar. Kök bu kez üstteki notadır. Pek çok rock riffi bu iki parmaklık şekille yazılmıştır.</p>
        ${riff('Dörtlülerle küçük bir riff', '5.5+4.5 5.3+4.3 5.5+4.5/2')}`),
      step('Aralıklar gitarda birer şekildir', `
        <p>Şekli öğrendiğinde perde saymazsın. Tam beşli: <strong>bir ince tel, iki perde yukarı</strong>. Kök ile beşliyi birlikte çalınca power chord elde edersin. Oktav: iki ince tel, iki perde yukarı.</p>
        ${example(`<p>6. tel 5. perde ${n('A')}, 5. tel 7. perde ${n('E')}: ${n('A')}5 power chord. Şekli iki perde yukarı kaydır, ${n('B')}5 olur. Aralık değişmediği için karakter de değişmez.</p>`)}
        <p>Tek pürüz 3. ile 2. tel arasıdır. Öteki komşu teller 5 perde aralıklıyken bu ikisi 4 perdedir, bu yüzden şekil oradan geçerken bir perde yukarı kayar.</p>
        ${think(`${n('G')} ile üstündeki ${n('B')} arasındaki aralığın adı ne?`, `Harfler: ${list('G', 'A', 'B')}, üç harf, yani üçlü. Perde sayısı 4, yani büyük. Cevap: büyük üçlü.`)}`),
      step('Şekil sözlüğü', `
        <p>Bir notadan bir ince tele geçince 5 perde kazanırsın. İstediğin aralık 5'ten küçükse geri, büyükse ileri gidersin. Bütün şekiller bu tek cümleden çıkar:</p>
        ${table(['Aralık', 'Bir ince telde', '3. telden 2. tele geçerken'], [['Küçük üçlü (3)', '2 perde geri', '1 perde geri'], ['Büyük üçlü (4)', '1 perde geri', 'aynı perde'], ['Tam dörtlü (5)', 'aynı perde', '1 perde ileri'], ['Triton (6)', '1 perde ileri', '2 perde ileri'], ['Tam beşli (7)', '2 perde ileri', '3 perde ileri'], ['Küçük altılı (8)', '3 perde ileri', '4 perde ileri']])}
        ${figure(fretboard(new Map([[9, { cls: 'd1', text: n('A') }], [0, { cls: 'd3', text: '3' }], [1, { cls: 'd3', text: '4' }], [2, { cls: 'dx', text: '5' }], [4, { cls: 'd5', text: '7' }]]), { span: [3, 7] }),
          `Turuncu ${n('A')} noktalarını kök al. Üstlerindeki sayılar kökten kaç perde uzakta olduklarını söyler. 6. tel 5. perdeden başlayıp şekilleri tek tek bul.`)}
        <p>Bir riffi bu gözle okuyalım:</p>
        ${riff('Riff', '6.0 6.3 6.5 5.2 | 6.0 6.3 6.6/0.5 6.5/1.5')}
        <p>Kök boş ${n('E')}. 3. perde küçük üçlü, 5. perde tam dörtlü. 5. telin 2. perdesi bir ince tel ve iki perde ileri: tam beşli. İkinci ölçüde 6. perde triton, hemen ardından dörtlüye çözülüyor. Artık riff "0 3 5 2 0 3 6 5" değil, <strong>"kök, küçük üçlü, dörtlü, beşli; sonra gerilim ve çözülme"</strong>. Bu cümleyi başka bir perdeden başlatıp aynen çalabilirsin.</p>`),
      step('Kulağını eğitmek', `
        <p>Aralık tanımak yetenek değil alışkanlıktır. Günde beş dakika, şu sırayla:</p>
        <ol>
          <li><strong>İki seçenekle başla.</strong> Yalnızca küçük ve büyük üçlüyü ayır. On denemede dokuz doğru olunca sıradakini ekle.</li>
          <li><strong>Söyle.</strong> Kökü çal, hedefi önce ağzınla mırıldan, sonra gitarda kontrol et. Kulağı en hızlı geliştiren şey budur.</li>
          <li><strong>Şarkıya bağla.</strong> Her aralık için iyi bildiğin bir şarkının ilk iki notasını bul ve listeni kendin yap. Başkasının listesi sana yapışmaz.</li>
          <li><strong>İnerken de çalış.</strong> Aynı aralık aşağı doğru oldukça farklı duyulur.</li>
        </ol>
        <p>Bu sayfanın altındaki alıştırmada dinleme soruları var. İlk günlerde yarısını bile bilememek olağandır.</p>`),
      step('Kendini yokla', review(
        [`${n('D')} ile üstündeki ${n('A')} arası nedir?`, `Harfler ${list('D', 'E', 'F', 'G', 'A')}: beşli. Perde sayısı 7: tam beşli.`],
        ['Küçük üçlü ile büyük üçlü arasındaki fark kaç perdedir?', 'Bir. 3 ve 4 perde.'],
        ['Büyük altılının çevrimi nedir?', '9 perdenin tamamlayıcısı 3 perde: küçük üçlü.'],
        ['4. telde 7. perdeden tam beşli yukarısı 3. telde nerededir?', '9. perdede. Bir ince tel, iki perde ileri.'],
        ['Power chord yüksek gain\'de neden temiz kalır?', 'Kök ile tam beşlinin doğuşkanları büyük ölçüde örtüşür, distortion bunları güçlendirince sürtünme az olur.'])),
    ],
    practice: () => [
      '6. telde bir kök seç, 5. telde iki perde yukarısını bul: power chord. Beş farklı perdede çal.',
      'Üstteki parmağı bir perde geri çek: triton. Gerilimi dinle, sonra beşliye dönüp çözülmeyi duy.',
      'Tek telde bir nota çal, önce 3 sonra 4 perde yukarısını çal. Hüzünlü ile parlak farkını ayırana kadar tekrarla.',
    ],
    summary: () => ['Aralık iki nota arasındaki uzaklıktır; melodiyi tanıtan odur.', 'Sayı harflerden (başlangıç dahil), tür perdelerden (başlangıç hariç) çıkar.', 'Küçük üçlü 3, büyük üçlü 4, tam beşli 7, oktav 12 perde.', 'Aralık gitarda kaydırılabilen bir şekildir.'],
  },

  major: {
    goals: ['Herhangi bir notadan majör gam kurmak', 'Ton ve derece kavramlarını açıklamak', 'Bir notaya neden ♯ ya da ♭ dendiğini bilmek'],
    before: () => [
      step('Gam nedir?', `
        <p>12 notanın hepsini rastgele çalarsan kulak bir merkez bulamaz. Şarkılar genellikle bunların içinden seçilmiş bir takımla yazılır. Sıraya dizilmiş bu takıma <dfn>gam</dfn> denir. Majör gam yedi notalıdır ve parlak, oturmuş bir karakteri vardır.</p>
        ${listens(listen('12 notanın hepsi', ...range(48, 60).map(m => [[m], 0.4])), listen('Majör gam', ...scaleSteps('C', 'major')))}
        <p>Büyük olasılıkla ikincisini tanıdın: do re mi fa sol la si do.</p>`),
      step('Formül: T T Y T T T Y', `
        <p>Gamı gam yapan notaların adı değil, aralarındaki adımlardır. Majör gam her zaman aynı adımlarla çıkar: <strong>Tam Tam Yarım Tam Tam Tam Yarım</strong>. Gitarda perde olarak 2 2 1 2 2 2 1.</p>
        ${example(`<p>${n('G')} majörü kuralım. ${n('G')}'den başla ve formülü uygula:</p>
          ${table(['Adım', '', 'T', 'T', 'Y', 'T', 'T', 'T', 'Y'], [['Nota', ...['G', 'A', 'B', 'C', 'D', 'E', 'F#', 'G'].map(n)]])}
          <p>${n('E')}'den bir tam ses yukarısı ${n('F')} değil ${n('F#')}'dir, çünkü ${n('E')}–${n('F')} arası yalnızca yarım sestir. ${n('G')} majörde bir diyez olmasının sebebi budur. Kimse diyezi oraya keyfinden koymadı, formül gerektirdi.</p>
          ${listens(listen(`${n('G')} majör`, ...scaleSteps('G', 'major')))}`)}
        <p>Aşağıda tonu değiştir. Notalar değişir, <strong>merdivenin şekli hiç değişmez.</strong></p>`),
      step('Merdivenin gizli simetrisi', `
        <p>Yedi harfi ezberlemek yerine formülün içindeki düzeni gör: <strong>T T Y</strong> · T · <strong>T T Y</strong>. Aynı dört notalık parça iki kez geçer, aralarında bir tam ses vardır.</p>
        ${table(['', '1. yarı', 'Köprü', '2. yarı'], [['Adımlar', 'T T Y', 'T', 'T T Y'], [`${n('C')} majör`, list('C', 'D', 'E', 'F'), '', list('G', 'A', 'B', 'C')], [`${n('G')} majör`, list('G', 'A', 'B', 'C'), '', list('D', 'E', 'F#', 'G')]])}
        <p>Tabloya dikkatli bak: ${n('C')} majörün ikinci yarısı, ${n('G')} majörün <strong>birinci yarısıyla aynı.</strong> Yani iki gam birbirine zincir gibi bağlanıyor. 9. dersteki beşli çemberi bu bağlantının ta kendisi.</p>
        <p>Gitarda da işine yarar. Tek telde 0-2-4-5 perdelik bir şekil öğren. Bir ince tele geçip iki perde ileriden aynı şekli tekrarla, majör gam tamamlanır:</p>
        ${riff(`${n('C')} majör, iki eş parça`, '5.3 5.5 5.7 5.8 | 4.5 4.7 4.9 4.10')}`),
      step('İkinci örnek: dört diyezli bir gam', `
        <p>${n('G')} majör tek diyezle kolaydı. Şimdi ${n('E')} majörü baştan sona birlikte kuralım. Her adımda yüksek sesle söyle:</p>
        <ol>
          <li>Başlangıç <strong>${n('E')}</strong>.</li>
          <li>Tam ses: iki perde. ${n('E')} → ${n('F')} → <strong>${n('F#')}</strong>. İlk perdede ${n('F')} geldi, çünkü arada nota yok.</li>
          <li>Tam ses: ${n('F#')} → ${n('G')} → <strong>${n('G#')}</strong>.</li>
          <li>Yarım ses: ${n('G#')} → <strong>${n('A')}</strong>.</li>
          <li>Tam ses: ${n('A')} → ${n('A#')} → <strong>${n('B')}</strong>.</li>
          <li>Tam ses: ${n('B')} → ${n('C')} → <strong>${n('C#')}</strong>.</li>
          <li>Tam ses: ${n('C#')} → ${n('D')} → <strong>${n('D#')}</strong>.</li>
          <li>Yarım ses: ${n('D#')} → <strong>${n('E')}</strong>. Eve döndük, hesap doğru.</li>
        </ol>
        <p>Son adımın köke denk gelmesi senin sağlamandır. Gelmiyorsa yolda bir yerde yanlış saymışsındır, büyük olasılıkla ${n('E')}–${n('F')} ya da ${n('B')}–${n('C')} geçişinde.</p>
        ${riff(`${n('E')} majör, tek telde`, '6.0 6.2 6.4 6.5 | 6.7 6.9 6.11 6.12')}
        <p>Gitarda en sık karşılaşacağın tonlar:</p>
        ${table(['Ton', 'Notalar'], [0, 7, 2, 9, 4, 5].map(pc => [`${n(scaleOf(pc, 'major')[0].name)} majör`, names(scaleOf(pc, 'major'))]))}`),
    ],
    after: () => [
      step('Ton: "ev" hissi', `
        <p>Gamın başladığı notaya <dfn>kök</dfn>, şarkının bu nota çevresinde kurulmasına <dfn>ton</dfn> denir. Kök, müziğin dinlendiği yerdir. Bunu anlatmak yerine duyurmak daha kolay: ilk örnek 7. notada kalıyor, ikincisi eve dönüyor.</p>
        ${listens(listen('7. notada kal', ...scaleSteps('C', 'major').slice(0, 7)), listen('Eve dön', ...scaleSteps('C', 'major')))}
        <p>İlkinde "devamı nerede?" diye bir rahatsızlık duyduysan ton duygusunu zaten biliyorsun. Teori yalnızca ona ad veriyor.</p>`),
      step('Dereceler: her tonda geçerli dil', `
        <p>Notaları gamdaki sırasına göre numaralandırırız: kök 1, sonraki 2 ve böyle gider. Bu numaralara <dfn>derece</dfn> denir. ${n('C')} majörde 5. derece ${n('G')}, ${n('G')} majörde ${n('D')}'dir. Notalar farklı, <strong>görevleri aynıdır.</strong></p>
        <p>Dereceyle düşünürsen bir şeyi bir kez öğrenir, 12 tonda kullanırsın. Yukarıda "Noktalarda" menüsünden Derece'yi seç ve tonu değiştir: kalıp bütün halinde kayar.</p>`),
      step('Her derecenin bir kişiliği var', `
        <p>Yedi nota eşit değildir. Bazıları sağlam durur, bazıları bir yere gitmek ister. Bunu bilirsen bir melodiyi nerede bitireceğini rastgele değil, bilerek seçersin.</p>
        ${table(['Derece', 'Karakteri', 'Nereye gitmek ister'], [['1', 'Ev, tam dinlenme', 'Hiçbir yere'], ['2', 'Hafif, geçici', '1\'e ya da 3\'e'], ['3', 'Tatlı, dengeli; gamın majör olduğunu söyler', 'Kalabilir'], ['4', 'Ağır, aşağı çeker', '3\'e (yarım ses)'], ['5', 'Güçlü, açık; ikinci ev', '1\'e ya da kalır'], ['6', 'Yumuşak, hüzne açık', '5\'e'], ['7', 'En gergin', '1\'e (yarım ses)']])}
        <p>1, 3 ve 5 dinlenme noktalarıdır; bu üçü birlikte tonun ana akorunu oluşturur. 4 ve 7 ise komşularına yarım ses uzaktadır, en güçlü çekim bu iki yerdedir.</p>
        ${listens(listen('5 4 3 2 … bekle … 1', [[55], 1], [[53], 1], [[52], 1], [[50], 3], [[48], 3]))}
        <p>2'de beklerken içinden 1'i söylediğini fark ettin mi? Müzikteki "beklenti" budur. İyi bir melodi beklentiyi kurar, bazen hemen karşılar, bazen geciktirir.</p>`),
      step('Bir melodiyi başka tona taşımak', `
        <p>Dereceler soyut geldiyse bu örnek yerine oturtur. Beethoven'ın "Neşeye Övgü" temasının başı derecelerle şöyledir:</p>
        <p class="chain">3 3 4 5 · 5 4 3 2 · 1 1 2 3 · 3 2 2</p>
        <p>${n('C')} majörde derecelerin yerine notaları koy: ${list('E', 'E', 'F', 'G')}...</p>
        ${riff(`${n('C')} majörde`, '1.0 1.0 1.1 1.3 | 1.3 1.1 1.0 2.3 | 2.1 2.1 2.3 1.0 | 1.0/1.5 2.3/0.5 2.3/2')}
        <p>Şimdi aynı rakamları ${n('G')} majörde oku: ${list('B', 'B', 'C', 'D')}...</p>
        ${riff(`${n('G')} majörde`, '2.0 2.0 2.1 2.3 | 2.3 2.1 2.0 3.2 | 3.0 3.0 3.2 2.0 | 2.0/1.5 3.2/0.5 3.2/2')}
        <p>Perdeler, teller ve notalar değişti. Melodi değişmedi, çünkü dereceler aynı kaldı. Bir şarkıcı "bu bana yüksek" dediğinde yapacağın işlem tam olarak budur.</p>`),
      step('Gam bir melodi değildir', `
        <p>Gamı aşağı yukarı çalmak alfabeyi okumak gibidir: gereklidir ama kimse bunu şiir sanmaz. Gamı müziğe çeviren üç şey vardır: <strong>atlamak, tekrarlamak ve durmak.</strong></p>
        ${riff('Yalnızca gam', '5.3/0.5 5.5/0.5 4.2/0.5 4.3/0.5 4.5/0.5 3.2/0.5 3.4/0.5 3.5/0.5')}
        ${riff('Aynı gamdan bir melodi', '4.2 4.5/0.5 4.5/0.5 4.3 r | 4.2/0.5 4.3/0.5 4.5 3.2/0.5 4.5/1.5')}
        <p>Gamı pozisyon içinde, el kaydırmadan çalmak için de şu iki oktavlık şekle ihtiyacın olacak. ${n('A')} majör, 6. telde 5. perde kök:</p>
        <pre>e|-----------------------------4-5-|
B|-------------------------5-7-----|
G|-------------------4-6-7---------|
D|-------------4-6-7---------------|
A|-------4-5-7---------------------|
E|---5-7---------------------------|</pre>
        <p>Dört perdelik bir alanda duruyorsun, her parmağa bir perde düşüyor. Şekli iki perde geri kaydırırsan ${n('G')} majör, üç perde ileri kaydırırsan ${n('C')} majör olur.</p>`),
      step('Neden bazen ♯, bazen ♭?', `
        <p>Kural: gamdaki yedi notanın her biri <strong>farklı bir harf</strong> alır, hiçbir harf atlanmaz ve tekrarlanmaz.</p>
        ${example(`<p>${n('F')} majör: ${list('F', 'G', 'A')} ve ardından yarım ses. Bu perdeye ${n('A#')} da ${n('Bb')} de denebilir. Ama ${n('A')} harfi zaten kullanıldı, sıra ${n('B')}'de. Bu yüzden adı <strong>${n('Bb')}</strong>.</p>`)}
        ${think(`${n('D')} majörün 3. notası nedir?`, `${n('F#')}. ${n('D')} + tam = ${n('E')}, ${n('E')} + tam = ${n('F#')}. Harfler de sırayla ilerliyor: ${list('D', 'E', 'F#')}.`)}`),
      step('Kendini yokla', review(
        ['Majör gamda yarım sesler hangi dereceler arasındadır?', '3–4 ve 7–8 (yani 7 ile üstteki 1).'],
        [`${n('D')} majörün bütün notaları nelerdir?`, `${names(scaleOf(2, 'major'))}.`],
        ['Bir melodi 7. derecede bitiyor. Dinleyen ne hisseder?', 'Yarım kaldığını. 7, köke yarım ses uzaktadır ve oraya çekilir.'],
        [`${n('C')} majörde 1-3-5 dereceleri hangi notalar? ${n('G')} majörde?`, `${list('C', 'E', 'G')} ve ${list('G', 'B', 'D')}. Notalar farklı, görev aynı: ikisi de tonun ana akorudur.`],
        ['Bir gamda aynı harfin iki kez geçmesi neden istenmez?', 'Yedi derece yedi ayrı harfe karşılık gelsin ve yazıda her derece kendi satırında dursun diye. Karışıklık olmaz.'])),
    ],
    practice: () => [
      `5. telde 3. perdeden (${n('C')}) başla. Tek telde 2-2-1-2-2-2-1 perde ilerle.`,
      'Çıkarken dereceleri say: 1, 2, 3... 7\'de dur, gerilimi duy, sonra 8\'e (yine 1) çık.',
      'Rastgele başka bir perdeden aynı adımları yap. Hangi majör gamı çaldığını başladığın nota söyler.',
    ],
    summary: () => ['Gam, 12 notadan seçilmiş sıralı bir takımdır.', 'Majör: T T Y T T T Y, yani 2 2 1 2 2 2 1 perde.', 'Kök evdir; 7. ses eve çeker.', 'Derece notanın gamdaki görevidir ve her tonda aynıdır.', 'Her harf bir kez kullanılır.'],
  },

  minor: {
    goals: ['Majör ile minörün farkını tek nota üzerinden açıklamak', 'İlgili minörü bulmak', 'Minör pentatonik kutusunu nerede çalacağını bilmek'],
    before: () => [
      step('Tek bir notanın değiştirdiği duygu', `
        <p>Majörün parlaklığı büyük ölçüde <strong>3. sesten</strong> gelir. Onu bir perde indirirsen her şey koyulaşır. İndirilmiş dereceyi ♭3 diye yazarız: "majör gamdakinin yarım ses altı".</p>
        ${listens(listen(`${n('A')} majörün ilk beşi`, ...scaleSteps('A', 'major').slice(0, 5)), listen(`${n('A')} minörün ilk beşi`, ...scaleSteps('A', 'minor').slice(0, 5)))}
        <p><dfn>Doğal minör</dfn> gamda 3. sesle birlikte 6 ve 7 de iner: 1 2 ♭3 4 5 ♭6 ♭7. Adımları T Y T T Y T T'dir.</p>`),
      step('İki gamı yan yana koymak', `
        <p>Aynı kökten iki gam kuralım ve satır satır karşılaştıralım. Kökler aynı olduğu için bunlara <dfn>paralel</dfn> gamlar denir.</p>
        ${table(['Derece', '1', '2', '3', '4', '5', '6', '7'], ['major', 'minor'].map(k => [`${n('A')} ${SCALES[k].name.toLocaleLowerCase('tr')}`, ...scaleOf(9, k).map(x => n(x.name))]))}
        <p>1, 2, 4 ve 5 hiç değişmedi. Bunlar iki gamın ortak iskeletidir. Değişen üç nota (3, 6, 7) birer yarım ses indi. Karakteri iskelet değil bu üçü belirler ve en çok da 3 belirler, çünkü en sık duyulan akorun içindedir.</p>
        ${riff(`${n('A')} majör`, '5.0 5.2 5.4 5.5 | 5.7 5.9 5.11 5.12')}
        ${riff(`${n('A')} doğal minör`, '5.0 5.2 5.3 5.5 | 5.7 5.8 5.10 5.12')}
        <p>"Minör hüzünlüdür" iyi bir başlangıç cümlesidir ama tek doğru değildir. Hızlı ve sert çalınan minör öfkeli, kararlı ya da enerjik duyulur; metalin çoğu minördür. Minörü "hüzün" değil <strong>"koyu renk"</strong> olarak düşünmek daha isabetlidir. Duyguyu tempo, ton ve ritim birlikte kurar.</p>`),
      step('İlgili minör: aynı notalar, başka ev', `
        ${table(['Gam', 'Notalar', 'Ev'], [[`${n('C')} majör`, list('C', 'D', 'E', 'F', 'G', 'A', 'B'), n('C')], [`${n('A')} minör`, list('A', 'B', 'C', 'D', 'E', 'F', 'G'), n('A')]])}
        <p>İki satırda da aynı yedi nota var. Fark, müziğin nerede dinlendiğidir. Bu iki gama birbirinin <dfn>ilgilisi</dfn> denir.</p>
        <p>Bulmak kolay: majörün 6. sesi ilgili minörün köküdür. Gitarda majör kökten <strong>3 perde geri</strong> git.</p>
        ${listens(listen(`${n('C')} majör`, ...scaleSteps('C', 'major')), listen(`${n('A')} minör`, ...scaleSteps('A', 'minor')))}
        ${think(`${n('G')} majörün ilgili minörü hangisi?`, `${n('E')} minör. 6. telde ${n('G')} 3. perdededir, 3 perde geri boş tel, yani ${n('E')}.`)}
        <p>Şimdi aşağıdaki şeritlere bak. Her satır bir gam, her sütun bir yarım ses. Satırları alt alta karşılaştırınca hangi notanın nereye kaydığını görürsün.</p>`),
      step('Paralel mi, ilgili mi?', `
        <p>İki kavram sık karışır, bir kez netleştirelim:</p>
        ${table(['', 'Ortak olan', 'Farklı olan', `${n('C')} majör için`], [['Paralel minör', 'Kök', 'Üç nota', `${n('C')} minör`], ['İlgili minör', 'Yedi notanın hepsi', 'Kök (ev)', `${n('A')} minör`]])}
        <p>Peki notalar aynıysa bir şarkının ${n('C')} majör mü ${n('A')} minör mü olduğunu nasıl anlarsın? Üç ipucuna bak:</p>
        <ol>
          <li><strong>Son akor.</strong> Şarkı ya da nakarat hangi akorda dinleniyor? Orası büyük olasılıkla evdir.</li>
          <li><strong>İlk ve en sık akor.</strong> Riff hep ${chordName('A', 'min')} etrafında dönüyorsa ev ${n('A')}'dır.</li>
          <li><strong>${n('G#')} var mı?</strong> ${n('A')} minörde eve dönüşü güçlendirmek için 7. ses yarım ses yükseltilir. ${n('C')} majörde bu notanın işi yoktur.</li>
        </ol>
        <p>Bazı şarkılar ikisi arasında gidip gelir: kıta minörde, nakarat ilgili majörde. Nakaratın "aydınlanması" çoğu zaman budur ve bir tek nota bile değişmemiştir.</p>`),
    ],
    after: () => [
      step('Pentatonik neden bu kadar kolay?', `
        <p>"Penta" beş demektir. <dfn>Minör pentatonik</dfn>, doğal minörden 2 ve ♭6'nın çıkarılmış halidir: 1 ♭3 4 5 ♭7. Çıkarılan iki nota, komşusuna yarım ses uzaklıkta olanlardı. Yarım ses komşuluğu en çok gerilim yaratan şey olduğu için, onlar gidince gamda "yanlış" duyulan nota pek kalmaz.</p>
        <p>Rock ve blues'ta ilk solo gamı olarak öğretilmesinin sebebi bu güvenliktir.</p>
        ${listens(listen(`${n('A')} minör pentatonik`, ...scaleSteps('A', 'minorPent')), listen(`${n('A')} blues`, ...scaleSteps('A', 'blues')))}`),
      step('Majör pentatonik: aynı şekil, başka ev', `
        <p>İlgili gam fikri pentatonikte de çalışır. ${n('A')} minör pentatoniğin notaları ${names(scaleOf(9, 'minorPent'))}. Aynı beş notayı ${n('C')} notasından başlatırsan <strong>${n('C')} majör pentatonik</strong> olur: ${list('C', 'D', 'E', 'G', 'A')}, dereceleri 1 2 3 5 6.</p>
        <p>Yani yeni bir şekil öğrenmiyorsun, yalnızca <strong>nerede dinleneceğini</strong> değiştiriyorsun. Aynı kutuyu iki ayrı evle dinle:</p>
        ${listens(listen(`${n('A')} evinde`, [[45, 57], 1], [[60], 1], [[62], 1], [[64], 1], [[62], 1], [[60], 1], [[45, 57], 3]), listen(`${n('C')} evinde`, [[48, 60], 1], [[62], 1], [[64], 1], [[67], 1], [[64], 1], [[62], 1], [[48, 60], 3]))}
        <p>Kural: majör bir tonda çalacaksan, minör pentatonik kutunu kökten <strong>3 perde geriye</strong> koy. ${n('G')} majör üzerinde ${n('E')} minör pentatonik şeklini çalarsın. Country, southern rock ve klasik rock sololarında bu parlak renk çok duyulur.</p>`),
      step('Kutu: elinin altındaki bölge', `
        <p>Gam bütün klavyeye yayılır, ama elin aynı anda 4–5 perdeyi kapsar. Bu bölgeye <dfn>kutu</dfn> (pozisyon) denir. En sık kullanılan ilk kutu, 6. teldeki kökten başlar. ${n('A')} minör pentatonik için 5. perde:</p>
        <pre>e|--5--8--
B|--5--8--
G|--5--7--
D|--5--7--
A|--5--7--
E|--5--8--</pre>
        <p>Her telde iki nota var. Kutuyu iki perde yukarı kaydırırsan ${n('B')} minör pentatonik olur. Yukarıdaki kutu sürgüsünü 7'ye, sonra 9'a getir: bunlar aynı gamın devam eden komşu kutularıdır.</p>
        ${warn('<p>Kutuyu bir hapishane gibi görmek ve hep en kalın telden başlamak. Kutunun içinde köklerin (turuncu) nerede olduğunu öğren; cümlelerini oralarda bitir.</p>')}`),
      step('Beş kutu, tek harita', `
        <p>Pentatoniğin klavyede birbirine kenetlenen beş kutusu vardır. Birinin sağ kenarı, sonrakinin sol kenarıdır. Beşini aynı anda ezberleme; önce birinciyi iyice yerleştir, sonra ikinciye bir köprü kur.</p>
        ${figure(fretboard(noteMap(scaleOf(9, 'minorPent')), { span: [5, 8] }), `1. kutu, ${n('A')} minör: 5–8. perdeler. Kökler 6. tel 5, 4. tel 7, 1. tel 5.`)}
        ${figure(fretboard(noteMap(scaleOf(9, 'minorPent')), { span: [7, 10] }), '2. kutu: 7–10. perdeler. 1. kutunun üst notaları burada alt nota olur.')}
        <p>Köprü için tek bir tel yeter. 3. telde 5 → 7 → 9 kaydırdığında 1. kutudan 2. kutuya geçmiş olursun:</p>
        ${riff('Kutudan kutuya', '4.5/0.5 4.7/0.5 3.5/0.5 3.7/0.5 3.9 2.8 | 2.10/0.5 2.8/0.5 3.9 2.10/2')}
        <p>Solo sırasında elin klavyede yukarı çıktıkça hem ses incelir hem gerilim artar. İyi solocular çoğu zaman pes kutuda başlayıp en yüksek kutuda bitirir, yani kutular arası geçiş aynı zamanda bir hikâye aracıdır.</p>`),
      step('Kutuyu konuşturmak: bend, tekrar, cevap', `
        <p>Beş nota az görünür. Onları müzik yapan, nasıl çaldığındır. En işe yarar üç bend, kutunun belli yerlerinde durur; hepsi bir gam notasından <strong>ötekine</strong> çıkar, bu yüzden doğru duyulur:</p>
        ${table(['Nerede', 'Nereden nereye', 'Ne kadar'], [[`3. tel 7. perde`, `4 → 5 (${n('D')} → ${n('E')})`, '2 perde (tam)'], [`2. tel 8. perde`, `♭7 → 1 (${n('G')} → ${n('A')})`, '2 perde (tam)'], [`1. tel 8. perde`, `♭3'ten hafifçe yukarı`, 'çeyrek ses: blues rengi']])}
        <p>Bend'in doğru yere vardığını kontrol et: önce hedef notayı normal bas ve aklında tut, sonra bend ile aynı sese ulaş. Çoğu bend yetersiz çekildiği için detone duyulur.</p>
        <p>Şimdi bir cümle kur. Kısa bir <strong>soru</strong> çal, biraz bekle, benzer bir <strong>cevap</strong> ver ve kökte bitir:</p>
        ${riff('Soru ve cevap', '2.8/0.5 2.5/0.5 3.7 3.5/0.5 3.7/0.5 r | 2.8/0.5 2.5/0.5 3.7/0.5 3.5/0.5 4.7/2')}
        <p>İki cümlenin başı aynı, sonu farklı. İlki ${n('D')}'de (4) asılı kalıyor, ikincisi ${n('A')}'da (1) kapanıyor. Beş notayla hikâye anlatmanın temel yolu budur.</p>`),
      step('İki renk daha: blues ve armonik minör', `
        <p><strong>Blues</strong> gamı pentatoniğe ♭5 ekler. Bu nota gerilimlidir, üstünde durulmaz; 4 ile 5 arasında geçerken ya da bend ile değilir. Blues'a o "ağlayan" tadı verir.</p>
        <p><strong>Armonik minör</strong>, doğal minörün 7. sesini yarım ses yükseltir. Böylece eve yarım seslik güçlü bir çekim doğar. ♭6 ile 7 arasında açılan geniş adım (3 perde) da o klasik, neoklasik havayı verir.</p>
        ${listens(listen(`${n('A')} armonik minör`, ...scaleSteps('A', 'harmonicMinor')))}`),
      step('Hangi gamı ne zaman?', `
        ${table(['Altta ne var?', 'İlk deneyeceğin gam', 'Neden'], [
          ['Minör akorlu rock ya da metal', 'Minör pentatonik', 'En güvenlisi, her akorda oturur'],
          ['Aynısı, ama daha melodik istiyorsun', 'Doğal minör', '2 ve ♭6 duygusal geçişler verir'],
          ['Power chord riffi, blues havası', 'Blues gamı', '♭5 sertlik katar'],
          ['Minör tonda majör V akoru', 'Armonik minör', 'V akorunun içindeki yükseltilmiş 7 yalnızca burada var'],
          ['Majör akorlu, parlak şarkı', 'Majör pentatonik', 'Majör 3. sesi duyurur']])}
        <p>Bunlar başlangıç noktalarıdır. Bir soloda gamlar arasında geçiş yapılır: cümlenin çoğu pentatonik, duygusal yeri doğal minör, V akorunda bir an armonik minör. Önce pentatoniği sağlam çal; ötekiler ona <strong>birer ikişer nota eklemekten</strong> ibarettir.</p>`),
      step('Kendini yokla', review(
        ['Doğal minörde majöre göre hangi dereceler inmiştir?', '3, 6 ve 7.'],
        [`${n('D')} majörün ilgili minörü nedir?`, `${n('B')} minör. ${n('D')} gamının 6. sesi ${n('B')}.`],
        [`${n('E')} minör pentatonik kutusunu 6. telde kaçıncı perdeden başlatırsın?`, 'Boş telden, ya da bir oktav yukarıda 12. perdeden.'],
        ['Minör pentatonikte hangi iki doğal minör notası yoktur ve neden?', '2 ve ♭6. Komşularına yarım ses uzak oldukları için en çok gerilim yaratan notalar bunlardır.'],
        [`${n('G')} majör bir şarkıda bildiğin minör pentatonik şeklini nereye koyarsın?`, `3 perde geriye, ${n('E')} köküne: boş tel ya da 12. perde.`])),
    ],
    practice: () => [
      `${n('A')} minör pentatonik kutusunu 5. perdede çık ve in. Her telde iki nota.`,
      `Yalnızca kökleri bul: 6. tel 5, 4. tel 7, 1. tel 5. perde. Üçü de ${n('A')}.`,
      'Dört notalık bir cümle uydur ve bir kökte bitir. Sonra aynı cümleyi kökte bitirmeden çal, farkı dinle.',
    ],
    summary: () => ['Majörü minöre çeviren asıl nota 3. sestir.', 'Doğal minör: 1 2 ♭3 4 5 ♭6 ♭7.', 'İlgili minör = majörün 6. sesi, 3 perde geride.', 'Minör pentatonik: 1 ♭3 4 5 ♭7. Kutunun ilk perdesi 6. teldeki köktür.'],
  },

  akor: {
    goals: ['Bir akorun notalarını gamdan çıkarmak', 'Majör ve minör akorun farkını duymak ve göstermek', 'Bir akor şeklini kaydırarak yeni akor bulmak'],
    before: () => [
      step('Akor: aynı anda tınlayan notalar', `
        <p>Şimdiye kadar notaları art arda çaldın. En az üç farklı notayı birlikte tınlattığında <dfn>akor</dfn> elde edersin. Hangi notaların seçileceğinin basit bir kuralı var: <strong>gamdan bir nota al, bir nota atla.</strong></p>
        ${example(`<p>${n('C')} majör gamı: <strong>${n('C')}</strong> ${n('D')} <strong>${n('E')}</strong> ${n('F')} <strong>${n('G')}</strong> ${n('A')} ${n('B')}. Birer atlayınca 1, 3 ve 5. dereceler kalır: ${list('C', 'E', 'G')}. ${n('C')} akoru budur.</p>
          ${listens(listen('Tek tek, sonra birlikte', [[48], 0.8], [[52], 0.8], [[55], 0.8], [[48, 52, 55], 2]))}`)}
        <p>Akorun adını kök verir. 5. ses sağlamlık katar. 3. ses ise karakteri belirler.</p>`),
      step('Üst üste iki üçlü', `
        <p>"Bir al, bir atla" kuralının ne yaptığına yakından bakalım. Gamda birer atlamak her seferinde bir <strong>üçlü</strong> aralık demektir. Demek ki üç sesli akor, üst üste konmuş iki üçlüdür. Üçlünün iki boyu var: küçük (3 perde) ve büyük (4 perde). İki üçlüyü dört farklı biçimde dizebilirsin, bu yüzden dört temel akor türü vardır:</p>
        ${table(['Tür', 'Alttaki + üstteki', 'Kökten uzaklıklar', 'Dinle'], [['maj', '4 + 3', '0, 4, 7'], ['min', '3 + 4', '0, 3, 7'], ['dim', '3 + 3', '0, 3, 6'], ['aug', '4 + 4', '0, 4, 8']]
          .map(([t, sum, far]) => [CHORDS[t].name, sum, far, listen('Dinle', ...far.split(', ').map(x => [[48 + Number(x)], 0.7]), [far.split(', ').map(x => 48 + Number(x)), 2.5])]))}
        <p>Majör ile minörün toplamı aynı, 7 perde: ikisinin de tam beşlisi var, bu yüzden ikisi de sağlam durur. Yalnızca <strong>içindeki sıralama</strong> farklıdır. Eksik akorda beşli 6 perdeye daralır ve akor ayakta duramaz. Artıkta 8 perdeye genişler ve havada asılı kalır.</p>
        <p>Bütün akor dünyası bu mantıkla büyür. Dördüncü bir üçlü eklersen yedili akorlar, bir daha eklersen dokuzlular çıkar.</p>`),
      step('3. ses karar verir', `
        <p>Kök ile 3. ses arası <strong>4 perdeyse majör</strong>, <strong>3 perdeyse minör</strong>. Kök ve 5. ses iki akorda da aynıdır. Yani mutlu ile hüzünlü arasındaki fark tek bir notanın tek bir perde oynamasıdır.</p>
        ${listens(listen(chordName('E', 'maj'), chordStep('E', 'maj', 3)), listen(chordName('E', 'min'), chordStep('E', 'min', 3)))}
        <p>Bunu elinle görebilirsin: açık ${chordName('E', 'maj')} bas, 3. telin 1. perdesindeki parmağını kaldır. ${n('G#')} sesi ${n('G')} oldu, akor ${chordName('E', 'min')} oldu.</p>
        ${warn('<p>"3. ses"i 3. tel ya da 3. perde sanmak. Buradaki 3, notanın <strong>gamdaki sırası</strong>dır. Akor içinde herhangi bir telde bulunabilir.</p>')}
        <p>Aşağıda bir tür seç. Şeritte formülü, saatte şekli, akor şemasında da her parmağın hangi görevi yaptığını göreceksin.</p>`),
      step('Bir akoru sıfırdan kurmak', `
        <p>Elinde yalnızca bir akor adı var ve şemasını bilmiyorsun. Notalarını kendin bulabilirsin. ${chordName('A', 'maj')} akorunu birlikte kuralım:</p>
        <ol>
          <li><strong>Kök:</strong> ${n('A')}.</li>
          <li><strong>3. ses:</strong> majör, demek ki 4 perde yukarı. ${list('A#', 'B', 'C', 'C#')}. Dördüncüsü <strong>${n('C#')}</strong>.</li>
          <li><strong>5. ses:</strong> kökten 7 perde, yani 3. sesten 3 perde daha. ${list('D', 'D#', 'E')}. Sonuç <strong>${n('E')}</strong>.</li>
          <li><strong>Sağlama:</strong> harfler birer atlamalı mı? ${n('A')} (${n('B')}) ${n('C#')} (${n('D')}) ${n('E')}. Evet.</li>
        </ol>
        <p>Minörü için yalnızca 2. adımı 3 perde yap: ${n('C')}. Sonuç ${list('A', 'C', 'E')}.</p>
        <p>Tersini de yapabilirsin, yani notalardan ada gitmek. Diyelim çaldığın teller ${list('G', 'B', 'E')} verdi. Notaları birer atlamalı dizilene kadar çevir: ${list('E', 'G', 'B')}. Oldu. En alttaki ${n('E')} kök, ${n('E')}–${n('G')} arası 3 perde: <strong>${chordName('E', 'min')}</strong>. Şarkı çıkarırken bilmediğin bir akorun adını böyle bulursun.</p>`),
    ],
    after: () => [
      step('Üç notayla neden altı tel çalıyorum?', `
        <p>Çünkü notalar tekrar eder. Açık ${chordName('E', 'maj')} akorunda altı telin sesleri kalından inceye ${['E', 'B', 'E', 'G#', 'B', 'E'].map(n).join(' ')} şeklindedir: üç ${n('E')}, iki ${n('B')}, bir ${n('G#')}. Akoru zenginleştiren bu tekrarlardır. Karakteri taşıyan 3. sesin yalnızca bir telde olduğuna dikkat et; o tel boğulursa akorun majör mü minör mü olduğu anlaşılmaz.</p>`),
      step('Bildiğin açık akorların içini açmak', `
        <p>Yıllardır bastığın şekillerin içinde ne olduğuna bakalım. ✕ çalınmayan teldir:</p>
        ${table(['Akor', '6', '5', '4', '3', '2', '1', 'Görevler (kalından inceye)'], [
          [chordName('C', 'maj'), '✕', ...['C', 'E', 'G', 'C', 'E'].map(n), '1 3 5 1 3'],
          [chordName('G', 'maj'), ...['G', 'B', 'D', 'G', 'B', 'G'].map(n), '1 3 5 1 3 1'],
          [chordName('D', 'maj'), '✕', '✕', ...['D', 'A', 'D', 'F#'].map(n), '1 5 1 3'],
          [chordName('A', 'min'), '✕', ...['A', 'E', 'A', 'C', 'E'].map(n), '1 5 1 ♭3 5'],
          [chordName('E', 'min'), ...['E', 'B', 'E', 'G', 'B', 'E'].map(n), '1 5 1 ♭3 5 1']])}
        <p>Birkaç şey fark edeceksin. Her akorda yalnızca üç farklı nota var. En kalın çalınan ses hep kök; bu yüzden ${chordName('D', 'maj')} akorunda 6. teli çalmamak gerekir. Oradaki ${n('E')} akorda yoktur ve alttan geldiği için her şeyi bulandırır. ✕ işareti "çalmasan da olur" değil, <strong>"çalma"</strong> demektir.</p>
        <p>Bir de ${chordName('A', 'min')} ile ${chordName('C', 'maj')} satırlarına bak: ${n('C')} ve ${n('E')} ikisinde de var. İki akor üç notanın ikisini paylaşıyor. Aralarında geçişin hem kolay hem yumuşak olmasının sebebi budur.</p>`),
      step('Bir şekil, on iki akor', `
        <p>Açık ${chordName('E', 'maj')} şeklini parmağınla bütün tellere basarak yukarı kaydırırsan aralıklar değişmez, yalnızca kök değişir. <dfn>Barre akor</dfn> budur. Akorun adını 6. teldeki nota söyler; 2. dersteki harita burada işe yarar.</p>
        ${example(`<p>${chordName('E', 'maj')} şekli 3. perdede: 6. telin 3. perdesi ${n('G')}, demek ki akor <strong>${n('G')}</strong>. 5. perdede ${n('A')}. Kökü 5. telde olan ${n('A')} şekli de aynı biçimde kayar: 3. perdede ${n('C')}.</p>`)}`),
      step('İki ana şekil arasında seçim yapmak', `
        <p>Kaydırılabilen iki ana şeklin var: kökü 6. telde olan ${n('E')} şekli ve kökü 5. telde olan ${n('A')} şekli. Bir akoru ikisiyle de basabilirsin. ${chordName('C', 'maj')} akoru 6. tel köküyle 8. perdede, 5. tel köküyle 3. perdededir.</p>
        ${figure(`<div class="boxes">${chordShapes(0, 'maj').map(s => chordBox(s, noteMap(chordOf(0, 'maj'), 'degree'))).join('')}</div>`, `${chordName('C', 'maj')} akorunun farklı basılışları. Renkler görevleri gösterir. Şemaya basıp dinle.`)}
        <p>Hangisini seçeceksin? <strong>Bir sonraki akora yakın olanı.</strong> Örneğin ${n('G')} (6. tel, 3. perde) akorundan ${n('C')} akoruna geçiyorsan 5. tel 3. perdedeki şekli kullan: elin hiç kaymaz, yalnızca şekil değişir. 8. perdeye atlamak hem zor hem sesi gereksiz yere inceltir.</p>
        <p>Power chord'da da aynı mantık geçerlidir. Metal riff'lerinde el çoğu zaman üç dört perdelik bir alanda kalır, kökler 6. ve 5. tel arasında paylaştırılır:</p>
        ${riff('Yer değiştirmeden dört power chord', '6.3+5.5 5.3+4.5 6.5+5.7 5.5+4.7')}
        <p>Kökleri oku: ${list('G', 'C', 'A', 'D')}.</p>`),
      step('Çevrim ve eğik çizgili akorlar', `
        <p>Tab'larda ${n('C')}/${n('E')} gibi yazılar görürsün. Çizginin solu akor, sağı <strong>en kalın çalınan notadır.</strong> ${n('C')}/${n('E')}, "${n('C')} akoru çal ama basta ${n('E')} olsun" demektir. Akorun kökten başka bir sesinin basta olmasına <dfn>çevrim</dfn> denir.</p>
        ${listens(listen(`${n('C')} (kök basta)`, [[48, 52, 55, 60, 64], 3]), listen(`${n('C')}/${n('E')} (3. ses basta)`, [[40, 48, 52, 55, 60, 64], 3]), listen(`${n('C')}/${n('G')} (5. ses basta)`, [[43, 48, 52, 55, 60, 64], 3]))}
        <p>Akorun adı ve karakteri aynı kalır, ama duruşu değişir: kök bastayken yere sağlam basar, 3. ses bastayken ilerlemek ister. Besteciler bunu bas çizgisini yürütmek için kullanır. ${n('C')} – ${n('G')}/${n('B')} – ${chordName('A', 'min')} sırasında bas ${list('C', 'B', 'A')} diye basamak basamak iner:</p>
        ${listens(listen('İnen bas', [[48, 52, 55, 60, 64], 2], [[47, 50, 55, 59, 67], 2], [[45, 52, 57, 60, 64], 3]))}`),
      step('Öteki akor türleri ne işe yarar?', `
        ${table(['Tür', 'Formül', 'Etkisi', 'Dinle'], [['dom7', 'Eve dönmek ister; blues\'un temel rengi'], ['maj7', 'Yumuşak, rüya gibi'], ['m7', 'Minörün gevşemiş hali; funk, soul'], ['sus4', '3. ses yerine 4: askıda kalır, çözülmek ister'], ['dim', 'Dar ve gergin; geçiş akoru'], ['aug', 'Genişlemiş, kararsız']]
          .map(([t, feel]) => [CHORDS[t].name, pretty(CHORDS[t].formula), feel, listen(chordName('A', t), chordStep('A', t, 3))]))}
        <p><strong>Power chord</strong> (${n('E')}5 gibi) yalnızca 1 ve 5'ten oluşur. 3. sesi olmadığı için ne majör ne minördür. Distortion ek sesler ürettiğinden üç sesli akorlar yüksek gain'de bulanıklaşabilir; power chord orada net kalır.</p>
        ${think(`${chordName('D', 'min')} akorunun notaları neler?`, `${list('D', 'F', 'A')}. ${n('D')} kök, 3 perde yukarısı ${n('F')} (♭3), kökten 7 perde yukarısı ${n('A')} (5).`)}`),
      step('Yedili akorların içinde ne var?', `
        <p>Üç sesin üstüne bir üçlü daha koyarsan 7. ses gelir. Aynı üç sese iki farklı 7 eklenebilir, sonuç çok farklıdır:</p>
        ${table(['Akor', 'Notalar', 'Ne oldu?'], [['dom7', 'Majör + ♭7. İçinde 3 ile ♭7 arasında bir triton var, bu yüzden huzursuz'], ['maj7', 'Majör + 7. Yedinci ses köke yarım ses uzak, buğulu bir sürtünme verir'], ['m7', 'Minör + ♭7. Yumuşak, çözülme isteği az']].map(([t, why]) => [chordName('C', t), names(chordOf(0, t)), why]))}
        <p>"7" ile "maj7" yazımını karıştırmak çok yaygındır. Yalnızca <strong>7</strong> yazıyorsa ♭7 demektir. Büyük yedi isteniyorsa <strong>maj7</strong> diye açıkça yazılır.</p>
        <p>${chordName('A', 'm7')} akorunun notalarına bak: ${names(chordOf(9, 'm7'))}. Son üçü ${chordName('C', 'maj')} akorunun kendisi! Basçı ${n('A')} çalarken sen yalnızca ${chordName('C', 'maj')} bassan, dinleyen ${chordName('A', 'm7')} duyar. Bir grupta akorun adını tek bir çalgı değil, <strong>herkesin birlikte çaldığı</strong> belirler.</p>`),
      step('Akor yazılarını okumak', `
        <p>Bir akor adının her parçası bir talimattır. Soldan sağa oku:</p>
        ${table(['Yazı', 'Oku', 'Notalar'], [
          ...[['maj', 'ek yoksa majör'], ['min', 'küçük m: minör'], ['dom7', '7: ♭7 eklenir'], ['maj7', 'maj7: büyük 7 eklenir'], ['m7', 'minör + ♭7'], ['sus4', '3 yerine 4']].map(([t, say]) => [chordName('A', t), say, names(chordOf(9, t))]),
          [`${n('A')}5`, 'power chord, 3 yok', list('A', 'E')], [`${n('A')}/${n('C#')}`, `majör, basta ${n('C#')}`, list('C#', 'A', 'E')]])}
        <p>Tanımadığın bir akor görürsen panik yapma: kökü ve majör mü minör mü olduğunu bul, onu çal. Şarkı yine yürür. Ek sesler renk katar, iskelet üç sestedir.</p>`),
      step('Kendini yokla', review(
        [`${chordName('E', 'maj')} akorunun notaları nelerdir?`, `${names(chordOf(4, 'maj'))}: kök, 4 perde, 7 perde.`],
        ['Majör ve minör akorun ortak sesleri hangileridir?', 'Kök ve 5. ses.'],
        [`${n('F')} şeklini 1. perdede bastın. Aynı şekil 6. perdede hangi akor?`, `6. telde 6. perde ${n('A#')}/${n('Bb')}: akor ${n('Bb')}.`],
        ['Bir power chord neden hem majör hem minör şarkıda çalışır?', '3. sesi yoktur. Majör ya da minör olduğunu melodi, bas ya da öteki gitar söyler.'],
        [`${chordName('G', 'dom7')} ile ${chordName('G', 'maj7')} arasındaki fark hangi notadır?`, `${n('F')} ve ${n('F#')}: ilki ♭7, ikincisi büyük 7.`])),
    ],
    practice: () => [
      'Bildiğin bir akoru bas ve telleri tek tek çal. Her telin 1, 3 ya da 5 olduğunu söyle, takılırsan şemaya bak.',
      '3. sesi çalan teli bul, yalnız onu sustur ve akoru yeniden çal. Karakterin kaybolduğunu duy.',
      `${chordName('E', 'maj')} ile ${chordName('E', 'min')} arasında tek parmakla gidip gel.`,
    ],
    summary: () => ['Akor, gamdan birer atlayarak seçilir: 1 3 5.', '3. ses 4 perdeyse majör, 3 perdeyse minör.', 'Barre akor kaydırılmış açık akordur; adını kalın teldeki kök verir.', 'Yedili akor üstüne bir ses daha ekler.'],
  },

  ton: {
    goals: ['Bir tondaki yedi akoru çıkarmak', 'I, IV, V, vi gibi Romen rakamlarını okumak', 'Bir akor yürüyüşünü başka tona taşımak'],
    before: () => [
      step('Bir gamdan yedi akor', `
        <p>Geçen derste 1. notadan başlayıp birer atladın. Aynı şeyi gamın <strong>her notasından</strong> yaparsan yedi akorluk bir aile çıkar. Hepsi aynı yedi notadan kurulduğu için birbirine yakışır.</p>
        ${example(`<p>${n('C')} majör gamı: ${list('C', 'D', 'E', 'F', 'G', 'A', 'B')}</p>
          ${table(['Sıra', 'Birer atla', 'Akor'], diatonicChords(scaleOf(0, 'major')).map(c => [c.numeral, names(c.notes), chordName(c.root, c.type)]))}`)}`),
      step('Neden bazıları minör çıkıyor?', `
        <p>Bunu biz seçmedik, gam belirledi. ${n('C')}–${n('E')} arası 4 perde olduğu için ${n('C')} majör, ${n('D')}–${n('F')} arası 3 perde olduğu için ${chordName('D', 'min')} minör. Majör gamın merdiveni her tonda aynı olduğundan sonuç da hep aynıdır:</p>
        <p class="chain">I · ii · iii · IV · V · vi · vii°</p>
        <p>Bu rakamlara <dfn>akor derecesi</dfn> denir. Büyük Romen rakamı majör, küçük minör, ° eksik akordur. 1, 4 ve 5 majör; 2, 3 ve 6 minör. Bunu ezberlemeye değer.</p>
        <p>Aşağıda akorlara bas, sonra bir yürüyüş seçip çal. Çalarken hangi kutunun yandığını izle.</p>`),
      step('Birlikte çıkaralım: başka bir ton', `
        <p>Tabloyu hazır almak yerine bir kez elle yap, bir daha unutmazsın. ${n('G')} majörü seçelim.</p>
        <ol>
          <li><strong>Gamı yaz:</strong> ${names(scaleOf(7, 'major'))}.</li>
          <li><strong>Her notadan birer atla.</strong> ${n('G')}'den: ${list('G', 'B', 'D')}. ${n('A')}'dan: ${list('A', 'C', 'E')}. ${n('B')} notasından: ${list('B', 'D', 'F#')}. Böyle devam et; gamın sonuna gelince başa dön.</li>
          <li><strong>İlk iki nota arasını say.</strong> ${n('G')}–${n('B')} 4 perde: majör. ${n('A')}–${n('C')} 3 perde: minör. ${n('B')}–${n('D')} 3 perde: minör.</li>
          <li><strong>7. akorda beşliyi de kontrol et.</strong> ${n('F#')}–${n('C')} arası 6 perde, tam beşli değil. Bu yüzden eksik akor.</li>
        </ol>
        ${table(['Derece', 'Notalar', 'Akor'], diatonicChords(scaleOf(7, 'major')).map(c => [c.numeral, names(c.notes), chordName(c.root, c.type)]))}
        <p>Sıra yine majör, minör, minör, majör, majör, minör, eksik çıktı. ${n('C')} majörle aynı. Bu yüzden akor türlerini her tonda yeniden hesaplamana gerek yok: <strong>gamı bil, sırayı uygula.</strong></p>`),
    ],
    after: () => [
      step('Akorların üç görevi', `
        <p>Akor yürüyüşünü küçük bir yolculuk gibi düşün.</p>
        ${table(['Görev', 'Akorlar', 'Hissi'], [['Ev', 'I, vi, iii', 'Dinlenme. I asıl ev, vi onun hüzünlü odası'], ['Yolculuk', 'IV, ii', 'Evden uzaklaşma, hareket'], ['Gerilim', 'V, vii°', 'Eve dönme isteği']])}
        <p>V'in çekimi nereden geliyor? İçinde gamın 7. sesi vardır. O sesin eve yarım ses uzakta olduğunu ve çözülmek istediğini 5. derste duymuştun.</p>
        ${listens(listen('V\'te kal', chordStep('C'), chordStep('F'), chordStep('G', 'maj', 3)), listen('V\'ten I\'e dön', chordStep('C'), chordStep('F'), chordStep('G'), chordStep('C', 'maj', 3)))}
        <p>Bunlar kesin kural değil, eğilimdir. Besteciler beklentiyi bilerek bozar; iii ve vi'nin görevi de şarkıya göre değişebilir.</p>`),
      step('Akorlar birbirine nasıl bağlanır?', `
        <p>İyi bir akor yürüyüşünün akıcı duyulmasının iki sebebi vardır: <strong>ortak notalar</strong> ve <strong>küçük adımlar</strong>. ${n('C')} majörde birkaç geçişe bak:</p>
        ${table(['Geçiş', 'Yerinde kalan', 'Hareket eden'], [
          [`${chordName('C', 'maj')} → ${chordName('A', 'min')}`, list('C', 'E'), `${n('G')} → ${n('A')} (tam ses)`],
          [`${chordName('C', 'maj')} → ${chordName('F', 'maj')}`, n('C'), `${n('E')} → ${n('F')} (yarım), ${n('G')} → ${n('A')} (tam)`],
          [`${chordName('G', 'maj')} → ${chordName('C', 'maj')}`, n('G'), `${n('B')} → ${n('C')} (yarım), ${n('D')} → ${n('E')} (tam)`]])}
        <p>Son satır V'ten I'e dönüştür. ${n('B')}'nin ${n('C')}'ye yarım ses çıkışı kulağa "vardık" der. ${chordName('G', 'maj')} yerine ${chordName('G', 'dom7')} çalarsan bir de ${n('F')} → ${n('E')} yarım ses inişi eklenir ve çekim daha da güçlenir:</p>
        ${listens(listen(`${chordName('G', 'maj')} → ${chordName('C', 'maj')}`, chordStep('G'), chordStep('C', 'maj', 3)), listen(`${chordName('G', 'dom7')} → ${chordName('C', 'maj')}`, chordStep('G', 'dom7'), chordStep('C', 'maj', 3)))}
        <p>İki gitar çalıyorsanız bu bilgiyi hemen kullanabilirsin: biri akorları basarken öteki yalnızca bu hareket eden tek notaları çalsın. Az nota, büyük etki.</p>`),
      step('Cümle sonları: dört bitiş', `
        <p>Konuşmada nokta, virgül ve üç nokta olduğu gibi akorlarda da farklı bitişler vardır. Bir bölümün son iki akoruna <dfn>kadans</dfn> denir:</p>
        ${table(['Bitiş', 'Hissi', 'Dinle'], [
          ['V → I', 'Nokta. Tam kapanış', listen('Dinle', chordStep('F'), chordStep('G'), chordStep('C', 'maj', 3))],
          ['IV → I', 'Yumuşak nokta, "amin" gibi', listen('Dinle', chordStep('C'), chordStep('F'), chordStep('C', 'maj', 3))],
          ['… → V', 'Virgül. Cümle sürecek', listen('Dinle', chordStep('C'), chordStep('F'), chordStep('G', 'maj', 3))],
          ['V → vi', 'Sürpriz. Ev beklerken hüzünlü oda', listen('Dinle', chordStep('F'), chordStep('G'), chordStep('A', 'min', 3))]])}
        <p>Şarkılarda kıta çoğu zaman V'te virgülle biter ki nakarat I'e patlayarak girsin. Döngü halinde çalınan riffli şarkılarda ise bazen bilerek hiç nokta konmaz, müzik sürekli ileri akar.</p>`),
      step('Şarkıyı rakamla okumak', `
        <p>Rakamlar şarkıyı tondan bağımsız kılar. I V vi IV yürüyüşü:</p>
        ${table(['Ton', 'I', 'V', 'vi', 'IV'], ['C', 'G', 'D', 'A'].map(root => {
          const c = diatonicChords(scaleOf(pitchClass(root), 'major'));
          return [`${n(root)} majör`, ...[0, 4, 5, 3].map(i => chordName(c[i].root, c[i].type))];
        }))}
        <p>Bir şarkı sesine yüksek geliyorsa rakamları tut, tonu değiştir. <dfn>Transpoze</dfn> etmek budur.</p>
        ${think(`${n('G')} majörde vi akoru hangisi?`, `${chordName('E', 'min')}. ${n('G')} majörün 6. notası ${n('E')}, 6. derece de her zaman minördür.`)}`),
      step('En çok karşına çıkacak yürüyüşler', `
        <p>Binlerce şarkı birkaç yürüyüşün üstünde durur. Bunları kulağınla tanırsan bir şarkının akorlarını birkaç denemede bulursun. Hepsi ${n('C')} majör ya da ${n('A')} minörde:</p>
        ${table(['Rakamlar', 'Nerede', 'Dinle'], [
          ['I – IV – V – I', 'Blues, rock\'n\'roll, halk müziği', [['C', 'maj'], ['F', 'maj'], ['G', 'maj'], ['C', 'maj']]],
          ['I – V – vi – IV', 'Pop ve rock nakaratları', [['C', 'maj'], ['G', 'maj'], ['A', 'min'], ['F', 'maj']]],
          ['vi – IV – I – V', 'Aynı akorlar, minörden başlayınca daha dramatik', [['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']]],
          ['ii – V – I', 'Caz ve soul', [['D', 'min'], ['G', 'maj'], ['C', 'maj']]],
          ['i – VII – VI – VII', 'Minör rock, metal', [['A', 'min'], ['G', 'maj'], ['F', 'maj'], ['G', 'maj']]],
          ['i – VII – VI – V', 'İnen, dramatik; V majöre çevrilmiş', [['A', 'min'], ['G', 'maj'], ['F', 'maj'], ['E', 'maj']]],
        ].map(([roman, where, chords]) => [roman, where, listen('Dinle', ...chords.map(c => chordStep(...c)))]))}
        <p>İkinci ile üçüncü satırın aynı dört akordan oluştuğuna dikkat et. Yalnızca nereden başladığın değişti ve duygu değişti. Beste yaparken elindeki yürüyüş sıradan geliyorsa ilk iş akor değiştirmek değil, <strong>başlangıcı kaydırmayı</strong> denemek olsun.</p>`),
      step('Minör tonda V', `
        <p>Doğal minörün 5. akoru minör çıkar (v) ve eve zayıf çeker. Bu yüzden birçok şarkıda majöre çevrilir. ${chordName('A', 'min')} tonunda ${chordName('E', 'min')} yerine ${chordName('E', 'maj')} duyarsan sebebi budur: ${n('G')} yerine ${n('G#')} gelir ve ${n('A')}'ya yarım ses kalır. Armonik minör gamı da bu ihtiyaçtan doğmuştur.</p>
        ${listens(listen(`${chordName('E', 'min')} → ${chordName('A', 'min')}`, chordStep('E', 'min'), chordStep('A', 'min', 3)), listen(`${chordName('E', 'maj')} → ${chordName('A', 'min')}`, chordStep('E', 'maj'), chordStep('A', 'min', 3)))}
        ${warn('<p>Bir şarkıda aile dışından akor görünce "yanlış" sanmak. Aile başlangıç noktasıdır. Dışarıdan gelen akor çoğu zaman şarkının en dikkat çeken yeridir.</p>')}`),
      step('Riffler de aynı dili konuşur', `
        <p>"Ben akor değil riff çalıyorum" diyebilirsin. Power chord riffleri de aynı ailenin kökleri üstünde yürür. ${n('E')} minörün ailesinde ${n('E')} (i), ${n('G')} (III), ${n('A')} (iv), ${n('C')} (VI) ve ${n('D')} (VII) vardır:</p>
        ${riff('i – VI – VII – i', '6.0+5.2/0.5 6.0/0.5 6.0/0.5 6.0/0.5 5.3+4.5 5.5+4.7 | 6.0+5.2/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0+5.2/2')}
        <p>Bu riffi rakamlarla düşünürsen ${n('A')} minöre taşımak bir saniye sürer: kökler ${list('A', 'F', 'G')} olur.</p>
        <p>Metalde sık duyduğun bir şey daha var: gamda <strong>olmayan</strong> kökler. ${n('E')} üzerinde ${n('F')}5 (♭II) ya da ${n('Bb')}5 (♭V) çalmak bilerek seçilmiş bir gerilimdir. Aileyi bilmek burada da işe yarar, çünkü ancak kuralı bilirsen neyin ondan saptığını duyarsın.</p>
        ${riff('Aile dışından gelen gerilim', '6.0+5.2/0.5 6.0/0.5 6.1+5.3 6.0+5.2/0.5 6.0/0.5 5.1+4.3')}`),
      step('Uygulama: bir şarkıyı kapo ile taşımak', `
        <p>Şarkı ${list('G', 'D')}, ${chordName('E', 'min')}, ${n('C')} akorlarıyla ve sana iki perde pes geliyor. Tonu ${n('A')} yapmak istiyorsun.</p>
        <p><strong>Yol 1, rakamla:</strong> akorlar I V vi IV. ${n('A')} majörün ailesinden aynı rakamları al: ${n('A')}, ${n('E')}, ${chordName('F#', 'min')}, ${n('D')}.</p>
        <p><strong>Yol 2, kapoyla:</strong> kapoyu 2. perdeye tak ve bildiğin ${n('G')} şekillerini çal. Kapo bütün telleri iki yarım ses yükseltir, şekiller aynı kalır, ses ${n('A')} majör olur.</p>
        <p>İkisi aynı sonucu verir. Yanındaki gitarist kapo kullanmıyorsa ona 1. yoldaki akorları söylemen gerekir, yoksa birbirinizi tutmazsınız. "${n('G')} şekli" ile "${n('G')} sesi" ayrı şeylerdir; kapo takılıyken bu ayrımı aklından çıkarma.</p>`),
      step('Kendini yokla', review(
        ['Majör tonda hangi dereceler minördür?', 'ii, iii ve vi.'],
        [`${n('D')} majörde IV ve V nedir?`, `${n('G')} ve ${n('A')}.`],
        [`${n('F')}, ${n('G')}, ${n('C')} akorları hangi tonu düşündürür?`, `${n('C')} majör: IV, V, I. Yan yana iki majör akor (${n('F')} ve ${n('G')}) neredeyse her zaman IV ile V'tir.`],
        ['Kıtanın V akorunda bitmesi ne sağlar?', 'Cümleyi açık bırakır, nakaratın I ile güçlü girmesini sağlar.'],
        ['Minör bir şarkıda V neden majör çalınır?', 'Majör V\'in 3. sesi köke yarım ses uzaktadır ve eve güçlü çeker.'])),
    ],
    practice: () => [
      `${n('G')} majörde çal: ${n('G')}, ${n('D')}, ${chordName('E', 'min')}, ${n('C')} (I V vi IV). Her akor bir ölçü.`,
      'V\'te (' + n('D') + ') durup bekle, gerilimi duy, sonra I\'e dön.',
      `Aynı rakamları ${n('C')} majöre çevir ve çal.`,
      'Bildiğin bir şarkının akorlarını yaz, tonunu tahmin et ve altlarına rakamlarını koy.',
    ],
    summary: () => ['Gamın her notasından bir akor çıkar.', 'Majör tonda: I ii iii IV V vi vii°.', 'Ev, yolculuk, gerilim: V eve çeker.', 'Rakamlar her tonda geçerlidir, transpoze etmeyi kolaylaştırır.'],
  },

  besli: {
    goals: ['Çemberin nasıl kurulduğunu açıklamak', 'Bir tonun ana akorlarını çemberden okumak', 'Bir şarkının tonunu akorlarından tahmin etmek'],
    before: () => [
      step('Bazı tonlar akrabadır', `
        <p>${n('C')} majör ile ${n('G')} majörü karşılaştır:</p>
        ${table(['Ton', 'Notalar'], [[`${n('C')} majör`, names(scaleOf(0, 'major'))], [`${n('G')} majör`, names(scaleOf(7, 'major'))]])}
        <p>Yedi notanın altısı ortak, yalnızca ${n('F')} yerine ${n('F#')} var. Bu iki ton yakın akrabadır; birinden ötekine geçiş yumuşak duyulur. ${n('C')} ile ${n('F#')} majörün ise yalnızca iki ortak notası vardır, uzak akrabadırlar.</p>`),
      step('Çember nasıl kurulur?', `
        <p>Bir notadan başla ve sürekli tam beşli (7 perde) yukarı çık: ${list('C', 'G', 'D', 'A', 'E', 'B')}... On iki adım sonra bütün notalardan geçip başladığın yere dönersin. Bu yüzden çizgi değil çember olur. Komşu dilimler hep yakın akrabadır.</p>
        <p>Dış halka majör tonlar, iç halka onların ilgili minörleridir. Bir dilime bas ve renklenen altı kutuya bak.</p>`),
      step('Bir tur atalım', `
        <p>Çemberi ezberlemek yerine bir kez kendin yürü. ${n('C')} majörden başla, 5. sesini bul: ${n('G')}. Şimdi ${n('G')} majör gamını kur, onun 5. sesini bul: ${n('D')}. Böyle devam et ve her durakta gamın notalarına bak:</p>
        ${table(['Ton', 'Notalar', 'Yeni gelen'], [[0, ''], [7, 'F#'], [2, 'C#'], [9, 'G#'], [4, 'D#']].map(([pc, fresh]) => [`${n(scaleOf(pc, 'major')[0].name)} majör`, names(scaleOf(pc, 'major')), fresh ? n(fresh) : 'işaret yok']))}
        <p>Her durakta yalnızca bir nota değişiyor. Üstelik değişen nota hep <strong>yeni gamın 7. sesi.</strong> Sebebi 5. dersten tanıdık: majör gamın 7. sesi köke yarım ses uzakta olmalıdır. Eski gamda bu yer bir tam ses uzaktaydı, formül onu yarım ses yükseltti.</p>
        <p>Öteki yöne, yani dörtlülerle gidince bemoller birikir:</p>
        ${table(['Ton', 'Notalar', 'Yeni gelen'], [[5, 'Bb'], [10, 'Eb'], [3, 'Ab'], [8, 'Db']].map(([pc, fresh]) => [`${n(scaleOf(pc, 'major')[0].name)} majör`, names(scaleOf(pc, 'major')), n(fresh)]))}
        <p>Burada da yeni bemol hep yeni gamın <strong>4. sesidir.</strong> Çemberin en altında iki yön buluşur: altı diyezli ${n('F#')} majör ile altı bemollü ${n('Gb')} majör gitarda aynı perdelerdir, yalnızca yazılışı farklıdır.</p>`),
    ],
    after: () => [
      step('Akor ailesini okumak', `
        <p>Seçili dilim <strong>I</strong>, sağındaki <strong>V</strong>, solundaki <strong>IV</strong>'tür. Hemen iç halkalarında sırasıyla vi, iii ve ii durur. Yani 8. derste hesapladığın yedi akorun altısı çemberde yan yanadır, hesap yapmadan görürsün.</p>
        ${think(`${n('A')} majörün IV ve V akorları hangileri?`, `Sol komşu ${n('D')} (IV), sağ komşu ${n('E')} (V).`)}`),
      step('Gamlar çemberde birer yay', `
        <p>Çember yalnızca tonları değil, gamların kendisini de gösterir. ${n('F')} notasından başlayıp sağa doğru yedi adım say: ${list('F', 'C', 'G', 'D', 'A', 'E', 'B')}. Bunlar ${n('C')} majörün yedi notasıdır. Ortadan beşini al: ${list('C', 'G', 'D', 'A', 'E')}. Bu da ${n('C')} majör pentatonik, yani ${n('A')} minör pentatonik.</p>
        <p>Demek ki:</p>
        <ul>
          <li><strong>Pentatonik</strong>, çemberde yan yana 5 nota.</li>
          <li><strong>Majör gam</strong>, yan yana 7 nota.</li>
          <li><strong>12 notanın hepsi</strong>, çemberin tamamı.</li>
        </ul>
        <p>Pentatoniğin neden bu kadar uyumlu olduğunu artık başka bir açıdan görüyorsun: beş notası da birbirine beşlilerle bağlı en yakın akrabalardır. Gama eklenen iki nota (${n('F')} ve ${n('B')}) yayın iki ucundadır, birbirine en uzak olanlardır ve aralarında triton vardır. Gamdaki gerilimin kaynağı bu iki uçtur.</p>`),
      step('Akorlar çemberde nasıl yürür?', `
        <p>Köklerin beşli inmesi (ya da aynı şey, dörtlü çıkması) müzikteki en güçlü harekettir. Çemberde bu <strong>sola bir adım</strong> demektir. V → I böyle bir adımdır. Birkaç adım art arda atarsan zincir oluşur:</p>
        ${listens(listen('vi – ii – V – I', chordStep('A', 'min'), chordStep('D', 'min'), chordStep('G'), chordStep('C', 'maj', 3)))}
        <p>${n('A')} → ${n('D')} → ${n('G')} → ${n('C')}: çemberde üç adım, hep aynı yöne. Her akor bir sonrakini çağırır. Bu dört notayı gitarda da tanıyorsun: boş 5., 4. ve 3. tel ${list('A', 'D', 'G')} notalarıdır. Gitarın kalın telleri çemberde yan yana durur, çünkü dörtlülerle akort edilmiştir.</p>
        <p>Rock'ta ters yön de çok kullanılır: köklerin sağa, beşli yukarı gitmesi (♭VII – IV – I) daha gevşek, "arkasına yaslanmış" bir his verir:</p>
        ${listens(listen(`${n('D')} – ${n('A')} – ${n('E')}`, chordStep('D'), chordStep('A'), chordStep('E', 'maj', 3)))}`),
      step('Diyez ve bemol sayısı', `
        <p>${n('C')}'de hiç işaret yok. Sağa her adımda bir diyez, sola her adımda bir bemol eklenir. Diyezler hep aynı sırayla gelir: ${list('F#', 'C#', 'G#', 'D#', 'A#', 'E#')}. Tab'ın başındaki işaretleri sayarak tonu bulabilirsin.</p>
        ${example(`<p>İki diyez var. ${n('C')}'den iki adım sağa: ${n('G')}, ${n('D')}. Şarkı ${n('D')} majör ya da ilgili minörü ${n('B')} minördür. İkisinin notaları aynı olduğundan karar için şarkının hangi akorda dinlendiğini dinlemen gerekir.</p>`)}`),
      step('Şarkının tonunu tahmin etmek', `
        ${example(`<p>Akorlar ${list('D', 'A')}, ${chordName('B', 'min')}, ${n('G')}. Çemberde ${list('G', 'D', 'A')} yan yanadır, ortadaki ${n('D')}'dir. ${chordName('B', 'min')} de ${n('D')}'nin iç halkasıdır. En olası ton: <strong>${n('D')} majör</strong>.</p>`)}
        <p>Yöntem: majör akorları işaretle, yan yana duran üçlünün ortasına bak. Şarkı minör bir akorda başlayıp orada bitiyorsa iç halkadaki minörü seç.</p>
        ${warn('<p>Çemberi baştan sona ezberlemeye çalışmak. Önce mantığını anla: sağa beşli, sola dörtlü. Kullandıkça en sık çaldığın dört beş ton kendiliğinden yerleşir.</p>')}`),
      step('Aile dışından bir akor çıkarsa', `
        <p>Gerçek şarkılar her zaman uslu durmaz. Akorlar ${chordName('A', 'min')}, ${n('F')}, ${n('C')} ve ${n('E')} olsun. Çemberde ${list('F', 'C')} ve ${chordName('A', 'min')} bir arada, ama ${n('E')} majör uzakta duruyor. Adım adım düşün:</p>
        <ol>
          <li>Çoğunluğa bak: üç akor ${n('C')} majör / ${n('A')} minör ailesinden.</li>
          <li>Dışarıdaki akor kimi çağırıyor? ${n('E')} majör, bir adım solundaki ${n('A')}'yı çağırır.</li>
          <li>${n('A')} minörün V akoru normalde ${chordName('E', 'min')} olurdu; burada majöre çevrilmiş. 8. dersteki durum.</li>
          <li>Sonuç: ton <strong>${n('A')} minör</strong>. ${n('E')} akoru seni şaşırtmadı, tam tersine cevabı kesinleştirdi.</li>
        </ol>
        ${listens(listen('Yürüyüşü dinle', chordStep('A', 'min'), chordStep('F'), chordStep('C'), chordStep('E'), chordStep('A', 'min', 3)))}
        <p>Solo çalarken de bilgi değişir: şarkının çoğunda ${n('A')} doğal minör ya da pentatonik, ${n('E')} akoru geldiğinde ise ${n('G')} yerine ${n('G#')}.</p>`),
      step('Tonu değiştirmek: modülasyon', `
        <p>Bir şarkı ortasında yeni bir eve taşınabilir. Buna <dfn>modülasyon</dfn> denir. Çember hangi taşınmanın yumuşak, hangisinin çarpıcı olacağını gösterir:</p>
        <ul>
          <li><strong>Komşuya geçmek</strong> yumuşaktır. ${n('C')} majörden ${n('G')} majöre giderken altı nota ortak kalır. İki tonda da bulunan bir akor (örneğin ${chordName('E', 'min')}) köprü olur, dinleyen çoğu zaman geçişi fark etmez.</li>
          <li><strong>Uzağa atlamak</strong> çarpıcıdır. Son nakaratın aniden bir tam ses yukarıdan çalınması çemberde iki adımlık bir sıçramadır. Köprü kurulmaz, amaç zaten kaldırmaktır.</li>
        </ul>
        ${listens(listen(`Yumuşak: ${n('C')} → ${n('G')}`, chordStep('C'), chordStep('E', 'min'), chordStep('D'), chordStep('G', 'maj', 3)), listen(`Ani: ${n('C')} → ${n('D')}`, chordStep('F'), chordStep('C'), chordStep('G'), chordStep('D', 'maj', 3)))}
        <p>Şarkıda bir yerde bildiğin gam birden "yanlış" duyulmaya başlarsa sebep büyük olasılıkla budur. Yeni akorları çembere koy ve merkezi yeniden bul.</p>`),
      step('Kendini yokla', review(
        ['Üç diyezli majör ton hangisi?', `${n('A')} majör: ${n('C')} noktasından üç adım sağ.`],
        [`${n('F')} majörde kaç işaret var, hangisi?`, `Bir bemol: ${n('Bb')}. Gamın 4. sesi.`],
        [`${n('E')} majörün IV ve V akorları?`, `${n('A')} ve ${n('B')}.`],
        ['Komşu iki majör tonun kaç notası ortaktır?', 'Altı.'],
        [`${list('G', 'C', 'D')} ve ${chordName('E', 'min')} akorlu şarkı hangi tonda olabilir?`, `${n('G')} majör ya da ${n('E')} minör. Hangi akorda dinlendiğine bakarak karar ver.`])),
    ],
    practice: () => [
      'Bildiğin bir şarkının akorlarını çemberde işaretle.',
      'Yan yana duruyorlarsa ortadakini ton olarak dene: o akorda bitirince "ev" hissi geliyor mu?',
      'Dışarıda kalan bir akor varsa oraya kulak ver, şarkının ilginç yeri büyük ihtimalle orasıdır.',
    ],
    summary: () => ['Çember tonların akrabalık haritasıdır: sağa beşli, sola dörtlü.', 'Komşu tonlar yalnızca bir notada ayrılır.', 'Solunda IV, ortada I, sağında V; iç halkada ii, vi, iii.', 'Yan yana duran akorların ortası çoğu zaman tondur.'],
  },

  solo: {
    goals: ['Gam notası ile akor sesi arasındaki farkı açıklamak', 'Akor değişirken 3. sese inmek', 'Bir cümlede gerilim yaratıp çözmek'],
    before: () => [
      step('Gam çalıyorum ama neden müzik olmuyor?', `
        <p>Pentatonik kutusunu öğrenen herkes aynı yerde takılır: notalar doğru, ama solo gam egzersizi gibi duyulur. Eksik olan şey, altta çalan <strong>akoru dinlemek</strong>tir.</p>
        <p>Gam sana kelimeleri verir. Akor sesleri ise cümlenin noktasını nereye koyacağını söyler.</p>`),
      step('Solo bir konuşmadır', `
        <p>Akorlara geçmeden önce cümle kavramını yerleştirelim. Birini dinlerken kelimeleri tek tek değil, cümleleri duyarsın. Cümlenin başı, sonu ve arada bir nefesi vardır. Soloda da öyledir. Duraksız on altılıklar noktasız bir paragraf gibi yorar.</p>
        <p>Cümle kurmanın en kolay aracı <dfn>motif</dfn>, yani iki dört notalık küçük bir fikirdir. Bir motif bul ve onu üç şekilde işle:</p>
        ${riff('Motif', '3.5/0.5 3.7/0.5 2.5 r/2')}
        ${riff('Tekrarla, sonunu değiştir', '3.5/0.5 3.7/0.5 2.5 r/2 | 3.5/0.5 3.7/0.5 2.8 r/2')}
        ${riff('Ritmi koru, notaları indir', '3.5/0.5 3.7/0.5 2.5 r/2 | 4.5/0.5 4.7/0.5 3.5 r/2')}
        <p>Dinleyen ikinci duyuşta motifi tanır ve hoşuna gider, üçüncüde bir değişiklik bekler. Tekrar can sıkıcı değildir; <strong>tekrar etmeyen solo</strong> can sıkıcıdır, çünkü tutunacak bir şey yoktur. Unutulmaz soloların çoğunu mırıldanabilmenin sebebi budur.</p>`),
      step('Aynı nota, her akorda başka görev', `
        <p>${n('C')} notasını basılı tuttuğunu düşün, altında akorlar değişsin:</p>
        ${table(['Akor', 'Sesleri', `${n('C')} burada ne?`], [[chordName('A', 'min'), list('A', 'C', 'E'), '♭3: akorun rengi'], [n('F'), list('F', 'A', 'C'), '5: sağlam'], [n('C'), list('C', 'E', 'G'), 'Kök: ev'], [n('G'), list('G', 'B', 'D'), '4: akorda yok, gerilimli']])}
        ${listens(listen(`${n('C')} notası dört akor üzerinde`, ...[['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']].map(([r, t]) => [[...chordMidis(r, t).slice(0, 4), 72], 3])))}
        <p>Nota hiç değişmedi, anlamı değişti. İyi solocuların yaptığı şey bunu fark edip kullanmaktır.</p>
        <p>Aşağıda altyapıyı çal ve klavyeyi izle: renkli noktalar o anki akorun sesleridir, akorla birlikte yer değiştirirler.</p>`),
    ],
    after: () => [
      step('Nereye ineceksin?', `
        <p>Kulak en çok <strong>akorun değiştiği an</strong> ile ölçünün ilk vuruşuna dikkat eder. O anda bir akor sesindeysen aradaki notalar serbesttir.</p>
        ${table(['Hedef', 'Etkisi'], [['Kök', 'En güvenli, cümleyi kapatır; hep kullanırsan tekdüze'], ['3. ses', 'Akorun majör ya da minör olduğunu duyurur; en etkili hedef'], ['5. ses', 'Sağlam ama nötr']])}
        ${example(`<p>${chordName('A', 'min')}, ${list('F', 'C', 'G')} üzerinde 3. sesler sırasıyla <strong>${list('C', 'A', 'E', 'B')}</strong>. Her ölçünün başında yalnızca bu dört notayı çal. Tek başına bu bile altyapıyı "anlatan" bir melodi gibi duyulur.</p>
          ${listens(listen('3. seslerle yürüyüş', ...[['A', 'min', 72], ['F', 'maj', 69], ['C', 'maj', 76], ['G', 'maj', 71]].map(([r, t, m]) => [[...chordMidis(r, t).slice(0, 4), m], 3])))}
          <p>${n('B')} notası ${n('A')} minör pentatonikte yoktur, doğal minörde vardır. Haritada kesik çizgiyle gösterilmesinin sebebi budur.</p>`)}`),
      step('Hedef notayı bulmanın üç yolu', `
        <p>Akor değişirken 3. sesi bir anda bulmak başta imkânsız gelir. Üç kestirme:</p>
        <ol>
          <li><strong>Köklerden git.</strong> Akorun kökünü biliyorsan 3. ses ya 3 ya 4 perde yukarıdadır. Bir ince telde bu 2 ya da 1 perde geride demektir (4. ders).</li>
          <li><strong>Şekilden git.</strong> Akorun barre şeklini gözünde canlandır. 6. tel köklü majör şekilde 3. ses, 3. telde kökten bir perde ileridedir. Şekli basmana gerek yok, orada <em>görmen</em> yeter.</li>
          <li><strong>En yakına kay.</strong> Bir akorun 3. sesinden sonrakinin bir sesine çoğunlukla bir iki perdeyle gidilir. Uzağa sıçramak zorunda değilsin.</li>
        </ol>
        <p>Üçüncüsü en müzikal olanıdır. ${chordName('A', 'min')} – ${n('F')} – ${n('C')} – ${n('G')} üzerinde, 2. telden ayrılmadan her akorda bir akor sesi bulalım:</p>
        ${riff('En yakın akor sesleri', '2.5/4 | 2.6/4 | 2.5/4 | 2.3/4', [['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']])}
        <p>Sırasıyla ${list('E', 'F', 'E', 'D')}: ${chordName('A', 'min')} için 5, ${n('F')} için kök, ${n('C')} için 3, ${n('G')} için 5. Elin neredeyse kıpırdamadı ama her akoru yakaladın.</p>`),
      step('Dört ölçülük bir solo yazalım', `
        <p>Şimdi hepsini birleştirelim. Altyapı ${chordName('A', 'min')} – ${n('F')} – ${n('C')} – ${n('G')}. Her ölçünün ilk notası o akorun 3. sesi, sonrası gamdan bir cümle, son vuruş boş:</p>
        ${riff('Tam solo', '1.8 1.5/0.5 2.8/0.5 2.5 r | 1.5 2.8/0.5 1.5/0.5 1.8 r | 2.5 2.8/0.5 1.5/0.5 2.8 r | 1.7 1.5/0.5 2.8/0.5 1.7 r', [['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']])}
        ${table(['Ölçü', 'Akor', 'İlk nota', 'Kalan notalar'], [
          ['1', chordName('A', 'min'), `${n('C')} (♭3)`, `${list('A', 'G', 'E')}: aşağı iniyor`],
          ['2', n('F'), `${n('A')} (3)`, `${list('G', 'A', 'C')}: geri çıkıyor`],
          ['3', n('C'), `${n('E')} (3)`, `${list('G', 'A', 'G')}: kısa bir kıvrım`],
          ['4', n('G'), `${n('B')} (3)`, `${list('A', 'G', 'B')}: başladığı notaya dönüyor`]])}
        <p>Bunu yavaşça öğren, sonra <strong>yalnızca ilk notaları sabit tutup</strong> kalanları kendin değiştir. Birinci tur bir nota, ikinci tur iki nota değiştir. On dakika sonra çaldığın şey artık senin solondur. "Doğaçlama" çoğu zaman yoktan var etmek değil, sağlam bir iskeletin çevresinde böyle dolaşmaktır.</p>`),
      step('Gerilim ve çözülme', `
        <p>Akorda olmayan nota yanlış değildir, <strong>yarım kalmış bir cümledir</strong>. Yarım veya tam ses ötesindeki bir akor sesine geçince çözülür. Kısa tutarsan geçiş, uzun tutarsan gerilim olur.</p>
        <p>Yanlış bir notaya bastığını düşünürsen panik yapma: bir perde yukarısı ya da aşağısı çoğu zaman gamdadır. Oraya kay, bilerek yapmış gibi duyulur.</p>`),
      step('Hedefe yaklaşma yolları', `
        <p>Hedef notaya doğrudan basmak yerine yanından gelirsen varış daha tatlı olur. Hedefimiz ${chordName('A', 'min')} akorunun ${n('C')} notası olsun (1. tel 8. perde):</p>
        ${riff('Doğrudan', 'r/2 r/1 r/1 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        ${riff('Gamdan yaklaş', 'r/2 1.5 1.7 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        ${riff('Yarım ses alttan üst üste', 'r/2 1.6/0.5 1.7/1.5 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        ${riff('Üstten ve alttan sar', 'r/2 1.10 1.7 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        <p>Üçüncü örnekte 6. perde gamda yoktur. Yine de yanlış duyulmaz, çünkü kısa, hareket halinde ve hedefe doğru gidiyor. Kural şöyle özetlenebilir: <strong>zayıf vuruşta ve yoldayken hemen her nota olur, güçlü vuruşta ve dururken akor sesi iste.</strong></p>`),
      step('12 ölçü blues', `
        <p>Blues ve erken dönem rock'ın temel iskeleti üç akorla 12 ölçüdür. Rakamlarla: dört ölçü I, iki ölçü IV, iki ölçü I, sonra V, IV, I, V.</p>
        <p>Blues'un sırrı bir çelişkidir: akorlarda büyük 3. ses varken solo ♭3 çalar. Bu sürtünme tarzın kendisidir. ♭3'ü hafifçe bend ile yukarı itip ikisinin arasına getirmek o tanıdık sesi verir.</p>
        ${warn('<p>Boşluk bırakmamak. Cümle nefes ister. İki ölçü çal, iki ölçü sus; susarken akoru dinle.</p>')}
        ${think(`Altta ${n('G')} akoru var ve cümleyi 3. sesle bitirmek istiyorsun. Hangi nota?`, `${n('B')}. ${n('G')} akoru ${list('G', 'B', 'D')}, ortadaki 3. sestir.`)}`),
      step('Blues\'ta akoru izlemek', `
        <p>${n('A')} blues'ta üç akor vardır ve hepsi dominant 7'dir. Tek bir ${n('A')} minör pentatonik kutusuyla bütün turu çalabilirsin. Ama her akorun <strong>3 ve ♭7</strong> seslerini bilirsen solo birden akorları "anlatmaya" başlar:</p>
        ${table(['Akor', 'Notalar', '3. ses', '♭7'], [['A', 9], ['D', 2], ['E', 4]].map(([r, pc]) => { const c = chordOf(pc, 'dom7'); return [chordName(r, 'dom7'), names(c), n(c[1].name), n(c[3].name)]; }))}
        <p>Son iki sütuna çapraz bak. ${chordName('A', 'dom7')} → ${chordName('D', 'dom7')} geçişinde ${n('G')} (♭7) yarım ses inip ${n('F#')} (3) olur, ${n('C#')} (3) yarım ses inip ${n('C')} (♭7) olur. İki nota, birer perde. Yalnızca bunları çalarak bile akorun değiştiğini duyurursun:</p>
        ${riff('Yalnızca iki sesle eşlik', '4.5+3.6/2 4.5+3.6/2 | 4.4+3.5/2 4.4+3.5/2 | 4.5+3.6/4', [['A', 'dom7'], ['D', 'dom7'], ['A', 'dom7']])}
        <p>Bu küçük iki notalık şekli ritim gitarda da kullanabilirsin. Basçı kökü çaldığında akorun tamamı duyulur.</p>`),
      step('Çalışma sırası ve kendini kaydetmek', `
        <p>Bu dersteki her şeyi aynı anda düşünerek çalamazsın. Her tura <strong>tek bir kural</strong> koy: bir turda yalnızca 3. sesler, bir turda yalnızca iki ölçü çal iki ölçü sus, bir turda yalnızca üç nota. Sınırlamak seni zorlar gibi görünür ama fikir üretmeyi kolaylaştırır.</p>
        <p>Sonra kaydet. Bir dakikalık bir doğaçlamayı kaydedip ertesi gün dinle ve üç soru sor:</p>
        <ol>
          <li>Cümleler nerede bitiyor, duyabiliyor muyum?</li>
          <li>Akor değiştiğinde solo da değişiyor mu, yoksa üstünden geçip gidiyor mu?</li>
          <li>Mırıldanabileceğim bir yer var mı?</li>
        </ol>
        <p>Çalarken duyduğunla dinlerken duyduğun çok farklı olacaktır. En hızlı gelişme bu farkı kapatırken yaşanır.</p>`),
      step('Kendini yokla', review(
        [`${n('F')} akoru üzerinde ${n('C')} notasında duruyorsun. Görevi ne?`, '5. ses: sağlam ama nötr.'],
        ['Akor dışı bir notayı ne zaman rahatça kullanırsın?', 'Zayıf vuruşta, kısa ve bir akor sesine doğru giderken.'],
        [`${chordName('D', 'min')} akorunun hedef 3. sesi nedir?`, `${n('F')}.`],
        ['Bir solo neden "gam egzersizi" gibi duyulur?', 'Cümle, boşluk ve tekrar yoktur; notalar altındaki akora göre seçilmemiştir.'],
        [`${n('A')} blues'ta ${chordName('D', 'dom7')} geldiğinde ${n('C#')} notası neden rahatsız eder?`, `Akorun ♭7'si ${n('C')}'dir. ${n('C#')} onunla yarım ses sürtünür. ${n('C')} ya da ${n('F#')} çal.`])),
    ],
    practice: () => [
      'Altyapıyı 70 BPM\'de başlat. 1. tur: her akorda yalnızca kökü çal.',
      '2. tur: yalnızca 3. sesi çal.',
      '3. tur: 3. sesleri hedef tut, aralarına iki üç gam notasıyla köprü kur.',
      '4. tur: her cümleden sonra bir ölçü sus.',
    ],
    summary: () => ['Gam kelimeleri, akor sesleri vurguyu verir.', 'Akor değişince bir akor sesine in; en etkilisi 3. ses.', 'Akor dışı nota gerilimdir, komşusuna çözülür.', 'Boşluk da solonun parçasıdır.'],
  },

  mod: {
    goals: ['Modun ne olduğunu "ev" kavramıyla açıklamak', 'Her modu bildiğin bir gamdan tek değişiklikle bulmak', 'Bir modun rengini duyurmak'],
    before: () => [
      step('Evi değiştirmek', `
        <p>6. derste aynı yedi notanın ${n('C')} evinde majör, ${n('A')} evinde minör olduğunu gördün. Peki ev ${n('D')} olursa? Ya da ${n('E')}? Yedi notanın her biri ev olabilir ve her biri ayrı bir renk verir. Bunlara <dfn>mod</dfn> denir. Majör ve doğal minör zaten yedi modun ikisidir.</p>
        <p>Önemli olan altta hangi notanın tutulduğudur. Aşağıdaki iki örnekte üstteki notalar aynı takımdan, bas farklıdır:</p>
        ${listens(listen(`${n('C')} üzerinde (majör)`, [[48, 60], 1], [[62], 1], [[64], 1], [[65], 1], [[48, 67], 1], [[69], 1], [[71], 1], [[48, 72], 2]),
          listen(`${n('D')} üzerinde (doryen)`, [[50, 62], 1], [[64], 1], [[65], 1], [[67], 1], [[50, 69], 1], [[71], 1], [[72], 1], [[50, 74], 2]))}`),
      step('Yedi modu bir kerede çıkarmak', `
        <p>${n('C')} majörün yedi notasını al ve her seferinde bir sonraki notadan başlat. Başlangıç değiştikçe tam ve yarım seslerin <strong>sırası</strong> kayar, karakteri değiştiren de budur:</p>
        ${table(['Ev', 'Mod', 'Notalar', 'Adımlar'], [['C', 'ionian', 'T T Y T T T Y'], ['D', 'dorian', 'T Y T T T Y T'], ['E', 'phrygian', 'Y T T T Y T T'], ['F', 'lydian', 'T T T Y T T Y'], ['G', 'mixolydian', 'T T Y T T Y T'], ['A', 'aeolian', 'T Y T T Y T T'], ['B', 'locrian', 'Y T T Y T T T']]
          .map(([root, mode, steps]) => [n(root), MODES[mode].name, names(spellFrom(root, MODES[mode].formula)), steps]))}
        <p>Listede iki tanıdık var: birinci satır majör gam, altıncı satır doğal minör. Yani iki modu zaten biliyorsun. Yunanca adlar gözünü korkutmasın; tarihten kalma etiketlerdir, adın anlamı çalmana bir şey katmaz.</p>
        <p>Modları üçlerine göre ikiye ayır: 3. sesi büyük olanlar (İyonyen, Lidyen, Miksolidyen) <strong>majör ailesi</strong>, küçük olanlar (Doryen, Frigyen, Eolyen, Lokriyen) <strong>minör ailesi</strong>dir. Bir modu duyduğunda ilk sorun bu olsun; gerisi tek notalık ayrıntıdır.</p>`),
      step('Kolay yol: tek nota değiştir', `
        <p>"${n('D')} doryen, ${n('C')} majörün ikinci notadan başlamış halidir" doğru bir tanımdır, ama çalarken pek işe yaramaz. Daha kullanışlısı, bildiğin gamla karşılaştırmaktır:</p>
        ${table(['Mod', 'Şundan başla', 'Değiştir', 'Hissi'], [['Lidyen', 'Majör', '4 → ♯4', MODES.lydian.feel], ['Miksolidyen', 'Majör', '7 → ♭7', MODES.mixolydian.feel], ['Doryen', 'Doğal minör', '♭6 → 6', MODES.dorian.feel], ['Frigyen', 'Doğal minör', '2 → ♭2', MODES.phrygian.feel]])}
        <p>Değişen o tek nota modun <dfn>renk notası</dfn>dır. Aşağıdaki şeritlerde yukarıdan aşağı in: her satırda bir nota daha yarım ses alçalır ve müzik biraz daha kararır.</p>`),
      step('Aynı kökte yan yana dinlemek', `
        <p>Farkı duymanın en iyi yolu kökü sabit tutmaktır. Dördünde de altta ${n('E')} tınlıyor. Değişen tek nota yazıyor:</p>
        ${riff('Doğal minör (karşılaştırma için)', '6.0+4.2/0.5 4.4/0.5 3.0/0.5 3.2/0.5 6.0+3.4/0.5 3.5/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Doryen: ${n('C')} yerine ${n('C#')}`, '6.0+4.2/0.5 4.4/0.5 3.0/0.5 3.2/0.5 6.0+3.4/0.5 3.6/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Frigyen: ${n('F#')} yerine ${n('F')}`, '6.0+4.2/0.5 4.3/0.5 3.0/0.5 3.2/0.5 6.0+3.4/0.5 3.5/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        <p>Şimdi majör ailesi:</p>
        ${riff('Majör (karşılaştırma için)', '6.0+4.2/0.5 4.4/0.5 3.1/0.5 3.2/0.5 6.0+3.4/0.5 3.6/0.5 3.8/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Miksolidyen: ${n('D#')} yerine ${n('D')}`, '6.0+4.2/0.5 4.4/0.5 3.1/0.5 3.2/0.5 6.0+3.4/0.5 3.6/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Lidyen: ${n('A')} yerine ${n('A#')}`, '6.0+4.2/0.5 4.4/0.5 3.1/0.5 3.3/0.5 6.0+3.4/0.5 3.6/0.5 3.8/0.5 3.9/0.5 | 6.0+3.9/4')}
        <p>Her çiftte tek bir perde değişti. Hangi perdenin değiştiğini tab'da bul ve gitarda yalnızca o notaya basıp karşılaştır.</p>`),
    ],
    after: () => [
      step('Modu duyuran şey akorlardır', `
        <p>Tek başına gam çalınca kulak kolayca tanıdık majör ya da minöre kayar. Modu sabitlemek için renk notasını içeren iki akor arasında gidip gelinir:</p>
        ${table(['Mod', 'Akorlar', 'Dinle'], [['Doryen', 'i – IV', [['E', 'min'], ['A', 'maj']]], ['Frigyen', 'i – ♭II', [['E', 'min'], ['F', 'maj']]], ['Miksolidyen', 'I – ♭VII', [['E', 'maj'], ['D', 'maj']]], ['Lidyen', 'I – II', [['E', 'maj'], ['F#', 'maj']]]]
          .map(([name, roman, pair]) => [name, roman, listen(pair.map(p => chordName(...p)).join(' – '), ...[...pair, ...pair].map(p => chordStep(...p)), chordStep(...pair[0], 3))]))}
        ${example(`<p>${n('E')} doryende 6. ses ${n('C#')}'dir (doğal minörde ${n('C')} olurdu). ${n('A')} majör akorunun 3. sesi de ${n('C#')}'dir. IV akorunun majör çıkması doğrudan renk notasının sonucudur.</p>`)}`),
      step('Dört mod, dört küçük riff', `
        <p>Gamı yukarı aşağı çalmak modu tanıtmaz, riff tanıtır. Her birinde renk notasının nerede geçtiğine dikkat et. Hepsinin evi ${n('E')}:</p>
        ${riff('Doryen, renk notası 6', '6.0 5.2/0.5 5.4/0.5 5.2 4.0/0.5 5.4/0.5 | 6.0 5.2/0.5 5.4/0.5 5.2/2')}
        <p>5. telin 4. perdesi ${n('C#')}'dir. Minör bir zeminde beklenmedik bir aydınlık verir.</p>
        ${riff('Frigyen, renk notası ♭2', '6.0/0.5 6.0/0.5 6.1 6.0/0.5 6.0/0.5 6.3/0.5 6.1/0.5 | 6.0/0.5 6.0/0.5 6.1 6.0/2')}
        <p>6. telin 1. perdesi (${n('F')}) köke yarım ses yukarıdan yaslanır. Ağır riff'lerin en kısa yolu budur.</p>
        ${riff('Miksolidyen, renk notası ♭7', '6.0 6.4/0.5 5.2/0.5 5.4 5.5 | 6.0 5.5/0.5 5.4/0.5 5.2/2')}
        <p>6. telin 4. perdesi majör 3. sesi, 5. telin 5. perdesi ♭7'yi (${n('D')}) verir. Majör ama kabadayı bir duruş.</p>
        ${riff('Lidyen, renk notası ♯4', '4.2 3.1 3.3/2 | 3.4 3.3/0.5 3.1/0.5 4.2/2')}
        <p>3. telin 3. perdesi (${n('A#')}) çözülmek yerine asılı kalır, tavanı yükselmiş bir oda gibi.</p>`),
      step('Nerede karşına çıkar?', `
        <ul>
          <li><strong>Miksolidyen:</strong> blues kökenli rock riff'leri. Dominant 7 akorunun doğal gamıdır.</li>
          <li><strong>Doryen:</strong> funk, blues-rock, uzun minör jam'ler. Minör pentatoniğe 2 ve 6 ekleyince elde edilir.</li>
          <li><strong>Frigyen:</strong> metal riff'leri ve flamenko havası. Köke yarım ses yukarıdan basan ♭2 ağır duyulur.</li>
          <li><strong>Lidyen:</strong> film müziği ve melodik gitar; açık, havada kalan bir his.</li>
          <li><strong>Lokriyen:</strong> 5. sesi de inik olduğu için ev bile gergindir, tek başına az kullanılır.</li>
        </ul>
        ${warn('<p>Yedi modun yedi ayrı şeklini ezberlemeye kalkmak. Bir modu seç, bildiğin minör veya majör kutuda yalnız renk notasını değiştir ve bir hafta onunla çal.</p>')}
        ${think('Doğal minör çalıyorsun ve biraz daha umutlu duyulsun istiyorsun. Hangi notayı değiştirirsin?', '♭6 yerine 6 çalarsın, bir perde yukarı. Gam doryen olur.')}`),
      step('Pentatonikten moda geçiş', `
        <p>Modlar için yeni kutular öğrenmene gerek yok. Minör pentatonik (1 ♭3 4 5 ♭7) üç minör modun da ortak iskeletidir. Eksik olan yalnızca 2 ve 6'dır ve modu bu ikisi belirler:</p>
        ${table(['Pentatoniğe ekle', 'Sonuç'], [['2 ve ♭6', 'Doğal minör (Eolyen)'], ['2 ve 6', 'Doryen'], ['♭2 ve ♭6', 'Frigyen']])}
        ${figure(fretboard(new Map([...noteMap(scaleOf(9, 'minorPent')), [11, { cls: 'd7', text: n('B') }], [6, { cls: 'd7', text: n('F#') }]]), { span: [5, 8] }), `${n('A')} minör pentatonik kutusu. Pembe iki nota (${n('B')} = 2, ${n('F#')} = 6) eklenince ${n('A')} doryen olur.`)}
        <p>Çalışırken bildiğin pentatonik cümleni çal ve araya <strong>yalnızca bir kez</strong> renk notasını koy. Az kullanınca etkisi büyür. Majör ailesinde de aynısı geçerli: majör pentatonik (1 2 3 5 6) ortak iskelettir, 4 ve 7'yi seçerek majör, lidyen ya da miksolidyen yaparsın.</p>`),
      step('Bir riffin modunu bulmak', `
        <p>Elinde bir riff var ve hangi gamla solo atacağını merak ediyorsun. Şu soruları sırayla sor:</p>
        <ol>
          <li><strong>Ev neresi?</strong> Riff nerede dinleniyor? Çoğunlukla en kalın ve en sık nota.</li>
          <li><strong>3. ses?</strong> Kökten 3 perde yukarısı mı var, 4 perde mi? Aileyi seç.</li>
          <li><strong>Olağan dışı nota var mı?</strong> Minörde ♭2 ya da büyük 6, majörde ♭7 ya da ♯4 ara.</li>
          <li><strong>Hiçbiri yoksa</strong> riff büyük olasılıkla pentatoniktir. O zaman seçim senin: üç minör mod da üstünde çalışır, hangisinin rengi hoşuna gidiyorsa onu dene.</li>
        </ol>
        ${riff('Birlikte çözelim', '6.0/0.5 6.0/0.5 6.3 6.0/0.5 6.0/0.5 6.1 | 6.0/0.5 6.0/0.5 6.3 5.2/0.5 5.1/0.5 6.0')}
        <p>Ev ${n('E')}. ${n('G')} var, 3 perde: minör ailesi. ${n('F')} var: ♭2, demek ki frigyen. ${n('A#')}/${n('Bb')} (5. tel 1. perde) ise ♭5'tir, ${n('B')}'den köke inerken kısa bir geçiş notasıdır. Solo için ${n('E')} frigyen ya da güvenli tarafta kalmak istersen ${n('E')} minör pentatonik.</p>
        <p>Metalde sık duyulan bir akraba daha var: <dfn>frigyen dominant</dfn> (1 ♭2 3 4 5 ♭6 ♭7). Frigyenin 3. sesini büyütünce çıkar ve armonik minörün 5. notasından başlayan halidir. Doğu ezgilerini andıran o keskin renk çoğunlukla bundan gelir.</p>`),
      step('Kendini yokla', review(
        ['Doryen ile doğal minör arasındaki tek fark?', '6. ses: doryende büyük, doğal minörde küçük.'],
        [`${n('G')} miksolidyenin notaları hangi majör gamla aynıdır?`, `${n('C')} majör. ${n('G')}, onun 5. notasıdır.`],
        ['Bir riff kökü yarım ses üstüyle birlikte dövüyor. İlk aklına gelen mod?', 'Frigyen.'],
        ['Gamı doğru çalıyorsun ama mod duyulmuyor. Neden?', 'Altta evi ve renk notasını tutan bir şey yok. Kökü tınlat ya da renk notasını içeren iki akor arasında gidip gel.'],
        ['Hangi modun ana akoru eksik akordur?', 'Lokriyen. 5. sesi inik olduğu için ev bile gergindir.'])),
    ],
    practice: () => [
      `Boş 6. teli (${n('E')}) sürekli tınlat; ev budur.`,
      `1. telde ${n('E')} doğal minör çal: 0 2 3 5 7 8 10 12.`,
      'Şimdi 2. perde yerine 1. perdeyi çal: frigyen. Kararmayı duy.',
      'Doğal minöre dön, 8. perde yerine 9. perdeyi çal: doryen. Açılmayı duy.',
    ],
    summary: () => ['Mod: aynı yedi nota, başka bir ev.', 'Bildiğin gamda tek notayı değiştirerek düşün.', 'Rengi o tek nota verir; akorla desteklenirse duyulur.', 'Acele etme: önce pentatonik ve akor sesleri otursun.'],
  },
  caged: {
    goals: ['Bir akoru sapta beş ayrı yerde bulmak', 'Üç telli küçük akorlarla elini kaydırmadan akor değiştirmek', 'Pentatonik kutunun içinde hangi akorun durduğunu görmek'],
    before: () => [
      step('Sapın yarısı neden boş duruyor?', `
        <p>Çoğu gitarist ${chordName('C', 'maj')} akorunu iki yerde bilir: açık hali ve 3. perdedeki barre. Oysa ${list('C', 'E', 'G')} notaları sapın her bölgesinde var. Demek ki aynı akor her bölgede çalınabilir, yalnızca oradaki biçimi bilmek gerekir.</p>
        <p>İyi haber: yeni biçim ezberlemeyeceksin. İlk günlerde öğrendiğin beş açık akor yeter: <strong>C, A, G, E, D</strong>. Bu sıra bir kelime gibi okunur, <dfn>CAGED</dfn>. Bu derste harfler iki ayrı şey söyleyecek: akorun <em>adı</em> ve elin <em>biçimi</em>. "E biçiminde ${chordName('C', 'maj')}", açık E akoruna benzeyen bir el duruşuyla çalınan ${chordName('C', 'maj')} demektir.</p>
        ${warn('<p>Biçimin harfini akorun adı sanmak. Biçim yalnızca elinin nasıl durduğunu söyler. Akorun adını her zaman <strong>kökün hangi notaya geldiği</strong> belirler.</p>')}`),
      step('Açık akor nasıl kayar?', `
        <p>Barre akorda bunu zaten yaptın: açık E biçimini kaydırdın, işaret parmağın üst eşiğin yerine geçti. Aynı şey beş biçimin hepsinde geçerlidir. Açık akordaki boş tellerin yerine parmak koyarsan biçim artık her perdeye taşınabilir.</p>
        ${figure(`<div class="boxes">${cagedShapes(0, 'maj').map(s => chordBox({ name: t`${s.key} biçimi`, frets: s.frets }, noteMap(chordOf(0, 'maj'), 'degree'))).join('')}</div>`, `Beşi de ${chordName('C', 'maj')} akoru. Soldaki sayı kaçıncı perdeden başlandığını gösterir. Şemaya basıp dinle.`)}
        <p>Hepsinde yalnızca 1, 3 ve 5 var. Ses inceldikçe akorun rengi değişir, adı değişmez.</p>`),
      step('Biçimleri birbirine bağlayan kökler', `
        <p>Beş biçimi ayrı ayrı ezberlersen beş yabancı şekil olur. Onları bağlayan şey köklerdir. Her biçimin kökleri belli tellerdedir:</p>
        ${table(['Biçim', 'Kökün olduğu teller', 'Sonraki biçimle ortak kök'], [['C', '5 ve 2', '5. tel'], ['A', '5 ve 3', '3. tel'], ['G', '6, 3 ve 1', '6. ve 1. tel'], ['E', '6, 4 ve 1', '4. tel'], ['D', '4 ve 2', '2. tel']])}
        <p>Son sütunu oku: bir biçimin kökü, sonraki biçimin de köküdür. C biçiminin 5. teldeki kökünü yerinde bırak, elini üst tarafına aç: A biçimi oldu. A biçiminin 3. teldeki kökü G biçiminin de köküdür. Böylece sıra hiç bozulmaz: <strong>C → A → G → E → D → yine C</strong>, bir oktav yukarıda.</p>
        ${example(`<p>${chordName('C', 'maj')} için: C biçimi açık, A biçimi 3. perdede, G biçimi 5. perdede, E biçimi 8. perdede, D biçimi 10. perdede başlar. 12. perdede yeniden C biçimi gelir.</p>`)}
        ${think(`${chordName('G', 'maj')} akorunda sıra hangi biçimle başlar?`, 'G biçimiyle, çünkü açık çalınan odur. Ardından E (3. perde), D (5. perde), C (7. perde) ve A (10. perde) gelir. Sıra aynı, yalnızca başlangıç değişti.')}
        <p>Aşağıda bir kök seç, biçimlere sırayla bas. Soluk noktalar akorun öteki yerleridir; her biçimin yanındakine nasıl yapıştığını izle.</p>`),
    ],
    after: () => [
      step('Hepsini aynı güçte kullanmayacaksın', `
        <p>Dürüst olalım: E ve A biçimleri elin rahat ettiği barre akorlardır, en çok onları basarsın. G ve D biçimlerini tam basmak zordur, C biçimi de geniş açılma ister. CAGED'in asıl değeri altı teli birden basmak değil, <strong>akorun seslerinin nerede olduğunu görmek</strong>tir.</p>
        <p>Bu yüzden biçimleri çoğu zaman parça parça çalarsın: üç dört tel yeter. Tek tek çalmak da yeter; A ve E biçimlerinin sesleri sırayla çalınınca şöyle duyulur:</p>
        ${riff('A biçiminde gezinti', '5.3 4.5 3.5 2.5 | 1.3 2.5 3.5 4.5')}
        ${riff('E biçiminde gezinti', '6.8 5.10 4.10 3.9 | 2.8 1.8 2.8 3.9')}
        <p>İkisinde de aynı üç nota var. Solo çalarken "akor sesine inmek" dediğimiz şey, elinin altındaki biçimi görüp bu notalardan birinde durmaktır.</p>`),
      step('Minör: yalnızca 3. ses iner', `
        <p>Her biçimin minörü, içindeki 3. sesin bir perde kalına kaymasıdır. Yeni bir sistem öğrenmene gerek yok; hangi parmağın 3. sesi tuttuğunu bilmen yeter.</p>
        ${figure(`<div class="boxes">${cagedShapes(9, 'min').map(s => chordBox({ name: t`${s.key} biçimi`, frets: s.frets }, noteMap(chordOf(9, 'min'), 'degree'))).join('')}</div>`, `${chordName('A', 'min')} akorunun beş yeri. ♭3 olan noktayı bul: majörden tek fark odur.`)}
        <p>Minör G ve C biçimleri tam halleriyle pek basılmaz, ama notalarının yeri soloda çok işe yarar.</p>`),
      step('Üçlü: üç tel, üç nota', `
        <p>Bir akorun tamamı üç notadır. Yan yana üç telde birer tanesini çalarsan <dfn>üçlü</dfn> (triad) elde edersin: ne tekrar var ne fazlalık. Grupta iki gitar varsa altı telli iki akor birbirini boğar; biri altta kalın çalarken öteki ince üç telde üçlü çalarsa ikisi de duyulur.</p>
        <p>Üç nota üç farklı sırada dizilebilir. En kalında kök varsa <strong>kök durumu</strong>, 3. ses varsa <strong>1. çevrim</strong>, 5. ses varsa <strong>2. çevrim</strong> denir:</p>
        ${figure(`<div class="boxes">${triadShapes(0, 'maj', 0).map(s => chordBox({ name: ['Kök durumu', '1. çevrim', '2. çevrim'][s.inversion], frets: s.frets }, noteMap(chordOf(0, 'maj'), 'degree'))).join('')}</div>`, `${chordName('C', 'maj')} üçlüsünün ilk üç teldeki üç duruşu.`)}
        <p>Bunlar CAGED biçimlerinin ince tellerdeki uçlarıdır. Yeni bir bilgi değil, bildiğin biçimin küçük bir parçası.</p>`),
      step('Elini kaydırmadan akor değiştirmek', `
        <p>Üçlülerin asıl gücü buradadır. ${chordName('C', 'maj')} – ${chordName('G', 'maj')} – ${chordName('A', 'min')} – ${chordName('F', 'maj')} yürüyüşünü barre akorlarla çalarsan elin sapta gidip gelir. İlk üç telde ise dört akor da aynı dört perdenin içindedir:</p>
        ${riff('Dört akor, dört perde', '3.5+2.5+1.3/2 3.5+2.5+1.3/2 | 3.4+2.3+1.3/2 3.4+2.3+1.3/2 | 3.5+2.5+1.5/2 3.5+2.5+1.5/2 | 3.5+2.6+1.5/2 3.5+2.6+1.5/2')}
        <p>Her geçişte notaların çoğu yerinde kalır ya da bir iki perde oynar. Buna <dfn>ses yürütme</dfn> denir: akorlar art arda konmuş bloklar gibi değil, birlikte yürüyen üç melodi gibi duyulur. ${chordName('A', 'min')} akorundan ${chordName('F', 'maj')} akoruna geçerken yalnızca tek bir parmak, tek bir perde oynuyor.</p>
        <p>Kural basit: <strong>sonraki akorun, şu an elinin altındakine en yakın duruşunu seç.</strong></p>
        ${think(`${chordName('C', 'maj')} ile ${chordName('A', 'min')} arasında hangi notalar yerinde kalır?`, `${n('C')} ve ${n('E')}. ${n('G')} iki perde yükselip ${n('A')} olur. Tab'da yalnızca 1. telin 3'ten 5'e çıktığını görebilirsin.`)}`),
      step('Pentatonik kutu ile akor aynı yerdedir', `
        <p>6. dersteki beş pentatonik kutu ile beş CAGED biçimi aynı haritanın iki görünüşüdür. Her kutunun içinde bir biçim durur. ${chordName('A', 'min')} pentatoniğin 1. kutusuna (5–8. perdeler) bak:</p>
        ${figure(fretboard(noteMap(scaleOf(9, 'minorPent'), 'degree'), { span: [5, 8] }), `${n('A')} minör pentatonik, 1. kutu. 1, ♭3 ve 5 olan noktalar E biçimindeki ${chordName('A', 'min')} akorudur.`)}
        <p>Renkli üç dereceyi birleştir: E biçimindeki ${chordName('A', 'min')} barre akoru çıktı. Kalan iki nota (4 ve ♭7) akorun arasını dolduran geçiş sesleridir. Kutunun içinde akoru görmeye başladığında solo, rastgele beş notada gezinmekten çıkar.</p>
        ${riff('Akor sesinde başla, akor sesinde bitir', '3.7/0.5 3.5/0.5 4.7 3.5/0.5 3.7/0.5 2.5 | 1.5 2.8 2.5 3.5')}
        <p>Aynı kutu ${chordName('C', 'maj')} için de geçerlidir, çünkü ${n('C')} majör pentatonik aynı beş notadır. O zaman içindeki biçim G biçimi olur.</p>`),
      step('Nasıl çalışmalı?', `
        <p>Beş biçimi, iki türü ve on iki kökü aynı anda ezberlemeye kalkma. Şu sırayla ilerle, her adıma birkaç gün ver:</p>
        <ol>
          <li><strong>Tek akor, iki biçim.</strong> ${chordName('C', 'maj')} akorunu A ve E biçimlerinde çal, köklerini söyle.</li>
          <li><strong>Araya G biçimini koy.</strong> Tam basma, yalnızca 3, 2 ve 4. telleri çal. İki biçimin nasıl birleştiğini gör.</li>
          <li><strong>D ve C biçimlerini ekle.</strong> Artık 12 perdelik tur tamam.</li>
          <li><strong>Kökü değiştir.</strong> Aynı turu ${n('G')} ve ${n('A')} için yap.</li>
          <li><strong>Üçlülere geç.</strong> Bildiğin bir şarkının akorlarını yalnızca ilk üç telde, elini en az oynatarak çal.</li>
        </ol>
        <p>Kökü saniyede bulamıyorsan sorun biçimde değil, nota bilgisindedir. O zaman <a href="#sap">Sap oyunu</a>'nda 6. ve 5. teli çalış, sonra dön.</p>`),
      step('Kendini yokla', review(
        ['CAGED sırasında E biçiminden sonra hangisi gelir?', 'D biçimi. Ortak kökleri 4. teldedir.'],
        [`${chordName('D', 'maj')} akorunu A biçimiyle kaçıncı perdede basarsın?`, `5. perdede: 5. telin 5. perdesi ${n('D')}.`],
        ['Bir majör biçimi minöre çevirmek için ne yaparsın?', '3. sesi bir perde kalına indirirsin. Kök ve 5. ses yerinde kalır.'],
        [`Kalından inceye ${list('E', 'G', 'C')}: hangi akor, hangi duruş?`, `${chordName('C', 'maj')}, 1. çevrim. En kalında 3. ses var.`],
        [`${n('A')} minör pentatoniğin 1. kutusunda hangi akor biçimi durur?`, `E biçimindeki ${chordName('A', 'min')}.`])),
    ],
    practice: () => [
      `${chordName('C', 'maj')} akorunu sapta beş yerde sırayla çal. Her yerde önce kökü bul ve adını söyle.`,
      'Metronomu yavaş aç, dört akorluk üçlü yürüyüşünü çal. Elin dört perdenin dışına çıkmasın.',
      `${n('A')} minör pentatonik kutuda bir cümle çal ve yalnızca 1, ♭3 ya da 5 olan bir notada bitir.`,
    ],
    summary: () => ['Beş açık akor biçimi C, A, G, E, D sırasıyla bütün sapı kaplar.', 'Biçimler ortak kökleriyle birbirine bağlanır; akorun adını kök verir.', 'Üçlü, akorun üç telde yalın halidir; üç duruşu vardır.', 'En yakın duruşu seçersen el kaymaz, akorlar melodi gibi yürür.'],
  },
  arpej: {
    goals: ['Arpejin ne olduğunu ve gamdan farkını söylemek', 'Bildiğin akor şeklinin içinde arpejini bulmak', 'Akor değişince arpeji de değiştirmek'],
    before: () => [
      step('Akoru sırayla çalmak', `
        <p>Bir akorun notalarını aynı anda değil <strong>tek tek</strong> çalarsan <dfn>arpej</dfn> olur. Yeni nota yok, yeni formül yok: ${chordName('A', 'min')} akoru ${list('A', 'C', 'E')} ise ${chordName('A', 'min')} arpeji de ${list('A', 'C', 'E')} notalarıdır.</p>
        ${listens(listen('Akor', chordStep('A', 'min', 3)), listen('Arpej', [[45], 0.6], [[48], 0.6], [[52], 0.6], [[57], 0.6], [[60], 0.6], [[64], 1.5]))}
        <p>Kulağın ikisinde de aynı akoru duyar. Arpejin gücü budur: tek gitarla, tek notalarla çalarken bile altındaki akor belli olur.</p>`),
      step('Gam mı, arpej mi?', `
        <p>Gam yoldur, arpej duraklardır. Gamda gezerken her notaya basabilirsin ama hepsi aynı derecede oturmaz. Arpej, gamın içinden yalnızca <strong>o anki akora ait</strong> olanları seçer.</p>
        ${table(['', 'Notalar', 'Ne söyler?'], [[`${n('A')} minör pentatonik`, list('A', 'C', 'D', 'E', 'G'), 'Hangi tondayız'], [`${chordName('A', 'min')} arpeji`, list('A', 'C', 'E'), 'Şu anda hangi akor çalıyor']])}
        ${warn('<p>Bütün soloyu arpejle çalmak. Yalnızca duraklarda gezersen müzik parmak alıştırması gibi duyulur. Yolu gamla yürü, akor değişirken bir durağa bas.</p>')}`),
      step('Arpej, akor şeklinin içindedir', `
        <p>Yeni bir harita ezberlemene gerek yok. Barre akoru bas, sonra elini aynı bölgede tutup akorun notalarını tel tel ara. 5. perdedeki ${chordName('A', 'min')} için:</p>
        ${riff(`${chordName('A', 'min')} arpeji, 5. perde`, '6.5/0.5 6.8/0.5 5.7/0.5 4.7/0.5 3.5/0.5 2.5/0.5 1.5/0.5 1.8/0.5')}
        <p>Çoğu telde tek nota düştüğüne dikkat et. Gamda bir telde iki üç nota çalarsın, arpejde her notada tel değişir. Zorluğu da buradan gelir: iki el aynı anda tel değiştirmelidir.</p>
        <p>Aşağıda kökü ve türü seç. Parlak noktalar tek el pozisyonunda çalabileceklerindir.</p>`),
    ],
    after: () => [
      step('Akorla birlikte değiş', `
        <p>Arpej en çok akor değişirken işe yarar. ${chordName('A', 'min')} – ${chordName('F', 'maj')} – ${chordName('C', 'maj')} – ${chordName('G', 'maj')} yürüyüşünde elini yerinden oynatmadan dört arpej çalabilirsin:</p>
        ${riff('Dört akor, dört arpej', '4.7 3.5 2.5 1.5 | 4.7 3.5 2.6 1.5 | 4.5 3.5 2.5 1.3 | 4.5 3.4 2.3 1.3', [['A', 'min'], ['F'], ['C'], ['G']])}
        <p>İlk iki ölçüyü karşılaştır: yalnızca 2. teldeki nota bir perde yükseldi, ${n('E')} yerine ${n('F')} geldi. İki akorun bütün farkı buydu ve sen onu tek notayla duyurdun.</p>
        ${think('Akor değişirken hangi notaya basarsan değişim en açık duyulur?', 'Yeni akorda olup eskisinde olmayan notaya. Çoğu zaman bu, yeni akorun 3. sesidir.')}`),
      step('Yedili arpejler', `
        <p>Üç notaya bir de 7. sesi eklersen arpej yumuşar ve cümle gibi akar. ${chordName('A', 'm7')} arpeji ${list('A', 'C', 'E', 'G')} notalarıdır. Pentatonikten yalnızca ${n('D')} eksik, bu yüzden elin onu zaten tanır:</p>
        ${riff(`${chordName('A', 'm7')} arpeji`, '6.5/0.5 6.8/0.5 5.7/0.5 4.5/0.5 4.7/0.5 3.5/0.5 2.5/0.5 2.8/0.5')}
        ${table(['Akor', 'Arpejin notaları', 'Nerede duyarsın?'], [[chordName('A', 'm7'), list('A', 'C', 'E', 'G'), 'Funk, soul, blues'], [chordName('A', 'dom7'), list('A', 'C#', 'E', 'G'), 'Blues ve rock and roll'], [chordName('A', 'maj7'), list('A', 'C#', 'E', 'G#'), 'Yumuşak şarkılar, caz']])}`),
      step('Sağ el: kırık akor ve sweep', `
        <p>Aynı notalar iki ayrı teknikle çalınır. <strong>Kırık akorda</strong> şekli basılı tutarsın, notalar üst üste çınlar. Balad girişlerinin çoğu böyledir:</p>
        ${riff('Kırık akor, notalar çınlasın', '5.3/0.5 4.2/0.5 3.0/0.5 2.1/0.5 3.0/0.5 4.2/0.5')}
        <p><strong>Sweep</strong>'te pena tellerin üstünden tek hareketle geçer, sol el ise her notayı çaldıktan hemen sonra parmağını gevşetir. Notalar üst üste binmemelidir:</p>
        ${riff('Üç telli sweep şekli', '3.5/0.5 2.5/0.5 1.5/0.5 1.8/0.5 1.5/0.5 2.5/0.5')}
        <p>Sweep yavaşken de temiz olmalıdır. Hızlandırmadan önce her notanın ayrı duyulduğundan emin ol.</p>`),
      step('Kendini yokla', review(
        ['Arpej ile akor arasındaki fark nedir?', 'Notaları aynıdır. Akorda birlikte, arpejde sırayla çalınır.'],
        [`${chordName('D', 'min')} arpeji hangi notalardan oluşur?`, `${list('D', 'F', 'A')}.`],
        [`${chordName('C', 'maj')} akorundan ${chordName('A', 'min')} akoruna geçerken hangi nota değişimi duyurur?`, `${n('A')}. ${n('C')} ve ${n('E')} iki akorda da vardır.`],
        ['Kırık akor ile sweep arasında sol el ne yapar?', 'Kırık akorda parmaklar basılı kalır, notalar çınlar. Sweepte her parmak notadan sonra gevşer.'])),
    ],
    practice: () => [
      `${chordName('A', 'min')} arpejini 5. perdede metronomla çık ve in. Her vuruşa bir nota.`,
      'Bildiğin iki akor seç. İkisinin arpejini aynı bölgede bul, dört vuruşta bir değiştir.',
      'Pentatonik bir cümle çal, akor değiştiği anda yeni akorun 3. sesine bas.',
    ],
    summary: () => ['Arpej, akorun notalarını sırayla çalmaktır.', 'Gam yolu, arpej durakları gösterir.', 'Her arpej bildiğin akor şeklinin içinde durur.', 'Akor değişince yalnızca değişen notayı bulman yeter.'],
  },
  uzanti: {
    goals: ['Bir akora 7 ve 9 eklemenin ne demek olduğunu söylemek', 'add9, 9 ve maj9 yazılarını ayırmak', 'Tondaki sade akorları zengin halleriyle değiştirmek'],
    before: () => [
      step('1, 3, 5... sonra?', `
        <p>7. derste akoru gamdan birer atlayarak kurdun: 1, 3, 5. Atlamaya devam edersen sıradaki nota 7, ondan sonraki 9 olur. Bunlara akorun <dfn>uzantıları</dfn> denir.</p>
        ${table(['Kaç nota?', `${n('C')} üstünde`, 'Yazılışı'], [['3', list('C', 'E', 'G'), chordName('C', 'maj')], ['4', list('C', 'E', 'G', 'B'), chordName('C', 'maj7')], ['5', list('C', 'E', 'G', 'B', 'D'), chordName('C', 'maj9')]])}
        <p>Gamda yedi nota var, 9 nereden çıktı? 8. ses kökün bir oktav üstüdür, 9 da 2. sesin bir oktav üstü. Yani <strong>9 ile 2 aynı notadır</strong>. 9 denmesinin sebebi akorun üst katında durmasıdır.</p>
        ${listens(listen(chordName('C', 'maj'), chordStep('C', 'maj', 3)), listen(chordName('C', 'maj7'), chordStep('C', 'maj7', 3)), listen(chordName('C', 'maj9'), chordStep('C', 'maj9', 3)))}`),
      step('Tondaki yedi akorun yedilisi', `
        <p>${n('C')} majördeki her akora gamdan bir ses daha ekle. Eklediğin nota hep gamın içindendir, ama köke uzaklığı değiştiği için türleri de değişir:</p>
        ${table(['Derece', 'Sade', 'Yedili', 'Eklenen nota'], [['I', chordName('C', 'maj'), chordName('C', 'maj7'), n('B')], ['ii', chordName('D', 'min'), chordName('D', 'm7'), n('C')], ['iii', chordName('E', 'min'), chordName('E', 'm7'), n('D')], ['IV', chordName('F', 'maj'), chordName('F', 'maj7'), n('E')], ['V', chordName('G', 'maj'), chordName('G', 'dom7'), n('F')], ['vi', chordName('A', 'min'), chordName('A', 'm7'), n('G')], ['vii°', chordName('B', 'dim'), chordName('B', 'm7b5'), n('A')]])}
        <p>Tek bir akor ötekilere benzemiyor: <strong>V</strong>. Majör akora ♭7 alan yalnızca odur. Bu yüzden bir şarkıda ${chordName('G', 'dom7')} görürsen evin büyük olasılıkla ${n('C')} olduğunu tahmin edebilirsin.</p>`),
      step('add9, 9 ve maj9 aynı şey değil', `
        <p>Üçünde de 9 var. Fark, 7. sesin olup olmadığı ve hangisi olduğudur:</p>
        ${table(['Yazı', 'Formül', 'Notalar', 'Duygu'], [[chordName('C', 'add9'), '1 3 5 9', list('C', 'E', 'G', 'D'), 'Açık, parlak; pop ve rock'], [chordName('C', 'dom9'), '1 3 5 ♭7 9', list('C', 'E', 'G', 'Bb', 'D'), 'Funk ve blues'], [chordName('C', 'maj9'), '1 3 5 7 9', list('C', 'E', 'G', 'B', 'D'), 'Yumuşak, geniş']])}
        <p>Kuralı şöyle aklında tut: yalnızca <strong>9</strong> yazıyorsa altında ♭7 de vardır. <strong>add</strong> "yalnızca bunu ekle" demektir, 7 yoktur.</p>
        ${listens(listen(chordName('C', 'add9'), chordStep('C', 'add9', 3)), listen(chordName('C', 'dom9'), chordStep('C', 'dom9', 3)), listen(chordName('C', 'maj9'), chordStep('C', 'maj9', 3)))}
        <p>Aşağıda bir ton seç ve aynı yedi akoru üç, dört ve beş notayla dinle.</p>`),
    ],
    after: () => [
      step('Renk değişir, görev değişmez', `
        <p>8. derste akorların üç görevini gördün: ev, yolculuk, gerilim. Uzantı eklemek görevi değiştirmez. ${chordName('D', 'min')} yerine ${chordName('D', 'm9')} çalarsan yine yolculuktasın, yalnızca manzara güzelleşir.</p>
        ${listens(listen('Sade', chordStep('D', 'min'), chordStep('G'), chordStep('C', 'maj', 3)), listen('Yedili', chordStep('D', 'm7'), chordStep('G', 'dom7'), chordStep('C', 'maj7', 3)), listen('Dokuzlu', chordStep('D', 'm9'), chordStep('G', 'dom9'), chordStep('C', 'maj9', 3)))}
        <p>Demek ki bildiğin bir şarkıyı hiç bozmadan zenginleştirebilirsin: yürüyüş aynı kalır, tek tek akorların yerine aynı kökün yedilisini ya da dokuzlusunu koyarsın.</p>
        ${warn('<p>Eklenen notayı gamdan bağımsız seçmek. I ve IV akoruna ♭7 eklersen aile dışına çıkarsın. Blues bunu bilerek yapar, ama yumuşak bir baladda ses birden sertleşir.</p>')}`),
      step('Hepsini basmak zorunda değilsin', `
        <p>Beş notalı akoru dört parmakla nasıl basacaksın? Bazılarını atlarsın. Atılacak ilk nota <strong>5</strong>tir, çünkü akorun türünü söylemez. Grupta bas varsa <strong>kök</strong> de atılabilir, onu bas çalar.</p>
        <p>Mutlaka kalması gerekenler 3 ve 7'dir: 3 majör mü minör mü olduğunu, 7 akorun nereye gitmek istediğini söyler.</p>
        ${riff('Yalnızca 3 ve 7: ii – V – I', '4.3+3.5/2 4.3+3.5/2 | 4.3+3.4/2 4.3+3.4/2 | 4.2+3.4/4', [['D', 'm7'], ['G', 'dom7'], ['C', 'maj7']])}
        <p>İki tel, neredeyse hiç kımıldamayan bir el, ama üç akor da belli.</p>`),
      step('Merdivenin devamı: 11, 13 ve sus', `
        <p>Atlamaya devam edersen 11 (4. ses) ve 13 (6. ses) gelir; sonra gam biter ve başa dönersin. Gitarda bunlar çoğunlukla tek bir renk notası olarak eklenir.</p>
        <p>11. sesi 3 ile birlikte çalmak majör akorda sert duyulur, aralarında yarım ses vardır. Çözüm 3. sesi çıkarmaktır: bildiğin ${chordName('C', 'sus4')} budur.</p>
        ${listens(listen('Askıda ve çözülme', chordStep('G', 'sus4', 2), chordStep('G', 'dom7', 2), chordStep('C', 'maj', 3)))}`),
      step('Kendini yokla', review(
        ['9. ses aslında hangi sestir?', '2. sesin bir oktav üstü.'],
        [`${chordName('G', 'dom9')} ile ${chordName('G', 'add9')} arasındaki fark nedir?`, `${n('F')}: 9 yazınca ♭7 de çalınır, add9 yazınca çalınmaz.`],
        [`${n('G')} majörde V akorunun yedilisi hangisidir?`, `${chordName('D', 'dom7')}. Majör akora ♭7 alan tek derece V'tir.`],
        ['Beş notalı bir akoru sadeleştirirken önce hangi notayı atarsın?', '5. sesi. 3 ve 7 kalmalıdır.'])),
    ],
    practice: () => [
      `${chordName('C', 'maj')}, ${chordName('A', 'min')}, ${chordName('F', 'maj')}, ${chordName('G', 'maj')} yürüyüşünü çal. Sonra her akorun yedilisiyle yeniden çal.`,
      `Açık ${chordName('C', 'maj')} akorunda serçe parmağınla 2. telin 3. perdesine bas: ${chordName('C', 'add9')}. İkisi arasında gidip gel.`,
      'Bir akoru yalnızca 3 ve 7. sesiyle çal. Türü hâlâ anlaşılıyor mu, dinle.',
    ],
    summary: () => ['Akor birer atlayarak büyür: 1 3 5 7 9.', '9 ile 2 aynı notadır, bir oktav üstte durur.', 'Yalnızca 9 yazıyorsa ♭7 de vardır; add9 yazıyorsa yoktur.', 'Uzantı rengi değiştirir, akorun görevini değiştirmez.'],
  },
  odunc: {
    goals: ['Aile dışından gelen bir akorun nereden ödünç alındığını bulmak', 'IV yerine iv koyunca ne olduğunu duymak', 'Triton değişiminin neden çalıştığını açıklamak'],
    before: () => [
      step('Komşudan alınan akor', `
        <p>${n('C')} majörde bir şarkı çalıyorsun ve araya ${chordName('F', 'min')} giriyor. ${chordName('F', 'min')} o ailede yok, ama yanlış da duyulmuyor. Nereden geldi? Aynı evin karanlık ikizinden: <strong>${n('C')} minörden</strong>.</p>
        <p>Kökü aynı, gamı farklı tondan akor almaya <dfn>ödünç akor</dfn> denir. En çok paralel minörden alınır:</p>
        ${table([`${n('C')} majörün kendi akoru`, `${n('C')} minörden ödünç`, 'Yazılışı'], [[chordName('F', 'maj'), chordName('F', 'min'), 'IV yerine iv'], [chordName('E', 'min'), chordName('Eb', 'maj'), 'iii yerine ♭III'], [chordName('A', 'min'), chordName('Ab', 'maj'), 'vi yerine ♭VI'], [chordName('B', 'dim'), chordName('Bb', 'maj'), 'vii° yerine ♭VII']])}
        <p>♭ işareti "kökü yarım ses aşağıda" demektir. ♭VII, 7. sesin yarım ses altına kurulan majör akordur.</p>`),
      step('IV yerine iv: tek nota, büyük duygu', `
        <p>En çok duyacağın ödünç akor budur. ${chordName('F', 'maj')} ile ${chordName('F', 'min')} arasında tek nota değişir: ${n('A')} yarım ses iner, ${n('Ab')} olur. O nota sonra bir yarım ses daha inip ${n('G')} üstüne, yani ${chordName('C', 'maj')} akorunun içine düşer.</p>
        ${listens(listen('Sade: IV → I', chordStep('C'), chordStep('F'), chordStep('F'), chordStep('C', 'maj', 3)), listen('Ödünç: IV → iv → I', chordStep('C'), chordStep('F'), chordStep('F', 'min'), chordStep('C', 'maj', 3)))}
        <p>İkincisindeki iç çekiş, inen o tek sesten gelir: ${n('A')} → ${n('Ab')} → ${n('G')}.</p>
        ${riff('İçerideki inen ses', '3.2/4 | 3.1/4 | 3.0/4', [['F'], ['F', 'min'], ['C']])}`),
      step('♭VI ve ♭VII: rock kapısı', `
        <p>Majör bir şarkının sonunda ♭VI – ♭VII – I duyarsan kahramanca bir yükseliş hissedersin. Kökler birer tam ses çıkar: ${n('Ab')}, ${n('Bb')}, ${n('C')}. Power chord ile çalındığı için rock ve metalde çok sevilir.</p>
        ${listens(listen('♭VI → ♭VII → I', chordStep('Ab'), chordStep('Bb'), chordStep('C', 'maj', 3)), listen('IV → V → I', chordStep('F'), chordStep('G'), chordStep('C', 'maj', 3)))}
        <p>♭VII, V yerine de geçebilir. V eve sertçe iter, ♭VII ise yandan ve rahat gelir.</p>
        <p>Aşağıda bir ton ve bir değişim seç, iki yürüyüşü yan yana dinle.</p>`),
    ],
    after: () => [
      step('Solo çalarken yalnızca bir nota değişir', `
        <p>Ödünç akor geldiğinde bütün gamı değiştirmene gerek yok. Akorun içindeki yabancı notayı bul, o ölçüde gamdaki komşusunun yerine onu çal. ${chordName('F', 'min')} için bu, ${n('A')} yerine ${n('Ab')} demektir.</p>
        ${riff('Yabancı notaya in', '2.5 2.6 1.5 2.6 | 2.5 2.6 1.4 2.6 | 1.3/4', [['F'], ['F', 'min'], ['C']])}
        ${think(`${n('C')} majörde ${chordName('Bb', 'maj')} geldi. Hangi notaya dikkat edersin?`, `${n('B')} yerine ${n('Bb')}. Akorun öteki iki notası, ${n('D')} ve ${n('F')}, zaten gamın içinde.`)}`),
      step('Triton değişimi: gerilimi başka kapıdan getir', `
        <p>${chordName('G', 'dom7')} neden eve dönmek ister? İçindeki ${n('B')} ile ${n('F')} arasında üç tam ses, yani bir <dfn>triton</dfn> vardır. ${n('B')} yarım ses çıkıp ${n('C')}, ${n('F')} yarım ses inip ${n('E')} olmak ister.</p>
        <p>Tritonun ilginç bir özelliği var: oktavı tam ortadan böler, ters çevirince yine triton çıkar. Bu yüzden aynı iki nota başka bir yedili akorda daha bulunur:</p>
        ${table(['Akor', '3. ses', '♭7. ses'], [[chordName('G', 'dom7'), n('B'), n('F')], [chordName('Db', 'dom7'), n('F'), `${n('Cb')} (${n('B')} ile aynı perde)`]])}
        <p>Gerilimi yapan iki nota ortak olduğuna göre biri ötekinin yerine geçebilir. <strong>Kural: V7 yerine, kökü üç tam ses uzaktaki 7'li akoru çal.</strong> Çemberde bu, tam karşıdaki dilimdir.</p>`),
      step('Kazancı: bas yarım yarım iner', `
        <p>${chordName('D', 'm7')} – ${chordName('G', 'dom7')} – ${chordName('C', 'maj7')} yürüyüşünde bas ${list('D', 'G', 'C')} diye sıçrar. ${chordName('G', 'dom7')} yerine ${chordName('Db', 'dom7')} koyarsan ${list('D', 'Db', 'C')} olur, eve kayarak iner.</p>
        ${listens(listen('ii – V – I', chordStep('D', 'm7'), chordStep('G', 'dom7'), chordStep('C', 'maj7', 3)), listen('ii – ♭II7 – I', chordStep('D', 'm7'), chordStep('Db', 'dom7'), chordStep('C', 'maj7', 3)))}
        ${riff('Yalnızca bas', '5.5/2 5.4/2 | 5.3/4')}
        <p>Cazda çok sık, rock ve popta seyrek duyarsın. Blues sonlarında da iş görür: son V7 yerine eve yarım ses üstten in.</p>
        ${warn('<p>Bu değişimi melodiye bakmadan yapmak. Melodi o anda yeni akorla çarpışan bir notada uzun duruyorsa kötü duyulur. Önce melodiyle birlikte dinle.</p>')}`),
      step('Kendini yokla', review(
        [`${n('G')} majörde iv akoru hangisidir?`, `${chordName('C', 'min')}. ${n('G')} minörden ödünç alınır.`],
        [`${n('D')} majörde ♭VII hangi akordur?`, `${chordName('C', 'maj')}. 7. ses ${n('C#')} yarım ses iner.`],
        [`${chordName('D', 'dom7')} yerine triton değişimiyle hangi akor gelir?`, `${chordName('Ab', 'dom7')}.`],
        ['Bu iki akorun ortak iki notası hangi dereceleridir?', '3. ve ♭7. sesleri. Birinin 3. sesi ötekinin ♭7. sesidir.'])),
    ],
    practice: () => [
      `${chordName('C', 'maj')} – ${chordName('F', 'maj')} – ${chordName('F', 'min')} – ${chordName('C', 'maj')} yürüyüşünü çal ve içeride inen sesi söyleyerek izle.`,
      `${n('A')} majörde ♭VI – ♭VII – I yürüyüşünü power chord ile çal: ${list('F', 'G', 'A')}.`,
      `${chordName('D', 'm7')} – ${chordName('G', 'dom7')} – ${chordName('C', 'maj7')} yürüyüşünü çal, sonra ortadaki akoru ${chordName('Db', 'dom7')} ile değiştir.`,
    ],
    summary: () => ['Ödünç akor, kökü aynı öteki gamdan alınır.', 'IV yerine iv tek notayı yarım ses indirir.', '♭VI – ♭VII – I rock ve metalin yükselişidir.', 'Triton değişimi: V7 yerine üç tam ses uzaktaki 7; bas eve yarım ses üstten iner.'],
  },
};
