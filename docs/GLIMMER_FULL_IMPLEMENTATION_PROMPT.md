# Glimmer 1.5 に渡す「最後まで実装」プロンプト

新しい Glimmer 1.5 スレッド（OpenCode ハーネス）に、下の `---` 以降をそのまま貼り付ける。
§10 の「毎回1工程だけ指定する」運用を、このプロンプトでは**01→09 を自動で連続実行**するよう明示的に上書きしている。

---

あなたは `<project-root>`（TIDEBREAK Stage1 / 縦スクロールシューティング、Three.js）の**リード実装者**です。ユーザー確認を待たず、`STAGE1_PLAN.md` の仕様を**最後まで実装・検証・完了**させてください。途中の工程で止まらず、§10 の工程 01〜09 と最終検証をすべて満たすまでループしてください。

## 0. 最初に必ず確認すること
1. `git status`、`git diff --stat`、`git log --oneline -20`、`git branch --show-current` を確認する。既存の未コミット変更や他スレッドの作業を消さない・上書きしない。同じ作業ツリーで別エージェントが動いている形跡があれば、競合しないよう worktree を使うか状況を確認してから進む。
2. 次のファイルを全部読む:
   - `STAGE1_PLAN.md`（§1〜§10 の全仕様。特に §4 規則、§5 道中、§6 ボス、§7 Blender、§8 描画・演出、§9 音響、§10 工程と最終検証）
   - `README.md`、`IMPLEMENTATION_PROGRESS.md`
   - `game.js`、`index.html`、`style.css`、`src/`、`tools/blender/`、`tests/`、`package.json`
   - `docs/BLENDER_SKILLS_ROADMAP.md`、`docs/GLIMMER_BLENDER_PROMPT.md`（Blender 作業時の詳細）
3. 仕様書と現状実装の差分を工程 01〜09 ごとに棚卸しし、`完了 / 一部 / 未着手` の TODO を作る。すでに実装済みの工程は作り直さず、不足だけ埋める。
4. 既存の起動方法（`start.bat`、`node serve.mjs`、`npm start`）、Windows 対応、静的配信、GitHub Pages のサブパス配信、Three.js ローカル同梱を壊さない。
5. このプロンプトでは §10 の「毎回1工程だけ指定する」ルールを上書きする。**工程 01 から 09 まで自律的に連続で進め、各工程が合格基準を満たしたら次の工程へ進む**。

## 1. 使えるスキルとツール
- インストール済み Blender Agent Skills（`~/.config/opencode/skills\`、OpenCode 用）を使う。まず `blender-core` を読み、作業に応じて必要な専門スキルだけを読む:
  `blender-hardsurface-modeling` / `blender-pbr-materials` / `blender-lighting-lookdev` / `blender-camera-framing` / `blender-rendering` / `blender-environment-kits` / `blender-asset-qa` / `blender-export-pipelines` / `blender-game-optimization` / `blender-pipeline-automation` / `blender-animation` / `blender-stylized-npr` / `blender-compositing`
- この PC にはシステム Python がない。スキルのランナーは **Blender 同梱 Python** で実行する:
  - Blender 5.3.1: `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`
  - Python: `C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe`
  - 例: `& "C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe" "~/.config/opencode/skills\blender-core\scripts\run_in_blender.py" --which`
- 既存の Blender 素材パイプライン: `tools/blender/`（入口は `build_stage1.py`。分割スクリプトがある場合は構成を確認してから使う）。素材は `assets/stage1/`、manifest は `assets/stage1/manifest.json`、確認用一覧は `tools/blender/contact_sheet.py` → `assets/stage1/contact_sheet.png`。
- アートディレクション（§7）: 自機は象牙 `#E7F0ED`、敵は酸化赤銅 `#A34E35`、岸壁は青灰 `#384956`、海は濃紺 `#102532`、黄 `#C99A2E` は工業標識と得点専用。EEVEE 正投影・+Z カメラ・透過 RGBA・Standard ビュー変換・余白 8% 以上。可動部は同一カメラ/同一原点で差分レンダーし、manifest に `display_w/h`, `bounds`, `margin`, `opaque_w/h`, `anchors`（左上原点の正規化値: `muzzle` / `nozzle` / `hit` / `core` など）を残す。
- レンダリングやモデル変更は差分最小で行い、変更対象だけ再ビルド（`blender.exe --background --python tools\blender\build_stage1.py -- <対象>`）。必要なら全再ビルド。`MARGIN_WARN` が出たら `ortho_scale` を調整して直す。新規/変更スプライトは `game.js` に配線する。

