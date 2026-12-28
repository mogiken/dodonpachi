# Phase H Goal コマンド（glimmerへ貼る用）

以下をそのまま glimmer の Goal コマンドに貼る。

```
/goal TIDEBREAK の Phase H を完了せよ。

ゴール: docs/PHASE_H_PLAN.md の Phase H（ピクセルアート＋事前レンダ音声への制作パイプライン刷新・縦切り1本）を、docs/PHASE_H_GLIMMER_PROMPT.md の手順どおりに最後まで実装し、監査（deepseek1214）へ提出できる状態にする。

完了条件:
1. docs/PHASE_H_PLAN.md §1 の固定パスに成果物（自機・敵small・爆発シート・背景4層・BGM1曲・SE3種・prototype/phase-h.html）が揃う
2. node tests/phase_h.mjs <port> が ALL PASS（生ログ保存）
3. tests/phase_h_stage.png（480×640）、tests/phase_h_stage_2x.png（960×1280）、tests/phase_h_bgm_spec.png を保存
4. docs/PHASE_H_REPORT.md に制作手順・使用ツール・ソース・音源ライセンス・テスト生ログ・未検証点を記入
5. Phase H の変更のみをコミットし、各Step完了時・30分以上の作業ごと・中間共有前・監査提出前・完了報告前に origin/main へ push（force禁止）。未pushコミットを残さない

制約: あなたは glimmer（作業者）、監査は deepseek1214。src/・game.js・index.html・style.css は触らない（本体統合はAPPROVE後のPhase H-2）。Blenderプリミティブレンダ・既存assets/stage1・128px Canvas手続き描画・オシレータ直結合成は禁止。ドドンパチの素材・曲の流用禁止。止まってよいのは Step1〜2の中間スクショ共有と監査REJECT後の再提出待ちのみ。それ以外の失敗は自分で原因を調べて直し再実行する。テストが通るまで、Goalの5項目が揃うまで続行せよ。

最初に docs/PHASE_H_PLAN.md と docs/PHASE_H_GLIMMER_PROMPT.md を読むこと。
```
