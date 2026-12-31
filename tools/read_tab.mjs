// node read_tab.mjs <dosya>                             -> {"tracks": [...], "bars": N}
// node read_tab.mjs <dosya> <kanal> <ilkOlcu> <sonOlcu> -> {"tempo": BPM, "notes": [...]}
import { readFileSync } from 'node:fs';
import * as alphaTab from '@coderline/alphatab';

const TICKS_PER_QUARTER = 960;
// Kütüphanenin hata dökümü, kullanıcıya gösterilen stderr mesajına karışmasın.
alphaTab.Logger.logLevel = alphaTab.LogLevel.None;

function fail(message) {
  console.error(message);
  process.exit(1);
}

function load(path) {
  let data;
  try {
    data = readFileSync(path);
  } catch {
    fail(`Tab dosyası açılamadı: ${path}`);
  }
  try {
    return path.toLowerCase().endsWith('.alphatex')
      ? alphaTab.importer.ScoreLoader.loadAlphaTex(data.toString('utf8'))
      : alphaTab.importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(data));
  } catch {
    fail('Tab dosyası okunamadı, Guitar Pro dosyası olmayabilir.');
  }
}

// Tekrarlar açılmış halde, çalınma sırasıyla ölçüler.
function playedBars(score) {
  const midi = new alphaTab.midi.MidiFile();
  const generator = new alphaTab.midi.MidiFileGenerator(
    score, new alphaTab.Settings(), new alphaTab.midi.AlphaSynthMidiFileHandler(midi));
  generator.generate();
  return generator.tickLookup.masterBars;
}

function selectRange(bars, from, to) {
  const first = bars.findIndex(b => b.masterBar.index === from - 1);
  if (first < 0) fail(`${from}-${to} ölçü aralığı tab'da yok`);
  let last = first;
  while (last < bars.length && bars[last].masterBar.index !== to - 1) last++;
  if (last === bars.length) fail(`${from}-${to} ölçü aralığı tab'da yok`);
  // Aralık içinde kalan tekrarlar da çalınır.
  for (let i = last + 1; i < bars.length; i++) {
    const n = bars[i].masterBar.index + 1;
    if (n < from || n > to) break;
    last = i;
  }
  return bars.slice(first, last + 1);
}

function secondsClock(bars) {
  const changes = bars.flatMap(b => b.tempoChanges).sort((a, b) => a.tick - b.tick);
  return tick => {
    let seconds = 0;
    for (let i = 0; i < changes.length && changes[i].tick < tick; i++) {
      const end = Math.min(tick, changes[i + 1]?.tick ?? tick);
      seconds += ((end - changes[i].tick) / TICKS_PER_QUARTER) * (60 / changes[i].tempo);
    }
    return seconds;
  };
}

function readNotes(score, trackIndex, from, to) {
  const track = score.tracks[trackIndex];
  if (!track) fail(`${trackIndex} numaralı kanal yok`);
  const staff = track.staves[0];
  if (staff.isPercussion) fail('Seçilen kanal davul, gitar kanalı seç');
  const bars = playedBars(score);
  const clock = secondsClock(bars);
  const range = selectRange(bars, from, to);
  const origin = clock(range[0].start);
  const notes = [];
  const lastOnString = new Map();
  for (const played of range) {
    const index = played.masterBar.index;
    const beats = staff.bars[index].voices.flatMap(v => v.beats)
      .sort((a, b) => a.playbackStart - b.playbackStart);
    for (const beat of beats) {
      const tick = played.start + beat.playbackStart;
      const start = clock(tick) - origin;
      const end = clock(tick + beat.playbackDuration) - origin;
      for (const note of beat.notes) {
        if (note.isDead) continue;
        if (note.isTieDestination) {
          const source = lastOnString.get(note.string);
          if (source) source.duration = end - source.start;
          continue;
        }
        const item = {
          bar: index + 1, start, duration: end - start, midi: note.realValue,
          string: staff.tuning.length - note.string + 1, fret: note.fret, bend: note.hasBend,
          palm_mute: note.isPalmMute, legato: note.isHammerPullDestination,
          bend_to: note.hasBend ? note.maxBendPoint.value / 2 : 0, vibrato: note.vibrato !== alphaTab.model.VibratoType.None,
          harmonic: note.harmonicType === alphaTab.model.HarmonicType.Natural,
        };
        notes.push(item);
        lastOnString.set(note.string, item);
      }
    }
  }
  // Aralık bir bölümün ortasında başlayabilir; içinde kalınan bölüm de verilir.
  const sections = score.masterBars.filter(b => b.section?.text.trim() && b.index < to)
    .map(b => ({ bar: b.index + 1, name: b.section.text.trim() }));
  return { tempo: Math.round(range[0].tempo), notes, sections };
}

const [path, track, from, to] = process.argv.slice(2);
if (!path) fail('Kullanım: read_tab.mjs <dosya> [kanal ilkÖlçü sonÖlçü]');
const score = load(path);
const result = track === undefined
  ? {
      tracks: score.tracks.map(t => ({ index: t.index, name: t.name })),
      bars: score.masterBars.length,
    }
  : readNotes(score, Number(track), Number(from), Number(to));
process.stdout.write(JSON.stringify(result));
