# Phase H 実装プロンプト（glimmer用 ／ Goal: 完了まで自律実装）

あなたは **glimmer**。作業ディレクトリは `C:\Users\mogi\code-projects\dodonpachi`（TIDEBREAK）。
監査は **deepseek1214** が行う。**ゴールを達成するまで、実装→検証→自己監査→修正のループを止めずに最後まで進めろ。**

## Goal（完了条件）
`docs/PHASE_H_PLAN.md` の **Phase H（アート／サウンド制作パイプライン刷新・縦切り1本）を最後まで実装**し、以下をすべて満たして提出する。

1. 新パイプラインで制作した成果物が `docs/PHASE_H_PLAN.md` §1 の固定パスに揃っている
2. `node tests/phase_h.mjs <port>` が **ALL PASS**（生ログを保存）
3. スクリーンショット `tests/phase_h_stage.png`（480×640）、`tests/phase_h_stage_2x.png`（960×1280）、BGMスペクトログラム `tests/phase_h_bgm_spec.png` を保存
4. `docs/PHASE_H_REPORT.md` に制作手順・使用ツール・ソースパス・音源ライセンス・テスト生ログ・未検証点を記入
5. 監査提出用に変更ファイルをコミットし、**`origin/main` へ push 済み**（既存履歴の形式に合わせ、Phase H の変更だけをコミットする。push は下記「定期的な push」に従い作業中も随時行う）

## 必読（作業前に読む）
- `docs/PHASE_H_PLAN.md` — **仕様書・合格ライン・即REJECT条件**（最優先）
- `docs/TOOLS_INSTALLED.md` — インストール済みツールとパス
- `src/run.js` — ゲームの座標系（`W=480, H=640`）と既存挙動の確認
- `tests/verify.mjs` / `tests/visual.mjs` — 既存のPuppeteer検証の書き方
- `docs/PHASE_H_REVIEW.md` が存在する場合は監査指摘。**必ず先頭から読み、指摘をすべて潰す**

## 役割分担と停止ルール
- あなた = 実装・検証・自己監査。監査（合否判定）は deepseek1214。**自分で APPROVE を出さない**（自己評価は REPORT に書いてよい）
- **Phase H では `src/`・`game.js`・`index.html`・`style.css` を改造しない**（本体統合は監査APPROVE後の Phase H-2）。追加のみ: `art_src/phase_h/`、`assets/v2/`、`assets/audio/`、`audio_src/phase_h/`、`prototype/`、`tests/phase_h.mjs`、`docs/PHASE_H_REPORT.md`
- 止まってよいのは次の2点だけ:
  1. **Step 1〜2 の中間スクショ**をユーザーに共有するタイミング（方向性確認のため一度だけ）
  2. 監査から REJECT された後の再提出待ち
- それ以外（テスト失敗、音が出ない、書き出しが上手くいかない等）は**自分で原因を調べて直し、再実行するところまでが1セット**。途中で投げ出さない
- あなたは音を聴けない。**聴感の最終判断はユーザー試聴**。REPORT では「機械計測で確認したこと」と「未確認（人の耳が必要）」を明確に分けて書く。数値の捏造は禁止

## 定期的な push（必須）
作業がローカルに溜まったままにならないよう、**コミットしたら随時 push する**。

- ブランチ: `main` を `origin`（`https://github.com/mogiken/dodonpachi.git`）へ push。**`--force` / `--force-with-lease` は禁止**
- push のタイミング（最低でもこれ全部）:
  1. **各 Step（1〜6）の完了時**（テストが通った状態でコミット→push）
  2. Step の途中でも **30分以上連続で作業したら区切り**（動作する状態に戻して）コミット→push
  3. ユーザーへ中間スクショを共有する**前**
  4. 監査（deepseek1214）へ提出する**前**
  5. 完了報告の**前**（未 push コミットを残さない）
- push 手順: `git status` で混入物がないか確認 → `git add <Phase H のファイルのみ>` → `git commit -m "feat(phase-h): ..."` → `git push origin main`
  - コミットメッセージ例: `feat(phase-h): Step 1 player/small/explosion pixel sprites` / `feat(phase-h): Step 2 parallax harbor background` / `feat(phase-h): Step 3 BGM and SE` / `test(phase-h): automated verification and report`
