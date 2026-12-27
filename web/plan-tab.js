// Program çalışmalarının tab'ı: çizer, çalar, video bağlantısını gösterir. el() app.js'te.

const NOTE_MARKS = { bend: 'b (0 4)', vibrato: 'v', hammer: 'h', slide: 'sl' };

function toAlphaTex({ bars }, tempo) {
  const beat = b => {
    const notes = b.notes.map(n => {
      const marks = [NOTE_MARKS[n.technique], b.palm_mute && 'pm'].filter(Boolean).join(' ');
      return `${{ tie: '-', dead: 'x' }[n.technique] ?? n.fret}.${n.string}${marks && `{${marks}}`}`;
    });
    const effects = [b.dotted && 'd', b.triplet && 'tu 3', { down: 'sd', up: 'su' }[b.stroke]].filter(Boolean).join(' ');
    return `${notes.length ? `(${notes.join(' ')})` : 'r'}.${b.duration}${effects && `{${effects}}`}`;
  };
  return `\\tempo ${tempo} \\track "Gitar" \\staff {tabs} \\tuning E4 B3 G3 D3 A2 E2 . `
    + bars.map(bar => `${bar.time ? `\\ts ${bar.time.join(' ')} ` : ''}${bar.beats.map(beat).join(' ')}`).join(' | ');
}

let stopPlanTab = () => {}; // aynı anda tek tab çalar
addEventListener('hashchange', () => stopPlanTab());

function planTab(item, wantedBpm) {
  const tempo = item.start_bpm || 80;
  const paper = el('div', { class: 'plan-paper' });
  const play = el('button', { type: 'button' }, '▶ Dinle');
  const numbers = item.tab.bars.map(bar => bar.number);
  const source = item.tab.source
    ? t`${numbers[0] === numbers.at(-1) ? t`Ölçü ${numbers[0]}` : t`Ölçü ${numbers[0]}-${numbers.at(-1)}`}, kendi tab dosyandan`
    : 'Egzersiz';
  const box = el('div', { class: 'plan-tab' }, paper, el('div', { class: 'plan-tools' }, play, el('span', { class: 'muted' }, source)));
  let player;

  const draw = () => {
    const color = getComputedStyle(box);
    const ink = color.getPropertyValue('--tab-ink').trim(), soft = color.getPropertyValue('--tab-soft').trim();
    player = new alphaTab.AlphaTabApi(paper, {
      core: { fontDirectory: '/alphatab/font/', scriptFile: `${location.origin}/alphatab/alphaTab.min.js` },
      display: { staveProfile: alphaTab.StaveProfile.Tab, layoutMode: alphaTab.LayoutMode.Page, padding: [12, 10], scale: 1.1,
        resources: { staffLineColor: soft, barSeparatorColor: soft, barNumberColor: soft, mainGlyphColor: ink,
          secondaryGlyphColor: ink, scoreInfoColor: ink } },
      notation: { rhythmMode: alphaTab.TabRhythmMode.ShowWithBars,
        elements: new Map([[alphaTab.NotationElement.GuitarTuning, false], [alphaTab.NotationElement.TrackNames, false],
          [alphaTab.NotationElement.EffectTempo, false], [alphaTab.NotationElement.EffectDynamics, false]]) },
      player: { playerMode: alphaTab.PlayerMode.Disabled, soundFont: '/web/soundfont/GeneralUser-GS.sf2',
        scrollMode: alphaTab.ScrollMode.Off, enableUserInteraction: false },
    });
    player.error.on(() => { paper.textContent = t('Tab çizilemedi.'); });
    const score = alphaTab.importer.ScoreLoader.loadAlphaTex(toAlphaTex(item.tab, tempo), player.settings);
    // Sayaç hep 1'den başlıyor, asıl ölçü numarası tab'ın altında yazıyor.
    score.stylesheet.barNumberDisplay = alphaTab.model.BarNumberDisplay.Hide;
    player.renderScore(score, [0]);
  };
  // Kapalı günün genişliği olmadığı için tab ilk göründüğünde çizilir.
  new IntersectionObserver((entries, observer) => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    draw();
  }).observe(paper);

  let on = false;
  const stop = () => {
    on = false;
    player?.stop();
    paper.classList.remove('playing');
    play.textContent = t('▶ Dinle');
    stopPlanTab = () => {};
  };
  const begin = () => {
    if (!on) return; // ses yüklenirken durduruldu
    player.playbackSpeed = Math.min(8, Math.max(.125, wantedBpm() / tempo));
    player.isLooping = true;
    player.masterVolume = 2; // ses paketinin kendi seviyesi kısık
    player.metronomeVolume = .6;
    player.play();
    paper.classList.add('playing');
    play.textContent = t('■ Durdur');
  };
  play.addEventListener('click', () => {
    if (on) { stop(); return; }
    stopVideo();
    stopPlanTab();
    stopPlanTab = stop;
    on = true;
    if (player.isReadyForPlayback) { begin(); return; }
    play.textContent = t('Yükleniyor…');
    player.settings.player.playerMode = alphaTab.PlayerMode.EnabledSynthesizer;
    player.updateSettings();
    player.playerReady.on(begin);
    player.render();
  });
  return box;
}

let stopVideo = () => {}; // aynı anda tek video oynar
// Kart kapanınca, sekme ya da bölüm değişince video arkada çalmasın.
addEventListener('hashchange', () => stopVideo());
document.addEventListener('click', event => { if (event.target.closest('[role=tab]')) stopVideo(); });
document.addEventListener('toggle', event => {
  if (!event.target.open && event.target.querySelector('.video-frame')) stopVideo();
}, true);

function videoLink({ url, title, channel, search }) {
  if (!url) { // eski programlarda yalnızca arama sözcükleri var
    return el('p', {}, el('a', { href: `https://www.youtube.com/results?search_query=${encodeURIComponent(search)}`, target: '_blank', rel: 'noopener noreferrer' }, t`YouTube'da ara: ${search}`));
  }
  const query = new URL(url).searchParams;
  const id = query.get('v');
  const start = Number(query.get('t'));
  const cover = el('button', { type: 'button', class: 'video', onclick: () => {
    stopVideo();
    stopPlanTab();
    const frame = el('iframe', { class: 'video-frame', title, allow: 'autoplay; encrypted-media; fullscreen; picture-in-picture', allowfullscreen: '',
      referrerpolicy: 'strict-origin-when-cross-origin', src: `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&start=${start}` });
    stopVideo = () => {
      frame.replaceWith(cover);
      stopVideo = () => {};
    };
    cover.replaceWith(frame);
    frame.focus();
  } },
  el('img', { src: `https://i.ytimg.com/vi/${id}/mqdefault.jpg`, alt: '', width: 160, height: 90, loading: 'lazy' }),
  el('span', {}, el('strong', {}, title), el('small', {}, `${channel}, YouTube`), el('b', {}, start ? t`▶ Oynat (${clock(start)})` : '▶ Oynat')));
  return el('div', {}, cover, el('a', { class: 'video-out', href: url, target: '_blank', rel: 'noopener noreferrer' }, 'YouTube\'da aç'));
}
