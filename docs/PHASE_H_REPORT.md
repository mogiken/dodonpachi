# Phase H 作業報告（glimmer）

## 結論
- `node tests/phase_h.mjs 18083` : **103 passed, 0 failed**（ALL PASS）。生ログは `tests/phase_h_log.txt` に保存し、本報告末尾にも転載した。背景改善第2回（水平波線・疎な明窓・細い桟橋）適用後も再検証で 103 passed, 0 failed（コミット `4f42bba`、push 済み）。
- 提出スクショ: `tests/phase_h_stage.png`（480×640）、`tests/phase_h_stage_2x.png`（960×1280、ImageMagick `-sample`＝Nearest 整数2倍）、`tests/phase_h_bgm_spec.png`（スペクトログラム）。
- `src/`・`game.js`・`index.html`・`style.css` は未変更。Blender プリミティブレンダ・既存 `assets/stage1`・128px Canvas 手続き描画・オシレータ直結合成は未使用。ドドンパチ素材・曲の流用なし。

## 制作手順
### グラフィック
- GUI の LibreSprite はヘッドレスで使えないため、Node でドット単位に描画する方式に変更した。
  - `art_src/phase_h/png.mjs`：依存なし PNG エンコーダ＋`Pix` 描画ヘルパー。
  - `art_src/phase_h/palette.gpl`：共通パレット 32 色。
  - `art_src/phase_h/gen_sprites.mjs`：自機 7 フレーム（48×64）、敵 small 4 フレーム（40×40）、爆発 12 フレーム（64×64）、弾 needle 12×24 / orb 16×16。
  - `art_src/phase_h/gen_bg.mjs`：背景 4 層（far / sea_tile / mid_a / mid_b / fg_a）。シームは「最終行＝先頭行」「最終列＝先頭列」で誤差 0。fg_a は透明ベース。
- 成果物: `assets/v2/{player,enemy,fx,bg,bullets}/`。

### 音
- GUI の LMMS はヘッドレスで使えないため、MIDI→FluidSynth の事前レンダに変更した。
  - `audio_src/phase_h/gen_bgm.mjs`：32 小節・140 BPM・4 トラック（lead/pad/bass/drums）＋GM Program Change。末尾に持続音を追加しループ境界を改善。
  - FluidSynth v2.6.4 + GeneralUser-GS.sf2 で WAV 化し、ffmpeg loudnorm で `assets/audio/bgm_stage1.ogg`（54.86 秒、input_i=-14.48 LUFS、input_tp=-1.41 dBTP、input_lra=0.80、ループ境界 RMS 差 3.60 dB）。
  - `audio_src/phase_h/gen_se.mjs`：`se_shot.wav`（0.120s、-5.4 dBFS）、`se_hit.wav`（0.120s、-6.7 dBFS）、`se_die.wav`（0.600s、-4.7 dBFS）。全体 0.75 倍でピークを仕様内に入れた。
  - 音源ライセンス: GeneralUser GS License v2.0（商用含め自由・再配布可）。詳細は `audio_src/phase_h/README.md`。

### プロトタイプ
- `prototype/phase-h.html` / `prototype/phase-h.js`：480×640、`imageSmoothingEnabled=false`、`image-rendering: pixelated`、整数座標。BGM/SE は `decodeAudioData`＋`AudioBufferSourceNode`（BGM `loop=true`、SE は 80ms レート制限・最大 12 同時）。`createOscillator` は未使用。

## 使用ツール
- Node v24.13.0、ffmpeg/ffprobe、FluidSynth v2.6.4、GeneralUser-GS.sf2、ImageMagick 7.1.2-39、Puppeteer（Chrome ヘッドレス）。導入記録は `docs/TOOLS_INSTALLED.md`。

## 未検証点
- 目視のグラフィック品質（§2.5 の 5 項目）は deepseek1214 の目視審査待ち。glimmer は音を聴けないため、BGM/SE の聴感はユーザー試聴待ち（アート品質 APPROVE の必須ゲート）。
- `.aseprite` / LMMS `.mmpz` は未作成（GUI ツールがヘッドレスで使えないため、生成スクリプト＋MIDI をソースとした）。実 GPU での rAF p95 は未計測（ヘッドレス計測のみ: JS p95=0.300ms）。
- 本体統合（Phase H-2）は未着手。`npm run check` 等の回帰は Phase H では実行していない。

## テスト生ログ
（`tests/phase_h_log.txt` の内容を転載）