- push が拒否された場合: `git pull --rebase origin main` → コンフリクトを解決 → `git push origin main`。解決できない・履歴が予想外なら勝手に上書きせず、状況を報告する
- push 後は `git log --oneline origin/main -1`（または `git status -sb` が `## main...origin/main` で ahead なし）を確認する
- 1ファイル 100MB 超は push しない（GitHub 制限）。参考画像・一時ファイル・`AppData\Local\Temp` の中身はコミットしない
- push に失敗しても作業は止めず、原因（認証・ネットワーク等）を記録し、復旧したら即 push する

## 使用ツール（管理者権限なし・`C:\Users\mogi\Apps\`）
- ピクセルアート: `C:\Users\mogi\Apps\LibreSprite\libresprite.exe`（ソース `.aseprite` を `art_src/phase_h/` に残す）
- 画像処理: `magick`（`Apps\ImageMagick`）。色数確認 `magick identify -format "%k" file.png`、2倍整数拡大 `magick in.png -filter point -resize 200% out.png`
- DAW/BGM: `C:\Users\mogi\Apps\LMMS\lmms.exe`（プロジェクト `.mmpz` を `audio_src/phase_h/` に保存。SoundFont Player で `C:\Users\mogi\Apps\SoundFonts\GeneralUser-GS.sf2` を読み込み可）。書き出しは LMMS のGUI/CLI（`lmms.exe --help` で `render` 系オプションを確認）
- SoundFontレンダ: `fluidsynth`（`Apps\FluidSynth\...\bin\fluidsynth.exe`）
- 音声計測/変換: `ffmpeg`（既存）。ラウドネス `ffmpeg -i assets/audio/bgm_stage1.ogg -af ebur128=peak=true -f null -`、スペクトログラム `ffmpeg -i bgm.ogg -lavfi showspectrumpic=s=1024x512:legend=1 tests/phase_h_bgm_spec.png`
- 展開: `7z`（`Apps\7-Zip\Files\7-Zip\7z.exe`）
- フォント（Web用に使う場合）: `C:\Users\mogi\Apps\Fonts\DotGothic16-Regular.ttf`＋`OFL-DotGothic16.txt`（OFL表示必須。使う場合はリポジトリ内 `assets/fonts/` にコピーせず指示を待つか、REPORTに記載）
- **PATHは新規シェルでないと反映されない場合がある**。フルパスで呼んでもよい

## 実装手順（この順で、各Stepを検証しながら進める）

### Step 1 — パレットと主要スプライト
- `art_src/phase_h/` に共通パレット（32色以内、`.gpl`）を作成
- LibreSprite で制作: 自機（48×64前後、idle 1＋左右バンク各3フレーム）、敵 small（32×48前後、2〜4フレーム）、爆発（64×64×10〜12フレーム）
- 1スプライトあたり最大16色＋透明、3段以上の明暗、濃色アウトライン、AAなし
- `assets/v2/player/`、`assets/v2/enemy/`、`assets/v2/fx/` に等倍PNGで書き出す
- **中間スクショを1枚取り、ユーザーに共有**（ここで一度止まる）

### Step 2 — 背景
- 海タイル＋遠景／中景（2画面分以上のバリエーション）／前景の4層以上、480×640ネイティブ、縦スクロールで継ぎ目ゼロ
- 既存の「青い楕円の雲」「柱の反復」は使わない。夜の海上発電都市／港湾の空気を作る
- `assets/v2/bg/` に書き出し、シーム誤差0を ImageMagick で確認

### Step 3 — サウンド
- LMMS で BGM 1曲（45〜90秒、150BPM前後、3セクション以上、小節単位で正確、シームレスループ）を制作 → `assets/audio/bgm_stage1.ogg`
- SE 3種 `se_shot.wav` / `se_hit.wav` / `se_die.wav`（die は3層以上・0.3〜0.6s、単発ビープ禁止）
- **オシレータ直結合成は禁止**。LMMSプロジェクトは `audio_src/phase_h/` に保存。使用音源とライセンスを `audio_src/phase_h/README.md` に明記
- ffmpeg でラウドネス（-16〜-12 LUFS、True Peak ≤-1 dBTP）とループ境界（先頭/末尾50msのRMS差6dB以内・先頭無音なし）を計測