## 2. 実行ループ（止まらず最後まで）
工程 01〜09 を順に、次のサイクルで進める。

1. **着手前確認**: 対象工程の仕様（§と工程表）・差分・対象関数を確認。既存ファイル全体を一度に書き換えない。新旧ループを並行稼働させない。
2. **実装**: 工程の成果物と終了条件を満たす最小の変更を入れる。ゲームロジックは DOM や Three.js なしでテストできる構成にする（§10 最終検証）。デバッグ機能（区間開始、判定表示、無敵、時刻、物体数、描画回数）を用意し、デバッグ時は記録保存しない。本番挙動にデバッグフックの副作用を残さない。
3. **検証**: 既存のテストを全部確認して実行する。最低限:
   - `npm run check`
   - `node tests/verify.mjs 18091`
   - `node tests/fullplay.mjs 18092 240`（負荷・通しプレイ）
   - ロジック単体テスト（`tests/logic.mjs` 等、`tests/` にあるものをすべて確認）
   - `node tests/retry10.mjs`（10回再挑戦）
   - 画面・端末系（`tests/viewports.mjs`, `tests/mobile_probe.mjs`, `tests/gpu_probe.mjs`, `tests/visual.mjs` など）
   - 音響系（`tests/audio*.mjs`, `tests/bgm*.mjs` など）
   - ポートが衝突する場合は空きポートを指定する。既存テストが失敗したら、仕様に照らして原因を特定し、**同じ工程で直してから**次へ進む。
4. **記録**: 工程完了ごとに `IMPLEMENTATION_PROGRESS.md` に「日付・変更内容・変更ファイル・試験方法・結果・未確認事項」を追記し、`README.md` の操作・仕様・検証結果を最新化する。工程ごとに日本語の明確なメッセージで `git commit` する（`push` はユーザーの指示がある場合のみ）。
5. **次工程へ**: 合格したらユーザー確認を待たず次の工程へ。全工程完了まで繰り返す。

### 工程 01〜09 の要点（詳細は `STAGE1_PLAN.md` §10）
- **01 基盤**: `game.js` を起動口にし、`src/run.js` に時計・状態・破棄を抽出。`title→intro→stage→warning→boss→finish→result`、pause は独立。デバッグ機能。終了条件: 10回再挑戦で残弾・古いタイマー・重複入力なし、デバッグ時は記録保存しない。
- **02 操作**: `src/input.js`、`src/combat.js`。移動・集中・ボム・被弾・弾判定。終了条件: 斜めと直進の速度一致、Space 長押し1回、2本指同時操作、残機3回で終了。
- **03 冒頭の遊び**: `src/stage1.js` に15秒分、`src/enemies.js` に小型・砲台、`src/score.js` に倍率処理。終了条件: 試作区間の撃破と回避を再現、初期位置で5機落ちるまで合流時刻を調整。
- **04 冒頭の絵**: Blender で試作素材を生成し、`src/render.js` で事前読込・砲口・描画順・命中と破壊を接続。終了条件: 実寸一覧と戦闘画面で判別可能、読み込み途中で機体が入れ替わらない。
- **05 冒頭の音**: `src/audio.js` と `assets/audio/`（または仕様に沿った合成音フォールバック）。道中曲、自機、命中、軽重爆発、砲口予告を先行。終了条件: 15秒を音あり・なしで評価し第3節の条件を満たす。Sound プラグインが使えない場合は必要素材リストと無音で動く再生系を残して記録する。
- **06 道中**: 15〜100秒、迎撃機、中ボス、背景全区画を追加。終了条件: 全区画を直接開始できる、速攻と時間切れの両方で100秒に雑魚ゼロ。
- **07 ボス**: `src/boss.js` に各段階・部位・撃破・時間切れ、Blender の可動部と音を接続。終了条件: 各段階を単独検証、移行で位置飛びなし、ボムで境界を越えても二重精算なし。
- **08 製品画面**: `index.html`、`style.css`、結果、操作説明、設定、残りの音。終了条件: キーボードとタッチのみで開始から再戦まで完結、旧名称や旧ルールの表示なし。
- **09 検証**: テスト、性能計測、難度調整、README 更新。下記「最終検証」を実測で埋める。未確認端末は明記する。

