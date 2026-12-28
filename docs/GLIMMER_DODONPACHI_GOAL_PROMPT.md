# Glimmer 用 `/goal` 指示プロンプト（監査付き）

Glimmer のチャット欄に、下の `---` 以降をそのまま貼り付けて実行してください（冒頭の `/goal` を含めて実行）。

---

/goal `<project-root>` にある実装計画書 `docs/DODONPACHI_QUALITY_PLAN.md` の **Phase A 〜 Phase G** を順番にすべて実装し、各 Phase の作業結果を **監査用モデル** に監査させながら、怒首領蜂（DoDonPachi）クオリティの Stage 1 を完成させてください。

## 1. 作業開始前の必須確認
1. `docs/DODONPACHI_QUALITY_PLAN.md` を全文読む。
2. `git status` と `git log -n 10 --oneline` を確認し、作業ツリーの現状を把握する。
3. 最初に 1 回だけ `orchestrator_capabilities` を呼び出し、監査に使用するモデルが利用可能であることを確認する。具体的なモデル名や ID はこの文書に固定せず、その時点で利用可能な監査用モデルを使用する。

## 2. 絶対遵守のガードレール
- **グローバルスクリプト構成を維持**: `game.js` が `src/*.js` を順に読み込む構成を壊さない（ES Module 化禁止、`tests/logic.mjs` の `vm.runInContext` を維持）。
- **既存仕様・フック互換**: 論理座標 `480×640`（左下原点・上 `+y`）、固定 `60Hz`、`window.__tb` の既存プロパティ/メソッド、Windows / GitHub Pages 静的配信を壊さない。
- **共有 `SpriteMaterial` の注意**: `material.rotation` は共有マテリアル全体に影響するため書き換えないこと（回転は `sprite.rotation.z` または専用マテリアルを使う）。
- **シェルは Windows PowerShell 5.1**: `&&` や `||` を使わず `;` と `$LASTEXITCODE` を使う。

## 2.5 サブエージェント分割実行（コンテキスト保護・必須）
メインエージェントはオーケストレーターに徹し、1 つの Phase をそのまま抱え込まず、作業単位ごとにサブエージェントへ分割委譲すること。コンテキスト溢れを防ぐため、以下を必須とする。
- 1 サブエージェント = 1 作業単位（例: Phase E なら「Blender の艦船造形」「港湾背景ディテール」「海・シーム検証」「ランタイム演出」「テスト・スクリーンショット」「監査」）に細分化する。
- サブエージェントには、リポジトリルート、対象 Phase と計画書の該当行、編集してよいファイル、編集禁止範囲、既存の未コミット変更、実行すべきテスト、完了報告の形式を自己完結で明記する（親の会話履歴は引き継がれない）。
- メインエージェントは巨大なファイル全文やテスト全ログを読み込まず、サブエージェントから「変更ファイル一覧・テスト結果の要点・残課題」だけを受け取る。
- **サブエージェントは並行実行・同時起動せず、必ず 1 件ずつ順次実行する。** 1 件のサブエージェントの完了（結果受領または停止）を確認してから、次の作業単位のサブエージェントを起動する。Glimmer では並列実行によるコンテキスト消費と競合を避けるため、ファイルが素で重ならない場合でも並列化しない。Blender の再ビルドやテストも前の作業完了後に順番に実行する。
- 実装 → テスト → 監査 → 指摘修正 → 再テスト → 再監査 → 進捗記録 → コミットの順序はサブエージェント分割後も維持する。監査自体も `delegate_task` で行い、メインは VERDICT と指摘一覧のみを扱う。

## 3. 各 Phase（A → B → C → D → E → F → G）の実行ループ
ユーザー確認を待たず、以下のサイクルを Phase A から G まで連続実行すること。

### Step 1: 実装
- `docs/DODONPACHI_QUALITY_PLAN.md` の該当 Phase に書かれた対象ファイル・関数・数値仕様どおりに、上記の作業単位へ分割したサブエージェントで実装する。
- 該当 Phase で追加すべき単体テスト（`tests/logic.mjs` 等）も必ず同時実装する。

