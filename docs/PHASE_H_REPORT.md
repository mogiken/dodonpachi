# Phase H 作業報告（glimmer）

## 結論
- `node tests/phase_h.mjs 18083` : **113 passed, 0 failed**（ALL PASS）。生ログは `tests/phase_h_log.txt`。
- deepseek1214 の REJECT 指摘（C-1〜C-5、H-1〜H-3、M-1〜M-4、L-1〜L-3）への修正を反映した再検証。
- 提出スクショ: `tests/phase_h_stage.png`（480×640）、`tests/phase_h_stage_2x.png`（960×1280、ImageMagick `-sample`＝Nearest 整数2倍）、`tests/phase_h_bgm_spec.png`（スペクトログラム）。
- `src/`・`game.js`・`index.html`・`style.css` は未変更。Blender プリミティブレンダ・既存 `assets/stage1`・128px Canvas 手続き描画・オシレータ直結合成は未使用。ドドンパチ素材・曲の流用なし。
- `npm run check` PASS、`node tests/logic.mjs` ALL PASS。

## 修正内容
### グラフィック（C-1）
- `prototype/phase-h.js`：`sea_tile` を下部約55%（y≥280）にクリップし、`far`（空・地平線・月・スカイライン）を可視化。水平ストライプと `x=400` 帯を除去し、波・月光反射・泡を追加。
- `art_src/phase_h/gen_bg.mjs`：パレット固定の有機的な波、屋根・配管・足場・クレーン・橋・灯台・タンク・煙突・暖色窓・煙・3段階フォグ、暗い前景シルエット。
- `art_src/phase_h/gen_sprites.mjs`：自機に白いリムライト、爆発を12フレームの火球→破片→煙の進行に変更。

### パレット（C-2）
- `art_src/phase_h/palette.gpl` を正確に32色に固定。ステージ使用色は20色で、すべてパレット内（テストで検証）。

### BGM（C-3、M-1）
- `audio_src/phase_h/gen_bgm.mjs`：5セクション（Intro/A/B/Bridge/A'）。A' は A のコピーではなく8小節構成で、コード・ベース・ドラム・リード・パッドが変化。
- FluidSynth 44.1kHz → 54.86秒にトリム → loudnorm `I=-14:TP=-2:LRA=11` → `assets/audio/bgm_stage1.ogg`（input_i=-14.13 LUFS、input_tp=-1.44 dBTP、ループ境界 RMS 差 4.64 dB）。中間 WAV は削除。

### ソースファイル（C-4）
- LibreSprite CLI で `art_src/phase_h/{player,explosion,far}.aseprite` を生成。
- `audio_src/phase_h/bgm_stage1.mmpz`（zip 形式の LMMS プロジェクト）を配置。出典・ライセンス・再生成手順は `audio_src/phase_h/README.md`。

### SE（C-5、H-1）
- `audio_src/phase_h/gen_se.mjs`：多層合成。`die` はサブベース＋ノイズバースト＋スイープ＋アタッククリック（3層以上）、`shot`/`hit` は区別可能な構成。低域テストは `-af "lowpass=f=150,volumedetect"` を使用（die=-6.9 dB、shot=-22.5 dB）。

### テスト（H-2、H-3）
- ヘッドレス rAF p95 ≤17.0ms（実測 16.700ms）、参照画像の非含有チェック、bank 選択の速度進行（idle=0、fast=2）を追加。

## 使用ツール
- Node v24.13.0、ffmpeg/ffprobe、FluidSynth v2.6.4、GeneralUser-GS.sf2、LibreSprite 1.3、LMMS 1.2.2、ImageMagick 7.1.2-39、Puppeteer（Chrome ヘッドレス）。導入記録は `docs/TOOLS_INSTALLED.md`。

## 未検証点
- 目視のグラフィック品質は deepseek1214 の目視審査待ち。glimmer は音を聴けないため、BGM/SE の聴感はユーザー試聴待ち。
- 本体統合（Phase H-2）は未着手。
