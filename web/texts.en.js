// texts.js'teki derslerin İngilizcesi: aynı dersler, aynı sıra, aynı örnekler. Biri değişirse öteki de değişmeli (tests/language.test.mjs bölüm ve örnek sayılarını karşılaştırır).
const TEXTS_EN = {
  ses: {
    goals: ['Explain why a sound is high or low', 'Find a half step and a whole step by counting frets', 'Name all 12 notes in order'],
    before: () => [
      step('What is theory for, and how do you use these lessons?', `
        <p>Music theory is not a rule book. Music came first; people wondered why the things they liked sounded good, and gave those things names. Theory is the collection of those names. It does not tell you what to play, it tells you <strong>what you are playing</strong>. Once you know that, you memorise riffs faster, you can play a song in another position, and in a solo you choose where to go instead of guessing.</p>
        <p>The lessons build on each other. In this first one we are after a single thing: <strong>what is sound, and why does the guitar have exactly 12 different notes?</strong> The lessons that follow all use the "half step" you meet here, so do not rush.</p>
        <p>Work like this: read a section, press the listen buttons, then pick up your guitar and do the same on your own strings. If something is unclear, do not move on, go back to the start of the section. Spreading one lesson over two or three days is perfectly normal. There are quiz questions at the end; five correct answers complete the lesson.</p>`),
      step('Sound is vibration', `
        <p>When you pick a string it swings back and forth, pushes the air, and your ear hears that as sound. The number of vibrations per second is called <dfn>frequency</dfn>, measured in hertz (Hz). The rule is simple: <strong>fast vibration sounds high, slow vibration sounds low.</strong></p>
        <p>The open 5th string vibrates 110 times per second. When you press a fret you shorten the vibrating part of the string. A shorter string vibrates faster, so the sound gets higher. That is all fretting a note means.</p>
        ${listens(listen('Open string 5 (110 Hz)', [[45], 2]), listen('Fret 5 (147 Hz)', [[50], 2]), listen('Fret 12 (220 Hz)', [[57], 2]))}`),
      step('Three things that make a string higher', `
        <p>Three things decide how fast a string vibrates. You already use all three on your guitar:</p>
        <ul>
          <li><strong>Length.</strong> A shorter string is faster. That is what fretting does: your finger presses the string against the fret wire, and now only the part between the fret wire and the bridge vibrates.</li>
          <li><strong>Tension.</strong> A tighter string is faster. Turning a tuning peg and doing a <dfn>bend</dfn> (pushing the string sideways) do the same job: you stretch the string and the sound gets higher.</li>
          <li><strong>Thickness.</strong> A heavy string vibrates slowly. Strings 6 and 1 are the same length, but string 6 is much thicker, so it sounds much lower.</li>
        </ul>
        <p>The relation between length and frequency is very clean: <strong>halve the string and the vibration doubles.</strong> Cut it to two thirds and it becomes one and a half times as fast. That is why fret 12 sits exactly in the middle; the distance from the nut to fret 12 and from fret 12 to the bridge is almost equal. You can check it with a ruler.</p>
        <p>The frets get closer together towards the body for the same reason. Each fret cuts off about 5.6 percent of the <em>remaining</em> string. As the remaining string gets shorter, 5.6 percent of it gets smaller too, and the frets move closer.</p>
        ${figure(stringLength(7), 'Example: at fret 7 about two thirds of the string vibrates. The frequency becomes one and a half times higher.')}`),
      step('Pitch, loudness and tone are different things', `
        <p>In everyday speech "turn it up" and "go higher" get mixed up easily. In music you need to keep these three apart:</p>
        ${table(['Property', 'What decides it', 'How it changes on a guitar'], [['Pitch', 'Speed of the vibration', 'Pressing another fret, bending'], ['Loudness', 'Size of the vibration', 'Picking harder, the volume knob'], ['Tone', 'Shape of the vibration', 'Pickup choice, where you pick, distortion']])}
        <p>Tone is what lets you tell the same note apart on a piano, a violin and a guitar. But what does "shape of the vibration" mean? A string does not only swing as a whole. At the same time its two halves, its three thirds and its four quarters vibrate on their own too. These extra vibrations are called <dfn>overtones</dfn>. On a 110 Hz string there are also faint sounds at 220, 330 and 440 Hz. Your ear does not hear them as separate notes, it blends them into the "colour" of one sound.</p>
        <p>You can catch this on your guitar: right above the 12th fret wire, <strong>only touch the string without pressing</strong>, pick it and lift your finger at once. You silenced the vibration of the whole string and left the vibration of the halves. That bell-like sound is an overtone of the string (a harmonic).</p>
        <p>This is also why picking near the bridge sounds sharper and picking near the neck sounds rounder: the mix of overtones changes, the note does not. Keep this in mind, in lesson 4 overtones will explain why some notes suit each other.</p>`),
      step('Octave: the same note, only higher', `
        <p>There is something special between the 110 and 220 Hz you just heard: one is exactly twice the other. Our ear takes these two sounds as <strong>the low and high version of the same note</strong>. This distance is called an <dfn>octave</dfn>, and both notes get the same name.</p>
        <p>Think of a woman and a man singing the same song together: most of the time they sing the same notes an octave apart, and you still hear "the same melody".</p>
        ${listens(listen('One octave: apart, then together', [[45], 1], [[57], 1], [[45, 57], 2]))}`),
      step('Half step and whole step', `
        <p>An octave is divided into 12 equal steps. That is why you are back at the start on fret 12. The smallest step is called a <dfn>half step</dfn> (or semitone), two of them make a <dfn>whole step</dfn>.</p>
        ${table(['Name', 'On the guitar', 'How it sounds'], [['Half step', '1 fret (the next one)', 'Very close, tense'], ['Whole step', '2 frets (skip one)', 'An ordinary step']])}
        ${listens(listen('Half step', [[45], 1], [[46], 2]), listen('Whole step', [[45], 1], [[47], 2]))}
        <p>Every lesson from here on is built on counting these two steps. Move the fret in the tool below: watch the string get shorter, the wave get tighter and the note move around the clock, all at once.</p>`),
      step('Why 12, and not 10 or 20?', `
        <p>We could have divided the octave into any number of parts. 12 is a compromise. After the octave, the distance the ear likes best is the one where the frequencies stand in the ratio 3:2. If you divide the octave into 12 <em>equal</em> parts, 7 steps land almost exactly on that ratio (1.498). 5 steps are also very close to 4:3 (1.335). So 12 parts let you get by with few frets and still have the most beautiful distances.</p>
        <p>"Equal" here means <strong>multiplying</strong>, not adding. Each fret multiplies the frequency by the same number, about 1.0595. Multiply 12 times and you get 2. On string 5 it looks like this:</p>
        ${table(['Fret', 'Frequency', 'Difference from the one before'], [0, 1, 2, 5, 7, 11, 12].map(f => [f, `${frequency(45 + f).toFixed(1)} Hz`, f ? `${(frequency(45 + f) - frequency(44 + f)).toFixed(1)} Hz` : '']))}
        <p>Notice that the difference grows as you go up. Still, your ear hears every fret as a step of <em>the same size</em>, because the ear measures ratios, not differences. That is why a melody sounds like the same melody anywhere on the fretboard, as long as you keep the number of steps. All of music theory rests on this fact: <strong>what matters is not which fret you are on, but how many frets you moved.</strong></p>`),
    ],
    after: () => [
      step('The names of the notes', `
        <p>Seven of the 12 notes have a plain name. Tabs and chord charts use letters, some countries use syllables; they mean the same thing:</p>
        ${table(['C', 'D', 'E', 'F', 'G', 'A', 'B'], [['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si']])}
        <p>The other five notes sit between these and are named after a neighbour. <dfn>Sharp (♯)</dfn> means "a half step up", <dfn>flat (♭)</dfn> means "a half step down".</p>
        ${example(`<p>On string 5, fret 3 is ${n('C')} and fret 5 is ${n('D')}. If you see fret 4 as just above ${n('C')} you call it <strong>${n('C#')}</strong>, if you see it as just below ${n('D')} you call it <strong>${n('Db')}</strong>. Same fret, same sound, only the name changes. In lesson 5 you will see when each name is used.</p>`)}`),
      step('Telling notes with the same name apart', `
        <p>Your guitar has several ${n('E')} notes: open string 6, fret 2 on string 4, open string 1, fret 12 on string 1. They share a name but not a pitch. To avoid confusion an octave number is written next to the name. In standard tuning the open strings are:</p>
        ${table(['String', 'Note', 'Frequency'], [6, 5, 4, 3, 2, 1].map(s => [`String ${s}`, n(SHARP_NAMES[mod12(TUNING[s - 1])]) + (Math.floor(TUNING[s - 1] / 12) - 1), `${Math.round(frequency(TUNING[s - 1]))} Hz`]))}
        <p>The number goes up at ${n('C')}, not at ${n('A')}. So one fret after ${n('B')}2 comes ${n('C')}3. It is a habit from history, no need to look for logic in it.</p>
        <p>The <strong>440 Hz</strong> you see on tuners is ${n('A')}4: string 1, fret 5. The whole world agreed on this sound as the common reference, so that all instruments match.</p>
        ${listens(listen(`${n('A')}2, ${n('A')}3, ${n('A')}4`, [[45], 1.5], [[57], 1.5], [[69], 2]))}`),
      step('The one exception: two places with no note in between', `
        <p>Most plain notes are a whole step apart. But <strong>${n('E')}–${n('F')}</strong> and <strong>${n('B')}–${n('C')}</strong> are right next to each other, only a half step apart. On the piano above you can see that there is no black key in these two places.</p>
        <p>The whole chain:</p>
        <p class="chain">${SHARP_NAMES.map(n).join(' · ')} · ${n('C')}</p>
        ${think(`where do you land if you go two frets up from ${n('E')}?`, `${n('F#')}. The first fret is ${n('F')} (no note in between), the second is ${n('F#')}. Saying "after ${n('E')} comes ${n('F')}, so two frets up is ${n('F')}" is the most common counting mistake.`)}`),
      step('A full example: naming string 5', `
        <p>Now let us put it all together on one string. Open string 5 is ${n('A')}. Each fret moves one step along the chain. In two places we have to stop and think: after ${n('B')} and after ${n('E')}.</p>
        ${table(['Fret', 'Sharp name', 'Flat name', 'Note'], range(0, 12).map(f => {
          const pc = mod12(45 + f);
          const note = { 2: 'Careful: nothing between this and the next fret', 3: 'Right next to it', 7: 'Careful: nothing between this and the next fret', 8: 'Right next to it', 12: 'Octave, back at the start' }[f] || '';
          return [f, n(SHARP_NAMES[pc]), n(FLAT_NAMES[pc]), note];
        }))}
        <p>Do not memorise the table. See that you can build it yourself: fret 2 is ${n('B')}, there is no note in between, so fret 3 is straight ${n('C')}. Fret 7 is ${n('E')}, fret 8 is straight ${n('F')}. All other plain notes have one fret between them. Knowing just these two exceptions you can work out <strong>all six strings</strong>, and that is what we do in the next lesson.</p>
        ${riff('Plain notes on string 5', '5.0 5.2 5.3 5.5 | 5.7 5.8 5.10 5.12')}`),
      step('Check yourself', review(
        ['Why does the sound get higher when you bend?', 'Pushing the string sideways stretches it. A tighter string vibrates faster, and faster vibration means a higher sound.'],
        ['Why does fret 12 have the same name as the open string?', 'Fret 12 splits the string exactly in half and the vibration doubles. Double vibration is an octave, and octaves share a name.'],
        ['If you start a melody on fret 7 instead of fret 2, what changes and what stays?', 'Every note goes up by 5 half steps. The distances between them stay the same, so you still hear the same melody.'],
        [`What is a half step below ${n('G')}? Give both names.`, `${n('F#')} or ${n('Gb')}. Both are the same fret.`],
        [`What is a half step above ${n('B')}?`, `${n('C')}. There is no note in between, so you do not need to call it ${n('B#')}.`])),
    ],
    practice: () => [
      `Play string 5 (${n('A')}) open and say its name.`,
      'Go up fret by fret to 12 and say each note out loud. If you get stuck, look at the chain above.',
      `Check that you hear ${n('A')} again at fret 12: play it right after the open string.`,
      'Do the same going down, this time with the flat names.',
    ],
    summary: () => ['Fast vibration means a high sound; pressing a fret shortens the string.', 'An octave is 12 half steps, 1 fret = 1 half step.', '♯ is a half step up, ♭ is a half step down.', `There is no note between ${n('E')}–${n('F')} and ${n('B')}–${n('C')}.`],
  },

  klavye: {
    goals: ['Know the names of the open strings', 'Find the note of any fret by counting', 'Find the octave of a note by its shape'],
    before: () => [
      step('Reading the fretboard and tab', `
        <p>First let us agree on a language. Strings are numbered <strong>from thin to thick</strong>: string 1 is the thinnest, string 6 the thickest. Frets are counted from the nut (next to the tuning pegs) towards the body. "Press fret 3" means pressing between fret wires 2 and 3, <strong>close to wire 3</strong>. Right there you get a clean sound with little force; the further you move from the wire, the more the string buzzes.</p>
        <p>The dots on the fretboard are not decoration, they are road signs. On most guitars they are at frets 3, 5, 7, 9, 12 and 15. Fret 12 has two dots because it is the octave.</p>
        <p><dfn>Tab</dfn> is this map in writing. The six lines are the six strings, <strong>the top line is the thinnest string.</strong> The number on a line is the fret to press, 0 means the open string. Read from left to right; numbers stacked on top of each other are played together:</p>
        ${riff('Tab example: one by one, then together', '6.0 5.2 4.2 | 6.0+5.2+4.2/3')}
        <p>Here you played string 6 open, fret 2 on string 5 and fret 2 on string 4, first in turn and then at the same time. Tab tells you where to press but <strong>not what you are playing.</strong> This lesson is about that missing part: the note behind the number.</p>`),
      step('Six strings, six starting points', `
        <p>In the last lesson you walked along one string. The guitar has six of those chains. The order is the same on all of them, only the <strong>note they start on</strong> differs.</p>
        ${table(['String 6', 'String 5', 'String 4', 'String 3', 'String 2', 'String 1'], [['E', 'A', 'D', 'G', 'B', 'E'].map(n), ['thickest', '', '', '', '', 'thinnest']])}
        ${listens(listen('Open strings, thick to thin', ...[...TUNING].reverse().map(m => [[m], 0.8])))}
        <p>Strings 6 and 1 are both ${n('E')}, two octaves apart. Learn one and you have learned the other.</p>`),
      step('Finding the note of a fret', `
        <p>The method is always the same: start from the name of the open string and move one step along the chain for each fret.</p>
        ${example(`<p>Which note is fret 5 on string 6? The open string is ${n('E')}. Count: fret 1 ${n('F')}, 2 ${n('F#')}, 3 ${n('G')}, 4 ${n('G#')}, 5 <strong>${n('A')}</strong>.</p>`)}
        <p>Pick a note on the map below. You will see the same note show up in many places. That is why the same melody can be played in different positions.</p>
        ${warn('<p>The map is drawn like tab: <strong>the thin string is at the top</strong>. But when the guitar is on your lap and you look down, the thick string is closer to you. If you get confused, look at the string number: 1 is always the thinnest.</p>')}`),
      step('Knowing two strings well is enough', `
        <p>Six strings times 12 frets is 72 spots. Memorising them one by one is boring and unnecessary. The trick is to know <strong>strings 6 and 5</strong> well: chord roots mostly sit on these two, and the other strings are found from them with the shortcuts you will see shortly.</p>
        ${table(['Fret', '0', '1', '2', '3', '5', '7', '8', '10', '12'], [
          ['String 6', ...[0, 1, 2, 3, 5, 7, 8, 10, 12].map(f => f === 2 ? '·' : n(SHARP_NAMES[mod12(40 + f)]))],
          ['String 5', ...[0, 1, 2, 3, 5, 7, 8, 10, 12].map(f => f === 1 ? '·' : n(SHARP_NAMES[mod12(45 + f)]))]])}
        <p>Do not read the table as numbers to memorise, look for a <strong>pattern</strong>. Under the dotted frets (3, 5, 7) both strings have plain notes. The places without a note in between (${n('E')}–${n('F')} and ${n('B')}–${n('C')}) are two neighbouring frets: 0–1 and 7–8 on string 6, 2–3 and 7–8 on string 5. All other plain notes have one fret between them.</p>
        ${example(`<p>Which note is fret 6 on string 5? Fret 5 is ${n('D')}, fret 7 is ${n('E')}. The middle is the note between them: ${n('D#')} or ${n('Eb')}. Instead of counting six times from the open string you took one step from <strong>the nearest note you know</strong>. In time you will find the whole fretboard this way.</p>`)}`),
    ],
    after: () => [
      step('Two ways to count less', `
        <p>Counting from the open string every time is slow. Two rules speed it up.</p>
        <p><strong>The 5th fret rule.</strong> Fret 5 of a string sounds the same as the next thinner string played open. The only exception is string 3, where fret 4 gives the open sound of string 2. Tuning by ear uses this rule too.</p>
        ${listens(listen('String 6 fret 5, then open string 5', [[45], 1.2], [[45], 1.2]), listen('String 3 fret 4, then open string 2', [[59], 1.2], [[59], 1.2]))}
        <p><strong>The octave shape.</strong> If you have a note on string 6 or 5, go two strings thinner and two frets up: the octave of the same note is there.</p>
        ${example(`<p>On string 6, fret 3 is ${n('G')}. Two strings thinner is string 4, two frets up is fret 5: that is also ${n('G')}. In the same way fret 3 on string 5 is ${n('C')}, and fret 5 on string 3 is ${n('C')} again.</p>`)}
        ${figure(fretboard(map1('G'), { span: [3, 5] }), `Look at the bright dots: string 6 fret 3, string 4 fret 5 and string 1 fret 3. All three are ${n('G')}.`)}`),
      step('Why are the strings tuned like this?', `
        <p>Neighbouring strings are 5 frets apart, but strings 3 and 2 are 4 apart. Why is it not regular? The tuning has to do two jobs at once. When you play scales you should find a few notes on each string without your hand moving much. When you play chords, four fingers should get matching sounds from six strings.</p>
        <p>If all strings were 5 frets apart, string 1 would be ${n('F')} instead of ${n('E')}. A low ${n('E')} with a high ${n('F')} sounds very tense, and most of the open chords you know would be impossible. By shortening one place by a fret, both outer strings became ${n('E')} and the chords were saved.</p>
        <p>The price is that <strong>every shape that crosses from string 3 to string 2 shifts by one fret.</strong> You can see it in the octave shape too:</p>
        ${table(['Starting string', 'Where is the octave?', 'Example'], [
          ['Strings 6 and 5', '2 strings thinner, 2 frets up', `string 6 fret 5 (${n('A')}) → string 4 fret 7 (${n('A')})`],
          ['Strings 4 and 3', '2 strings thinner, 3 frets up', `string 4 fret 7 (${n('A')}) → string 2 fret 10 (${n('A')})`],
          ['String 6', 'same fret on string 1 (two octaves)', `string 6 fret 5 (${n('A')}) → string 1 fret 5 (${n('A')})`]])}
        ${riff(`The same chain of shapes: every ${n('A')}`, '6.5 4.7 2.10 | 6.5 4.7 1.5')}
        <p>The shape starting on string 4 needs 3 frets because it crosses the 3–2 border on the way. No need to memorise it as a separate rule; "add one fret when you cross the border" is enough.</p>`),
      step('Same sound, different place', `
        <p>On a piano each sound has exactly one key. On a guitar the same sound is found in several places. The sound of open string 1 exists at exactly the same pitch here too:</p>
        ${riff(`The same ${n('E')} in four places`, '1.0/1.5 2.5/1.5 3.9/1.5 4.14/1.5')}
        <p>Try it on your guitar: the pitch is the same, but <strong>the tone is different.</strong> A note played high up on a thick string is darker and fuller, the open thin string is brighter. That is why two guitarists can play the same melody with the same notes and still sound different.</p>
        <p>In practice: if a riff is hard on your hand, check whether the same notes exist somewhere closer. Change the string and move 5 frets (4 across the 3–2 border) and you get the same sound. If you find two different tabs of one song online, both may be right; the notes are the same, the chosen place differs.</p>`),
      step('Beyond fret 12', `
        <p>At fret 12 every string starts over. Fret 13 has the same name as fret 1, fret 15 as fret 3, fret 17 as fret 5. To name a high fret, <strong>subtract 12</strong>: fret 15 on string 2 is fret 3 on string 2, so it is ${n('D')}.</p>
        <p>This means every shape you learn (a scale box, a chord, a solo phrase) exists in at least two places. The box you learn at fret 5 has the same notes at fret 17.</p>`),
      step('Why are you learning this?', `
        <p>Barre chords and power chords are named after <strong>the note on the thick string</strong>. If you know the notes of string 6, one shape gives you 12 different chords. In solo scales these notes also tell you where to start.</p>
        <p>You do not have to memorise everything today. Learn the plain notes of strings 6 and 5 first, and find the rest with the octave shape.</p>
        ${think('which note is fret 7 on string 5? Find it without counting from the open string.', `${n('E')}. Fret 5 on string 5 is ${n('D')} (open string 4). Two frets up is ${n('E')}.`)}`),
      step('A two-week learning plan', `
        <p>You learn the fretboard by touching it a few minutes every day, not by reading. Short and often beats long and rare:</p>
        ${table(['Day', 'What to do', 'Time'], [
          ['1–3', 'Play the plain notes on string 6 up and down, saying them', '3 min'],
          ['4–6', 'Do the same on string 5', '3 min'],
          ['7–9', 'Say a random note and find it on strings 6 and 5 within 2 seconds', '3 min'],
          ['10–12', 'Find the octave of that note on strings 4 and 3 with the shape', '4 min'],
          ['13–14', 'Pick a note and play it on all six strings in turn', '5 min']])}
        <p>You can also use a riff you know: turn the numbers in the tab into notes. Not every number, just <strong>the notes the riff starts and ends on</strong>. Those two notes often whisper the key of the song.</p>`),
      step('Check yourself', review(
        ['Which note is fret 8 on string 6?', `${n('C')}. Fret 7 is ${n('B')}, and there is no note in between after it.`],
        ['Which open string matches fret 5 on string 4?', `String 3, so ${n('G')}. The 5th fret rule.`],
        [`You found ${n('F')} on string 6 (fret 1). Where is its octave?`, 'String 4, fret 3: two strings thinner, two frets up.'],
        ['Which note is fret 14 on string 1?', `14 − 12 = 2. Fret 2 on string 1 is ${n('F#')}.`],
        ['Where on string 2 do you find the sound of fret 9 on string 3?', 'At fret 5. Going from string 3 to string 2 you move 4 frets back.'])),
    ],
    practice: () => [
      `Find the plain notes on string 6: ${list('E', 'F', 'G', 'A', 'B', 'C', 'D', 'E')} (0, 1, 3, 5, 7, 8, 10, 12).`,
      'Work out the same on string 5 by yourself.',
      `Pick a note, for example ${n('C')}. Find it and play it on each of the six strings.`,
      'Aim to finish in 30 seconds without looking at the map. One note a day is enough.',
    ],
    summary: () => [`Open strings: ${['E', 'A', 'D', 'G', 'B', 'E'].map(n).join(' ')}.`, 'Note of a fret: start from the open string and count along the chain.', 'Fret 5 = the next thinner string open (fret 4 on string 3).', 'Octave: two strings thinner, two frets up (from strings 6 and 5).'],
  },

  ritim: {
    goals: ['Explain the difference between beat, tempo and bar', 'Play note values while counting', 'Play a strumming pattern without stopping your hand'],
    before: () => [
      step('The pulse: beat and tempo', `
        <p>When you listen to a song you tap your foot. That steady movement is the pulse of the song, and each tap is called a <dfn>beat</dfn>. A beat is often not a sound anyone plays; it keeps running inside you even in silence.</p>
        <p><dfn>Tempo</dfn> is the speed of that pulse, measured in beats per minute (BPM). At 60 BPM each beat lasts one second, at 120 BPM half a second.</p>`),
      step('Making peace with the metronome', `
        <p>The metronome is not there to test you, it is there to give you solid ground. Most people use it the wrong way: they start the song at full speed, cannot keep up, and blame the metronome. The right way is to find <strong>the fastest speed at which you play without mistakes</strong> and climb from there in small steps.</p>
        <ol>
          <li>Set a speed at which you can play the passage correctly without thinking. It may feel embarrassingly slow, that is fine.</li>
          <li>Play it cleanly five times in a row. If you slip on the fourth, reset the counter.</li>
          <li>Add 5 BPM and repeat. Where it falls apart, go back 10 BPM, play it a few more times there and stop. The next day that limit has usually moved a little.</li>
        </ol>
        <p>While playing, listen not only for the right note but also for <strong>whether the click disappears</strong>. When you land right on it, the click melts into your sound. If you hear the click all the time, you are either early or late.</p>`),
      step('The bar: grouping the beats', `
        <p>If beats just ran on one after another you would lose your place. So they are grouped. One group is called a <dfn>bar</dfn> (or measure), and the vertical lines in tab separate the bars. The first beat feels slightly stronger: <strong>ONE</strong> two three four, <strong>ONE</strong> two three four.</p>
        <p>Read the <strong>4/4</strong> at the start like this: the top number is "how many beats in a bar", the bottom one is "which note value is one beat". 4/4 means four quarter notes, 3/4 means three quarter notes. In rock, pop and metal you will see 4/4 most often.</p>`),
      step('Strong and weak beats', `
        <p>The four beats are equal on paper, but not to the ear. In a 4/4 bar, 1 is the heaviest, 3 is lighter, and 2 and 4 are weak. The bass drum usually hits on 1 and 3, the snare on 2 and 4. Rock gets its familiar "boom-CRACK-boom-CRACK" feel because the snare accents the normally weak 2 and 4. This is called the <dfn>backbeat</dfn>.</p>
        <p>It is also the easiest way to find your place when you get lost: listen to the snare, it tells you 2 and 4. The beat right after a snare hit is either 3 or 1. Chords mostly change on 1, and that gives away which one it is.</p>
        <p>Bars are grouped too. Songs mostly move in phrases of 4 or 8 bars. If a riff is played four times and then changes, that is no coincidence. Count bars on your fingers while listening to a song; you will notice that sections change at numbers like 8 and 16.</p>`),
      step('Note values: slicing the bar', `
        <p>Think of a bar as a pizza. The names tell you the size of the slice: a quarter note is a quarter of a 4/4 bar. The smaller the slice, the more notes fit into the same time.</p>
        <p>The important point here: <strong>the tempo does not change.</strong> When you go from quarter notes to eighth notes the song does not get faster, you put twice as many notes into the same pulse. Switch rows below and play; notice that the click always stays the same.</p>`),
    ],
    after: () => [
      step('Counting out loud', `
        <p>You learn rhythm with your mouth, not with your eyes. What you can count, you can play.</p>
        ${table(['Value', 'Per beat', 'Say'], [['Quarter note', '1', '1 &nbsp; 2 &nbsp; 3 &nbsp; 4'], ['Eighth note', '2', '1 and 2 and 3 and 4 and'], ['Triplet', '3', '1-la-li 2-la-li 3-la-li 4-la-li'], ['Sixteenth note', '4', '1 e and a, 2 e and a, ...']])}
        ${example('<p>At 80 BPM one beat is 60 / 80 = 0.75 seconds. An eighth note is half of that, 0.375 seconds. If a fast solo feels hard, the reason is often not the tempo but the number of notes per beat.</p>')}`),
      step('The time behind the numbers', `
        <p>Note values are <strong>ratios</strong>, not fixed lengths. The answer to "how many seconds is an eighth note?" depends on the tempo. The sum is always the same: divide 60 by the BPM to get the length of a beat, then divide by the number of notes per beat.</p>
        ${table(['Tempo', 'Quarter', 'Eighth', 'Triplet', 'Sixteenth'], [60, 100, 120, 180, 212].map(b => [`${b} BPM`, ...[1, 2, 3, 4].map(k => `${Math.round(60000 / b / k)} ms`)]))}
        <p>This table tells you two important things. First: playing eighth notes at 212 BPM (142 ms) is the same hand speed as playing sixteenth notes at 106 BPM. Thinking of a fast song as sixteenth notes at half the tempo makes it less scary.</p>
        <p>Second: going from 60 to 100 BPM speeds your hand up a lot. Going from 180 to 212 is a smaller difference in time, but it feels harder because you are near the limit of your hand. That is why you should take smaller steps at high speed.</p>`),
      step('Dot, tie and rest', `
        <p>You will meet three more signs in tabs:</p>
        <ul>
          <li>A <dfn>dot</dfn> makes a note longer by half its length. A dotted quarter note is 1 + ½ = 1.5 beats.</li>
          <li>A <dfn>tie</dfn> joins two notes: you do not pick the second one again, it keeps ringing.</li>
          <li>A <dfn>rest</dfn> is time in which you do not play. These gaps are often what gives a riff its attitude, so mute in time, just as you would play a note.</li>
        </ul>`),
      step('Three patterns: straight, gallop, reverse gallop', `
        <p>Most metal and hard rock rhythms are just a few different ways of filling one beat. Split a beat into four sixteenth-note slots: <strong>1 · e · and · a</strong>. The slots you hit decide the pattern:</p>
        ${table(['Pattern', '1', 'e', 'and', 'a', 'Made of'], [
          ['Straight eighths', '●', '', '●', '', 'two eighth notes'],
          ['Straight sixteenths', '●', '●', '●', '●', 'four sixteenth notes'],
          ['Gallop', '●', '', '●', '●', 'one eighth, two sixteenths'],
          ['Reverse gallop', '●', '●', '●', '', 'two sixteenths, one eighth']])}
        ${riff('Straight eighths', '6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0/0.5')}
        ${riff('Gallop', '6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25')}
        ${riff('Reverse gallop', '6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5 6.0/0.25 6.0/0.25 6.0/0.5')}
        <p>All three have the same tempo and the same note. Only the placement inside the beat changed, and the character became completely different. When practising, loop a single beat first, say "one-and-a, one-and-a", then spread it over the bar.</p>
        ${warn('<p>Playing the gallop like a triplet. In a triplet the three notes are <strong>equal</strong> in length. In a gallop the first is twice as long as the others. If you do not hear the difference slowly, it will never sit right at speed.</p>')}`),
      step('Syncopation: the accent where you do not expect it', `
        <p>The ear expects accents on the numbers. Put a note on the "and" and you get a small surprise. This is called <dfn>syncopation</dfn>, and it is the most common reason a riff makes you move. Compare two examples, both have four notes:</p>
        ${riff('All on the beat', '6.0 6.3 6.5 6.3')}
        ${riff('Same notes, syncopated', '6.0/1.5 6.3 6.5 6.3/0.5')}
        <p>In the second one the first note got half a beat longer and the next three notes fell on the "and"s. Count: <strong>ONE</strong> and two <strong>AND</strong> three <strong>AND</strong> four <strong>AND</strong>. You pick on the capitals. While playing syncopation your foot must keep tapping the numbers. If your foot slides along with the notes the syncopation is gone, and you have simply counted wrong.</p>`),
      step('3/4, 6/8 and shuffle', `
        <p>Not everything comes in groups of four.</p>
        <ul>
          <li><strong>3/4:</strong> three beats per bar. <em>ONE two three, ONE two three</em>: the feel of a waltz.</li>
          <li><strong>6/8:</strong> six eighth notes, but felt as two big beats: <em>ONE two three FOUR five six</em>. You often hear it in slow rock ballads. It has as many eighth notes as 3/4; the difference is where the accent falls.</li>
          <li><strong>Shuffle:</strong> in 4/4, split the beat in three and leave out the middle one. Eighth notes become "long-short, long-short". This is the walk of the blues.</li>
        </ul>
        ${riff('Straight eighths', '5.0/0.5 5.0/0.5 5.4/0.5 5.0/0.5 5.0/0.5 5.0/0.5 5.4/0.5 5.0/0.5')}
        ${riff('Same notes, shuffled', '5.0/0.667 5.0/0.333 5.4/0.667 5.0/0.333 5.0/0.667 5.0/0.333 5.4/0.667 5.0/0.333')}
        <p>If a tab says "swing" or "shuffle" at the top, eighth notes are played long-short even when they are written straight.</p>`),
      step('Strumming pattern: your hand is a pendulum', `
        <p>In rhythm guitar your picking hand keeps swinging down and up. The numbers (1, 2, 3, 4) always fall on a <strong>downstroke</strong>, the "and"s always on an <strong>upstroke</strong>. What we call a pattern is simply on which passes your hand touches the strings. On the empty boxes above your hand still moves, but it does not touch the strings.</p>
        ${warn('<p>Stopping your hand on a beat you do not play. If you stop, you are late for the next one and the pattern stumbles. First practise only the movement with all strings muted.</p>')}
        ${think('you played two quarter notes in a 4/4 bar. How many eighth notes do you need to fill the rest?', 'Four. Two quarter notes are two beats, two beats are left. Two eighth notes fit into each beat.')}`),
      step('Working out the rhythm of a new riff', `
        <p>The fret numbers in a tab are easy to read; the hard part is often the rhythm. Go in this order:</p>
        <ol>
          <li><strong>Forget the notes.</strong> Mute all strings with your left hand, you will play only the rhythm.</li>
          <li><strong>Find the smallest value.</strong> If there are sixteenth notes in the bar, count everything as "1 e and a". If not, "1 and" is enough.</li>
          <li><strong>Split it into beats.</strong> Mark the note on which each beat starts. You should find four in a bar.</li>
          <li><strong>Play one beat, stop.</strong> Then two beats. Then the whole bar.</li>
          <li><strong>Now add the frets.</strong> The rhythm is ready in your mouth, so your left hand just follows it.</li>
        </ol>
        ${riff('Let us work this one out together', '6.0/0.5 6.0/0.25 6.0/0.25 6.3 6.0/0.5 6.0/0.25 6.0/0.25 6.5/0.5 6.3/0.5')}
        <p>The smallest value is the sixteenth note. The beats: <em>gallop · long note · gallop · two eighths</em>. "One-and-a, two, three-and-a, four-and". Four beats, four familiar pieces. Riffs that look complicated are nearly always like this: pieces you know, in some order.</p>`),
      step('Check yourself', review(
        ['How many seconds is one beat at 90 BPM?', '60 / 90 = about 0.67 seconds.'],
        ['What happens if a song keeps its tempo but goes from quarter to sixteenth notes?', 'The pulse stays the same, you play 4 notes per beat instead of 1. Your hand gets 4 times faster, the song does not.'],
        ['How many beats is a dotted half note?', '2 + 1 = 3 beats. The dot adds half of the note.'],
        ['Which slots does the gallop hit?', '1, "and" and "a". Only the "e" stays empty.'],
        ['You lost track of where 1 is in a song. How do you find it?', 'The snare is usually on 2 and 4. The place where the chord changes is mostly 1.'])),
    ],
    practice: () => [
      'Set the tempo above to 70 BPM, mute the strings and focus only on the rhythm.',
      'Play quarter notes, eighth notes, triplets and sixteenth notes in turn, four bars each, counting out loud.',
      'Do not stop when going from eighths to triplets; that is the hardest spot.',
      'Finally hold a chord and play the pattern you built in the boxes along with the loop.',
    ],
    summary: () => ['The beat is the pulse, tempo is the speed of the pulse, a bar is a group of beats.', 'A smaller value does not mean a faster song, it means more notes per beat.', 'Rests are counted too.', 'Numbers go down, "and"s go up; the hand never stops.'],
  },

  aralik: {
    goals: ['Count the distance between two notes correctly', 'Explain where interval names come from', 'Tell a third, a fifth and an octave apart by ear'],
    before: () => [
      step('Music is not in the notes but between them', `
        <p>Play a melody three frets higher and you still recognise it. Every note changed, but the <strong>distances</strong> between them stayed the same. What you recognise is those distances. The distance between two notes is called an <dfn>interval</dfn>.</p>
        ${listens(listen('A melody', [[52], 1], [[55], 1], [[57], 2]), listen('The same melody, 3 frets higher', [[55], 1], [[58], 1], [[60], 2]))}`),
      step('Side by side and stacked', `
        <p>Play two notes <strong>one after the other</strong> and you hear a step of a melody, play them <strong>together</strong> and you hear part of a chord. The interval is the same in both, but the ear notices different things.</p>
        ${listens(listen('5 frets, one after the other', [[45], 1], [[50], 2]), listen('5 frets, together', [[45, 50], 3]))}
        <p>When the notes follow each other you hear <em>movement</em>: small intervals are like walking, big ones like jumping. Melodies that are easy to sing mostly move in small steps and jump once at the most striking spot. When they sound together you hear <em>colour</em>: do they blend, or do they rub against each other?</p>
        <p>By the end of this lesson you will look at a tab and see more than numbers: "a minor third up here, a jump to the fifth there". Because the shapes repeat, there is also less to memorise.</p>`),
      step('How does an interval get its name?', `
        <p>The name has two parts: a <strong>number</strong> (second, third, fifth) and a <strong>quality</strong> (major, minor, perfect).</p>
        <p>For the <strong>number</strong>, count letters and include the first one. From ${n('C')} to ${n('E')}: ${list('C', 'D', 'E')}, three letters, so it is a <em>third</em>.</p>
        <p>For the <strong>quality</strong>, count frets, and this time do not count the first one. ${n('C')}–${n('E')} is 4 frets, ${n('D')}–${n('F')} is 3 frets. Both are thirds, but one is wide and one is narrow: a <strong>major third</strong> and a <strong>minor third</strong>.</p>
        ${warn(`<p>Calling the starting note "1" when counting frets. The fret you are on is 0, start counting from the next one. From ${n('A')} to ${n('E')} there are 7 frets, not 8.</p>`)}
        <p>Move the distance below from 0 to 12. Listen at each stop and describe it in one word: sweet, hollow, tense?</p>`),
      step('What do "major, minor, perfect" mean?', `
        <p>Before memorising the qualities, let us see why there are three words. Seconds, thirds, sixths and sevenths have <strong>two ordinary sizes</strong>: the wide one is called <dfn>major</dfn>, the one a fret narrower <dfn>minor</dfn>. Fourths, fifths and octaves have only one ordinary size, and those are called <dfn>perfect</dfn>.</p>
        ${table(['Number', 'Minor', 'Major', 'Perfect'], [['Second', '1', '2', ''], ['Third', '3', '4', ''], ['Fourth', '', '', '5'], ['Fifth', '', '', '7'], ['Sixth', '8', '9', ''], ['Seventh', '10', '11', ''], ['Octave', '', '', '12']])}
        <p>Only 6 is missing from the table. The 6-fret interval is exactly half an octave and is called the <dfn>tritone</dfn>. Depending on the letters it can have two names: ${n('F')}–${n('B')} spans four letters and is one fret wider than a perfect fourth, so it is an <strong>augmented fourth</strong>. ${n('B')}–${n('F')} spans five letters and is one fret narrower than a perfect fifth, so it is a <strong>diminished fifth</strong>. Both are 6 frets.</p>
        ${example(`<p>What is the interval from ${n('A')} up to ${n('F')}?</p>
          <ol><li>Count the letters: ${list('A', 'B', 'C', 'D', 'E', 'F')}. Six letters, so a sixth.</li>
          <li>Count the frets: 7 from ${n('A')} to ${n('E')}, plus 1 for ${n('F')}. 8 in total.</li>
          <li>The minor sixth is 8, the major one 9. Result: a <strong>minor sixth</strong>.</li></ol>`)}`),
    ],
    after: () => [
      step('Why do some blend and some sound tense?', `
        <p>When two notes sound together their vibrations overlap. If the ratio is simple, the combined wave keeps returning to the same point and the ear hears it as <strong>blended</strong>: 2:1 for the octave, about 3:2 for the perfect fifth, about 4:3 for the perfect fourth. The more complex the ratio, the more irregular the wave, and you hear <strong>tension</strong>.</p>
        <p>Tension is not bad. Music moves by building tension and resolving it. A song made only of blending intervals would sound flat.</p>`),
      step('The reason behind it: overtones', `
        <p>In the first lesson you saw that a string produces not one sound but a <em>bundle</em>: a 110 Hz string also has overtones at 220, 330, 440 and 550 Hz. Now add its perfect fifth (about 165 Hz). Its overtones are 330, 495 and 660 Hz.</p>
        <p><strong>330 is in both lists.</strong> So is 660. Parts of the two sounds sit on top of each other, and the ear says "these belong together". With two notes a half step apart, the overtones land very close to each other but not on the same spot, and make each other waver. That rough, beating feeling comes from there.</p>
        ${figure(twoWaves(7), 'Perfect fifth: the combined wave returns to the same shape at regular intervals.')}
        ${figure(twoWaves(1), 'Minor second: the wave does not repeat for a long time, it swells and fades.')}
        <p>Distortion strengthens the overtones and adds new ones. That is why a third that sounds sweet on a clean tone can turn muddy with high gain. The fifth overlaps well anyway, so it survives. Metal rhythm guitar is built on power chords because of physics, not habit.</p>`),
      step('Six intervals you should recognise', `
        ${table(['Interval', 'Frets', 'Character', 'Listen'], [[3, 'sad, dark'], [4, 'bright, happy'], [5, 'open, hanging'], [6, 'tense, eerie'], [7, 'strong, hollow'], [12, 'the same note']]
          .map(([s, feel]) => [INTERVALS[s], s, feel, listen('Listen', [[45], 1], [[45 + s], 1], [[45, 45 + s], 2])]))}
        <p>Instead of memorising the flavours as words, it helps a lot to tie each to the first two notes of a familiar song. Find them in songs you know.</p>`),
      step('All twelve intervals', `
        <p>Recognising six is enough for daily work, but it is useful to see the whole picture once. Listen to each and find your own one-word description:</p>
        ${table(['Frets', 'Name', 'Where you hear it', 'Listen'], [
          'A feeling of threat in metal and film music', 'An ordinary walking step in a scale', 'The colour of a minor chord', 'The colour of a major chord', 'The gap between strings, open-sounding riffs', 'Tense, dark riffs; inside the dominant 7 chord', 'Power chord', 'A sad, wide jump', 'A warm, wide jump', 'Blues and the dominant 7 chord', 'The hazy colour of the maj7 chord', 'The same note, one floor up',
        ].map((use, i) => [i + 1, INTERVALS[i + 1], use, listen('Listen', [[45], 0.8], [[46 + i], 0.8], [[45, 46 + i], 2])]))}`),
      step('Inversion: learn one, know two', `
        <p>With ${n('C')} at the bottom and ${n('E')} on top the gap is 4 frets, a major third. Now move the lower ${n('C')} up an octave: ${n('E')} is at the bottom and ${n('C')} on top. The same two notes, but the gap is now 8 frets, a minor sixth. This is called the <dfn>inversion</dfn> of the interval.</p>
        ${listens(listen(`${n('C')}–${n('E')}: major third`, [[48], 1], [[52], 1], [[48, 52], 2]), listen(`${n('E')}–${n('C')}: minor sixth`, [[52], 1], [[60], 1], [[52, 60], 2]))}
        <p>Two rules always hold: <strong>the frets add up to 12</strong> and <strong>the numbers add up to 9</strong>. Major turns into minor, perfect stays perfect.</p>
        ${table(['Interval', 'Inversion', 'Frets'], [['Major third', 'Minor sixth', '4 + 8'], ['Minor third', 'Major sixth', '3 + 9'], ['Perfect fourth', 'Perfect fifth', '5 + 7'], ['Tritone', 'Tritone', '6 + 6']])}
        <p>What is it good for? A perfect fourth is a power chord turned upside down. Press two neighbouring strings at the same fret (for example strings 5 and 4 at fret 5) and you get a fourth. This time the root is the upper note. Many rock riffs are written with this two-finger shape.</p>
        ${riff('A small riff in fourths', '5.5+4.5 5.3+4.3 5.5+4.5/2')}`),
      step('On the guitar, intervals are shapes', `
        <p>Once you know the shape you do not count frets. Perfect fifth: <strong>one string thinner, two frets up</strong>. Play the root and the fifth together and you have a power chord. Octave: two strings thinner, two frets up.</p>
        ${example(`<p>String 6 fret 5 is ${n('A')}, string 5 fret 7 is ${n('E')}: the ${n('A')}5 power chord. Move the shape up two frets and it becomes ${n('B')}5. The interval did not change, so neither did the character.</p>`)}
        <p>The only snag is between strings 3 and 2. Other neighbouring strings are 5 frets apart, these two are 4, so a shape shifts up one fret when it crosses there.</p>
        ${think(`what is the interval from ${n('G')} up to ${n('B')} called?`, `Letters: ${list('G', 'A', 'B')}, three letters, so a third. The fret count is 4, so major. Answer: a major third.`)}`),
      step('A dictionary of shapes', `
        <p>Moving from a note to the next thinner string gains you 5 frets. If the interval you want is smaller than 5 you go back, if it is bigger you go forward. All shapes come out of this one sentence:</p>
        ${table(['Interval', 'On the next thinner string', 'Crossing from string 3 to 2'], [['Minor third (3)', '2 frets back', '1 fret back'], ['Major third (4)', '1 fret back', 'same fret'], ['Perfect fourth (5)', 'same fret', '1 fret forward'], ['Tritone (6)', '1 fret forward', '2 frets forward'], ['Perfect fifth (7)', '2 frets forward', '3 frets forward'], ['Minor sixth (8)', '3 frets forward', '4 frets forward']])}
        ${figure(fretboard(new Map([[9, { cls: 'd1', text: n('A') }], [0, { cls: 'd3', text: '3' }], [1, { cls: 'd3', text: '4' }], [2, { cls: 'dx', text: '5' }], [4, { cls: 'd5', text: '7' }]]), { span: [3, 7] }),
          `Take the orange ${n('A')} dots as the root. The numbers above them say how many frets they are from the root. Start from string 6 fret 5 and find the shapes one by one.`)}
        <p>Let us read a riff with these eyes:</p>
        ${riff('Riff', '6.0 6.3 6.5 5.2 | 6.0 6.3 6.6/0.5 6.5/1.5')}
        <p>The root is open ${n('E')}. Fret 3 is the minor third, fret 5 the perfect fourth. Fret 2 on string 5 is one string thinner and two frets forward: the perfect fifth. In the second bar fret 6 is the tritone, and right after it resolves to the fourth. Now the riff is no longer "0 3 5 2 0 3 6 5" but <strong>"root, minor third, fourth, fifth; then tension and release"</strong>. You can start this sentence on any other fret and play it exactly the same.</p>`),
      step('Training your ear', `
        <p>Recognising intervals is a habit, not a talent. Five minutes a day, in this order:</p>
        <ol>
          <li><strong>Start with two options.</strong> Only tell the minor and major third apart. When you get nine out of ten right, add the next one.</li>
          <li><strong>Sing.</strong> Play the root, hum the target first, then check it on the guitar. Nothing develops the ear faster.</li>
          <li><strong>Tie it to a song.</strong> For each interval find the first two notes of a song you know well and make your own list. Someone else's list will not stick.</li>
          <li><strong>Practise going down too.</strong> The same interval sounds quite different downwards.</li>
        </ol>
        <p>The quiz at the bottom of this page has listening questions. Not getting even half of them in the first days is normal.</p>`),
      step('Check yourself', review(
        [`What is the interval from ${n('D')} up to ${n('A')}?`, `Letters ${list('D', 'E', 'F', 'G', 'A')}: a fifth. 7 frets: a perfect fifth.`],
        ['How many frets is the difference between a minor and a major third?', 'One. 3 and 4 frets.'],
        ['What is the inversion of a major sixth?', '9 frets is completed by 3 frets: a minor third.'],
        ['Where on string 3 is the perfect fifth above fret 7 on string 4?', 'At fret 9. One string thinner, two frets forward.'],
        ['Why does a power chord stay clean with high gain?', 'The overtones of the root and the perfect fifth largely overlap, so there is little friction when distortion strengthens them.'])),
    ],
    practice: () => [
      'Pick a root on string 6 and find the spot two frets up on string 5: a power chord. Play it at five different frets.',
      'Move the upper finger one fret back: the tritone. Listen to the tension, then return to the fifth and hear it resolve.',
      'Play a note on one string, then the note 3 frets above it, then 4 frets above it. Repeat until you can tell sad from bright.',
    ],
    summary: () => ['An interval is the distance between two notes; it is what makes a melody recognisable.', 'The number comes from letters (start included), the quality from frets (start not included).', 'Minor third 3, major third 4, perfect fifth 7, octave 12 frets.', 'On the guitar an interval is a shape you can move.'],
  },

  major: {
    goals: ['Build a major scale from any note', 'Explain what key and degree mean', 'Know why a note is called ♯ or ♭'],
    before: () => [
      step('What is a scale?', `
        <p>If you play all 12 notes at random your ear finds no centre. Songs are usually written with a team chosen from them. That team, lined up in order, is called a <dfn>scale</dfn>. The major scale has seven notes and a bright, settled character.</p>
        ${listens(listen('All 12 notes', ...range(48, 60).map(m => [[m], 0.4])), listen('Major scale', ...scaleSteps('C', 'major')))}
        <p>You most likely recognised the second one: do re mi fa sol la ti do.</p>`),
      step('The formula: W W H W W W H', `
        <p>What makes a scale is not the names of the notes but the steps between them. The major scale always climbs in the same steps: <strong>Whole Whole Half Whole Whole Whole Half</strong>. In frets that is 2 2 1 2 2 2 1.</p>
        ${example(`<p>Let us build ${n('G')} major. Start from ${n('G')} and apply the formula:</p>
          ${table(['Step', '', 'W', 'W', 'H', 'W', 'W', 'W', 'H'], [['Note', ...['G', 'A', 'B', 'C', 'D', 'E', 'F#', 'G'].map(n)]])}
          <p>A whole step above ${n('E')} is ${n('F#')}, not ${n('F')}, because ${n('E')}–${n('F')} is only a half step. That is why ${n('G')} major has one sharp. Nobody put the sharp there for fun, the formula demanded it.</p>
          ${listens(listen(`${n('G')} major`, ...scaleSteps('G', 'major')))}`)}
        <p>Change the key below. The notes change, <strong>the shape of the stairs never does.</strong></p>`),
      step('The hidden symmetry of the stairs', `
        <p>Instead of memorising seven letters, see the order inside the formula: <strong>W W H</strong> · W · <strong>W W H</strong>. The same four-note piece appears twice, with a whole step between them.</p>
        ${table(['', 'First half', 'Bridge', 'Second half'], [['Steps', 'W W H', 'W', 'W W H'], [`${n('C')} major`, list('C', 'D', 'E', 'F'), '', list('G', 'A', 'B', 'C')], [`${n('G')} major`, list('G', 'A', 'B', 'C'), '', list('D', 'E', 'F#', 'G')]])}
        <p>Look closely at the table: the second half of ${n('C')} major is <strong>the same as the first half</strong> of ${n('G')} major. The two scales are linked like a chain. The circle of fifths in lesson 9 is exactly this link.</p>
        <p>It helps on the guitar too. Learn a 0-2-4-5 fret shape on one string. Move to the next thinner string, repeat the same shape two frets further, and the major scale is complete:</p>
        ${riff(`${n('C')} major, two equal pieces`, '5.3 5.5 5.7 5.8 | 4.5 4.7 4.9 4.10')}`),
      step('Second example: a scale with four sharps', `
        <p>${n('G')} major was easy with its single sharp. Now let us build ${n('E')} major together from start to finish. Say each step out loud:</p>
        <ol>
          <li>Start: <strong>${n('E')}</strong>.</li>
          <li>Whole step: two frets. ${n('E')} → ${n('F')} → <strong>${n('F#')}</strong>. The first fret gave ${n('F')}, because there is no note in between.</li>
          <li>Whole step: ${n('F#')} → ${n('G')} → <strong>${n('G#')}</strong>.</li>
          <li>Half step: ${n('G#')} → <strong>${n('A')}</strong>.</li>
          <li>Whole step: ${n('A')} → ${n('A#')} → <strong>${n('B')}</strong>.</li>
          <li>Whole step: ${n('B')} → ${n('C')} → <strong>${n('C#')}</strong>.</li>
          <li>Whole step: ${n('C#')} → ${n('D')} → <strong>${n('D#')}</strong>.</li>
          <li>Half step: ${n('D#')} → <strong>${n('E')}</strong>. Back home, the sum is right.</li>
        </ol>
        <p>Landing on the root in the last step is your proof. If you do not, you miscounted somewhere, most likely at ${n('E')}–${n('F')} or ${n('B')}–${n('C')}.</p>
        ${riff(`${n('E')} major on one string`, '6.0 6.2 6.4 6.5 | 6.7 6.9 6.11 6.12')}
        <p>The keys you will meet most often on guitar:</p>
        ${table(['Key', 'Notes'], [0, 7, 2, 9, 4, 5].map(pc => [`${n(scaleOf(pc, 'major')[0].name)} major`, names(scaleOf(pc, 'major'))]))}`),
    ],
    after: () => [
      step('Key: the feeling of "home"', `
        <p>The note a scale starts on is called the <dfn>root</dfn>, and a song built around that note is in that <dfn>key</dfn>. The root is where the music rests. It is easier to hear than to explain: the first example stops on the 7th note, the second one comes home.</p>
        ${listens(listen('Stop on the 7th note', ...scaleSteps('C', 'major').slice(0, 7)), listen('Come home', ...scaleSteps('C', 'major')))}
        <p>If the first one bothered you with a "where is the rest?", you already know the feeling of key. Theory just gives it a name.</p>`),
      step('Degrees: a language for every key', `
        <p>We number the notes by their place in the scale: the root is 1, the next 2, and so on. These numbers are called <dfn>degrees</dfn>. Degree 5 is ${n('G')} in ${n('C')} major and ${n('D')} in ${n('G')} major. Different notes, <strong>the same job.</strong></p>
        <p>If you think in degrees you learn something once and use it in 12 keys. Choose Degree in the "Dots show" menu above and change the key: the whole pattern slides as one.</p>`),
      step('Every degree has a personality', `
        <p>The seven notes are not equal. Some stand firm, some want to go somewhere. If you know this, you choose where a melody ends on purpose instead of by chance.</p>
        ${table(['Degree', 'Character', 'Where it wants to go'], [['1', 'Home, full rest', 'Nowhere'], ['2', 'Light, passing', 'To 1 or 3'], ['3', 'Sweet, balanced; says the scale is major', 'Can stay'], ['4', 'Heavy, pulls down', 'To 3 (half step)'], ['5', 'Strong, open; the second home', 'To 1, or stays'], ['6', 'Soft, open to sadness', 'To 5'], ['7', 'The most tense', 'To 1 (half step)']])}
        <p>1, 3 and 5 are resting points; together they form the main chord of the key. 4 and 7 are a half step from a neighbour, and the pull is strongest in those two places.</p>
        ${listens(listen('5 4 3 2 … wait … 1', [[55], 1], [[53], 1], [[52], 1], [[50], 3], [[48], 3]))}
        <p>Did you notice yourself singing the 1 inside while waiting on 2? That is "expectation" in music. A good melody builds an expectation, sometimes meets it at once and sometimes delays it.</p>`),
      step('Moving a melody to another key', `
        <p>If degrees felt abstract, this example puts them in place. The start of Beethoven's "Ode to Joy" theme in degrees:</p>
        <p class="chain">3 3 4 5 · 5 4 3 2 · 1 1 2 3 · 3 2 2</p>
        <p>In ${n('C')} major, replace the degrees with notes: ${list('E', 'E', 'F', 'G')}...</p>
        ${riff(`In ${n('C')} major`, '1.0 1.0 1.1 1.3 | 1.3 1.1 1.0 2.3 | 2.1 2.1 2.3 1.0 | 1.0/1.5 2.3/0.5 2.3/2')}
        <p>Now read the same numbers in ${n('G')} major: ${list('B', 'B', 'C', 'D')}...</p>
        ${riff(`In ${n('G')} major`, '2.0 2.0 2.1 2.3 | 2.3 2.1 2.0 3.2 | 3.0 3.0 3.2 2.0 | 2.0/1.5 3.2/0.5 3.2/2')}
        <p>Frets, strings and notes changed. The melody did not, because the degrees stayed the same. When a singer says "this is too high for me", this is exactly what you do.</p>`),
      step('A scale is not a melody', `
        <p>Playing a scale up and down is like reciting the alphabet: necessary, but nobody calls it poetry. Three things turn a scale into music: <strong>jumping, repeating and stopping.</strong></p>
        ${riff('Only the scale', '5.3/0.5 5.5/0.5 4.2/0.5 4.3/0.5 4.5/0.5 3.2/0.5 3.4/0.5 3.5/0.5')}
        ${riff('A melody from the same scale', '4.2 4.5/0.5 4.5/0.5 4.3 r | 4.2/0.5 4.3/0.5 4.5 3.2/0.5 4.5/1.5')}
        <p>To play the scale in one position without moving your hand you will need this two-octave shape. ${n('A')} major, root at fret 5 on string 6:</p>
        <pre>e|-----------------------------4-5-|
B|-------------------------5-7-----|
G|-------------------4-6-7---------|
D|-------------4-6-7---------------|
A|-------4-5-7---------------------|
E|---5-7---------------------------|</pre>
        <p>You stay within four frets, one fret per finger. Slide the shape two frets back and it is ${n('G')} major, three frets forward and it is ${n('C')} major.</p>`),
      step('Why sometimes ♯ and sometimes ♭?', `
        <p>The rule: each of the seven notes in the scale gets <strong>a different letter</strong>; no letter is skipped or repeated.</p>
        ${example(`<p>${n('F')} major: ${list('F', 'G', 'A')}, then a half step. That fret can be called ${n('A#')} or ${n('Bb')}. But the letter ${n('A')} is already used and it is the turn of ${n('B')}. So its name is <strong>${n('Bb')}</strong>.</p>`)}
        ${think(`what is the 3rd note of ${n('D')} major?`, `${n('F#')}. ${n('D')} + whole = ${n('E')}, ${n('E')} + whole = ${n('F#')}. The letters move in order too: ${list('D', 'E', 'F#')}.`)}`),
      step('Check yourself', review(
        ['Between which degrees are the half steps in a major scale?', '3–4 and 7–8 (that is, 7 and the 1 above it).'],
        [`What are all the notes of ${n('D')} major?`, `${names(scaleOf(2, 'major'))}.`],
        ['A melody ends on degree 7. What does the listener feel?', 'That it is unfinished. 7 is a half step from the root and is pulled there.'],
        [`Which notes are degrees 1-3-5 in ${n('C')} major? And in ${n('G')} major?`, `${list('C', 'E', 'G')} and ${list('G', 'B', 'D')}. Different notes, same job: both are the main chord of their key.`],
        ['Why should the same letter not appear twice in a scale?', 'So that seven degrees match seven letters and each degree has its own line in notation. It avoids confusion.'])),
    ],
    practice: () => [
      `Start at fret 3 on string 5 (${n('C')}). Move 2-2-1-2-2-2-1 frets along the one string.`,
      'Count the degrees on the way up: 1, 2, 3... Stop on 7, hear the tension, then go to 8 (1 again).',
      'Make the same steps from any other fret. The note you started on tells you which major scale it is.',
    ],
    summary: () => ['A scale is an ordered team chosen from the 12 notes.', 'Major: W W H W W W H, that is 2 2 1 2 2 2 1 frets.', 'The root is home; the 7th pulls towards it.', 'A degree is the job of a note in the scale, the same in every key.', 'Each letter is used once.'],
  },

  minor: {
    goals: ['Explain the difference between major and minor through a single note', 'Find the relative minor', 'Know where to play the minor pentatonic box'],
    before: () => [
      step('One note that changes the mood', `
        <p>The brightness of major comes mostly from <strong>the 3rd</strong>. Lower it by one fret and everything gets darker. We write the lowered degree as ♭3: "a half step below the one in the major scale".</p>
        ${listens(listen(`First five of ${n('A')} major`, ...scaleSteps('A', 'major').slice(0, 5)), listen(`First five of ${n('A')} minor`, ...scaleSteps('A', 'minor').slice(0, 5)))}
        <p>In the <dfn>natural minor</dfn> scale the 6 and 7 go down along with the 3: 1 2 ♭3 4 5 ♭6 ♭7. Its steps are W H W W H W W.</p>`),
      step('Putting the two scales side by side', `
        <p>Let us build two scales from the same root and compare them line by line. Because they share a root they are called <dfn>parallel</dfn> scales.</p>
        ${table(['Degree', '1', '2', '3', '4', '5', '6', '7'], ['major', 'minor'].map(k => [`${n('A')} ${SCALES[k].name.toLowerCase()}`, ...scaleOf(9, k).map(x => n(x.name))]))}
        <p>1, 2, 4 and 5 did not change at all. They are the shared skeleton of the two scales. The three notes that changed (3, 6, 7) each went down a half step. Those three set the character, not the skeleton, and the 3 most of all, because it is inside the chord you hear most.</p>
        ${riff(`${n('A')} major`, '5.0 5.2 5.4 5.5 | 5.7 5.9 5.11 5.12')}
        ${riff(`${n('A')} natural minor`, '5.0 5.2 5.3 5.5 | 5.7 5.8 5.10 5.12')}
        <p>"Minor is sad" is a good first sentence but not the whole truth. Minor played fast and hard sounds angry, determined or energetic; most metal is in minor. It is more accurate to think of minor as <strong>"a dark colour"</strong> than as "sadness". The mood is built by tempo, tone and rhythm together.</p>`),
      step('Relative minor: same notes, another home', `
        ${table(['Scale', 'Notes', 'Home'], [[`${n('C')} major`, list('C', 'D', 'E', 'F', 'G', 'A', 'B'), n('C')], [`${n('A')} minor`, list('A', 'B', 'C', 'D', 'E', 'F', 'G'), n('A')]])}
        <p>Both lines have the same seven notes. The difference is where the music rests. These two scales are called <dfn>relatives</dfn> of each other.</p>
        <p>Finding it is easy: the 6th note of the major scale is the root of the relative minor. On the guitar go <strong>3 frets back</strong> from the major root.</p>
        ${listens(listen(`${n('C')} major`, ...scaleSteps('C', 'major')), listen(`${n('A')} minor`, ...scaleSteps('A', 'minor')))}
        ${think(`what is the relative minor of ${n('G')} major?`, `${n('E')} minor. On string 6 ${n('G')} is at fret 3; 3 frets back is the open string, ${n('E')}.`)}
        <p>Now look at the strips below. Each row is a scale, each column a half step. Compare the rows and you will see which note moved where.</p>`),
      step('Parallel or relative?', `
        <p>These two ideas are often mixed up, so let us make them clear once:</p>
        ${table(['', 'What is shared', 'What differs', `For ${n('C')} major`], [['Parallel minor', 'The root', 'Three notes', `${n('C')} minor`], ['Relative minor', 'All seven notes', 'The root (home)', `${n('A')} minor`]])}
        <p>If the notes are the same, how do you tell whether a song is in ${n('C')} major or ${n('A')} minor? Look for three clues:</p>
        <ol>
          <li><strong>The last chord.</strong> On which chord does the song or the chorus rest? That is most likely home.</li>
          <li><strong>The first and most frequent chord.</strong> If the riff keeps circling around ${chordName('A', 'min')}, home is ${n('A')}.</li>
          <li><strong>Is there a ${n('G#')}?</strong> In ${n('A')} minor the 7th is often raised a half step to make the return home stronger. That note has no business in ${n('C')} major.</li>
        </ol>
        <p>Some songs move between the two: the verse in minor, the chorus in the relative major. When a chorus "lights up", this is often why, and not a single note has changed.</p>`),
    ],
    after: () => [
      step('Why is the pentatonic so easy?', `
        <p>"Penta" means five. The <dfn>minor pentatonic</dfn> is the natural minor without the 2 and the ♭6: 1 ♭3 4 5 ♭7. The two that were removed were the ones a half step away from a neighbour. Half-step neighbours create the most tension, so without them hardly any note in the scale sounds "wrong".</p>
        <p>That safety is why it is taught as the first solo scale in rock and blues.</p>
        ${listens(listen(`${n('A')} minor pentatonic`, ...scaleSteps('A', 'minorPent')), listen(`${n('A')} blues`, ...scaleSteps('A', 'blues')))}`),
      step('Major pentatonic: same shape, another home', `
        <p>The idea of relative scales works for the pentatonic too. The notes of ${n('A')} minor pentatonic are ${names(scaleOf(9, 'minorPent'))}. Start the same five notes from ${n('C')} and you get <strong>${n('C')} major pentatonic</strong>: ${list('C', 'D', 'E', 'G', 'A')}, degrees 1 2 3 5 6.</p>
        <p>So you are not learning a new shape, you only change <strong>where you rest</strong>. Listen to the same box with two different homes:</p>
        ${listens(listen(`Home is ${n('A')}`, [[45, 57], 1], [[60], 1], [[62], 1], [[64], 1], [[62], 1], [[60], 1], [[45, 57], 3]), listen(`Home is ${n('C')}`, [[48, 60], 1], [[62], 1], [[64], 1], [[67], 1], [[64], 1], [[62], 1], [[48, 60], 3]))}
        <p>The rule: to play in a major key, put your minor pentatonic box <strong>3 frets back</strong> from the root. Over ${n('G')} major you play the ${n('E')} minor pentatonic shape. You hear this bright colour a lot in country, southern rock and classic rock solos.</p>`),
      step('The box: the area under your hand', `
        <p>The scale covers the whole fretboard, but your hand covers 4–5 frets at a time. That area is called a <dfn>box</dfn> (position). The most used first box starts from the root on string 6. For ${n('A')} minor pentatonic that is fret 5:</p>
        <pre>e|--5--8--
B|--5--8--
G|--5--7--
D|--5--7--
A|--5--7--
E|--5--8--</pre>
        <p>There are two notes on each string. Move the box two frets up and it is ${n('B')} minor pentatonic. Move the box slider above to 7, then to 9: those are the neighbouring boxes where the same scale continues.</p>
        ${warn('<p>Treating the box as a prison and always starting on the thickest string. Learn where the roots (orange) are inside the box and end your phrases there.</p>')}`),
      step('Five boxes, one map', `
        <p>The pentatonic has five boxes that lock together along the fretboard. The right edge of one is the left edge of the next. Do not memorise all five at once; settle the first one well, then build a bridge to the second.</p>
        ${figure(fretboard(noteMap(scaleOf(9, 'minorPent')), { span: [5, 8] }), `Box 1, ${n('A')} minor: frets 5–8. Roots: string 6 fret 5, string 4 fret 7, string 1 fret 5.`)}
        ${figure(fretboard(noteMap(scaleOf(9, 'minorPent')), { span: [7, 10] }), 'Box 2: frets 7–10. The upper notes of box 1 become the lower notes here.')}
        <p>One string is enough for the bridge. Slide 5 → 7 → 9 on string 3 and you have moved from box 1 to box 2:</p>
        ${riff('From box to box', '4.5/0.5 4.7/0.5 3.5/0.5 3.7/0.5 3.9 2.8 | 2.10/0.5 2.8/0.5 3.9 2.10/2')}
        <p>As your hand moves up the fretboard in a solo, the pitch rises and so does the tension. Good soloists often start in a low box and end in the highest one, so moving between boxes is also a way of telling a story.</p>`),
      step('Making the box talk: bend, repeat, answer', `
        <p>Five notes look like very little. What makes them music is how you play them. The three most useful bends sit at certain spots in the box; each goes from one scale note <strong>to another</strong>, which is why they sound right:</p>
        ${table(['Where', 'From and to', 'How far'], [['String 3, fret 7', `4 → 5 (${n('D')} → ${n('E')})`, '2 frets (whole)'], ['String 2, fret 8', `♭7 → 1 (${n('G')} → ${n('A')})`, '2 frets (whole)'], ['String 1, fret 8', 'slightly up from ♭3', 'quarter tone: the blues colour']])}
        <p>Check that the bend arrives: first fret the target note normally and keep it in your head, then reach the same sound with the bend. Most bends sound out of tune because they are not pushed far enough.</p>
        <p>Now build a phrase. Play a short <strong>question</strong>, wait a little, give a similar <strong>answer</strong> and end on the root:</p>
        ${riff('Question and answer', '2.8/0.5 2.5/0.5 3.7 3.5/0.5 3.7/0.5 r | 2.8/0.5 2.5/0.5 3.7/0.5 3.5/0.5 4.7/2')}
        <p>The two phrases start the same and end differently. The first hangs on ${n('D')} (4), the second closes on ${n('A')} (1). This is the basic way to tell a story with five notes.</p>`),
      step('Two more colours: blues and harmonic minor', `
        <p>The <strong>blues</strong> scale adds a ♭5 to the pentatonic. This note is tense, you do not rest on it; you touch it while passing between 4 and 5 or with a bend. It gives the blues that "crying" taste.</p>
        <p>The <strong>harmonic minor</strong> raises the 7th of the natural minor by a half step. That creates a strong half-step pull towards home. The wide step that opens between ♭6 and 7 (3 frets) gives the classical, neoclassical mood.</p>
        ${listens(listen(`${n('A')} harmonic minor`, ...scaleSteps('A', 'harmonicMinor')))}`),
      step('Which scale when?', `
        ${table(['What is underneath?', 'Scale to try first', 'Why'], [
          ['Rock or metal with minor chords', 'Minor pentatonic', 'The safest, it fits every chord'],
          ['The same, but you want more melody', 'Natural minor', 'The 2 and ♭6 give emotional passing notes'],
          ['A power chord riff with a blues mood', 'Blues scale', 'The ♭5 adds bite'],
          ['A major V chord in a minor key', 'Harmonic minor', 'Only here you find the raised 7 that is inside the V chord'],
          ['A bright song with major chords', 'Major pentatonic', 'It lets the major 3rd be heard']])}
        <p>These are starting points. In a solo you move between scales: most of the phrase is pentatonic, the emotional spot natural minor, a moment of harmonic minor on the V chord. Get the pentatonic solid first; the others are just <strong>one or two notes added</strong> to it.</p>`),
      step('Check yourself', review(
        ['Which degrees are lowered in natural minor compared with major?', '3, 6 and 7.'],
        [`What is the relative minor of ${n('D')} major?`, `${n('B')} minor. The 6th note of the ${n('D')} scale is ${n('B')}.`],
        [`At which fret on string 6 do you start the ${n('E')} minor pentatonic box?`, 'On the open string, or an octave up at fret 12.'],
        ['Which two natural minor notes are missing from the minor pentatonic, and why?', '2 and ♭6. They are a half step from their neighbours, so they create the most tension.'],
        [`Where do you put the minor pentatonic shape you know in a song in ${n('G')} major?`, `3 frets back, on the root ${n('E')}: the open string or fret 12.`])),
    ],
    practice: () => [
      `Go up and down the ${n('A')} minor pentatonic box at fret 5. Two notes per string.`,
      `Find only the roots: string 6 fret 5, string 4 fret 7, string 1 fret 5. All three are ${n('A')}.`,
      'Make up a four-note phrase and end it on a root. Then play the same phrase without ending on a root and listen to the difference.',
    ],
    summary: () => ['The note that really turns major into minor is the 3rd.', 'Natural minor: 1 2 ♭3 4 5 ♭6 ♭7.', 'Relative minor = the 6th note of the major scale, 3 frets back.', 'Minor pentatonic: 1 ♭3 4 5 ♭7. The first fret of the box is the root on string 6.'],
  },

  akor: {
    goals: ['Find the notes of a chord from the scale', 'Hear and show the difference between major and minor chords', 'Find new chords by sliding a chord shape'],
    before: () => [
      step('Chord: notes that ring together', `
        <p>So far you played notes one after another. When you let at least three different notes ring together you get a <dfn>chord</dfn>. There is a simple rule for which notes: <strong>take one note of the scale, skip one.</strong></p>
        ${example(`<p>The ${n('C')} major scale: <strong>${n('C')}</strong> ${n('D')} <strong>${n('E')}</strong> ${n('F')} <strong>${n('G')}</strong> ${n('A')} ${n('B')}. Skipping every other one leaves degrees 1, 3 and 5: ${list('C', 'E', 'G')}. That is the ${n('C')} chord.</p>
          ${listens(listen('One by one, then together', [[48], 0.8], [[52], 0.8], [[55], 0.8], [[48, 52, 55], 2]))}`)}
        <p>The root gives the chord its name. The 5th adds strength. The 3rd decides the character.</p>`),
      step('Two thirds stacked up', `
        <p>Let us look closely at what "take one, skip one" does. Skipping one note in the scale means an interval of a <strong>third</strong> each time. So a three-note chord is two thirds stacked on each other. A third comes in two sizes: minor (3 frets) and major (4 frets). You can stack two thirds in four different ways, and that is why there are four basic chord types:</p>
        ${table(['Type', 'Lower + upper', 'Distances from the root', 'Listen'], [['maj', '4 + 3', '0, 4, 7'], ['min', '3 + 4', '0, 3, 7'], ['dim', '3 + 3', '0, 3, 6'], ['aug', '4 + 4', '0, 4, 8']]
          .map(([type, sum, far]) => [CHORDS[type].name, sum, far, listen('Listen', ...far.split(', ').map(x => [[48 + Number(x)], 0.7]), [far.split(', ').map(x => 48 + Number(x)), 2.5])]))}
        <p>Major and minor add up to the same 7 frets: both have a perfect fifth, so both stand firm. Only <strong>the order inside</strong> differs. In the diminished chord the fifth shrinks to 6 frets and the chord cannot stand up. In the augmented one it widens to 8 frets and hangs in the air.</p>
        <p>The whole world of chords grows from this logic. Add another third and you get seventh chords, add one more and you get ninths.</p>`),
      step('The 3rd decides', `
        <p>If the root and the 3rd are <strong>4 frets apart it is major</strong>, if <strong>3 frets, minor</strong>. The root and the 5th are the same in both chords. So the difference between happy and sad is one note moving one fret.</p>
        ${listens(listen(chordName('E', 'maj'), chordStep('E', 'maj', 3)), listen(chordName('E', 'min'), chordStep('E', 'min', 3)))}
        <p>You can see it with your own hand: play an open ${chordName('E', 'maj')} and lift the finger at fret 1 on string 3. ${n('G#')} became ${n('G')}, and the chord became ${chordName('E', 'min')}.</p>
        ${warn('<p>Taking "the 3rd" for string 3 or fret 3. The 3 here is the note\'s <strong>place in the scale</strong>. Inside a chord it can be on any string.</p>')}
        <p>Choose a type below. You will see the formula in the strip, the shape on the clock, and in the chord diagram which job each finger does.</p>`),
      step('Building a chord from scratch', `
        <p>You have only the name of a chord and do not know its diagram. You can find the notes yourself. Let us build ${chordName('A', 'maj')} together:</p>
        <ol>
          <li><strong>Root:</strong> ${n('A')}.</li>
          <li><strong>3rd:</strong> it is major, so 4 frets up. ${list('A#', 'B', 'C', 'C#')}. The fourth one is <strong>${n('C#')}</strong>.</li>
          <li><strong>5th:</strong> 7 frets from the root, so 3 more from the 3rd. ${list('D', 'D#', 'E')}. The result is <strong>${n('E')}</strong>.</li>
          <li><strong>Check:</strong> do the letters skip one each time? ${n('A')} (${n('B')}) ${n('C#')} (${n('D')}) ${n('E')}. Yes.</li>
        </ol>
        <p>For the minor one, just make step 2 three frets: ${n('C')}. The result is ${list('A', 'C', 'E')}.</p>
        <p>You can also go the other way, from notes to a name. Say the strings you play give ${list('G', 'B', 'E')}. Rotate the notes until they skip one letter each: ${list('E', 'G', 'B')}. There it is. The lowest, ${n('E')}, is the root, and ${n('E')}–${n('G')} is 3 frets: <strong>${chordName('E', 'min')}</strong>. This is how you name an unknown chord when working out a song.</p>`),
    ],
    after: () => [
      step('Why do I play six strings with three notes?', `
        <p>Because the notes repeat. In the open ${chordName('E', 'maj')} chord the six strings, thick to thin, are ${['E', 'B', 'E', 'G#', 'B', 'E'].map(n).join(' ')}: three ${n('E')}, two ${n('B')}, one ${n('G#')}. These repeats make the chord rich. Notice that the 3rd, which carries the character, is on one string only; if that string is choked you cannot tell whether the chord is major or minor.</p>`),
      step('Looking inside the open chords you know', `
        <p>Let us see what is inside the shapes you have been playing for years. ✕ is a string you do not play:</p>
        ${table(['Chord', '6', '5', '4', '3', '2', '1', 'Jobs (thick to thin)'], [
          [chordName('C', 'maj'), '✕', ...['C', 'E', 'G', 'C', 'E'].map(n), '1 3 5 1 3'],
          [chordName('G', 'maj'), ...['G', 'B', 'D', 'G', 'B', 'G'].map(n), '1 3 5 1 3 1'],
          [chordName('D', 'maj'), '✕', '✕', ...['D', 'A', 'D', 'F#'].map(n), '1 5 1 3'],
          [chordName('A', 'min'), '✕', ...['A', 'E', 'A', 'C', 'E'].map(n), '1 5 1 ♭3 5'],
          [chordName('E', 'min'), ...['E', 'B', 'E', 'G', 'B', 'E'].map(n), '1 5 1 ♭3 5 1']])}
        <p>You will notice a few things. Each chord has only three different notes. The lowest one played is always the root; that is why you should not play string 6 in ${chordName('D', 'maj')}. The ${n('E')} there is not in the chord, and coming from below it muddies everything. ✕ does not mean "you can leave it out", it means <strong>"do not play it"</strong>.</p>
        <p>Also look at the ${chordName('A', 'min')} and ${chordName('C', 'maj')} rows: ${n('C')} and ${n('E')} are in both. The two chords share two of their three notes. That is why changing between them is both easy and smooth.</p>`),
      step('One shape, twelve chords', `
        <p>If you bar all strings with a finger and slide the open ${chordName('E', 'maj')} shape up, the intervals stay the same and only the root changes. That is a <dfn>barre chord</dfn>. The note on string 6 names the chord; the map from lesson 2 pays off here.</p>
        ${example(`<p>The ${chordName('E', 'maj')} shape at fret 3: fret 3 on string 6 is ${n('G')}, so the chord is <strong>${n('G')}</strong>. At fret 5 it is ${n('A')}. The ${n('A')} shape, with its root on string 5, slides the same way: at fret 3 it is ${n('C')}.</p>`)}`),
      step('Choosing between the two main shapes', `
        <p>You have two main movable shapes: the ${n('E')} shape with its root on string 6 and the ${n('A')} shape with its root on string 5. You can play any chord with either. ${chordName('C', 'maj')} is at fret 8 with the root on string 6 and at fret 3 with the root on string 5.</p>
        ${figure(`<div class="boxes">${chordShapes(0, 'maj').map(s => chordBox(s, noteMap(chordOf(0, 'maj'), 'degree'))).join('')}</div>`, `Different ways to play ${chordName('C', 'maj')}. Colours show the jobs. Press a diagram to hear it.`)}
        <p>Which one should you choose? <strong>The one closest to the next chord.</strong> For example, going from ${n('G')} (string 6, fret 3) to ${n('C')}, use the shape at fret 3 on string 5: your hand does not move at all, only the shape changes. Jumping to fret 8 is harder and makes the sound higher for no reason.</p>
        <p>The same logic holds for power chords. In metal riffs the hand mostly stays within three or four frets, and the roots are shared between strings 6 and 5:</p>
        ${riff('Four power chords without moving', '6.3+5.5 5.3+4.5 6.5+5.7 5.5+4.7')}
        <p>Read the roots: ${list('G', 'C', 'A', 'D')}.</p>`),
      step('Inversions and slash chords', `
        <p>In tabs you see things like ${n('C')}/${n('E')}. Left of the slash is the chord, right of it <strong>the lowest note played.</strong> ${n('C')}/${n('E')} means "play a ${n('C')} chord but with ${n('E')} in the bass". When a note other than the root is in the bass it is called an <dfn>inversion</dfn>.</p>
        ${listens(listen(`${n('C')} (root in the bass)`, [[48, 52, 55, 60, 64], 3]), listen(`${n('C')}/${n('E')} (3rd in the bass)`, [[40, 48, 52, 55, 60, 64], 3]), listen(`${n('C')}/${n('G')} (5th in the bass)`, [[43, 48, 52, 55, 60, 64], 3]))}
        <p>The chord keeps its name and character, but its stance changes: with the root in the bass it stands firm, with the 3rd in the bass it wants to move on. Songwriters use this to make the bass line walk. In ${n('C')} – ${n('G')}/${n('B')} – ${chordName('A', 'min')} the bass goes down step by step, ${list('C', 'B', 'A')}:</p>
        ${listens(listen('Descending bass', [[48, 52, 55, 60, 64], 2], [[47, 50, 55, 59, 67], 2], [[45, 52, 57, 60, 64], 3]))}`),
      step('What are the other chord types for?', `
        ${table(['Type', 'Formula', 'Effect', 'Listen'], [['dom7', 'Wants to go home; the basic colour of the blues'], ['maj7', 'Soft, dreamy'], ['m7', 'A relaxed minor; funk, soul'], ['sus4', '4 instead of the 3rd: hangs and wants to resolve'], ['dim', 'Narrow and tense; a passing chord'], ['aug', 'Widened, undecided']]
          .map(([type, feel]) => [CHORDS[type].name, pretty(CHORDS[type].formula), feel, listen(chordName('A', type), chordStep('A', type, 3))]))}
        <p>A <strong>power chord</strong> (like ${n('E')}5) has only 1 and 5. Without a 3rd it is neither major nor minor. Distortion produces extra sounds, so three-note chords can blur with high gain; the power chord stays clear there.</p>
        ${think(`what are the notes of ${chordName('D', 'min')}?`, `${list('D', 'F', 'A')}. ${n('D')} is the root, 3 frets up is ${n('F')} (♭3), and 7 frets above the root is ${n('A')} (5).`)}`),
      step('What is inside seventh chords?', `
        <p>Stack one more third on the three notes and you get the 7th. Two different 7ths can be added to the same three notes, with very different results:</p>
        ${table(['Chord', 'Notes', 'What happened?'], [['dom7', 'Major + ♭7. Between the 3 and the ♭7 there is a tritone, so it is restless'], ['maj7', 'Major + 7. The seventh is a half step from the root and gives a hazy friction'], ['m7', 'Minor + ♭7. Soft, with little urge to resolve']].map(([type, why]) => [chordName('C', type), names(chordOf(0, type)), why]))}
        <p>Mixing up "7" and "maj7" is very common. If it just says <strong>7</strong>, it means ♭7. If the major seventh is wanted, it is clearly written as <strong>maj7</strong>.</p>
        <p>Look at the notes of ${chordName('A', 'm7')}: ${names(chordOf(9, 'm7'))}. The last three are the ${chordName('C', 'maj')} chord itself! If the bassist plays ${n('A')} and you play only ${chordName('C', 'maj')}, the listener hears ${chordName('A', 'm7')}. In a band the name of the chord is decided by <strong>what everyone plays together</strong>, not by one instrument.</p>`),
      step('Reading chord names', `
        <p>Every part of a chord name is an instruction. Read from left to right:</p>
        ${table(['Written', 'Read as', 'Notes'], [
          ...[['maj', 'nothing added: major'], ['min', 'small m: minor'], ['dom7', '7: add ♭7'], ['maj7', 'maj7: add the major 7'], ['m7', 'minor + ♭7'], ['sus4', '4 instead of 3']].map(([type, say]) => [chordName('A', type), say, names(chordOf(9, type))]),
          [`${n('A')}5`, 'power chord, no 3', list('A', 'E')], [`${n('A')}/${n('C#')}`, `major, ${n('C#')} in the bass`, list('C#', 'A', 'E')]])}
        <p>If you see a chord you do not know, do not panic: find the root and whether it is major or minor, and play that. The song still works. Extra notes add colour, the skeleton is in the three notes.</p>`),
      step('Check yourself', review(
        [`What are the notes of ${chordName('E', 'maj')}?`, `${names(chordOf(4, 'maj'))}: root, 4 frets, 7 frets.`],
        ['Which notes do a major and a minor chord share?', 'The root and the 5th.'],
        [`You played the ${n('F')} shape at fret 1. Which chord is the same shape at fret 6?`, `Fret 6 on string 6 is ${n('A#')}/${n('Bb')}: the chord is ${n('Bb')}.`],
        ['Why does a power chord work in both major and minor songs?', 'It has no 3rd. The melody, the bass or the other guitar tells whether it is major or minor.'],
        [`Which note is the difference between ${chordName('G', 'dom7')} and ${chordName('G', 'maj7')}?`, `${n('F')} and ${n('F#')}: the first is ♭7, the second the major 7.`])),
    ],
    practice: () => [
      'Hold a chord you know and play the strings one by one. Say whether each is 1, 3 or 5; check the diagram if you get stuck.',
      'Find the string that plays the 3rd, mute only that one and play the chord again. Hear the character disappear.',
      `Go back and forth between ${chordName('E', 'maj')} and ${chordName('E', 'min')} with one finger.`,
    ],
    summary: () => ['A chord is made by taking every other note of the scale: 1 3 5.', 'If the 3rd is 4 frets up it is major, 3 frets up minor.', 'A barre chord is an open chord moved up; the root on the thick string names it.', 'A seventh chord adds one more note on top.'],
  },

  ton: {
    goals: ['Work out the seven chords of a key', 'Read Roman numerals like I, IV, V, vi', 'Move a chord progression to another key'],
    before: () => [
      step('Seven chords from one scale', `
        <p>In the last lesson you started from note 1 and skipped every other note. Do the same from <strong>every note</strong> of the scale and you get a family of seven chords. They suit each other because they are all built from the same seven notes.</p>
        ${example(`<p>The ${n('C')} major scale: ${list('C', 'D', 'E', 'F', 'G', 'A', 'B')}</p>
          ${table(['Number', 'Skip one each time', 'Chord'], diatonicChords(scaleOf(0, 'major')).map(c => [c.numeral, names(c.notes), chordName(c.root, c.type)]))}`)}`),
      step('Why do some come out minor?', `
        <p>We did not choose that, the scale did. ${n('C')}–${n('E')} is 4 frets, so ${n('C')} is major; ${n('D')}–${n('F')} is 3 frets, so ${chordName('D', 'min')} is minor. Because the stairs of the major scale are the same in every key, the result is always the same too:</p>
        <p class="chain">I · ii · iii · IV · V · vi · vii°</p>
        <p>These numbers are called <dfn>chord degrees</dfn>. Capital Roman numerals are major, small ones minor, and ° is diminished. 1, 4 and 5 are major; 2, 3 and 6 are minor. This is worth memorising.</p>
        <p>Press the chords below, then choose a progression and play it. Watch which box lights up as it plays.</p>`),
      step('Let us work one out together: another key', `
        <p>Instead of taking the table ready-made, do it by hand once and you will not forget it. Let us take ${n('G')} major.</p>
        <ol>
          <li><strong>Write the scale:</strong> ${names(scaleOf(7, 'major'))}.</li>
          <li><strong>Skip every other note from each one.</strong> From ${n('G')}: ${list('G', 'B', 'D')}. From ${n('A')}: ${list('A', 'C', 'E')}. From ${n('B')}: ${list('B', 'D', 'F#')}. Keep going; when you reach the end of the scale, wrap around to the start.</li>
          <li><strong>Count between the first two notes.</strong> ${n('G')}–${n('B')} is 4 frets: major. ${n('A')}–${n('C')} is 3 frets: minor. ${n('B')}–${n('D')} is 3 frets: minor.</li>
          <li><strong>In chord 7 check the fifth too.</strong> ${n('F#')}–${n('C')} is 6 frets, not a perfect fifth. So it is a diminished chord.</li>
        </ol>
        ${table(['Degree', 'Notes', 'Chord'], diatonicChords(scaleOf(7, 'major')).map(c => [c.numeral, names(c.notes), chordName(c.root, c.type)]))}
        <p>Again the order is major, minor, minor, major, major, minor, diminished. The same as in ${n('C')} major. So you do not need to work out the chord types again in every key: <strong>know the scale, apply the order.</strong></p>`),
    ],
    after: () => [
      step('The three jobs of chords', `
        <p>Think of a chord progression as a short trip.</p>
        ${table(['Job', 'Chords', 'Feeling'], [['Home', 'I, vi, iii', 'Rest. I is the real home, vi its sad room'], ['Journey', 'IV, ii', 'Leaving home, movement'], ['Tension', 'V, vii°', 'The urge to go home']])}
        <p>Where does the pull of V come from? It contains the 7th note of the scale. In lesson 5 you heard that this note is a half step from home and wants to resolve.</p>
        ${listens(listen('Stay on V', chordStep('C'), chordStep('F'), chordStep('G', 'maj', 3)), listen('Return from V to I', chordStep('C'), chordStep('F'), chordStep('G'), chordStep('C', 'maj', 3)))}
        <p>These are tendencies, not strict rules. Songwriters break the expectation on purpose; the job of iii and vi can also change from song to song.</p>`),
      step('How do chords connect to each other?', `
        <p>A good progression sounds fluid for two reasons: <strong>shared notes</strong> and <strong>small steps</strong>. Look at a few changes in ${n('C')} major:</p>
        ${table(['Change', 'What stays', 'What moves'], [
          [`${chordName('C', 'maj')} → ${chordName('A', 'min')}`, list('C', 'E'), `${n('G')} → ${n('A')} (whole step)`],
          [`${chordName('C', 'maj')} → ${chordName('F', 'maj')}`, n('C'), `${n('E')} → ${n('F')} (half), ${n('G')} → ${n('A')} (whole)`],
          [`${chordName('G', 'maj')} → ${chordName('C', 'maj')}`, n('G'), `${n('B')} → ${n('C')} (half), ${n('D')} → ${n('E')} (whole)`]])}
        <p>The last line is the return from V to I. ${n('B')} rising a half step to ${n('C')} tells the ear "we have arrived". Play ${chordName('G', 'dom7')} instead of ${chordName('G', 'maj')} and a half step down from ${n('F')} to ${n('E')} is added, which makes the pull even stronger:</p>
        ${listens(listen(`${chordName('G', 'maj')} → ${chordName('C', 'maj')}`, chordStep('G'), chordStep('C', 'maj', 3)), listen(`${chordName('G', 'dom7')} → ${chordName('C', 'maj')}`, chordStep('G', 'dom7'), chordStep('C', 'maj', 3)))}
        <p>If you play with a second guitarist you can use this right away: one plays the chords, the other only these moving notes. Few notes, big effect.</p>`),
      step('Ends of phrases: four endings', `
        <p>Speech has full stops, commas and ellipses, and chords have different endings too. The last two chords of a section are called a <dfn>cadence</dfn>:</p>
        ${table(['Ending', 'Feeling', 'Listen'], [
          ['V → I', 'Full stop. Complete close', listen('Listen', chordStep('F'), chordStep('G'), chordStep('C', 'maj', 3))],
          ['IV → I', 'A soft full stop, like an "amen"', listen('Listen', chordStep('C'), chordStep('F'), chordStep('C', 'maj', 3))],
          ['… → V', 'Comma. The sentence goes on', listen('Listen', chordStep('C'), chordStep('F'), chordStep('G', 'maj', 3))],
          ['V → vi', 'Surprise. You expected home and got the sad room', listen('Listen', chordStep('F'), chordStep('G'), chordStep('A', 'min', 3))]])}
        <p>In songs the verse often ends on V with a comma, so that the chorus can burst in on I. In riff songs that run in a loop there is sometimes no full stop at all, on purpose, and the music keeps flowing forward.</p>`),
      step('Reading a song in numbers', `
        <p>Numbers make a song independent of its key. The I V vi IV progression:</p>
        ${table(['Key', 'I', 'V', 'vi', 'IV'], ['C', 'G', 'D', 'A'].map(root => {
          const c = diatonicChords(scaleOf(pitchClass(root), 'major'));
          return [`${n(root)} major`, ...[0, 4, 5, 3].map(i => chordName(c[i].root, c[i].type))];
        }))}
        <p>If a song is too high for your voice, keep the numbers and change the key. That is what <dfn>transposing</dfn> means.</p>
        ${think(`which chord is vi in ${n('G')} major?`, `${chordName('E', 'min')}. The 6th note of ${n('G')} major is ${n('E')}, and degree 6 is always minor.`)}`),
      step('The progressions you will meet most', `
        <p>Thousands of songs stand on a handful of progressions. If your ear knows them, you find the chords of a song in a few tries. All of these are in ${n('C')} major or ${n('A')} minor:</p>
        ${table(['Numbers', 'Where', 'Listen'], [
          ['I – IV – V – I', 'Blues, rock\'n\'roll, folk', [['C', 'maj'], ['F', 'maj'], ['G', 'maj'], ['C', 'maj']]],
          ['I – V – vi – IV', 'Pop and rock choruses', [['C', 'maj'], ['G', 'maj'], ['A', 'min'], ['F', 'maj']]],
          ['vi – IV – I – V', 'The same chords, more dramatic when starting on minor', [['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']]],
          ['ii – V – I', 'Jazz and soul', [['D', 'min'], ['G', 'maj'], ['C', 'maj']]],
          ['i – VII – VI – VII', 'Minor rock, metal', [['A', 'min'], ['G', 'maj'], ['F', 'maj'], ['G', 'maj']]],
          ['i – VII – VI – V', 'Descending, dramatic; V turned into major', [['A', 'min'], ['G', 'maj'], ['F', 'maj'], ['E', 'maj']]],
        ].map(([roman, where, chords]) => [roman, where, listen('Listen', ...chords.map(c => chordStep(...c)))]))}
        <p>Notice that the second and third rows use the same four chords. Only the starting point changed, and so did the mood. If a progression you are writing feels ordinary, first try <strong>moving the starting point</strong> before changing any chords.</p>`),
      step('V in a minor key', `
        <p>The 5th chord of the natural minor comes out minor (v) and pulls home weakly. That is why many songs turn it into major. If you hear ${chordName('E', 'maj')} instead of ${chordName('E', 'min')} in the key of ${chordName('A', 'min')}, this is the reason: ${n('G#')} replaces ${n('G')} and is a half step from ${n('A')}. The harmonic minor scale was born from the same need.</p>
        ${listens(listen(`${chordName('E', 'min')} → ${chordName('A', 'min')}`, chordStep('E', 'min'), chordStep('A', 'min', 3)), listen(`${chordName('E', 'maj')} → ${chordName('A', 'min')}`, chordStep('E', 'maj'), chordStep('A', 'min', 3)))}
        ${warn('<p>Thinking a chord from outside the family is "wrong". The family is a starting point. A chord from outside is often the most striking moment of the song.</p>')}`),
      step('Riffs speak the same language', `
        <p>You might say "I play riffs, not chords". Power chord riffs also walk on the roots of the same family. The family of ${n('E')} minor has ${n('E')} (i), ${n('G')} (III), ${n('A')} (iv), ${n('C')} (VI) and ${n('D')} (VII):</p>
        ${riff('i – VI – VII – i', '6.0+5.2/0.5 6.0/0.5 6.0/0.5 6.0/0.5 5.3+4.5 5.5+4.7 | 6.0+5.2/0.5 6.0/0.5 6.0/0.5 6.0/0.5 6.0+5.2/2')}
        <p>If you think of this riff in numbers, moving it to ${n('A')} minor takes a second: the roots become ${list('A', 'F', 'G')}.</p>
        <p>There is one more thing you often hear in metal: roots that are <strong>not</strong> in the scale. Playing ${n('F')}5 (♭II) or ${n('Bb')}5 (♭V) over ${n('E')} is tension chosen on purpose. Knowing the family helps here too, because you only hear what breaks the rule if you know the rule.</p>
        ${riff('Tension from outside the family', '6.0+5.2/0.5 6.0/0.5 6.1+5.3 6.0+5.2/0.5 6.0/0.5 5.1+4.3')}`),
      step('In practice: moving a song with a capo', `
        <p>The song uses ${list('G', 'D')}, ${chordName('E', 'min')} and ${n('C')}, and it is two frets too low for you. You want it in ${n('A')}.</p>
        <p><strong>Way 1, with numbers:</strong> the chords are I V vi IV. Take the same numbers from the family of ${n('A')} major: ${n('A')}, ${n('E')}, ${chordName('F#', 'min')}, ${n('D')}.</p>
        <p><strong>Way 2, with a capo:</strong> put the capo on fret 2 and play the ${n('G')} shapes you know. The capo raises all strings by two half steps, the shapes stay the same, and the sound is ${n('A')} major.</p>
        <p>Both give the same result. If the guitarist next to you has no capo you must tell them the chords from way 1, or you will not match. "The ${n('G')} shape" and "the sound ${n('G')}" are two different things; keep that in mind whenever the capo is on.</p>`),
      step('Check yourself', review(
        ['Which degrees are minor in a major key?', 'ii, iii and vi.'],
        [`What are IV and V in ${n('D')} major?`, `${n('G')} and ${n('A')}.`],
        [`Which key do the chords ${n('F')}, ${n('G')}, ${n('C')} suggest?`, `${n('C')} major: IV, V, I. Two major chords next to each other (${n('F')} and ${n('G')}) are nearly always IV and V.`],
        ['What do you gain when the verse ends on V?', 'It leaves the sentence open and lets the chorus enter strongly on I.'],
        ['Why is V played as major in a minor song?', 'The 3rd of a major V is a half step from the root and pulls home strongly.'])),
    ],
    practice: () => [
      `Play in ${n('G')} major: ${n('G')}, ${n('D')}, ${chordName('E', 'min')}, ${n('C')} (I V vi IV). One bar per chord.`,
      `Stop on V (${n('D')}) and wait, hear the tension, then go back to I.`,
      `Turn the same numbers into ${n('C')} major and play them.`,
      'Write down the chords of a song you know, guess its key and put the numbers underneath.',
    ],
    summary: () => ['Every note of the scale gives one chord.', 'In a major key: I ii iii IV V vi vii°.', 'Home, journey, tension: V pulls home.', 'Numbers work in every key and make transposing easy.'],
  },

  besli: {
    goals: ['Explain how the circle is built', 'Read the main chords of a key from the circle', 'Guess the key of a song from its chords'],
    before: () => [
      step('Some keys are relatives', `
        <p>Compare ${n('C')} major and ${n('G')} major:</p>
        ${table(['Key', 'Notes'], [[`${n('C')} major`, names(scaleOf(0, 'major'))], [`${n('G')} major`, names(scaleOf(7, 'major'))]])}
        <p>Six of the seven notes are shared, only ${n('F')} became ${n('F#')}. These two keys are close relatives; moving from one to the other sounds smooth. ${n('C')} and ${n('F#')} major share only two notes, they are distant relatives.</p>`),
      step('How is the circle built?', `
        <p>Start from a note and keep going up a perfect fifth (7 frets): ${list('C', 'G', 'D', 'A', 'E', 'B')}... After twelve steps you have passed through every note and are back where you started. That is why it is a circle and not a line. Neighbouring slices are always close relatives.</p>
        <p>The outer ring is the major keys, the inner ring their relative minors. Press a slice and look at the six boxes that light up.</p>`),
      step('Let us take a tour', `
        <p>Instead of memorising the circle, walk it once yourself. Start from ${n('C')} major and find its 5th: ${n('G')}. Now build the ${n('G')} major scale and find its 5th: ${n('D')}. Keep going and look at the notes at each stop:</p>
        ${table(['Key', 'Notes', 'What is new'], [[0, ''], [7, 'F#'], [2, 'C#'], [9, 'G#'], [4, 'D#']].map(([pc, fresh]) => [`${n(scaleOf(pc, 'major')[0].name)} major`, names(scaleOf(pc, 'major')), fresh ? n(fresh) : 'no sharps or flats']))}
        <p>Only one note changes at each stop. And the one that changes is always <strong>the 7th of the new scale.</strong> You know the reason from lesson 5: the 7th of a major scale must be a half step from the root. In the old scale it was a whole step away, so the formula raised it by a half step.</p>
        <p>Going the other way, in fourths, the flats pile up:</p>
        ${table(['Key', 'Notes', 'What is new'], [[5, 'Bb'], [10, 'Eb'], [3, 'Ab'], [8, 'Db']].map(([pc, fresh]) => [`${n(scaleOf(pc, 'major')[0].name)} major`, names(scaleOf(pc, 'major')), n(fresh)]))}
        <p>Here the new flat is always the <strong>4th</strong> of the new scale. The two directions meet at the bottom of the circle: ${n('F#')} major with six sharps and ${n('Gb')} major with six flats are the same frets on the guitar, only written differently.</p>`),
    ],
    after: () => [
      step('Reading the chord family', `
        <p>The selected slice is <strong>I</strong>, the one on its right <strong>V</strong>, the one on its left <strong>IV</strong>. Right inside them on the inner ring are vi, iii and ii. So six of the seven chords you worked out in lesson 8 sit side by side on the circle, and you see them without any calculation.</p>
        ${think(`which chords are IV and V in ${n('A')} major?`, `The left neighbour ${n('D')} (IV) and the right neighbour ${n('E')} (V).`)}`),
      step('Scales are arcs on the circle', `
        <p>The circle shows not only keys but also the scales themselves. Start from ${n('F')} and count seven steps to the right: ${list('F', 'C', 'G', 'D', 'A', 'E', 'B')}. Those are the seven notes of ${n('C')} major. Take the middle five: ${list('C', 'G', 'D', 'A', 'E')}. That is ${n('C')} major pentatonic, which is also ${n('A')} minor pentatonic.</p>
        <p>So:</p>
        <ul>
          <li><strong>The pentatonic</strong> is 5 neighbouring notes on the circle.</li>
          <li><strong>The major scale</strong> is 7 neighbouring notes.</li>
          <li><strong>All 12 notes</strong> are the whole circle.</li>
        </ul>
        <p>Now you see from another angle why the pentatonic blends so well: its five notes are the closest relatives, linked to each other by fifths. The two notes added for the full scale (${n('F')} and ${n('B')}) are at the two ends of the arc; they are the furthest apart, and the distance between them is a tritone. These two ends are the source of tension in the scale.</p>`),
      step('How do chords walk on the circle?', `
        <p>A root going down a fifth (or up a fourth, which is the same thing) is the strongest movement in music. On the circle it is <strong>one step to the left</strong>. V → I is such a step. Take several in a row and you get a chain:</p>
        ${listens(listen('vi – ii – V – I', chordStep('A', 'min'), chordStep('D', 'min'), chordStep('G'), chordStep('C', 'maj', 3)))}
        <p>${n('A')} → ${n('D')} → ${n('G')} → ${n('C')}: three steps on the circle, always the same way. Each chord calls the next. You know the first three of these notes from the guitar too: open strings 5, 4 and 3 are ${list('A', 'D', 'G')}. The thick strings of the guitar sit side by side on the circle because they are tuned in fourths.</p>
        <p>Rock often uses the opposite direction as well: roots moving to the right, up a fifth each time (♭VII – IV – I), give a looser, "laid-back" feeling:</p>
        ${listens(listen(`${n('D')} – ${n('A')} – ${n('E')}`, chordStep('D'), chordStep('A'), chordStep('E', 'maj', 3)))}`),
      step('Counting sharps and flats', `
        <p>${n('C')} has none. Each step to the right adds a sharp, each step to the left a flat. Sharps always arrive in the same order: ${list('F#', 'C#', 'G#', 'D#', 'A#', 'E#')}. You can find the key by counting the signs at the start of the notation.</p>
        ${example(`<p>There are two sharps. Two steps right from ${n('C')}: ${n('G')}, ${n('D')}. The song is in ${n('D')} major or its relative minor, ${n('B')} minor. They have the same notes, so to decide you need to hear on which chord the song rests.</p>`)}`),
      step('Guessing the key of a song', `
        ${example(`<p>The chords are ${list('D', 'A')}, ${chordName('B', 'min')}, ${n('G')}. On the circle ${list('G', 'D', 'A')} are side by side with ${n('D')} in the middle. ${chordName('B', 'min')} is on the inner ring of ${n('D')}. The most likely key: <strong>${n('D')} major</strong>.</p>`)}
        <p>The method: mark the major chords and look at the middle of three neighbours. If the song starts and ends on a minor chord, choose the minor on the inner ring.</p>
        ${warn('<p>Trying to memorise the whole circle. First understand the logic: fifths to the right, fourths to the left. As you use it, the four or five keys you play most will settle by themselves.</p>')}`),
      step('When a chord comes from outside the family', `
        <p>Real songs do not always behave. Say the chords are ${chordName('A', 'min')}, ${n('F')}, ${n('C')} and ${n('E')}. On the circle ${list('F', 'C')} and ${chordName('A', 'min')} are together, but ${n('E')} major is far away. Think step by step:</p>
        <ol>
          <li>Look at the majority: three chords are from the ${n('C')} major / ${n('A')} minor family.</li>
          <li>Whom does the outsider call? ${n('E')} major calls ${n('A')}, one step to its left.</li>
          <li>The V chord of ${n('A')} minor would normally be ${chordName('E', 'min')}; here it was turned into major. That is the case from lesson 8.</li>
          <li>Result: the key is <strong>${n('A')} minor</strong>. The ${n('E')} chord did not mislead you, it confirmed the answer.</li>
        </ol>
        ${listens(listen('Hear the progression', chordStep('A', 'min'), chordStep('F'), chordStep('C'), chordStep('E'), chordStep('A', 'min', 3)))}
        <p>It also changes how you solo: ${n('A')} natural minor or pentatonic for most of the song, and ${n('G#')} instead of ${n('G')} when the ${n('E')} chord arrives.</p>`),
      step('Changing key: modulation', `
        <p>A song can move to a new home halfway. This is called <dfn>modulation</dfn>. The circle shows which move will be smooth and which will be striking:</p>
        <ul>
          <li><strong>Moving to a neighbour</strong> is smooth. From ${n('C')} major to ${n('G')} major six notes stay shared. A chord found in both keys (for example ${chordName('E', 'min')}) serves as a bridge, and often the listener does not notice the change.</li>
          <li><strong>Jumping far</strong> is striking. When the last chorus is suddenly played a whole step higher, that is a two-step jump on the circle. There is no bridge; lifting the song is the whole point.</li>
        </ul>
        ${listens(listen(`Smooth: ${n('C')} → ${n('G')}`, chordStep('C'), chordStep('E', 'min'), chordStep('D'), chordStep('G', 'maj', 3)), listen(`Sudden: ${n('C')} → ${n('D')}`, chordStep('F'), chordStep('C'), chordStep('G'), chordStep('D', 'maj', 3)))}
        <p>If the scale you know suddenly starts to sound "wrong" somewhere in a song, this is most likely the reason. Put the new chords on the circle and find the centre again.</p>`),
      step('Check yourself', review(
        ['Which major key has three sharps?', `${n('A')} major: three steps right from ${n('C')}.`],
        [`How many sharps or flats does ${n('F')} major have, and which?`, `One flat: ${n('Bb')}. It is the 4th note of the scale.`],
        [`What are the IV and V chords of ${n('E')} major?`, `${n('A')} and ${n('B')}.`],
        ['How many notes do two neighbouring major keys share?', 'Six.'],
        [`Which key could a song with ${list('G', 'C', 'D')} and ${chordName('E', 'min')} be in?`, `${n('G')} major or ${n('E')} minor. Decide by the chord it rests on.`])),
    ],
    practice: () => [
      'Mark the chords of a song you know on the circle.',
      'If they are side by side, try the middle one as the key: does ending on that chord feel like "home"?',
      'If one chord is left outside, listen to that spot; it is most likely the interesting part of the song.',
    ],
    summary: () => ['The circle is a family map of keys: fifths to the right, fourths to the left.', 'Neighbouring keys differ by just one note.', 'IV on the left, I in the middle, V on the right; ii, vi, iii on the inner ring.', 'The middle of chords that sit side by side is often the key.'],
  },

  solo: {
    goals: ['Explain the difference between a scale note and a chord tone', 'Land on the 3rd when the chord changes', 'Build and release tension within a phrase'],
    before: () => [
      step('I am playing the scale, so why is it not music?', `
        <p>Everyone who learns the pentatonic box gets stuck at the same place: the notes are right, but the solo sounds like a scale exercise. What is missing is <strong>listening to the chord</strong> underneath.</p>
        <p>The scale gives you the words. The chord tones tell you where to put the full stop.</p>`),
      step('A solo is a conversation', `
        <p>Before we get to chords, let us settle the idea of a phrase. When you listen to someone you hear sentences, not single words. A sentence has a beginning, an end and a breath in between. So does a solo. Non-stop sixteenth notes are as tiring as a paragraph without full stops.</p>
        <p>The easiest tool for building phrases is a <dfn>motif</dfn>, a small idea of two to four notes. Find a motif and work on it in three ways:</p>
        ${riff('Motif', '3.5/0.5 3.7/0.5 2.5 r/2')}
        ${riff('Repeat it, change the ending', '3.5/0.5 3.7/0.5 2.5 r/2 | 3.5/0.5 3.7/0.5 2.8 r/2')}
        ${riff('Keep the rhythm, lower the notes', '3.5/0.5 3.7/0.5 2.5 r/2 | 4.5/0.5 4.7/0.5 3.5 r/2')}
        <p>The second time, the listener recognises the motif and likes it; the third time they expect a change. Repetition is not boring; <strong>a solo that never repeats</strong> is boring, because there is nothing to hold on to. That is why you can hum most of the unforgettable solos.</p>`),
      step('The same note has another job in each chord', `
        <p>Imagine holding the note ${n('C')} while the chords change underneath:</p>
        ${table(['Chord', 'Its notes', `What is ${n('C')} here?`], [[chordName('A', 'min'), list('A', 'C', 'E'), '♭3: the colour of the chord'], [n('F'), list('F', 'A', 'C'), '5: solid'], [n('C'), list('C', 'E', 'G'), 'Root: home'], [n('G'), list('G', 'B', 'D'), '4: not in the chord, tense']])}
        ${listens(listen(`The note ${n('C')} over four chords`, ...[['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']].map(([root, type]) => [[...chordMidis(root, type).slice(0, 4), 72], 3])))}
        <p>The note never changed, its meaning did. What good soloists do is notice this and use it.</p>
        <p>Play the backing below and watch the fretboard: the coloured dots are the notes of the current chord, and they move along with it.</p>`),
    ],
    after: () => [
      step('Where will you land?', `
        <p>The ear pays most attention to <strong>the moment the chord changes</strong> and the first beat of the bar. If you are on a chord tone at that moment, the notes in between are free.</p>
        ${table(['Target', 'Effect'], [['Root', 'The safest, closes the phrase; monotonous if you always use it'], ['3rd', 'Tells whether the chord is major or minor; the most effective target'], ['5th', 'Solid but neutral']])}
        ${example(`<p>Over ${chordName('A', 'min')}, ${list('F', 'C', 'G')} the 3rds are <strong>${list('C', 'A', 'E', 'B')}</strong> in that order. Play only these four notes, one at the start of each bar. Even this alone sounds like a melody that "tells" the backing.</p>
          ${listens(listen('Walking on the 3rds', ...[['A', 'min', 72], ['F', 'maj', 69], ['C', 'maj', 76], ['G', 'maj', 71]].map(([root, type, m]) => [[...chordMidis(root, type).slice(0, 4), m], 3])))}
          <p>${n('B')} is not in ${n('A')} minor pentatonic, but it is in the natural minor. That is why it is drawn with a dashed line on the map.</p>`)}`),
      step('Three ways to find the target note', `
        <p>Finding the 3rd in an instant when the chord changes seems impossible at first. Three shortcuts:</p>
        <ol>
          <li><strong>Go from the root.</strong> If you know the root, the 3rd is either 3 or 4 frets up. On the next thinner string that means 2 or 1 frets back (lesson 4).</li>
          <li><strong>Go from the shape.</strong> Picture the barre shape of the chord. In the major shape with its root on string 6, the 3rd is on string 3, one fret ahead of the root. You do not need to play the shape, it is enough to <em>see</em> it there.</li>
          <li><strong>Slide to the nearest.</strong> From the 3rd of one chord you can usually reach a note of the next one within a fret or two. You do not have to jump far.</li>
        </ol>
        <p>The third is the most musical. Over ${chordName('A', 'min')} – ${n('F')} – ${n('C')} – ${n('G')}, let us find a chord tone for each chord without leaving string 2:</p>
        ${riff('Nearest chord tones', '2.5/4 | 2.6/4 | 2.5/4 | 2.3/4', [['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']])}
        <p>In order ${list('E', 'F', 'E', 'D')}: the 5 of ${chordName('A', 'min')}, the root of ${n('F')}, the 3 of ${n('C')}, the 5 of ${n('G')}. Your hand hardly moved, but you caught every chord.</p>`),
      step('Let us write a four-bar solo', `
        <p>Now let us put it all together. The backing is ${chordName('A', 'min')} – ${n('F')} – ${n('C')} – ${n('G')}. The first note of each bar is the 3rd of that chord, then a phrase from the scale, and the last beat is empty:</p>
        ${riff('Full solo', '1.8 1.5/0.5 2.8/0.5 2.5 r | 1.5 2.8/0.5 1.5/0.5 1.8 r | 2.5 2.8/0.5 1.5/0.5 2.8 r | 1.7 1.5/0.5 2.8/0.5 1.7 r', [['A', 'min'], ['F', 'maj'], ['C', 'maj'], ['G', 'maj']])}
        ${table(['Bar', 'Chord', 'First note', 'The rest'], [
          ['1', chordName('A', 'min'), `${n('C')} (♭3)`, `${list('A', 'G', 'E')}: going down`],
          ['2', n('F'), `${n('A')} (3)`, `${list('G', 'A', 'C')}: climbing back`],
          ['3', n('C'), `${n('E')} (3)`, `${list('G', 'A', 'G')}: a short curl`],
          ['4', n('G'), `${n('B')} (3)`, `${list('A', 'G', 'B')}: returns to its first note`]])}
        <p>Learn it slowly, then <strong>keep only the first notes fixed</strong> and change the rest yourself. Change one note in the first round, two in the second. Ten minutes later what you play is your own solo. "Improvising" is mostly not creating from nothing, but wandering like this around a solid skeleton.</p>`),
      step('Tension and release', `
        <p>A note outside the chord is not wrong, it is <strong>an unfinished sentence</strong>. It resolves when you move to a chord tone a half or whole step away. Keep it short and it is a passing note, hold it and it is tension.</p>
        <p>If you think you hit a wrong note, do not panic: one fret up or down is usually in the scale. Slide there and it sounds as if you meant it.</p>`),
      step('Ways to approach a target', `
        <p>If you come from the side instead of hitting the target directly, the arrival is sweeter. Let our target be the ${n('C')} of ${chordName('A', 'min')} (string 1, fret 8):</p>
        ${riff('Directly', 'r/2 r/1 r/1 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        ${riff('Approach through the scale', 'r/2 1.5 1.7 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        ${riff('Half steps from below', 'r/2 1.6/0.5 1.7/1.5 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        ${riff('Surround it from above and below', 'r/2 1.10 1.7 | 1.8/4', [['A', 'min'], ['A', 'min']])}
        <p>In the third example fret 6 is not in the scale. It still does not sound wrong, because it is short, moving and heading for the target. The rule in short: <strong>on a weak beat and on the way almost any note works; on a strong beat and when you stop, aim for a chord tone.</strong></p>`),
      step('12-bar blues', `
        <p>The basic skeleton of blues and early rock is 12 bars with three chords. In numbers: four bars of I, two bars of IV, two bars of I, then V, IV, I, V.</p>
        <p>The secret of the blues is a contradiction: the chords have a major 3rd while the solo plays ♭3. That friction is the style itself. Push the ♭3 slightly up with a bend, to somewhere between the two, and you get that familiar sound.</p>
        ${warn('<p>Leaving no space. A phrase needs to breathe. Play two bars, stay silent for two; listen to the chord while you are silent.</p>')}
        ${think(`there is a ${n('G')} chord underneath and you want to end the phrase on the 3rd. Which note?`, `${n('B')}. The ${n('G')} chord is ${list('G', 'B', 'D')}, the middle one is the 3rd.`)}`),
      step('Following the chords in the blues', `
        <p>${n('A')} blues has three chords and all of them are dominant 7. You can play the whole round with a single ${n('A')} minor pentatonic box. But if you know the <strong>3 and ♭7</strong> of each chord, the solo suddenly starts to "tell" the chords:</p>
        ${table(['Chord', 'Notes', '3rd', '♭7'], [['A', 9], ['D', 2], ['E', 4]].map(([root, pc]) => { const c = chordOf(pc, 'dom7'); return [chordName(root, 'dom7'), names(c), n(c[1].name), n(c[3].name)]; }))}
        <p>Look at the last two columns crosswise. From ${chordName('A', 'dom7')} to ${chordName('D', 'dom7')}, ${n('G')} (♭7) drops a half step to ${n('F#')} (3), and ${n('C#')} (3) drops a half step to ${n('C')} (♭7). Two notes, one fret each. Playing just these is enough to make the chord change heard:</p>
        ${riff('Accompaniment with two notes', '4.5+3.6/2 4.5+3.6/2 | 4.4+3.5/2 4.4+3.5/2 | 4.5+3.6/4', [['A', 'dom7'], ['D', 'dom7'], ['A', 'dom7']])}
        <p>You can use this small two-note shape in rhythm guitar too. When the bassist plays the root, the whole chord is heard.</p>`),
      step('Practice order and recording yourself', `
        <p>You cannot think about everything in this lesson at once while playing. Give each round <strong>a single rule</strong>: one round only 3rds, one round play two bars and rest two, one round only three notes. Limits seem to make it harder, but they make ideas come more easily.</p>
        <p>Then record. Record a one-minute improvisation, listen the next day and ask three questions:</p>
        <ol>
          <li>Can I hear where the phrases end?</li>
          <li>When the chord changes, does the solo change too, or does it just run over it?</li>
          <li>Is there a spot I could hum?</li>
        </ol>
        <p>What you hear while playing and what you hear while listening will be very different. You improve fastest while closing that gap.</p>`),
      step('Check yourself', review(
        [`You are holding ${n('C')} over an ${n('F')} chord. What is its job?`, 'The 5th: solid but neutral.'],
        ['When can you freely use a note outside the chord?', 'On a weak beat, when it is short and moving to a chord tone.'],
        [`What is the target 3rd of ${chordName('D', 'min')}?`, `${n('F')}.`],
        ['Why does a solo sound like a "scale exercise"?', 'It has no phrases, no space and no repetition; the notes were not chosen for the chord underneath.'],
        [`Why does ${n('C#')} bother you in ${n('A')} blues when ${chordName('D', 'dom7')} arrives?`, `The ♭7 of the chord is ${n('C')}. ${n('C#')} rubs against it a half step away. Play ${n('C')} or ${n('F#')}.`])),
    ],
    practice: () => [
      'Start the backing at 70 BPM. Round 1: play only the root of each chord.',
      'Round 2: play only the 3rd.',
      'Round 3: keep the 3rds as targets and bridge them with two or three scale notes.',
      'Round 4: stay silent for a bar after every phrase.',
    ],
    summary: () => ['The scale gives the words, the chord tones give the accents.', 'When the chord changes, land on a chord tone; the 3rd is the most effective.', 'A note outside the chord is tension and resolves to its neighbour.', 'Space is part of the solo too.'],
  },

  mod: {
    goals: ['Explain what a mode is using the idea of "home"', 'Find each mode from a scale you know with one change', 'Make the colour of a mode heard'],
    before: () => [
      step('Changing the home', `
        <p>In lesson 6 you saw that the same seven notes are major when home is ${n('C')} and minor when home is ${n('A')}. What if home is ${n('D')}? Or ${n('E')}? Each of the seven notes can be home, and each gives its own colour. These are called <dfn>modes</dfn>. Major and natural minor are already two of the seven modes.</p>
        <p>What matters is which note is held underneath. In the two examples below the upper notes come from the same team, only the bass differs:</p>
        ${listens(listen(`Over ${n('C')} (major)`, [[48, 60], 1], [[62], 1], [[64], 1], [[65], 1], [[48, 67], 1], [[69], 1], [[71], 1], [[48, 72], 2]),
          listen(`Over ${n('D')} (Dorian)`, [[50, 62], 1], [[64], 1], [[65], 1], [[67], 1], [[50, 69], 1], [[71], 1], [[72], 1], [[50, 74], 2]))}`),
      step('Finding all seven modes at once', `
        <p>Take the seven notes of ${n('C')} major and start from the next one each time. As the start changes, the <strong>order</strong> of whole and half steps shifts, and that is what changes the character:</p>
        ${table(['Home', 'Mode', 'Notes', 'Steps'], [['C', 'ionian', 'W W H W W W H'], ['D', 'dorian', 'W H W W W H W'], ['E', 'phrygian', 'H W W W H W W'], ['F', 'lydian', 'W W W H W W H'], ['G', 'mixolydian', 'W W H W W H W'], ['A', 'aeolian', 'W H W W H W W'], ['B', 'locrian', 'H W W H W W W']]
          .map(([root, mode, steps]) => [n(root), MODES[mode].name, names(spellFrom(root, MODES[mode].formula)), steps]))}
        <p>Two in the list are familiar: the first row is the major scale, the sixth the natural minor. So you already know two modes. Do not let the Greek names scare you; they are labels left over from history, and their meaning adds nothing to your playing.</p>
        <p>Split the modes in two by their thirds: those with a major 3rd (Ionian, Lydian, Mixolydian) are the <strong>major family</strong>, those with a minor 3rd (Dorian, Phrygian, Aeolian, Locrian) the <strong>minor family</strong>. Let that be your first question when you hear a mode; the rest is a one-note detail.</p>`),
      step('The easy way: change one note', `
        <p>"${n('D')} Dorian is ${n('C')} major started from its second note" is a correct definition, but not very useful while playing. It is handier to compare with a scale you know:</p>
        ${table(['Mode', 'Start from', 'Change', 'Feeling'], [['Lydian', 'Major', '4 → ♯4', MODES.lydian.feel], ['Mixolydian', 'Major', '7 → ♭7', MODES.mixolydian.feel], ['Dorian', 'Natural minor', '♭6 → 6', MODES.dorian.feel], ['Phrygian', 'Natural minor', '2 → ♭2', MODES.phrygian.feel]])}
        <p>That one changed note is the <dfn>colour note</dfn> of the mode. Go down the strips below: on each row one more note drops by a half step and the music gets a little darker.</p>`),
      step('Hearing them side by side on the same root', `
        <p>The best way to hear the difference is to keep the root fixed. ${n('E')} rings underneath in all of these. The single note that changes is written next to each:</p>
        ${riff('Natural minor (for comparison)', '6.0+4.2/0.5 4.4/0.5 3.0/0.5 3.2/0.5 6.0+3.4/0.5 3.5/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Dorian: ${n('C#')} instead of ${n('C')}`, '6.0+4.2/0.5 4.4/0.5 3.0/0.5 3.2/0.5 6.0+3.4/0.5 3.6/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Phrygian: ${n('F')} instead of ${n('F#')}`, '6.0+4.2/0.5 4.3/0.5 3.0/0.5 3.2/0.5 6.0+3.4/0.5 3.5/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        <p>Now the major family:</p>
        ${riff('Major (for comparison)', '6.0+4.2/0.5 4.4/0.5 3.1/0.5 3.2/0.5 6.0+3.4/0.5 3.6/0.5 3.8/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Mixolydian: ${n('D')} instead of ${n('D#')}`, '6.0+4.2/0.5 4.4/0.5 3.1/0.5 3.2/0.5 6.0+3.4/0.5 3.6/0.5 3.7/0.5 3.9/0.5 | 6.0+3.9/4')}
        ${riff(`Lydian: ${n('A#')} instead of ${n('A')}`, '6.0+4.2/0.5 4.4/0.5 3.1/0.5 3.3/0.5 6.0+3.4/0.5 3.6/0.5 3.8/0.5 3.9/0.5 | 6.0+3.9/4')}
        <p>Compared with its reference, each one changed a single fret. Find which fret it is in the tab, then play only that note on the guitar and compare.</p>`),
    ],
    after: () => [
      step('Chords are what make a mode heard', `
        <p>When a scale is played alone, the ear easily slips back to the familiar major or minor. To pin down the mode, go back and forth between two chords that contain the colour note:</p>
        ${table(['Mode', 'Chords', 'Listen'], [['Dorian', 'i – IV', [['E', 'min'], ['A', 'maj']]], ['Phrygian', 'i – ♭II', [['E', 'min'], ['F', 'maj']]], ['Mixolydian', 'I – ♭VII', [['E', 'maj'], ['D', 'maj']]], ['Lydian', 'I – II', [['E', 'maj'], ['F#', 'maj']]]]
          .map(([name, roman, pair]) => [name, roman, listen(pair.map(p => chordName(...p)).join(' – '), ...[...pair, ...pair].map(p => chordStep(...p)), chordStep(...pair[0], 3))]))}
        ${example(`<p>In ${n('E')} Dorian the 6th is ${n('C#')} (in natural minor it would be ${n('C')}). The 3rd of the ${n('A')} major chord is also ${n('C#')}. The IV chord coming out major is a direct result of the colour note.</p>`)}`),
      step('Four modes, four small riffs', `
        <p>Playing the scale up and down does not introduce a mode, a riff does. Notice where the colour note appears in each. Home is ${n('E')} in all of them:</p>
        ${riff('Dorian, colour note 6', '6.0 5.2/0.5 5.4/0.5 5.2 4.0/0.5 5.4/0.5 | 6.0 5.2/0.5 5.4/0.5 5.2/2')}
        <p>Fret 4 on string 5 is ${n('C#')}. It gives an unexpected brightness on minor ground.</p>
        ${riff('Phrygian, colour note ♭2', '6.0/0.5 6.0/0.5 6.1 6.0/0.5 6.0/0.5 6.3/0.5 6.1/0.5 | 6.0/0.5 6.0/0.5 6.1 6.0/2')}
        <p>Fret 1 on string 6 (${n('F')}) leans on the root from a half step above. This is the shortest way to a heavy riff.</p>
        ${riff('Mixolydian, colour note ♭7', '6.0 6.4/0.5 5.2/0.5 5.4 5.5 | 6.0 5.5/0.5 5.4/0.5 5.2/2')}
        <p>Fret 4 on string 6 gives the major 3rd, fret 5 on string 5 the ♭7 (${n('D')}). Major, but with a swagger.</p>
        ${riff('Lydian, colour note ♯4', '4.2 3.1 3.3/2 | 3.4 3.3/0.5 3.1/0.5 4.2/2')}
        <p>Fret 3 on string 3 (${n('A#')}) hangs in the air instead of resolving, like a room with a raised ceiling.</p>`),
      step('Where will you meet them?', `
        <ul>
          <li><strong>Mixolydian:</strong> rock riffs with blues roots. It is the natural scale of the dominant 7 chord.</li>
          <li><strong>Dorian:</strong> funk, blues rock, long minor jams. You get it by adding 2 and 6 to the minor pentatonic.</li>
          <li><strong>Phrygian:</strong> metal riffs and a flamenco mood. The ♭2 pressing on the root from a half step above sounds heavy.</li>
          <li><strong>Lydian:</strong> film music and melodic guitar; an open, floating feeling.</li>
          <li><strong>Locrian:</strong> its 5th is lowered too, so even home is tense; rarely used on its own.</li>
        </ul>
        ${warn('<p>Trying to memorise seven separate shapes for seven modes. Pick one mode, change only the colour note in the minor or major box you know, and play with it for a week.</p>')}
        ${think('you are playing natural minor and want it to sound a little more hopeful. Which note do you change?', 'Play 6 instead of ♭6, one fret up. The scale becomes Dorian.')}`),
      step('From the pentatonic to a mode', `
        <p>You do not need new boxes for modes. The minor pentatonic (1 ♭3 4 5 ♭7) is the shared skeleton of three minor modes. Only the 2 and the 6 are missing, and those two decide the mode:</p>
        ${table(['Add to the pentatonic', 'Result'], [['2 and ♭6', 'Natural minor (Aeolian)'], ['2 and 6', 'Dorian'], ['♭2 and ♭6', 'Phrygian']])}
        ${figure(fretboard(new Map([...noteMap(scaleOf(9, 'minorPent')), [11, { cls: 'd7', text: n('B') }], [6, { cls: 'd7', text: n('F#') }]]), { span: [5, 8] }), `The ${n('A')} minor pentatonic box. Add the two pink notes (${n('B')} = 2, ${n('F#')} = 6) and it becomes ${n('A')} Dorian.`)}
        <p>When practising, play a pentatonic phrase you know and put the colour note in <strong>only once</strong>. Used sparingly, its effect grows. The same holds in the major family: the major pentatonic (1 2 3 5 6) is the shared skeleton, and by choosing the 4 and the 7 you make it major, Lydian or Mixolydian.</p>`),
      step('Finding the mode of a riff', `
        <p>You have a riff and wonder which scale to solo with. Ask these questions in order:</p>
        <ol>
          <li><strong>Where is home?</strong> Where does the riff rest? Usually the lowest and most frequent note.</li>
          <li><strong>The 3rd?</strong> Is there a note 3 frets above the root, or 4? Choose the family.</li>
          <li><strong>Any unusual note?</strong> In minor look for ♭2 or a major 6, in major for ♭7 or ♯4.</li>
          <li><strong>If there is none</strong>, the riff is most likely pentatonic. Then the choice is yours: all three minor modes work over it, try the one whose colour you like.</li>
        </ol>
        ${riff('Let us work one out together', '6.0/0.5 6.0/0.5 6.3 6.0/0.5 6.0/0.5 6.1 | 6.0/0.5 6.0/0.5 6.3 5.2/0.5 5.1/0.5 6.0')}
        <p>Home is ${n('E')}. There is a ${n('G')}, 3 frets up: the minor family. There is an ${n('F')}: ♭2, so Phrygian. ${n('A#')}/${n('Bb')} (string 5, fret 1) is the ♭5, a short passing note on the way down from ${n('B')} to the root. For the solo use ${n('E')} Phrygian, or ${n('E')} minor pentatonic if you want to stay safe.</p>
        <p>There is one more relative you often hear in metal: <dfn>Phrygian dominant</dfn> (1 ♭2 3 4 5 ♭6 ♭7). You get it by making the 3rd of Phrygian major, and it is the harmonic minor started from its 5th note. That sharp colour reminiscent of Eastern melodies mostly comes from it.</p>`),
      step('Check yourself', review(
        ['What is the only difference between Dorian and natural minor?', 'The 6th: major in Dorian, minor in natural minor.'],
        [`Which major scale has the same notes as ${n('G')} Mixolydian?`, `${n('C')} major. ${n('G')} is its 5th note.`],
        ['A riff keeps hammering the root together with the note a half step above. Which mode comes to mind first?', 'Phrygian.'],
        ['You play the scale correctly but the mode is not heard. Why?', 'Nothing underneath holds the home and the colour note. Let the root ring, or go back and forth between two chords that contain the colour note.'],
        ['Which mode has a diminished chord as its main chord?', 'Locrian. Its 5th is lowered, so even home is tense.'])),
    ],
    practice: () => [
      `Keep open string 6 (${n('E')}) ringing; that is home.`,
      `Play ${n('E')} natural minor on string 1: 0 2 3 5 7 8 10 12.`,
      'Now play fret 1 instead of fret 2: Phrygian. Hear it get darker.',
      'Go back to natural minor and play fret 9 instead of fret 8: Dorian. Hear it open up.',
    ],
    summary: () => ['A mode: the same seven notes, another home.', 'Think of it as changing one note in a scale you know.', 'That one note gives the colour; it is heard when a chord supports it.', 'Take your time: get the pentatonic and chord tones solid first.'],
  },
  caged: {
    goals: ['Find one chord in five places on the neck', 'Change chords with small three-string shapes without moving your hand', 'See which chord sits inside a pentatonic box'],
    before: () => [
      step('Why is half of your neck unused?', `
        <p>Most guitarists know ${chordName('C', 'maj')} in two places: the open chord and the barre at fret 3. But the notes ${list('C', 'E', 'G')} are in every area of the neck. So the same chord can be played in every area; you only need the shape that lives there.</p>
        <p>The good news: you will not memorise new shapes. The five open chords from your first weeks are enough: <strong>C, A, G, E, D</strong>. The order reads like a word, <dfn>CAGED</dfn>. In this lesson the letters say two different things: the <em>name</em> of the chord and the <em>shape</em> of your hand. "${chordName('C', 'maj')} in the E shape" means a ${chordName('C', 'maj')} played with a hand that looks like an open E chord.</p>
        ${warn('<p>Taking the letter of the shape for the name of the chord. The shape only says what your hand looks like. The name always comes from <strong>which note the root lands on</strong>.</p>')}`),
      step('How does an open chord move?', `
        <p>You already did this with barre chords: you moved the open E shape and your index finger replaced the nut. The same is true for all five shapes. Put a finger where the open strings were and the shape can move to any fret.</p>
        ${figure(`<div class="boxes">${cagedShapes(0, 'maj').map(s => chordBox({ name: t`${s.key} biçimi`, frets: s.frets }, noteMap(chordOf(0, 'maj'), 'degree'))).join('')}</div>`, `All five are ${chordName('C', 'maj')}. The number on the left is the fret the shape starts at. Press a diagram to hear it.`)}
        <p>Each contains only 1, 3 and 5. The colour of the chord changes as it gets higher, its name does not.</p>`),
      step('The roots that join the shapes', `
        <p>Memorised one by one, the five shapes stay five strangers. What joins them is the roots. Every shape has its roots on certain strings:</p>
        ${table(['Shape', 'Strings with the root', 'Root shared with the next shape'], [['C', '5 and 2', 'string 5'], ['A', '5 and 3', 'string 3'], ['G', '6, 3 and 1', 'strings 6 and 1'], ['E', '6, 4 and 1', 'string 4'], ['D', '4 and 2', 'string 2']])}
        <p>Read the last column: a root of one shape is also a root of the next. Keep the string 5 root of the C shape and open your hand towards the higher frets: that is the A shape. The string 3 root of the A shape also belongs to the G shape. So the order never breaks: <strong>C → A → G → E → D → C again</strong>, one octave higher.</p>
        ${example(`<p>For ${chordName('C', 'maj')}: the C shape is open, the A shape starts at fret 3, the G shape at fret 5, the E shape at fret 8 and the D shape at fret 10. At fret 12 the C shape comes back.</p>`)}
        ${think(`Which shape does the order start with for ${chordName('G', 'maj')}?`, 'The G shape, because that is the open one. Then come E (fret 3), D (fret 5), C (fret 7) and A (fret 10). Same order, different start.')}
        <p>Pick a root below and press the shapes one after another. The faded dots are the other places of the chord; watch how each shape locks into its neighbour.</p>`),
    ],
    after: () => [
      step('You will not use them all equally', `
        <p>Let's be honest: the E and A shapes are the comfortable barre chords and you will play those most. The full G and D shapes are hard to hold, and the C shape needs a wide stretch. The real value of CAGED is not holding down six strings but <strong>seeing where the chord's notes are</strong>.</p>
        <p>So you mostly play parts of the shapes: three or four strings are enough. Single notes are enough too; this is how the notes of the A and E shapes sound one by one:</p>
        ${riff('A walk through the A shape', '5.3 4.5 3.5 2.5 | 1.3 2.5 3.5 4.5')}
        ${riff('A walk through the E shape', '6.8 5.10 4.10 3.9 | 2.8 1.8 2.8 3.9')}
        <p>Both contain the same three notes. Landing on a chord tone in a solo means seeing the shape under your hand and stopping on one of these notes.</p>`),
      step('Minor: only the 3rd moves', `
        <p>The minor version of each shape is its 3rd moved one fret lower. There is no new system to learn; you only need to know which finger holds the 3rd.</p>
        ${figure(`<div class="boxes">${cagedShapes(9, 'min').map(s => chordBox({ name: t`${s.key} biçimi`, frets: s.frets }, noteMap(chordOf(9, 'min'), 'degree'))).join('')}</div>`, `Five places for ${chordName('A', 'min')}. Find the ♭3: it is the only difference from major.`)}
        <p>The minor G and C shapes are rarely held in full, but knowing where their notes are is very useful in a solo.</p>`),
      step('Triad: three strings, three notes', `
        <p>A whole chord is three notes. Play one of each on three neighbouring strings and you have a <dfn>triad</dfn>: nothing doubled, nothing extra. With two guitars in a band, two six-string chords smother each other; if one plays low and the other plays triads on the three thin strings, both are heard.</p>
        <p>Three notes can be stacked in three orders. With the root lowest it is called <strong>root position</strong>, with the 3rd lowest <strong>1st inversion</strong>, with the 5th lowest <strong>2nd inversion</strong>:</p>
        ${figure(`<div class="boxes">${triadShapes(0, 'maj', 0).map(s => chordBox({ name: ['Kök durumu', '1. çevrim', '2. çevrim'][s.inversion], frets: s.frets }, noteMap(chordOf(0, 'maj'), 'degree'))).join('')}</div>`, `The three positions of the ${chordName('C', 'maj')} triad on the first three strings.`)}
        <p>These are the thin-string ends of the CAGED shapes. Not something new, just a small piece of a shape you know.</p>`),
      step('Changing chords without moving your hand', `
        <p>This is where triads shine. Play ${chordName('C', 'maj')} – ${chordName('G', 'maj')} – ${chordName('A', 'min')} – ${chordName('F', 'maj')} with barre chords and your hand runs up and down the neck. On the first three strings all four chords sit within a few frets:</p>
        ${riff('Four chords in one spot', '3.5+2.5+1.3/2 3.5+2.5+1.3/2 | 3.4+2.3+1.3/2 3.4+2.3+1.3/2 | 3.5+2.5+1.5/2 3.5+2.5+1.5/2 | 3.5+2.6+1.5/2 3.5+2.6+1.5/2')}
        <p>At every change most notes stay or move a fret or two. This is called <dfn>voice leading</dfn>: the chords sound like three melodies walking together, not like blocks placed in a row. From ${chordName('A', 'min')} to ${chordName('F', 'maj')} a single finger moves a single fret.</p>
        <p>The rule is simple: <strong>choose the position of the next chord that is closest to what is under your hand now.</strong></p>
        ${think(`Which notes stay in place between ${chordName('C', 'maj')} and ${chordName('A', 'min')}?`, `${n('C')} and ${n('E')}. ${n('G')} rises two frets to become ${n('A')}. In the tab only string 1 changes, from 3 to 5.`)}`),
      step('The pentatonic box and the chord share a place', `
        <p>The five pentatonic boxes from lesson 6 and the five CAGED shapes are two views of one map. Every box has a shape inside it. Look at box 1 of ${chordName('A', 'min')} pentatonic (frets 5–8):</p>
        ${figure(fretboard(noteMap(scaleOf(9, 'minorPent'), 'degree'), { span: [5, 8] }), `${n('A')} minor pentatonic, box 1. The dots marked 1, ♭3 and 5 are the ${chordName('A', 'min')} chord in the E shape.`)}
        <p>Join the three coloured degrees and the ${chordName('A', 'min')} barre chord in the E shape appears. The other two notes (4 and ♭7) are passing notes between them. Once you see the chord inside the box, a solo stops being a walk around five random notes.</p>
        ${riff('Start on a chord tone, end on a chord tone', '3.7/0.5 3.5/0.5 4.7 3.5/0.5 3.7/0.5 2.5 | 1.5 2.8 2.5 3.5')}
        <p>The same box works for ${chordName('C', 'maj')}, because ${n('C')} major pentatonic is the same five notes. Then the shape inside it is the G shape.</p>`),
      step('How to practise this', `
        <p>Do not try to memorise five shapes, two types and twelve roots at once. Go in this order and give each step a few days:</p>
        <ol>
          <li><strong>One chord, two shapes.</strong> Play ${chordName('C', 'maj')} in the A and E shapes and say the roots.</li>
          <li><strong>Put the G shape between them.</strong> Do not hold it all, play only strings 3, 2 and 4. See how the two shapes meet.</li>
          <li><strong>Add the D and C shapes.</strong> Now the 12-fret tour is complete.</li>
          <li><strong>Change the root.</strong> Do the same tour for ${n('G')} and ${n('A')}.</li>
          <li><strong>Move on to triads.</strong> Play the chords of a song you know on the first three strings only, moving your hand as little as possible.</li>
        </ol>
        <p>If you cannot find the root within a second, the problem is not the shape but knowing the notes. Work on strings 6 and 5 in the <a href="#sap">Neck game</a>, then come back.</p>`),
      step('Check yourself', review(
        ['Which shape comes after E in the CAGED order?', 'The D shape. They share the root on string 4.'],
        [`At which fret do you play ${chordName('D', 'maj')} with the A shape?`, `Fret 5: string 5, fret 5 is ${n('D')}.`],
        ['How do you turn a major shape into minor?', 'Lower the 3rd by one fret. The root and the 5th stay.'],
        [`${list('E', 'G', 'C')} from low to high: which chord, which position?`, `${chordName('C', 'maj')}, 1st inversion. The 3rd is lowest.`],
        [`Which chord shape sits in box 1 of ${n('A')} minor pentatonic?`, `${chordName('A', 'min')} in the E shape.`])),
    ],
    practice: () => [
      `Play ${chordName('C', 'maj')} in five places along the neck. In each place find the root first and say its name.`,
      'Set the metronome slow and play the four-chord triad progression. Keep your hand in one spot.',
      `Play a phrase in the ${n('A')} minor pentatonic box and end only on a note that is 1, ♭3 or 5.`,
    ],
    summary: () => ['The five open chord shapes cover the whole neck in the order C, A, G, E, D.', 'The shapes are joined by shared roots; the root names the chord.', 'A triad is the bare chord on three strings; it has three positions.', 'Choose the closest position and your hand stays put while the chords move like melodies.'],
  },
  arpej: {
    goals: ['Say what an arpeggio is and how it differs from a scale', 'Find the arpeggio inside a chord shape you know', 'Change the arpeggio when the chord changes'],
    before: () => [
      step('Playing a chord one note at a time', `
        <p>If you play the notes of a chord <strong>one by one</strong> instead of together, you get an <dfn>arpeggio</dfn>. No new notes, no new formula: if ${chordName('A', 'min')} is ${list('A', 'C', 'E')}, then the ${chordName('A', 'min')} arpeggio is also ${list('A', 'C', 'E')}.</p>
        ${listens(listen('Chord', chordStep('A', 'min', 3)), listen('Arpeggio', [[45], 0.6], [[48], 0.6], [[52], 0.6], [[57], 0.6], [[60], 0.6], [[64], 1.5]))}
        <p>Your ear hears the same chord in both. That is the power of an arpeggio: with one guitar and single notes, the chord underneath is still clear.</p>`),
      step('Scale or arpeggio?', `
        <p>The scale is the road, the arpeggio is the stops. You can play every note of the scale on the way, but they do not all settle equally well. The arpeggio picks only the notes that <strong>belong to the chord of the moment</strong>.</p>
        ${table(['', 'Notes', 'What does it say?'], [[`${n('A')} minor pentatonic`, list('A', 'C', 'D', 'E', 'G'), 'Which key we are in'], [`${chordName('A', 'min')} arpeggio`, list('A', 'C', 'E'), 'Which chord is playing right now']])}
        ${warn('<p>Playing a whole solo in arpeggios. If you only visit the stops, the music sounds like a finger exercise. Walk the road with the scale and land on a stop when the chord changes.</p>')}`),
      step('The arpeggio is inside the chord shape', `
        <p>You do not need a new map. Press the barre chord, keep your hand in that area and look for the notes of the chord string by string. For ${chordName('A', 'min')} at fret 5:</p>
        ${riff(`${chordName('A', 'min')} arpeggio, fret 5`, '6.5/0.5 6.8/0.5 5.7/0.5 4.7/0.5 3.5/0.5 2.5/0.5 1.5/0.5 1.8/0.5')}
        <p>Notice that most strings hold a single note. In a scale you play two or three notes per string; in an arpeggio almost every note changes string. That is what makes it hard: both hands must change string at the same moment.</p>
        <p>Choose a root and a type below. The bright dots are the ones you can play in one hand position.</p>`),
    ],
    after: () => [
      step('Change with the chord', `
        <p>An arpeggio is most useful when the chord changes. Over ${chordName('A', 'min')} – ${chordName('F', 'maj')} – ${chordName('C', 'maj')} – ${chordName('G', 'maj')} you can play four arpeggios without moving your hand:</p>
        ${riff('Four chords, four arpeggios', '4.7 3.5 2.5 1.5 | 4.7 3.5 2.6 1.5 | 4.5 3.5 2.5 1.3 | 4.5 3.4 2.3 1.3', [['A', 'min'], ['F'], ['C'], ['G']])}
        <p>Compare the first two bars: only the note on string 2 went up one fret, from ${n('E')} to ${n('F')}. That was the whole difference between the two chords, and you showed it with one note.</p>
        ${think('Which note makes a chord change clearest?', 'The one that is in the new chord but not in the old one. Most of the time it is the 3rd of the new chord.')}`),
      step('Seventh arpeggios', `
        <p>Add the 7th to the three notes and the arpeggio gets softer and flows like a phrase. The ${chordName('A', 'm7')} arpeggio is ${list('A', 'C', 'E', 'G')}. It is the pentatonic without ${n('D')}, so your hand already knows it:</p>
        ${riff(`${chordName('A', 'm7')} arpeggio`, '6.5/0.5 6.8/0.5 5.7/0.5 4.5/0.5 4.7/0.5 3.5/0.5 2.5/0.5 2.8/0.5')}
        ${table(['Chord', 'Notes of the arpeggio', 'Where do you hear it?'], [[chordName('A', 'm7'), list('A', 'C', 'E', 'G'), 'Funk, soul, blues'], [chordName('A', 'dom7'), list('A', 'C#', 'E', 'G'), 'Blues and rock and roll'], [chordName('A', 'maj7'), list('A', 'C#', 'E', 'G#'), 'Gentle songs, jazz']])}`),
      step('Picking hand: broken chords and sweeping', `
        <p>The same notes are played with two different techniques. In a <strong>broken chord</strong> you hold the shape and the notes ring over each other. Most ballad intros work like this:</p>
        ${riff('Broken chord, let the notes ring', '5.3/0.5 4.2/0.5 3.0/0.5 2.1/0.5 3.0/0.5 4.2/0.5')}
        <p>In a <strong>sweep</strong> the pick crosses the strings in one motion, and the fretting hand relaxes each finger right after its note. The notes must not overlap:</p>
        ${riff('Three-string sweep shape', '3.5/0.5 2.5/0.5 1.5/0.5 1.8/0.5 1.5/0.5 2.5/0.5')}
        <p>A sweep has to be clean when it is slow too. Before you speed up, make sure you hear every note on its own.</p>`),
      step('Check yourself', review(
        ['What is the difference between an arpeggio and a chord?', 'The notes are the same. In a chord they sound together, in an arpeggio one after another.'],
        [`Which notes make up the ${chordName('D', 'min')} arpeggio?`, `${list('D', 'F', 'A')}.`],
        [`Which note shows the change from ${chordName('C', 'maj')} to ${chordName('A', 'min')}?`, `${n('A')}. ${n('C')} and ${n('E')} are in both chords.`],
        ['What does the fretting hand do in a broken chord and in a sweep?', 'In a broken chord the fingers stay down and the notes ring. In a sweep each finger relaxes after its note.'])),
    ],
    practice: () => [
      `Play the ${chordName('A', 'min')} arpeggio at fret 5 up and down with the metronome. One note per beat.`,
      'Pick two chords you know. Find both arpeggios in the same area and switch every four beats.',
      'Play a pentatonic phrase and land on the 3rd of the new chord at the moment it changes.',
    ],
    summary: () => ['An arpeggio is the notes of a chord played in turn.', 'The scale shows the road, the arpeggio shows the stops.', 'Every arpeggio sits inside a chord shape you know.', 'When the chord changes, finding the one note that changed is enough.'],
  },
  uzanti: {
    goals: ['Say what adding a 7 or a 9 to a chord means', 'Tell add9, 9 and maj9 apart', 'Swap the plain chords of a key for their richer versions'],
    before: () => [
      step('1, 3, 5... and then?', `
        <p>In lesson 7 you built a chord by skipping through the scale: 1, 3, 5. Keep skipping and the next note is 7, then 9. These are called the <dfn>extensions</dfn> of the chord.</p>
        ${table(['How many notes?', `On ${n('C')}`, 'Written'], [['3', list('C', 'E', 'G'), chordName('C', 'maj')], ['4', list('C', 'E', 'G', 'B'), chordName('C', 'maj7')], ['5', list('C', 'E', 'G', 'B', 'D'), chordName('C', 'maj9')]])}
        <p>The scale has seven notes, so where does 9 come from? The 8th is the root one octave up, and the 9th is the 2nd one octave up. So <strong>9 and 2 are the same note</strong>. It is called 9 because it sits on the upper floor of the chord.</p>
        ${listens(listen(chordName('C', 'maj'), chordStep('C', 'maj', 3)), listen(chordName('C', 'maj7'), chordStep('C', 'maj7', 3)), listen(chordName('C', 'maj9'), chordStep('C', 'maj9', 3)))}`),
      step('The sevenths of the seven chords', `
        <p>Add one more scale note to every chord in ${n('C')} major. The added note is always from the scale, but its distance from the root changes, so the types change too:</p>
        ${table(['Degree', 'Plain', 'Seventh', 'Added note'], [['I', chordName('C', 'maj'), chordName('C', 'maj7'), n('B')], ['ii', chordName('D', 'min'), chordName('D', 'm7'), n('C')], ['iii', chordName('E', 'min'), chordName('E', 'm7'), n('D')], ['IV', chordName('F', 'maj'), chordName('F', 'maj7'), n('E')], ['V', chordName('G', 'maj'), chordName('G', 'dom7'), n('F')], ['vi', chordName('A', 'min'), chordName('A', 'm7'), n('G')], ['vii°', chordName('B', 'dim'), chordName('B', 'm7b5'), n('A')]])}
        <p>One chord is unlike the others: <strong>V</strong>. It is the only major chord that gets a ♭7. So if you see ${chordName('G', 'dom7')} in a song, home is very likely ${n('C')}.</p>`),
      step('add9, 9 and maj9 are not the same', `
        <p>All three contain the 9th. The difference is whether there is a 7th, and which one:</p>
        ${table(['Written', 'Formula', 'Notes', 'Feel'], [[chordName('C', 'add9'), '1 3 5 9', list('C', 'E', 'G', 'D'), 'Open, bright; pop and rock'], [chordName('C', 'dom9'), '1 3 5 ♭7 9', list('C', 'E', 'G', 'Bb', 'D'), 'Funk and blues'], [chordName('C', 'maj9'), '1 3 5 7 9', list('C', 'E', 'G', 'B', 'D'), 'Soft, wide']])}
        <p>Remember it like this: if it only says <strong>9</strong>, there is a ♭7 underneath. <strong>add</strong> means "add just this", so there is no 7th.</p>
        ${listens(listen(chordName('C', 'add9'), chordStep('C', 'add9', 3)), listen(chordName('C', 'dom9'), chordStep('C', 'dom9', 3)), listen(chordName('C', 'maj9'), chordStep('C', 'maj9', 3)))}
        <p>Choose a key below and hear the same seven chords with three, four and five notes.</p>`),
    ],
    after: () => [
      step('The colour changes, the job does not', `
        <p>In lesson 8 you saw the three jobs of chords: home, journey, tension. An extension does not change the job. If you play ${chordName('D', 'm9')} instead of ${chordName('D', 'min')} you are still on the journey, only the view is nicer.</p>
        ${listens(listen('Plain', chordStep('D', 'min'), chordStep('G'), chordStep('C', 'maj', 3)), listen('Sevenths', chordStep('D', 'm7'), chordStep('G', 'dom7'), chordStep('C', 'maj7', 3)), listen('Ninths', chordStep('D', 'm9'), chordStep('G', 'dom9'), chordStep('C', 'maj9', 3)))}
        <p>So you can enrich a song you know without breaking it: the progression stays, and each chord is replaced by the seventh or ninth on the same root.</p>
        ${warn('<p>Choosing the added note without looking at the scale. A ♭7 on the I or IV chord takes you outside the family. Blues does that on purpose, but in a gentle ballad the sound suddenly turns hard.</p>')}`),
      step('You do not have to press them all', `
        <p>How do you press a five-note chord with four fingers? You leave some out. The first to go is the <strong>5</strong>, because it does not tell you the type of the chord. If there is a bass in the band the <strong>root</strong> can go too, the bass plays it.</p>
        <p>The ones that must stay are 3 and 7: the 3rd says major or minor, the 7th says where the chord wants to go.</p>
        ${riff('Only 3 and 7: ii – V – I', '4.3+3.5/2 4.3+3.5/2 | 4.3+3.4/2 4.3+3.4/2 | 4.2+3.4/4', [['D', 'm7'], ['G', 'dom7'], ['C', 'maj7']])}
        <p>Two strings, a hand that hardly moves, and all three chords are clear.</p>`),
      step('Further up: 11, 13 and sus', `
        <p>Keep skipping and you get 11 (the 4th) and 13 (the 6th); then the scale runs out and you are back at the start. On guitar these are mostly added as a single colour note.</p>
        <p>Playing the 11th together with the 3rd sounds harsh in a major chord, because they are a half step apart. The fix is to drop the 3rd: that is the ${chordName('C', 'sus4')} you know.</p>
        ${listens(listen('Hanging, then resolving', chordStep('G', 'sus4', 2), chordStep('G', 'dom7', 2), chordStep('C', 'maj', 3)))}`),
      step('Check yourself', review(
        ['Which note is the 9th really?', 'The 2nd, one octave up.'],
        [`What is the difference between ${chordName('G', 'dom9')} and ${chordName('G', 'add9')}?`, `${n('F')}: a 9 chord also has the ♭7, an add9 chord does not.`],
        [`What is the seventh chord on V in ${n('G')} major?`, `${chordName('D', 'dom7')}. V is the only degree where a major chord gets a ♭7.`],
        ['Which note do you drop first from a five-note chord?', 'The 5th. 3 and 7 must stay.'])),
    ],
    practice: () => [
      `Play ${chordName('C', 'maj')}, ${chordName('A', 'min')}, ${chordName('F', 'maj')}, ${chordName('G', 'maj')}. Then play it again with the seventh of every chord.`,
      `On an open ${chordName('C', 'maj')} chord, press fret 3 of string 2 with your little finger: ${chordName('C', 'add9')}. Move back and forth between the two.`,
      'Play a chord with only its 3rd and 7th. Listen: can you still tell its type?',
    ],
    summary: () => ['A chord grows by skipping notes: 1 3 5 7 9.', '9 and 2 are the same note, one octave apart.', 'If it only says 9 there is a ♭7 too; if it says add9 there is not.', 'An extension changes the colour, not the job of the chord.'],
  },
  odunc: {
    goals: ['Find where a chord from outside the family was borrowed', 'Hear what happens when iv replaces IV', 'Explain why the tritone substitution works'],
    before: () => [
      step('A chord from next door', `
        <p>You are playing a song in ${n('C')} major and a ${chordName('F', 'min')} appears. ${chordName('F', 'min')} is not in that family, yet it does not sound wrong. Where did it come from? From the dark twin of the same home: <strong>${n('C')} minor</strong>.</p>
        <p>Taking a chord from a key with the same root but another scale is called a <dfn>borrowed chord</dfn>. Most of them come from the parallel minor:</p>
        ${table([`Own chord of ${n('C')} major`, `Borrowed from ${n('C')} minor`, 'Written'], [[chordName('F', 'maj'), chordName('F', 'min'), 'iv instead of IV'], [chordName('E', 'min'), chordName('Eb', 'maj'), '♭III instead of iii'], [chordName('A', 'min'), chordName('Ab', 'maj'), '♭VI instead of vi'], [chordName('B', 'dim'), chordName('Bb', 'maj'), '♭VII instead of vii°']])}
        <p>The ♭ sign means "the root is a half step lower". ♭VII is the major chord built a half step below the 7th.</p>`),
      step('iv instead of IV: one note, a big feeling', `
        <p>This is the borrowed chord you will hear most. Only one note changes between ${chordName('F', 'maj')} and ${chordName('F', 'min')}: ${n('A')} drops a half step to ${n('Ab')}. That note then drops another half step to ${n('G')}, right inside the ${chordName('C', 'maj')} chord.</p>
        ${listens(listen('Plain: IV → I', chordStep('C'), chordStep('F'), chordStep('F'), chordStep('C', 'maj', 3)), listen('Borrowed: IV → iv → I', chordStep('C'), chordStep('F'), chordStep('F', 'min'), chordStep('C', 'maj', 3)))}
        <p>The sigh in the second one comes from that single falling voice: ${n('A')} → ${n('Ab')} → ${n('G')}.</p>
        ${riff('The falling voice inside', '3.2/4 | 3.1/4 | 3.0/4', [['F'], ['F', 'min'], ['C']])}`),
      step('♭VI and ♭VII: the door to rock', `
        <p>When a song in major ends with ♭VI – ♭VII – I you feel a heroic climb. The roots go up a whole step each time: ${n('Ab')}, ${n('Bb')}, ${n('C')}. It works well with power chords, so rock and metal love it.</p>
        ${listens(listen('♭VI → ♭VII → I', chordStep('Ab'), chordStep('Bb'), chordStep('C', 'maj', 3)), listen('IV → V → I', chordStep('F'), chordStep('G'), chordStep('C', 'maj', 3)))}
        <p>♭VII can also stand in for V. V pushes you home hard; ♭VII comes in from the side, relaxed.</p>
        <p>Choose a key and a swap below, and hear the two progressions side by side.</p>`),
    ],
    after: () => [
      step('In a solo only one note changes', `
        <p>When a borrowed chord arrives you do not need to change the whole scale. Find the foreign note in the chord and, for that bar, play it instead of its neighbour in the scale. For ${chordName('F', 'min')} that means ${n('Ab')} instead of ${n('A')}.</p>
        ${riff('Land on the foreign note', '2.5 2.6 1.5 2.6 | 2.5 2.6 1.4 2.6 | 1.3/4', [['F'], ['F', 'min'], ['C']])}
        ${think(`A ${chordName('Bb', 'maj')} arrives in ${n('C')} major. Which note do you watch?`, `${n('Bb')} instead of ${n('B')}. The other two notes of the chord, ${n('D')} and ${n('F')}, are already in the scale.`)}`),
      step('Tritone substitution: tension through another door', `
        <p>Why does ${chordName('G', 'dom7')} want to go home? Between its ${n('B')} and ${n('F')} there are three whole steps, a <dfn>tritone</dfn>. ${n('B')} wants to rise a half step to ${n('C')}, and ${n('F')} wants to fall a half step to ${n('E')}.</p>
        <p>The tritone has a curious property: it cuts the octave exactly in half, so turned upside down it is still a tritone. That is why the same two notes are found in one more seventh chord:</p>
        ${table(['Chord', '3rd', '♭7th'], [[chordName('G', 'dom7'), n('B'), n('F')], [chordName('Db', 'dom7'), n('F'), `${n('Cb')} (same fret as ${n('B')})`]])}
        <p>Since the two notes that make the tension are shared, one chord can replace the other. <strong>The rule: instead of V7, play the 7 chord whose root is three whole steps away.</strong> On the circle of fifths that is the slice straight across.</p>`),
      step('What you gain: the bass slides down', `
        <p>In ${chordName('D', 'm7')} – ${chordName('G', 'dom7')} – ${chordName('C', 'maj7')} the bass jumps ${list('D', 'G', 'C')}. Put ${chordName('Db', 'dom7')} in place of ${chordName('G', 'dom7')} and it becomes ${list('D', 'Db', 'C')}, sliding down to home.</p>
        ${listens(listen('ii – V – I', chordStep('D', 'm7'), chordStep('G', 'dom7'), chordStep('C', 'maj7', 3)), listen('ii – ♭II7 – I', chordStep('D', 'm7'), chordStep('Db', 'dom7'), chordStep('C', 'maj7', 3)))}
        ${riff('Bass only', '5.5/2 5.4/2 | 5.3/4')}
        <p>You hear it often in jazz and rarely in rock and pop. It also works at the end of a blues: come home from a half step above instead of the last V7.</p>
        ${warn('<p>Making this swap without checking the melody. If the melody holds a long note that clashes with the new chord, it sounds bad. Try it together with the melody first.</p>')}`),
      step('Check yourself', review(
        [`What is the iv chord in ${n('G')} major?`, `${chordName('C', 'min')}. It is borrowed from ${n('G')} minor.`],
        [`Which chord is ♭VII in ${n('D')} major?`, `${chordName('C', 'maj')}. The 7th, ${n('C#')}, drops a half step.`],
        [`Which chord replaces ${chordName('D', 'dom7')} in a tritone substitution?`, `${chordName('Ab', 'dom7')}.`],
        ['Which degrees are the two notes these chords share?', 'The 3rd and the ♭7th. The 3rd of one is the ♭7th of the other.'])),
    ],
    practice: () => [
      `Play ${chordName('C', 'maj')} – ${chordName('F', 'maj')} – ${chordName('F', 'min')} – ${chordName('C', 'maj')} and follow the falling voice by singing it.`,
      `Play ♭VI – ♭VII – I in ${n('A')} major with power chords: ${list('F', 'G', 'A')}.`,
      `Play ${chordName('D', 'm7')} – ${chordName('G', 'dom7')} – ${chordName('C', 'maj7')}, then replace the middle chord with ${chordName('Db', 'dom7')}.`,
    ],
    summary: () => ['A borrowed chord comes from the other scale on the same root.', 'iv instead of IV lowers a single note by a half step.', '♭VI – ♭VII – I is the climb of rock and metal.', 'Tritone substitution: instead of V7, the 7 chord three whole steps away; the bass comes home from a half step above.'],
  },
};

if (LANG === 'en') Object.assign(TEXTS, TEXTS_EN);
