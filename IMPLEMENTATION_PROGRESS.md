# 実装進捗

- 現在: Phase 01–09 統合実装済み（単一 game.js + Blender生成スクリプト）。仕様は STAGE1_PLAN.md。
- 変更: game.js全面リニューアル（固定60Hz、状態遷移、タイムライン、中ボス、ボス3段階、ボム、グレイズ、リザルト）。Blender: tools/blender/build_stage1.py 新規（EEVEE正投影、assets/stage1/へ出力）。音響: WebAudio合成BGM/SE（音源ファイル不要、スロットリング付き）。
- 検証済み: `node --check game.js` OK。Blender 5.3.1 で 7 PNG + manifest.json 生成（EEVEEエンジン名修正、ボス/中ボスの ortho_scale 修正で切り取り解消）。サーバーは 8081 で `/`・`game.js`・`style.css`・`assets/stage1/*` が 200（8080 は別サービス占有のためフォールバック）。
- 修正済み不具合: ボス段階1・2の弾生成が毎フレーム走る問題（lastFire/lastAim ガード）、ボス/中ボス部品の表示サイズ、index.html の TIDEBREAK 表記・FOCUSボタン・絵文字除去、Mキーによるミュート切替。
- 未検証: 実ブラウザでの全プレイ（0–15秒試作、ボス全段階、クリア/ゲームオーバー、リトライ）、スマホ実機、60fps実測。スプライトは箱・板中心の簡素な造形のため、品質向上は今後の課題。
- 2026-12-25: スタートボタン無反応の対策 — Three.js を CDN からローカル同梱 `three.module.js`（1,272,972 bytes）に変更し、モジュール読み込み失敗時はボタンにエラー表示を出すフォールバックを追加。`http://localhost:8081/three.module.js` が 200 を確認。実ブラウザでのクリック確認は未検証。
