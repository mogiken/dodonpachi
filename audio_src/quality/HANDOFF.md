# Audio handoff (branch quality/arcade-art-audio, nothing committed)

Goal: DoDonPachi-class arcade sound, all original. Replace the oscillator synthesis in `src/audio.js`
with pre-rendered files played through `decodeAudioData` / `AudioBufferSourceNode`.

Rules: you own `audio_src/quality/`, `assets/audio/`, `src/audio.js`, `tests/audio*.mjs`, `tests/bgm*.mjs`.
Do not touch `art_src/` or other `src/` files, except the one line in U3. Do not commit.
Leave `assets/audio/bgm_stage1.ogg` and `se_{shot,hit,die}.wav` alone (`tests/phase_h.mjs` uses them).
Nobody in the loop can hear audio. Say so in the report and list the files for the user to listen to.

## State

| Item | State |
|---|---|
| `lib/`, `songs/`, `build_bgm.mjs`, `analyze.mjs` | Done. Both songs render. |
| `assets/audio/bgm_stage.mp3` | Done. 100.5 s file, loop 9 to 99 s (90 s loop), 160 BPM, E minor. |
| `assets/audio/bgm_boss.mp3` | Done. 105.3 s file, loop 8 to 104 s (96 s loop). |
| `build_se.mjs` | Done, runs to exit 0. Last edit: `Math.abs(ct)` in `noise()` (upward sweeps gave NaN). |
| `assets/audio/se/*.wav` | 23 files, 48 kHz mono 16 bit, 1.7 MB total. |
| `src/audio.js`, tests, README | Not started. |

Measured this session: BGM -14.3 LUFS integrated (ffmpeg ebur128 on the mp3), true peak -3.5 / -3.7 dBTP.
Seam residual on the float render -51 / -50 dB. No 4-bar window repeats (`song.lint()` throws if one does).
The seam has not yet been measured on the decoded mp3 in a browser (U4).
Intermediate renders are in `cache/` (git-ignored, about 1.2 GB, safe to delete).

Tools: FluidSynth in `C:\Users\mogi\Apps\FluidSynth`, `C:\Users\mogi\Apps\SoundFonts\GeneralUser-GS.sf2`, ffmpeg.

## Design

Music: driving rock/techno. Stage sections (1.5 s per bar): intro, theme, theme-high, mid-boss (30 s),
techno breakdown (48 s), chorus (66 s), turnaround. Boss is its own track. The arrangement already
follows the stage timeline, so the game does no live thinning.

SE files in `assets/audio/se/` and the game name that plays them:

| `se(name)` | File(s) | Playback |
|---|---|---|
| shot | shot1..3 | round robin |
| hit | hit1..3 | round robin, playbackRate 0.94 to 1.06 |
| laserHit | laserHit1..2 | round robin, shares the hit throttle |
| die | die1..3 | round robin |
| dieHeavy | dieHeavy1..2 | round robin |
| diePlayer, bomb, fanfare, bee, graze | same name | bee: one file |
| warn | warn | monophonic: stop the previous warn source first; ducks BGM |
| pickup | pickup (tuned to C5) | playbackRate = f/523.25 over [523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.51] |
| focus | focus, then focusLoop looping | |
| focusOff | focusOff, stop focusLoop | |

Levels are baked into the files, so play every SE at gain 1.

Keep from the current `src/audio.js` (the game and tests read these globals and functions):
`AC, master, muted, vol, bgmVol, seVol, bgmGain, seGain, analyser, bgmTimer, bgmStep, bgmDensity, audioLog`,
`audio, audioLevel, audioSpectrum, setMasterVol, setBgmVol, setSeVol, setMuted, startBGM, stopBGM, duckBGM,
stopAudioTimers, se`, the localStorage keys `tb_mute tb_vol tb_bgmVol tb_seVol`, and the throttles:
24 SE per second for priority below 3, shot 125 ms, hit/laserHit 45 ms, dieHeavy 120 ms, graze 100 ms,
`SE_PRIORITY` unchanged. `src/input.js` writes `master.gain.value` directly on the M key.

