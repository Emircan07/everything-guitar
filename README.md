# Everything Guitar

A local guitar app that listens to you play, compares it with the tab, shows your mistakes and builds a practice plan for you. You bring your own AI: Claude Code, Codex, an API key, or a model on your own computer.

**English** | [Türkçe](README.tr.md)

![Result page: 95% of the notes are correct, and a card shows on the tab where the palm mute is missing](docs/images/result.png)

## What it does

- **Play:** Choose a Guitar Pro tab and record through an audio interface, a USB amp or a microphone while the tab scrolls. With **Backing track** on, the guitar you picked is muted and the tab's drums, bass and other guitars play along with you. You can also upload a video you already have. Loop a hard part and it can get 5% faster each time around. Wrong and missed notes, timing drift and palm mute mistakes are shown on the tab, next to your earlier tries of the same part. The neck under the tab can be shown in 3D and follows your hand. While you watch the recording, the current note, the fretboard, the scrolling tab and a pitch line that shows bends and vibrato are drawn over it.
- **Plan:** Pick a goal and play the six-part level test. The app builds a day-by-day plan from your result; the exercises come from YouTube lessons and play inside the app.
- **Rank:** Points for each skill and a rank from Bronze to Master, earned by playing. Twelve skills, from chord changes and palm muting to bends, vibrato, natural harmonics and tapping, each have two short pieces at every rank. Play one in time and at least 85% right and you move up in that skill; every piece stays open. Clean speed in songs counts too. Each skill gets a mark out of 10 against what your rank expects, so you see which one holds you back. Mistakes in a song you are still learning do not lower it. The page shows the whole ladder and the speed each rank asks for.
- **Tools:** A tuner with seven tunings, a metronome with drum grooves that can speed up by itself, chords and scales on a neck that lights up the note you play, a one-minute find-the-note drill and ear training. The ear lessons cover notes, intervals, chords, progressions and scales, use real guitar recordings and ask what you mix up more often. No AI needed. **Ask the coach** answers your questions through your AI, knowing your measured skills and latest recordings.
- **Software amp:** Plug in and play live through a pedalboard you wire yourself: pull a cable from one pedal to another to change the order. If a pedal sits in the wrong place the app says why, fixes it and plays both orders back to back. 12 amps, 5 cabinets and 9 drive pedals modelled on well-known gear, plus modulation, delay and reverb. Pick a preset or describe a tone in words and let your AI set it. No plugins to install.
- **Your own amp with the pedals:** Keep the tone of your USB amp and add the pedals after it, or let its speaker play while the computer adds only chorus, delay and reverb.
- **Tone:** Settings for your own guitar and amp, separately for the riff, clean part and solo of a song. Only knobs your amp has are shown, with the gear on the recording and sources. Say how it sounded ("too muddy") and your AI corrects the knobs. A song and amp already researched are not searched again.
- **Basics:** Pickups, volume and tone knobs, a working metronome and basic techniques, with simple explanations and drawings. No AI needed.
- **Theory:** 15 interactive lessons, a daily review that brings a lesson back before you forget it, and a neck game that maps which notes and intervals you know. You can answer with your guitar. No AI needed.
- **Language:** English and Turkish. The first launch follows your browser's language, and you can change it in Settings. The AI also writes in the language you choose.

## Screenshots

**Recording:** the tab scrolls and the fretboard shows the current and the next note.

![Recording page with the scrolling tab, the fretboard and the input level](docs/images/play.png)

**Rank:** your rank, the whole ladder and a mark for each skill.

![Rank page: Gold rank with 625 points, the rank ladder from Bronze to Master and skill cards](docs/images/rank.png)

**Tools:** the notes of a scale or chord on the neck; start listening and the note you play lights up.

![Tools page: A minor pentatonic on the fretboard, with tabs for the tuner, rhythm, find the note, ear training and the coach](docs/images/tools.png)

**Software amp:** pedals, cables and knobs are live.

![Software amp page: pedals, amp and cabinet connected with cables](docs/images/amp.png)

| Goal and level test | Guitar basics |
|---|---|
| ![New plan page with goal choices and the level test](docs/images/plan.png) | ![Pickups drawn on a guitar body, with the bridge pickup selected](docs/images/basics.png) |

The riff, the recording and the scores in the screenshots are computer-made examples.

## Install

Open PowerShell and run these one by one:

```powershell
winget install OpenJS.NodeJS.LTS
winget install Python.Python.3.11
```

Close PowerShell and open it again so it can see the new programs, then:

```powershell
npm install -g https://github.com/Emircan07/everything-guitar/archive/refs/heads/main.tar.gz
guitar
```

Skip the first two lines if you already have Node.js 20 or newer and Python 3.11. The first time you run `guitar` it installs the packages it needs, which takes a few minutes. The app then opens in your browser at `http://127.0.0.1:8321`. After that, typing `guitar` is enough.