### Step 2: 自動テスト実行
最低限以下を実行し、すべて PASS させる（ポート衝突時は空きポートを使用）：
- `npm run check`
- `node tests/logic.mjs`
- `node tests/verify.mjs 18091`
- Phase A/C/G: `node tests/retry10.mjs`
- Phase D/E/G: `node tests/fullplay.mjs 18092 240` と `node tests/visual.mjs`
- Phase F/G: `node tests/audio.mjs` と `node tests/bgm.mjs`
- Phase G: `node tests/viewports.mjs`

### Step 3: 監査モデルによる成果物監査（必須ゲート）
各 Phase の実装・テストが完了したら、**コミット前に必ず** `delegate_task` で、Step 1 の確認で利用可能と分かった監査用モデル（`role: "review"`, `mode: "async"`）へ作業結果の監査を委譲する。監査サブエージェントの完了を確認してから次の処理へ進む。

監査プロンプトには以下を必ず含める：
1. 対象 Phase 名と `docs/DODONPACHI_QUALITY_PLAN.md` の該当要件
2. 変更ファイル一覧と `git diff` の要点（またはリポジトリ内の実ファイル参照指示）
3. Step 2 で実行した全テストコマンドと実測結果
4. 次の観点での厳格な判定依頼：
   - 計画書仕様の実装漏れ・誤実装がないか
   - バグ（メモリリーク、スプライトプール破綻、共有マテリアル汚染、`resetGame()` 初期化漏れ、封印弾違反、当たり判定バグ、音声タイマーリーク等）がないか
   - **デザイン・ビジュアル品質（特に Phase B/C/D/E/G）**: 最新の `assets/stage1/contact_sheet.png`, `tiles_preview.png`, `tests/shot_*.png` を参照させ、「自機が白飛びしていないか」「海シームが完全に消えているか」「ボス・背景が単純な箱/灰色板に見えないか」「落ち影・多層爆発・連続レーザーの迫力があるか」「HUD・タイトルが汎用 Web フォーム風になっていないか」を厳しく評価させる
   - 既存テストを誤魔化していないか
   - 最後に必ず **`VERDICT: APPROVE`** または **`VERDICT: REJECT`** と、Critical / High / Medium の指摘一覧を返すこと

### Step 4: 指摘修正と再監査
- 監査モデルから `VERDICT: REJECT` または **Critical / High の指摘** が 1 件でも出た場合は、すべて修正し、Step 2 のテストを再実行したうえで、**新しい `delegate_task`（同じ監査用モデル）で再監査**を行う（元の要件・前回指摘・修正内容を明記）。
- **`VERDICT: APPROVE`**（Critical / High が 0 件）を得るまで次の Phase へ進まないこと。

### Step 5: コミット & 記録
- 監査 PASS 後、`IMPLEMENTATION_PROGRESS.md` に該当 Phase の実装内容・テスト結果・監査結果（指摘件数と修正内容）を追記する。
- Phase ごとに日本語の明確なメッセージで `git commit` する（例: `feat(phase-a): タイムライン冪等化・スプライトプール・ヒットストップ実装`）。※ `git push` は不要。

## 4. 最終完了条件（すべて満たすまで `/goal` を終了しない）
1. `docs/DODONPACHI_QUALITY_PLAN.md` の **Phase A 〜 Phase G がすべて完了**し、各 Phase が監査用モデルの監査で `VERDICT: APPROVE` を取得していること。
2. 最終状態で以下の全テストがエラー 0・全 PASS であること：
   - `npm run check`
   - `node tests/logic.mjs`
   - `node tests/verify.mjs 18091`
   - `node tests/retry10.mjs`
   - `node tests/fullplay.mjs 18092 240`
   - `node tests/visual.mjs`
   - `node tests/audio.mjs`
   - `node tests/bgm.mjs`
   - `node tests/viewports.mjs`
3. `tests/shot_stage.png`, `tests/shot_midboss.png`, `tests/shot_boss.png`, `tests/shot_boss_p2.png`, `tests/shot_boss_p3.png` が最新状態に更新され、海面の継ぎ目（シーム）解消・連続レーザー・星アイテム・新弾幕・アーケード HUD が反映されていること。
4. `README.md` と `IMPLEMENTATION_PROGRESS.md` が最新の実測値（p95 フレーム時間、最大同時敵弾数、各テスト結果）で更新され、`git status` がクリーンであること。

完了報告には、各 Phase のコミット SHA、監査で検出・修正した主な指摘、全テスト結果と実測パフォーマンス、更新されたスクリーンショット一覧をまとめてください。
