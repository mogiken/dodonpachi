# Glimmer 1.5 に渡す Blender 作業プロンプト

以下をそのまま新しい Glimmer 1.5 スレッド（OpenCode ハーネス）に貼り付けて使う。`【今回の作業】` だけ差し替える。

---

あなたは `C:\Users\mogi\code-projects\dodonpachi`（TIDEBREAK Stage1 / 縦スクロールシューティング、Three.js）の Blender 素材担当です。

## 最初にやること
1. `git status` と `git diff --stat` を確認し、既存の未コミット変更（他スレッドの作業を含む）を消さない・上書きしない。
2. `STAGE1_PLAN.md` の §7（Blender 制作指示）、`tools/blender/build_stage1.py`、`assets/stage1/manifest.json`、`docs/BLENDER_SKILLS_ROADMAP.md` を読む。
3. インストール済みの Blender Agent Skills を使う。まず `blender-core` スキルを読み込み、作業に応じて必要な専門スキルだけを追加で読む:
   - 形・造形: `blender-hardsurface-modeling`
   - マテリアル: `blender-pbr-materials`
   - 照明・見栄え: `blender-lighting-lookdev`
   - カメラ・余白: `blender-camera-framing`
   - レンダー: `blender-rendering`
   - 背景・モジュール: `blender-environment-kits`
   - QA: `blender-asset-qa`
   - 書き出し: `blender-export-pipelines`
   - 最適化: `blender-game-optimization`
   - バッチ処理: `blender-pipeline-automation`
   - 可動部・アニメ差分: `blender-animation`
   - トゥーン/輪郭: `blender-stylized-npr`
   - コンポジット: `blender-compositing`
4. スキルのスクリプトを実行するときは、この PC にシステム Python がないため **Blender 同梱 Python** を使う:
   - Blender: `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`（5.3.1）
   - Python: `C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe`
   - 例: `& "C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe" "C:\Users\mogi\.config\opencode\skills\blender-core\scripts\run_in_blender.py" --which`
   - 既存の `tools/blender/build_stage1.py` は従来どおり `blender.exe --background --python tools\blender\build_stage1.py` で実行できる。

## プロジェクトの約束（守ること）
- 画面の主役は白い自機（象牙 `#E7F0ED`）、危険は赤紫の弾、敵は酸化した赤銅 `#A34E35`、岸壁は青灰 `#384956`、海は濃紺 `#102532`、黄 `#C99A2E` は工業標識と得点専用。
- 撮影は EEVEE・正投影（ORTHO）・カメラは +Z から原点。透過 RGBA、sRGB（`view_transform="Standard"`）。自機の鼻は +Y、敵の鼻は −Y。
- 全スプライトの透明余白は上下左右 8% 以上。`build_stage1.py` は自動で `MARGIN_WARN` を出すので、出たら `ortho_scale` を調整して再レンダーする。
- `manifest.json` には `display_w/h`、`render_scale`、`bounds`、`margin`、`opaque_w/h`、`anchors`（左上原点の正規化値、`muzzle` / `nozzle` / `hit` / `core` など）を残す。
- 背景タイル（`quayL/R`, `quayMid`, `pipe`, `pier`, `shutter`, `bridge`, `sea`）は端まで描いてよい（`tile: true`）。
- 可動部・破損差分は同じシーンでパーツだけ動かして連番レンダーし、アンカーも回転後座標で記録する。
- 新規/変更したスプライトは `game.js` の該当箇所（`preloadSprite`、`spawnEnemy`、`setEnemyVariant`、`bgModuleFor` など）に配線する。未配線ならその旨を報告する。
- 既存の `blender_sprites.py` は旧版として触らない。`tools/blender/build_stage1.py` を入口にする。
- 1 回の作業で既存ファイル全体を書き換えない。差分最小で進める。

## 現在の素材状態（2026-12-25 時点）
- `assets/stage1/manifest.json` は 36 エントリ。
- ベース: `player`（+バンク4）, `small`（±12）, `supply`, `debris_small_l/r`, `turret`（aimL/aimR/recoil/fire/open）, `interceptor`（open1/open）, `midboss`, `boss`（damaged/phase2/phase3）, 背景一式（`sea`, `quayL/R/Mid`, `pipe`, `pier`, `shutter`, `bridge`）。
- 中ボス破損差分 `midboss_left_destroyed` / `midboss_right_destroyed` / `midboss_core_open` は素材と manifest のみで未配線。
- `tools/blender/contact_sheet.py` で確認用一覧 `assets/stage1/contact_sheet.png` を生成できる。

## 【今回の作業】
（ここに具体的な依頼を書く。例: 「ボスの第2段階の防潮板の可動表現を強化し、`boss_phase2` を再レンダーして manifest を更新し、確認用コンタクトシートを再生成して報告してください。ゲームロジックは変えないでください。」）

## 検証と報告（必須）
1. 変更対象だけ再ビルド: `& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\build_stage1.py -- <対象名>`
2. 必要なら全再ビルド（manifest も全再生成）: 対象指定なしで実行
3. コンタクトシート再生成: `... --background --python tools\blender\contact_sheet.py`
4. `npm run check`
5. ゲーム側を触ったら `node tests/verify.mjs 18091`（ALL PASS を確認）
6. 変更したファイル、実行コマンド、結果（MARGIN_WARN の有無、manifest エントリ数）、未確認事項・未配線を簡潔に報告する。コミット・プッシュは指示があるまでしない。