- **Update:** Close the app, then run `guitar update`. Your recordings are kept. If you installed it before this command existed, run the `npm install -g` line above once instead.
- **Installed it as RiffCoach?** Run `npm uninstall -g riffcoach` once, then the `npm install -g` line above. Your recordings are kept.
- **Uninstall:** `npm uninstall -g everything-guitar`. Your recordings stay in the `guitarApp-data` folder in your user folder.
- **"running scripts is disabled" error:** Type `npm.cmd` and `guitar.cmd` instead.
- **macOS and Linux:** With Python 3.11 and Node.js installed, the same `npm` line and `guitar` command should work, but this has not been tested.

## Choose your audio input

Any input your computer sees works; no particular brand or model is needed. Choose it under **Audio input** on the recording page. The app remembers your choice.

| Input | How to connect | Keep in mind |
|---|---|---|
| Audio interface | Plug the guitar into the interface's instrument (Hi-Z / Inst) input | Set the gain so the level does not clip on your hardest strokes. Use the interface's direct monitoring to hear yourself |
| Amp with USB audio | Connect the amp to the computer with a USB cable | If the tab plays through the amp, choose another output under **Play the tab through** |
| Microphone | Put it close to the amp's speaker or the acoustic guitar; a laptop's built-in microphone also works | Wear headphones, otherwise the tab's sound gets into the recording. Record in a quiet room |

An audio interface or USB amp gives a cleaner signal than a microphone, so the measurement is more reliable. Most testing so far was done with a USB amp; if something goes wrong with your setup, [open an issue](https://github.com/Emircan07/everything-guitar/issues/new/choose).

## Connect your AI

Open **Settings** in the app, choose one and press **Save and test**.

| Option | What you need | Web search |
|---|---|---|
| Claude Code | [Claude Code](https://code.claude.com/docs) installed and signed in | Yes |
| Codex | [Codex CLI](https://github.com/openai/codex) installed and signed in | Yes |
| API | An OpenAI-compatible address, a key and a model name (OpenAI, Gemini, Anthropic, OpenRouter...) | No |
| Local model | Ollama or LM Studio; no key needed | No |

- Without web search, plan videos are chosen only from the [curriculum's list](docs/egitim-mufredati.md) (in Turkish), and tone settings are less reliable.
- API use costs money at your provider's prices.
- The plan request is long. A local model needs a context window of at least 32 thousand tokens; in Ollama, set `OLLAMA_CONTEXT_LENGTH=32768`. Small models may fail to follow the expected format.
- For comments on your hands and posture, the model must be able to read images.

Recording, measurement, the level test, the other tools and theory work without an AI.

## Your data

- Recordings, plans and settings are stored only on your computer, in the `guitarApp-data` folder in your user folder.
- Your API key is stored unencrypted in the `ai.json` file in the same place. Do not share this file.
- The AI receives your measurement results, what you write and, if you recorded with a camera, frames from the video. When you ask the coach, it also receives your question and a summary of your skills, latest recordings and plan. Audio and video files are not sent.
- The app has no user login and opens only from your own computer. Do not expose it to the internet.
- On a shared computer: while the app is running, other accounts signed in to the same computer can see your recordings and use the AI you connected. Close it when you are done.

## Limits

- It does not measure whether a bend reaches full pitch, vibrato or tone quality.
- The tuner and the listening neck hear one note at a time, not chords, and cannot tell which string you played.
- The amps and pedals are our own approximations of known gear, not copies. The brand names belong to their owners, who have no connection with this project.
- The software amp adds a delay that depends on your audio interface and driver; the app shows an estimate. Use wired headphones.
- Only the guitar should be heard in the recording. A song playing in the background throws off the measurement.
- The score steps and ranks are the app's own scale, not a comparison with other guitarists. Pick direction cannot be heard.
- The pass marks of the level test were set with synthetic guitar sound. You can mark a wrongly flagged note as **Not a mistake**.

## Feedback

Found a bug, or have an idea? [Open an issue](https://github.com/Emircan07/everything-guitar/issues/new/choose), in English or Turkish. In the app, **Settings → Send feedback** leads to the same place.

## Development

```sh
python -m pytest -q
node --test tests/*.mjs
```

The Python code is in `coach/`, the interface in `web/`, and the AI connection in `coach/ai.py`. Code comments are in Turkish. Notes are detected with [Basic Pitch](https://github.com/spotify/basic-pitch), and tabs are drawn with [alphaTab](https://github.com/CoderLine/alphaTab).

## License

[PolyForm Noncommercial 1.0.0](LICENSE): free to use, change and share for any noncommercial purpose; commercial use is not allowed. Tab playback uses the [GeneralUser GS](https://github.com/mrbumpy409/GeneralUser-GS) sound pack by S. Christian Collins, under [its own license](web/soundfont/LICENSE.txt).