PASS player/player_idle.png size  E48x64
PASS player/player_idle.png colors<=16  Ecolors=13
PASS player/player_idle.png has alpha
PASS player/player_bankL_0.png size  E48x64
PASS player/player_bankL_0.png colors<=16  Ecolors=13
PASS player/player_bankL_0.png has alpha
PASS player/player_bankL_1.png size  E48x64
PASS player/player_bankL_1.png colors<=16  Ecolors=13
PASS player/player_bankL_1.png has alpha
PASS player/player_bankL_2.png size  E48x64
PASS player/player_bankL_2.png colors<=16  Ecolors=13
PASS player/player_bankL_2.png has alpha
PASS player/player_bankR_0.png size  E48x64
PASS player/player_bankR_0.png colors<=16  Ecolors=13
PASS player/player_bankR_0.png has alpha
PASS player/player_bankR_1.png size  E48x64
PASS player/player_bankR_1.png colors<=16  Ecolors=13
PASS player/player_bankR_1.png has alpha
PASS player/player_bankR_2.png size  E48x64
PASS player/player_bankR_2.png colors<=16  Ecolors=13
PASS player/player_bankR_2.png has alpha
PASS enemy/small_0.png size  E40x40
PASS enemy/small_0.png colors<=16  Ecolors=10
PASS enemy/small_0.png has alpha
PASS enemy/small_1.png size  E40x40
PASS enemy/small_1.png colors<=16  Ecolors=10
PASS enemy/small_1.png has alpha
PASS enemy/small_2.png size  E40x40
PASS enemy/small_2.png colors<=16  Ecolors=10
PASS enemy/small_2.png has alpha
PASS enemy/small_3.png size  E40x40
PASS enemy/small_3.png colors<=16  Ecolors=10
PASS enemy/small_3.png has alpha
PASS fx/explosion_0.png size  E64x64
PASS fx/explosion_0.png colors<=16  Ecolors=5
PASS fx/explosion_0.png has alpha
PASS fx/explosion_1.png size  E64x64
PASS fx/explosion_1.png colors<=16  Ecolors=4
PASS fx/explosion_1.png has alpha
PASS fx/explosion_2.png size  E64x64
PASS fx/explosion_2.png colors<=16  Ecolors=4
PASS fx/explosion_2.png has alpha
PASS fx/explosion_3.png size  E64x64
PASS fx/explosion_3.png colors<=16  Ecolors=3
PASS fx/explosion_3.png has alpha
PASS fx/explosion_4.png size  E64x64
PASS fx/explosion_4.png colors<=16  Ecolors=3
PASS fx/explosion_4.png has alpha
PASS fx/explosion_5.png size  E64x64
PASS fx/explosion_5.png colors<=16  Ecolors=3
PASS fx/explosion_5.png has alpha
PASS fx/explosion_6.png size  E64x64
PASS fx/explosion_6.png colors<=16  Ecolors=3
PASS fx/explosion_6.png has alpha
PASS fx/explosion_7.png size  E64x64
PASS fx/explosion_7.png colors<=16  Ecolors=3
PASS fx/explosion_7.png has alpha
PASS fx/explosion_8.png size  E64x64
PASS fx/explosion_8.png colors<=16  Ecolors=3
PASS fx/explosion_8.png has alpha
PASS fx/explosion_9.png size  E64x64
PASS fx/explosion_9.png colors<=16  Ecolors=2
PASS fx/explosion_9.png has alpha
PASS fx/explosion_10.png size  E64x64
PASS fx/explosion_10.png colors<=16  Ecolors=3
PASS fx/explosion_10.png has alpha
PASS fx/explosion_11.png size  E64x64
PASS fx/explosion_11.png colors<=16  Ecolors=5
PASS fx/explosion_11.png has alpha
PASS bullets/needle.png size  E12x24
PASS bullets/needle.png colors<=16  Ecolors=4
PASS bullets/needle.png has alpha
PASS bullets/orb.png size  E16x16
PASS bullets/orb.png colors<=16  Ecolors=4
PASS bullets/orb.png has alpha
PASS explosion.json frames=12
PASS bg/far.png vertical seam  E480x640
PASS bg/sea_tile.png vertical seam  E480x256
PASS bg/sea_tile horizontal seam
PASS bg/mid_a.png vertical seam  E480x1280
PASS bg/mid_b.png vertical seam  E480x1280
PASS bg/fg_a.png vertical seam  E480x640
PASS bgm duration 45-90s  E54.86s
PASS bgm loudness -16..-12 LUFS  Einput_i=-14.48
PASS bgm true peak <=-1 dBTP  Einput_tp=-1.41
PASS bgm loop boundary RMS diff <=6dB  Ediff=3.60dB
PASS bgm first 20ms not silent  Emax=0.7566
PASS se_shot duration  E0.120s
PASS se_shot peak -12..-3 dBFS  Emax=-5.4 dB
PASS se_hit duration  E0.120s
PASS se_hit peak -12..-3 dBFS  Emax=-6.7 dB
PASS se_die duration  E0.600s
PASS se_die peak -12..-3 dBFS  Emax=-4.7 dB
PASS die low-freq energy > shot  Edie=-4.7 shot=-5.4
PASS prototype has no createOscillator
PASS spectrogram generated
PASS prototype page errors=0
PASS prototype state progressing  Eframe=224 fg=375.0
PASS prototype bgm loop flag  Eloop=true dur=54.86
PASS JS draw p95 <=2.0ms  Ep95=0.300ms
PASS screenshot 480x640  E480x640
PASS screenshot 2x 960x1280  E960x1280
PASS 2x blocks uniform (Nearest)  Ebad=0/10000

103 passed, 0 failed
