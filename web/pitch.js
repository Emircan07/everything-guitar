'use strict';

// alphaTab 1.9.0'ın ürettiği seste üç perde hatasını düzeltir. Kütüphane güncellenince gerekip gerekmediğine yeniden bak.
// 1. Tremolo kolunun başlangıcı hem notaya hem kanala, yani iki kez uygulanıyor.
// 2. Kol bitince kanal geri alınmıyor, sonraki notalar akortsuz başlıyor.
// 3. Armoniğin bağlı devamındaki tel çekme, çalan notaya değil perdedeki notaya gönderiliyor.
function fixPitch(midi, score, alphaTab) {
  const { MidiEventType: Type, PitchBendEvent } = alphaTab.midi;
  const CENTER = 8192;
  const NOTE_CENTER = 2 ** 31;
  const tied = new Map(); // "kanal/perdedeki nota" -> bağın ilk notası
  for (const track of score.tracks) {
    const { primaryChannel, secondaryChannel } = track.playbackInfo;
    for (const note of track.staves.flatMap(s => s.bars).flatMap(b => b.voices).flatMap(v => v.beats).flatMap(b => b.notes)) {
      let origin = note;
      while (origin.isTieDestination && origin.tieOrigin) origin = origin.tieOrigin;
      if (origin.realValue === note.realValue) continue;
      for (const channel of [primaryChannel, secondaryChannel]) tied.set(`${channel}/${note.realValue}`, origin.realValue);
    }
  }
  for (const { events } of midi.tracks) {
    const bends = new Map(); // "kanal/an" -> kanalın o andaki kaymaları
    for (const e of events) {
      if (e.type !== Type.PitchBend) continue;
      const at = `${e.channel}/${e.tick}`;
      bends.set(at, [...bends.get(at) ?? [], e.value]);
    }
    const wheel = new Map(), sounding = new Set(), own = new Set(), fixed = [];
    for (const e of events) {
      const key = `${e.channel}/${e.noteKey}`;
      if (e.type === Type.PitchBend) wheel.set(e.channel, e.value);
      else if (e.type === Type.NoteOff) sounding.delete(key);
      else if (e.type === Type.PerNotePitchBend) {
        const value = e.value / 2 ** 18;
        const moved = [e.tick, e.tick - 1].flatMap(tick => bends.get(`${e.channel}/${tick}`) ?? []);
        if (e.value !== NOTE_CENTER && moved.some(m => Math.abs(m - value) <= 1)) {
          e.value = NOTE_CENTER;
          own.add(`${key}/${e.tick}`);
        }
        const origin = tied.get(key);
        if (origin !== undefined && !sounding.has(key) && sounding.has(`${e.channel}/${origin}`)) e.noteKey = origin;
      } else if (e.type === Type.NoteOn) {
        sounding.add(key);
        if ((wheel.get(e.channel) ?? CENTER) !== CENTER && !own.has(`${key}/${e.tick}`)) {
          fixed.push(new PitchBendEvent(e.track, e.tick, e.channel, CENTER));
          wheel.set(e.channel, CENTER);
        }
      }
      fixed.push(e);
    }
    events.splice(0, events.length);
    for (const e of fixed) events.push(e);
  }
}
