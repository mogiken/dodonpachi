# Audio (quality)

All compositions, synthesis and sound effects in this directory are original
to this project. No third-party compositions or samples are used.

## Build

```sh
node audio_src/quality/build_se.mjs
node audio_src/quality/build_bgm.mjs          # about 4 minutes; [stage|boss] optional
```

`build_se.mjs` renders every sound effect into `assets/audio/se/<name>.wav`
(48 kHz mono, 16 bit). It uses no samples: all sounds are synthesised from
oscillators and seeded noise in `lib/`.

`build_bgm.mjs` renders the songs, masters them, and encodes
`assets/audio/bgm_stage.mp3` and `assets/audio/bgm_boss.mp3` with ffmpeg
(libmp3lame). The BGM instruments are rendered with FluidSynth using the
GeneralUser GS SoundFont (see below).

Tools: FluidSynth (`C:\Users\mogi\Apps\FluidSynth`),
`C:\Users\mogi\Apps\SoundFonts\GeneralUser-GS.sf2`, ffmpeg.

## Licences

### GeneralUser GS (SoundFont)

GeneralUser GS v2.0.3 by S. Christian Collins. The terms below are quoted
verbatim from `GeneralUser-GS-LICENSE.txt` in the SoundFonts/GeneralUser
download:

> *** GeneralUser GS v2.0.3 ***
> ***      License v2.0     ***
>
> ** License of the complete work **
> You may use GeneralUser GS without restriction for your own music creation,
> private or commercial. This SoundFont bank is provided to the community free of
> charge. Please feel free to use it in your software projects, and to modify the
> SoundFont bank or its packaging to suit your needs.
>
> ** License of contained samples **
> GeneralUser GS inherits the usage rights of the samples contained within, all of
> which allow full use in music production, including the ability to make profit
> from musical recordings created with GeneralUser GS.
>
> Many of the samples are original, but some were taken from other banks freely
> (and legally) available on the Internet from various SoundFont websites. Because
> GeneralUser GS originated as a personal project with no intention for
> publication, I cannot be 100% sure where all of the samples originated, although
> I do know that none of them came from commercially published SoundFont packages
> or sample CDs. Regardless, many "free" SoundFonts available on the web may
> indeed contain samples of questionable origin. My understanding of the
> copyrights of all samples is only as good as the information provided by the
> original sources. If you become aware of any restricted samples being used in
> GeneralUser GS, please let me know so I can replace them.
>
> This uncertainty may concern you if you intend to use GeneralUser GS in a
> commercial software product. That being said, I have never received any
> complaint regarding sample ownership since I published the original GeneralUser
> GS back in 2000, and as far as I am aware, neither have any of the companies
> creating commercial software products using GeneralUser GS.
>
> ** More info **
> If you plan to feature GeneralUser GS on your own website, please do not link
> directly to my download files. Either link to my website, or provide your own
> local copy instead.
>
> I hope you enjoy GeneralUser GS! This SoundFont bank is the product of many
> years of hard work.
>
> You can find updates to GeneralUser GS and more of my virtual instruments at:
> http://www.schristiancollins.com
>
> I can be reached via the contact page on my website here:
> https://www.schristiancollins.com/contact
>
> Thank you!
> -~Chris

### FluidSynth

FluidSynth is licensed under LGPL-2.1. It is a build tool only: it renders
the BGM at build time and is not shipped with the game.

### ffmpeg / libmp3lame

ffmpeg with libmp3lame encodes the BGM mp3 files at build time.

## Measured numbers

- BGM integrated loudness: -14.03 / -14.02 LUFS (rebuild, `build_bgm.mjs` master report; earlier session measured -14.3 LUFS by ffmpeg ebur128 on the mp3).
- True peak: -4.00 dBTP (rebuild; earlier session measured -3.5 / -3.7 dBTP).
- Seam residual on the float render: -51 / -50 dB.
- Decoded mp3 seam (headless Chrome, `tests/bgm2.mjs`): stage -34.77 dB,
  boss -30.99 dB (200 ms windows at `loopStart` vs `loopEnd`).
- `bgm_stage.mp3`: 100.5 s, loop 9 to 99 s (90 s loop), 160 BPM, E minor.
- `bgm_boss.mp3`: 105.3 s, loop 8 to 104 s (96 s loop).
- SE: 23 files, 48 kHz mono 16 bit, 1.7 MB total.
- No 4-bar window repeats (`song.lint()` throws if one does).

Nobody in the loop can hear audio. Listen to `assets/audio/bgm_stage.mp3`,
`assets/audio/bgm_boss.mp3` and `assets/audio/se/*.wav` yourself.