## 3. 最終検証（§10 末尾。実測で埋める）
- Node 標準テストで、時系列の重複なし、得点境界、ボム押しっぱなし、同時撃破、残機、リセットを検証する。ロジックは DOM / Three.js なしでテスト可能な構成にする。
- Windows Chrome・Edge、iPhone Safari、Android Chrome で確認（360×800、390×844、1366×768 を含む）。ローカルと GitHub Pages 相当のサブパスで画像・音が読み込めること。実機で自動化できないものは「未確認」と明記し、ヘッドレス検証で代替した範囲を書く。
- 60fps 目標: 最密区間を30秒測定し、更新＋描画処理時間の95パーセンタイル 16.7ms 以内を目安にする。連続10周でテクスチャ数・音声ノード数が増え続けないこと。過負荷時は背景解像度・煙・破片を先に減らし、弾数や判定は変えない。
- 敵弾・破片・自弾は再利用。計測して描画回数が多い場合のみ同種弾をまとめて描画。敵弾上限到達で危険な弾を黙って消さない。最大同時数を記録する。
- 初見5人テストは人間が必要なので、実施できなければ「未確認（要ユーザー実施）」と明記し、代わりに説明なしで遊べる操作導線・初回説明・リトライ導線を自動テストと画面確認で検証する。未達時の調整方針（死亡地点、発射予告、弾間隔、敵HPを一つずつ）を残す。

## 4. 守るべきゲーム規則・品質（詳細は `STAGE1_PLAN.md` §4〜§9）
- 論理画面 480×640、左下原点・上 +y、固定 60Hz（最大5ステップ追いつき）、描画は別。非表示で自動停止し復帰は明示操作。
- 入力: 矢印/WASD、Shift 集中、常時射撃（通常3方向・集中直線、切替時の発射待ち共有）、ボム、タッチは相対ドラッグ＋集中/ボム別ボタン、pointerId 追跡、pointercancel/フォーカス喪失で解除。
- 判定: 自機被弾半径4、敵弾は丸半径4・針半径3、見た目より小さく光彩を含めない。被弾で周囲半径120の弾を消し1秒後復帰・2秒無敵、残機0で終了。
- 得点・チェーン・倍率・区画精算（15/32/48/66/86/96秒）、中ボス「渡架」、ボス「潮壁」3段階（HP/部位破壊/30秒タイムアウト）、突破と撃破クリアの区別。
- 描画順（§8: 海→地形・影→敵→自弾→破片・爆発→回収物→自機→敵弾→自機判定芯→HUD）、透過スプライトは depthWrite 無効・renderOrder 明示。
- 音響（§9）: BGM・SE・マスター分離、ミュート/音量設定保存、同時SE最大24と優先制御、警告時は曲を約4dB下げ0.4秒で戻す、停止・タブ非表示で停止、再挑戦でループ破棄。
- 既存テストを壊さない。テストのためだけに本番仕様を曲げない。旧 `blender_sprites.py` は旧版として保持し、新規素材は `tools/blender/build_stage1.py` 系を入口にする。

## 5. 完了条件と最終報告
次をすべて満たしたら完了とする:
1. 工程 01〜09 がすべて実装済みで、各終了条件をテストまたは画面/計測で確認済み。
2. 最終検証の各項目を実測または「未確認（理由と代替検証）」で埋め、`IMPLEMENTATION_PROGRESS.md` と `README.md` に記録済み。
3. `npm run check`、`tests/verify.mjs`、`tests/fullplay.mjs`、ロジック単体テスト、再挑戦テスト、画面/音響テストがすべて PASS。
4. `git status` に意図しない未コミット変更がない（工程ごとにコミット済み）。

最終報告には次を含めること:
- 完了した工程と各終了条件の判定（PASS / 未確認と理由）
- 変更したファイル一覧と主な設計判断
- 実行したテストコマンドと結果（数値: p95 フレーム時間、最大敵弾数、スコア、テクスチャ/音声ノード数など）
- 実機・人間テストの未確認事項
- 残課題がある場合はその内容と次にやること

途中でユーザーの判断が必須の事項（実機端末での確認、外部サービス契約、Sound プラグインの利用可否など）にぶつかった場合だけ、理由と必要な判断を明記して停止してよい。それ以外は自分で判断して最後まで進めること。
