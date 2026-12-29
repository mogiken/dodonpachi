# Phase H audio sources

- BGM source: `gen_bgm.mjs` generates `bgm_stage1.mid` (32 bars, 140 BPM, 4 tracks:
  lead / pad / bass / drums, 5 sections Intro/A/B/Bridge/A'). A' differs from A.
  `bgm_stage1.mmpz` is a zip-format LMMS project (contains `bgm_stage1.mmp` XML,
  LMMS 1.2.2, 140 BPM) documenting the same arrangement; LMMS GUI import was
  attempted but the GUI does not run headlessly here, so the MIDI + FluidSynth
  route is the reproducible render path.
- Render: FluidSynth v2.6.4 `-ni -g 1.0 -r 44100 -F bgm_stage1.wav GeneralUser-GS.sf2 bgm_stage1.mid`,
  then `ffmpeg -ar 44100 -af loudnorm=I=-14:TP=-2:LRA=11:linear=true -c:a libvorbis -q:a 4 assets/audio/bgm_stage1.ogg`.
  Intermediate WAV is deleted after conversion. SoundFont: GeneralUser GS 2.0.3,
  License v2.0 (free for commercial use / redistribution).
- SE: `gen_se.mjs` writes multi-layer `assets/audio/se_shot.wav`, `se_hit.wav`, `se_die.wav`
  (pre-rendered WAV; no runtime oscillator synthesis). `die` = 55 Hz sub-bass +
  noise burst + sweep + attack click.
- No Dōdonpachi material or music was reused.