### Step 4 — プロトタイプ実装
- `prototype/phase-h.html` ＋ `prototype/phase-h.js`
- 480×640 のネイティブ描画（Canvas 2D または Three.js、`NearestFilter`/`imageSmoothingEnabled=false`、整数座標、回転なし）。CSSは `image-rendering: pixelated`、**表示は整数倍（1x/2x）**
- 内容: 背景4層スクロール＋プレイヤー（左右移動・バンクアニメ）＋敵 small が数体流れて弾を撃つ＋爆発シート再生＋弾（ピクセルスプライト）＋BGMループ＋SE3種（入力クリック/キーでAudioContext resume）。ゲームロジックは簡易でよい（本物の当たり判定・スコアは不要）
- 既存の `src/audio.js` のオシレータ関数は**読み込まない**

### Step 5 — 自動検証とレポート
- `tests/phase_h.mjs` を新規作成（Puppeteer。既存 `tests/visual.mjs` の起動方法に倣う）。`docs/PHASE_H_PLAN.md` §4 のチェックリストを全部実装し、各項目 PASS/FAIL と実測値を出力。1つでも FAIL なら exit 1
- 実GPU（`tests/gpu_probe.mjs` の起動オプションを参照）で rAF p95 を計測
- スクショ・スペクトログラム保存
- `docs/PHASE_H_REPORT.md` を作成: 制作手順、使用ツールとバージョン、ソースファイル一覧、音源ライセンス、テスト生ログ、計測値、**未検証点（人の耳・実機等）**
- 関連ファイルをコミット

### Step 6 — 提出前の自己監査
`docs/PHASE_H_PLAN.md` §5 の**即REJECT条件**を1項目ずつ確認し、該当があれば直してから再検証する:
- [ ] Blenderプリミティブレンダ／`assets/stage1`／128px Canvas手続き描画の流用なし
- [ ] 128px拡大や補間ボケがない（2xスクショで2×2ブロックが揃う）
- [ ] 背景が単純リピートに見えない・色数超過なし・フレーム数不足なし
- [ ] `createOscillator` を音声再生コードで使っていない
- [ ] BGM: 45〜90秒、3セクション、-16〜-12 LUFS、True Peak ≤-1、ループ境界数値OK
- [ ] SE3種: 長さ・ピーク・帯域条件OK、区別可能
- [ ] 参照素材（ドドンパチ由来画像・曲）をリポジトリに含めていない
- [ ] テスト生ログと REPORT の内容が一致（捏造なし）
- [ ] `npm run check` と `tests/logic.mjs` が依然 PASS（本体未変更なので当然通るはず。確認する）

## 完了時の最終応答フォーマット（glimmer → ユーザー／監査）
```
PHASE H COMPLETE
- スクショ: tests/phase_h_stage.png / tests/phase_h_stage_2x.png
- 音声: assets/audio/bgm_stage1.ogg (+ spectacle tests/phase_h_bgm_spec.png), se_shot.wav, se_hit.wav, se_die.wav
- テスト: node tests/phase_h.mjs <port> → ALL PASS（ログ: docs/PHASE_H_REPORT.md に転記）
- 主要計測値: p95=…ms / LUFS=… / TP=…dBTP / ループ境界=…
- ソース: art_src/phase_h/, audio_src/phase_h/
- コミット: <hash> <message>（origin/main へ push 済み）
- 未検証（人の耳で確認が必要）: …
- 自己評価: グラフィック〇/5、サウンド〇/5、残課題: …
監査（deepseek1214）へ: docs/PHASE_H_PLAN.md §5 の基準で判定してください。
```

## 行動原則
- **仕様書の数値は最低ライン**。数値を満たすだけでなく「ドドンパチの参考画面を横に置いて恥ずかしくないか」を基準に、時間をかけるべきは背景とBGMに使え
- テストが落ちたらログを読み、原因を特定し、修正して再実行。同じ失敗を繰り返さない
- わからないことは推測で進めず、`--help` や実ファイルで確認する
- 中途半端なまま「完了」と報告しない。Goal の5項目が揃うまで続ける
