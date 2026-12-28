# Phase H audio sources

- BGM: `gen_bgm.mjs` generates `bgm_stage1.mid` (32 bars, 140 BPM, 4 tracks:
  lead / pad / bass / drums, GM Program Change lead 81, pad 48, bass 38).
  Rendered with FluidSynth v2.6.4 using GeneralUser-GS.sf2
  (GeneralUser GS License v2.0, free for commercial use / redistribution),
  then loudnorm-normalized with ffmpeg to `assets/audio/bgm_stage1.ogg`.
- SE: `gen_se.mjs` writes `assets/audio/se_shot.wav`, `se_hit.wav`, `se_die.wav`
  (pre-rendered WAV files; no runtime oscillator synthesis in the prototype).
- No LMMS project file was produced: LMMS is a GUI application and could not
  be driven headlessly in this environment. The MIDI + FluidSynth route above
  is the reproducible source. No Dōdonpachi material or music was reused.