Graph: `bgmSource -> fadeGain -> duckGain -> bgmGain -> master`; `seSource -> seGain -> master`;
`master -> compressor -> analyser -> destination`. Set the compressor to a safety limiter
(threshold -3, knee 0, ratio 12, attack 0.002, release 0.2) so it does not pump the mastered music.
Duck only on `duckGain` (-4 dB, 50 ms down, hold 400 ms, 400 ms up), so it never fights the volume slider.

## Remaining units, in order

### U1. Playback core in `src/audio.js`
- Table: `{stage:{url:'assets/audio/bgm_stage.mp3',loopStart:9,loopEnd:99}, boss:{url:'assets/audio/bgm_boss.mp3',loopStart:8,loopEnd:104}}` plus the SE names above.
- Fetch and decode at script load (an `OfflineAudioContext(2,1,48000)` can decode before any user gesture). Guard `typeof fetch`. A failed load logs once and stays silent.
- `audioLog` entries become `{name, t}`.
- Delete all oscillator and noise synthesis and `scheduleStep`.

Check: `npm run check && node tests/logic.mjs`

### U2. BGM state
- `startBGM(resume)`: track is `bossActive ? boss : stage`; one source only; `loop=true` with the table's loop points; starts at 0 unless `resume`. If the buffer is not loaded yet, start it when it arrives (unless stopped meanwhile).
- `stopBGM()`: remember the position (wrap into the loop if past `loopEnd`), stop the source, clear `bgmTimer`. Suspend `AC` only when `paused` or `document.hidden`. The current code always suspends, which delays the fanfare.
- `bgmTimer` stays a truthy interval id while BGM runs; each tick sets `bgmStep` (16th notes since start), `bgmDensity` ('stage' or 'boss') and `fadeGain` (stage only: 1 to 0.15 over stageT 96 to 100, else 1). `audio()` restarts the tick if a source is playing and `bgmTimer` is null.
- `stopAudioTimers()`: stops SE sources, focus loop, warn, duck timer. It must not stop the BGM (today a window blur kills the music until the boss).

Check: `npm run check && node tests/logic.mjs && node tests/verify.mjs`

### U3. One-line call-site change, report it
In `src/input.js` `togglePause`, change the resume call `startBGM()` to `startBGM(true)`.

Check: `git diff --stat src/input.js` shows 1 line changed; `node tests/verify.mjs`

### U4. Tests (`tests/audio*.mjs`, `tests/bgm*.mjs`)
They still assert synth behaviour (`bgm.mjs`, `bgm2.mjs`: densities thin/thick; `audio_measure.mjs`: frequencies in `audioLog`). Rewrite them to assert, in headless Chrome:
- every file in the tables returns 200 and decodes; no `pageerror`;
- every `se()` name the game calls produces a source (`audioLog` entry with its name);
- stage BGM runs, switches to boss after `__tb.skipToBoss()`, and `duckGain.gain.value` drops about 4 dB on `__tb.warn()` and returns;
- pause then resume continues from the same position; retry starts from 0 with exactly one BGM source;
- decoded mp3 seam: the 200 ms around `loopStart` and `loopEnd` differ by -30 dB or less relative to the signal, per track.

Check: `for f in audio audio_capture audio_measure bgm bgm2; do node tests/$f.mjs || echo FAIL $f; done`

### U5. `audio_src/quality/README.md`
Build commands; all compositions, synthesis and SE are original to this project; `build_se.mjs` uses no samples;
the BGM uses GeneralUser GS by S. Christian Collins (read its LICENSE.txt in the SoundFonts/GeneralUser download
and quote the terms, do not paraphrase from memory); FluidSynth is LGPL-2.1 and is a build tool only, not shipped;
ffmpeg with libmp3lame encodes the mp3. Record the measured numbers.

Check: `node audio_src/quality/build_se.mjs` exits 0, and `node audio_src/quality/build_bgm.mjs` (about 4 minutes) exits 0.

### U6. Final
Check: `npm run check && node tests/logic.mjs && node tests/verify.mjs && node tests/retry10.mjs && git status --short`
Targets: previous verify pass count 18091 (from the task brief, not re-run this session), true peak at or below -1 dBTP,
about -14 LUFS.

## For the user to listen to
`assets/audio/bgm_stage.mp3`, `assets/audio/bgm_boss.mp3`, `assets/audio/se/*.wav`.
