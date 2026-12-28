# 潮断線 / TIDEBREAK — ステージ1

夜明けの海上発電都市を舞台とする縦シューティング。Three.js + WebAudio（音は全て合成音）で、ブラウザで遊べます。PC・スマホ対応。仕様は `STAGE1_PLAN.md`、進捗は `IMPLEMENTATION_PROGRESS.md` を参照。

## 遊び方
- PC: **矢印 / WASD** で移動、**Shift** で集中射撃、**X / スペース** でボム（1押下1回）、**P** で一時停止、**M** でミュート。射撃は自動です。
- スマホ: **ドラッグ**で移動（相対移動）、画面下の **FOCUS** / **BOMB** ボタンで集中・ボム。
- 自機は初期3機、ボム初期2（最大3）。得点は撃破時に即加算し、チェーン10機ごとに倍率+1（上限×5）。グレイズは1弾1回50点、金の破片は自動回収で1個20点。記録はローカル（localStorage）のみ。

## ローカルで遊ぶ（Windows）
- `start.bat` をダブルクリック（Node.js が必要）。ブラウザが自動で開きます。
- またはターミナルで `npm start` / `node serve.mjs`（`node serve.mjs 3000` でポート指定、`--no-open` でブラウザ自動起動なし）。
- `index.html` を直接ダブルクリックすると ES Module の読み込みがブラウザにブロックされるため、必ずローカルサーバー経由で開いてください。Three.js は CDN から読み込むためネット接続が必要です。

## 検証
```powershell
npm run check          # 構文チェック
node tests/logic.mjs   # ロジック単体テスト
node tests/verify.mjs 18091   # ヘッドレスE2E（自動開始→ステージ進行→ボス撃破）
node tests/visual.mjs  # スクリーンショット（ステージ/中ボス/ボス3段階）
```

ブラウザを使う検証（`tests/*.mjs`）はすべて Puppeteer の `headless: true` で実行し、画面付きブラウザは起動しません。手動確認でサーバーだけ立てる場合は `node serve.mjs 18091 --no-open` を使ってください。

## スプライト刷新（Phase 0-5 完了）
- 仕様パレット＋PBR（AO/摩耗/パネル線/汚れ/濡れ）＋朝の斜光3点照明。ネオン・虹背景・白飛び・発光敵を撤廃。
- 全36種を再設計。非タイル `MARGIN_WARN=0`（余白>=8%）、背景は1x3継ぎ目ゼロ。
- パイプラインは `tools/blender/core.py` / `materials.py`（`build_stage1.py` が入口）。確認用: `contact_sheet.png` / `contact_sheet_zoom.png` / `contact_sheet_gray.png` / `tiles_preview.png`。

## ゲーム品質（Phase 6-10 完了）
- 静的 `buildTimeline()` で動的 `ev()` 増殖を根絶。弾幕は封印・上限・ボス3段階・決着演出付きに調整。
- 集中射撃は幅10px正面直線レーザー、線分-円連続判定、タッチ減速、命中50ms白閃、段階爆発・揺れ上限・スプライトプール化。
- 優先度SE・`currentTime` 先読みBGM・コンプレッサー・個別音量UI。HUD は MULT 化・DOM差分更新、結果画面は撃破率/クリア種別/ベスト差/即リトライ（Enter/R）。
- 検証: `npm run check` / `logic.mjs` / `verify.mjs 18091` / `retry10.mjs`（10回リトライ全PASS、spriteCacheリークなし）/ `viewports.mjs`（360x800・390x844・1366x768 PASS）/ `audio_measure.mjs` PASS。性能: JS フレームコスト p95=0.70ms（目標16.7ms以内）。rAF 間隔は headless Chrome の vsync 量子化で p95=17.20ms（ゲーム未起動の空ページでも同じ値）。
- Phase A–G 完了（2026-12-28、監査 `VERDICT: APPROVE` 各 Phase）。Phase G: アーケード風シャープ HUD（45° clip-path・金属グラデーション・HI-SCORE/HIT!/POWER/ボスフェーズ `◆◇`・WARNING 帯 96s ゲート 3.2s）。最終実測: `fullplay 18092 240` p95=16.80ms、最大敵弾 84・自弾 56、スコア 75940；`retry10` p95=17.00ms / JS p95=1.20ms；`viewports` 4 ビューポート重なりなし（ratio 0.750）；`audio`/`bgm` PASS。スクリーンショット 9 件（`shot_title.png` 含む）を最新化。

## スプライト再生成（Blender 5.3.1）
`tools/blender/build_stage1.py` が `assets/stage1/` に PNG と `manifest.json` を出力します（EEVEE 正投影 / 透過 RGBA / 余白 8% 以上を自動チェック）。

```powershell
# 全スプライト再生成（manifest も全再生成）
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\build_stage1.py
# 対象だけ再生成（例: player と boss。他の manifest エントリは保持）
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\build_stage1.py -- player boss
# 確認用コンタクトシート（assets/stage1/contact_sheet.png）
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\contact_sheet.py
```

- 旧 `blender_sprites.py` は旧版として保持（`assets/*.png` 出力）。
- `manifest.json` には表示寸法・レンダースケール・不透明領域・余白・アンカー（砲口/噴射口/判定中心、左上原点の正規化値）を記録。
- Blender スキルの学習ロードマップは `docs/BLENDER_SKILLS_ROADMAP.md`。

## 公開URL
GitHub Pages: https://mogiken.github.io/dodonpachi/

## 技術
- `index.html` / `style.css` / `game.js`（Three.js CDN、importmap、ビルド不要）
- 自機・敵・ボスは Blender 5.3.1 でレンダリングした PNG スプライト（`assets/stage1/`、`tools/blender/build_stage1.py`）＋ Canvas フォールバック
- 固定更新60Hz、時系列イベント駆動の道中（0〜100秒）＋中ボス「渡架」＋ボス「潮壁」3段階、WebAudio 合成BGM/SE
