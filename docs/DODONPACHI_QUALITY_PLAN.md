# TIDEBREAK Stage 1 — 怒首領蜂クオリティ到達 実装計画書（Glimmer 作業対応版）

作成日: 2026-12-26
対象リポジトリ: `<project-root>`
前提: 既存の `STAGE1_PLAN.md` および `docs/GAME_QUALITY_PLAN.md`（Phase 6〜10）は実装済みだが、実コードおよび実機スクリーンショット（`tests/shot_*.png`）の監査の結果、**『怒首領蜂（DoDonPachi）』のアーケード品質には未達**である。

本計画書は、軽量モデル（Glimmer）でも迷わず・既存機能を壊さず・段階的に怒首領蜂クオリティへ引き上げられるよう、**ファイル単位・関数単位・数値仕様・検証コマンド**を明記した 7 フェーズ（Phase A〜G）の実装計画である。

---

## 0. 現状監査サマリー（なぜ怒首領蜂に未達か）

1. **背景の継ぎ目と奥行き不足**: `tests/shot_stage.png` / `shot_boss.png` で `sea.png` に明確な縦横の市松シームが発生している。海面エフェクト・雲パララックス・区画切替のフェードがない。
2. **ショット＆レーザーの迫力不足**: 通常弾は細い 3 発固定でパワーアップもオプション（ビット）もない。集中射撃（`src/combat.js`）は細い楕円弾を 0.05s 間隔で飛ばすだけで、怒首領蜂の代名詞である「太く眩しい連続レーザー柱＋敵表面で炸裂する着弾オーラ」になっていない。
3. **破壊の快感・稼ぎループの弱さ**: 敵ヒット時の装甲白フラッシュ・ヒットストップ・ボス撃破時のスロー＋多段爆発＋沈降演出が未実装（`finishSequence()` が 2.8s 静止するだけ）。弾消し→大量の星アイテム変換→磁力高速吸引（ジャラジャラ回収）とスコアポップアップがない。
4. **弾幕の単調さ**: 弾種がピンク丸と黄色針の 2 種のみで、青/赤/紫の交差弾幕や緩急が乏しい。ボス Phase 2 の開口部予告ガイド（0.7s 前）が未描画。
5. **残存バグ**: `src/stage1.js`（L11, L20, L23）で `ev(..., () => formation(...))` が実行時に `timeline.push` しており、リトライ時にタイムラインが増殖する経路が残っている。また `bullets`/`ebullets`/`particles`/`pickups` は `new THREE.Sprite()` を毎回生成しており真のプールになっていない。
6. **音響と HUD**: `src/audio.js` は 8 分音符の単純な三角波/サイン波ループで CAVE 系シンセロックの疾走感がなく、HUD も汎用 Web 枠でアーケード感（大型 HIT カウンター、WARNING 帯、ボス残フェーズ表示）が不足。

---

## 1. 絶対遵守のガードレール（Glimmer 向け制約）

1. **グローバルスクリプト構造を維持**: `game.js` が `src/*.js` を順に読み込む方式を変えない（ES Module 化すると `tests/logic.mjs` の `vm.runInContext` が壊れる）。
2. **既存テスト・フックを壊さない**: `npm run check`、`node tests/logic.mjs`、`node tests/verify.mjs 18091`、`node tests/retry10.mjs`、`node tests/fullplay.mjs 18092 240` を各 Phase 終了時に必ず PASS させる。`window.__tb` の既存プロパティ・メソッドは後方互換を保つ。
3. **論理座標・固定 60Hz を厳守**: 論理画面 `480×640`（左下原点・上 `+y`）、固定 `1/60s` ステップ、自機被弾半径 `4`、敵弾判定半径（丸 `4` / 針 `3` / 大弾 `6`）を維持。
4. **描画順（renderOrder）規約**:
   - `0`: 海（`z=-3`）
   - `1`: 地形・岸壁・中央構造物（`z=-2.5〜-2`）
   - `1.5`: 海面泡・パララックス雲（`z=-1.5`）
   - `2`: 自機ショット・オプション・レーザー柱（`z=1.5〜2`）
   - `3`: 敵機・ボス（`z=0`）
   - `4`: 破片・爆発・レーザー着弾オーラ・煙（`z=3`）
   - `5`: 星アイテム・パワーアップ・隠し蜂（`z=2.5`）
   - `6`: 自機・バーニア炎（`z=0.5`）
   - `10`: 自機判定リング（`z=5`）
   - `11`: 敵弾・自機判定芯・ボス予告ガイド（`z=1〜6`）
5. **1 Phase = 1 コミット**: 各 Phase 完了時に必ずテストを実行し、全 PASS してから日本語で明確なコミットメッセージを残す。

---

## 2. Phase 別詳細実装仕様

### Phase A: 残存バグ根絶・スプライトプール・ヒット感基盤
**対象ファイル**: `src/stage1.js`, `src/render.js`, `src/combat.js`, `src/run.js`, `src/boss.js`, `tests/logic.mjs`

1. **タイムライン完全冪等化（`src/stage1.js`）**
   - `ev(5.5, ()=>formation(...))`, `ev(t+2, ()=>formation(...))`, `ev(t, ()=>formation(...))` のように **`ev()` の中で `formation()` を呼ぶ記述をすべて廃止**し、トップレベルで直接 `formation(...)` を呼ぶ形に修正する。
   - `buildTimeline()` 完了時に `timeline.sort((a,b)=>a.t-b.t)` を実行する。
   - 検証: `tests/logic.mjs` に「タイムライン全イベント発火後に `timeline.length` が変化しないこと」「`resetGame()` を 10 回繰り返しても `timeline.length` が完全一致すること」を追加。
2. **スプライトプール実装（`src/render.js`, `src/combat.js`, `src/run.js`）**
   - `src/render.js` に `var spritePool = [];` と以下を追加：
     - `acquireSprite(mat, scaleX, scaleY, z, renderOrder)`: `spritePool.length ? spritePool.pop() : new THREE.Sprite(mat)` を使い、`m.material = mat; m.scale.set(scaleX, scaleY ?? scaleX, 1); m.position.z = z; m.renderOrder = renderOrder; m.visible = true; m.rotation.z = 0;` を設定して `scene.add(m)`（※共有 `SpriteMaterial` の `material.rotation` は全スプライトに波及するため絶対に書き換えないこと。針弾など回転が必要な場合は `m.rotation.z` か専用マテリアルを使う）。
     - `releaseSprite(m)`: `if (!m) return; m.visible = false; scene.remove(m); if (spritePool.length < 600) spritePool.push(m);`
   - `spriteMatAdditive(t)`: `new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })` をキャッシュするヘルパーを追加。
   - `bullets`, `ebullets`, `particles`, `pickups` の生成・破棄をすべて `acquireSprite` / `releaseSprite` に置換する（`clearEntities()` も含む）。
3. **敵ダメージ白フラッシュ & ヒットストップ（`src/run.js`, `src/boss.js`, `src/enemies.js`）**
   - 敵オブジェクトに `flashT: 0` を追加。被弾時に `e.flashT = 0.05` を設定。
   - `enemyUpdate` または `run.js` 内で `e.flashT > 0` の間、敵の位置に半透明白オーバーレイまたは `e.mesh.material` 一時差し替え（個別マテリアル化を避けるため、敵の位置に `hitFlash` 用の `AdditiveBlending` 白円を敵半径サイズで 1 フレーム重ねる方式が軽量で安全）で明確に白明転させる。
   - `var hitStopT = 0;` を追加。中ボス撃破・ボスフェーズ移行時に `hitStopT = 0.05`、ボス最終撃破時に `hitStopT = 0.12` を設定し、`hitStopT > 0` の間はゲームロジック更新を止めて `hitStopT -= dt` のみ進める（描画とカメラ揺れは継続）。

**完了条件**: `npm run check` & `node tests/logic.mjs` & `node tests/retry10.mjs` 全 PASS。

---

### Phase B: 怒首領蜂式パワーアップ・オプション（ビット）・連続集中レーザー
**対象ファイル**: `src/render.js`, `src/combat.js`, `src/run.js`, `src/boss.js`, `src/enemies.js`, `src/score.js`, `tests/logic.mjs`

1. **ショットパワーアップ（Lv1〜Lv4）**
   - 状態変数 `var powerLv = 1;`（最大 4、`resetGame()` で `1`、被弾時は `Math.max(1, powerLv - 1)`）。
   - パワーアップアイテム（`kind: 'power'`、赤金 `P` バッジ）を道中の大型/編隊ラスト機（`stageT = 10, 26, 54, 76` の補給機または砲台撃破）からドロップ。取得で `powerLv < 4 ? powerLv++ : addScore(2000)`、`banner('POWER UP')`。
   - 通常射撃（0.08s 間隔、速度 920px/s、Additive グロー付き）：
     - `Lv1`: 3 方向（0°, ±10°、各 10dmg）
     - `Lv2`: 5 方向（0°, ±7°, ±15°、各 9dmg）
     - `Lv3`: 5 方向＋左右ビットから前方直進バルカン（各 8dmg）
     - `Lv4 (MAX)`: 7 方向（0°, ±5°, ±11°, ±18°）＋左右ビット 2 連バルカン（画面を覆う怒首領蜂ワイドショット感）
2. **オプション（ビット）2 機追従**
   - 自機左右に 2 機の小型ビット（`optionMeshes[0..1]`、青白発光コア＋金属翼、サイズ 22px）を配置。
   - 通常時は自機から `dx = ±34, dy = -6`、フォーカス時は滑らかに（線形補間 `lerp` 係数 `0.25/frame`）`dx = ±14, dy = +14` へ収束する。
3. **真の連続集中レーザー（CAVE スタイル）**
   - `player.focus && player.alive` の間、単発弾を飛ばすのではなく**連続レーザー柱**を描画・判定する：
     - **判定**: 毎 0.05s ごとに、自機 `x` を中心とした幅 `18px`（`Math.abs(e.x - player.x) <= e.r + 9` かつ `e.y > player.y`）にいる**最も手前（`y` 最小）の敵** 1 体に `22 + powerLv * 3` ダメージを与え、着弾点 `hitY = e.y - e.r * 0.5` を算出（敵がいなければ `hitY = H`）。
     - **見た目**: `player.y + 18` から `hitY` までを縦に引き伸ばした `AdditiveBlending` レーザー柱（外側シアン `#00e5ff` 幅 `16 + powerLv * 2`px、内側白コア幅 `6`px、脈動 `±2px`）を毎フレーム表示。
     - **着弾オーラ**: 敵に命中中は `(player.x, hitY)` に回転・脈動する巨大なシアン〜白の着弾フレア（サイズ `52px`、`AdditiveBlending`）＋左右へ飛び散る青白火花パーティクルを発生。
     - フォーカス解除・死亡・ポーズ時は即座にレーザー柱と着弾オーラを非表示にする。
   - 切替時の発射待ち `shotT` は共有し、Shift 連打による DPS 増大を防止する。

**完了条件**: `tests/logic.mjs` にパワーアップ Lv1→4、被弾時パワー低下、連続レーザーの最前面敵単体ヒットと幅判定のテストを追加し PASS。

---

### Phase C: 星アイテム磁力回収・弾消しボーナス・多段爆発・ボス演出完成
**対象ファイル**: `src/combat.js`, `src/boss.js`, `src/run.js`, `src/enemies.js`, `src/render.js`

1. **星アイテム（金メダル）システム＆磁力吸引**
   - `spawnStars(x, y, count, big=false)` を実装：敵撃破時に放射状初速（`dy: +60〜+140`, `dx: -90〜+90`）で飛び出し、重力（`dy -= 260 * dt`、終端速度 `-110`）で落下する輝く金色星スプライト（`AdditiveBlending`、`drawStar`）。
   - ドロップ数: `small`: 2 個、`interceptor`: 6 個、`turret`: 8 個、`midboss`: 24 個、`boss` 段階撃破: 32 個。
   - **弾消し→星変換**: ボム発動時、砲台/部位破壊のオーナー弾消去時、ボスフェーズ移行時、ボス最終撃破時に、消去される敵弾すべての位置に `spawnStars(b.x, b.y, 1)` を生成する（怒首領蜂の最大の快感要素）。
   - **磁力吸引**: 自機が生存中、自機との距離が `180px` 以内、または自機が画面上部（`player.y > 460`）、または `state === 'finish'` / ボム無敵中（`player.inv > 0`）の場合、星アイテムは速度 `520px/s` で自機へ向かって高速ホーミング吸引される。回収距離 `24px`、得点 `50 * mult`（`big` は `200 * mult`）。
2. **フローティングスコアポップアップ**
   - 軽量な 2D オーバーレイ Canvas（`#fxCanvas`, `480×640`, `pointer-events: none`）を `#wrap` 内に重ね、敵撃破時（`+800`, `+5000`）や大星回収・パワーアップ・隠し蜂取得時に上昇フェードする等幅スコア数値を描画する（最大同時 30 件、配列プール管理）。
3. **ボス Phase 2 開口部予告ガイド（`src/enemies.js`, `src/render.js`）**
   - Phase 2 の針弾列発射 `0.7s` 前（`p1WarnRow` 発火時）に、次の安全地帯中心 `c`（幅 `±36px`）の両側を明るく照らす縦の警戒帯（危険領域に薄い赤帯、安全通路に細いシアンガイド線）を `fxCanvas` に `0.7s` 間描画する。
4. **ボス決着演出（`finishSequence()` の刷新）**
   - `state === 'finish'` に入った瞬間：
     - `finishSlowT = 0.8` の間、演出用スローモーション（`dtScale = 0.35`）を適用。
     - 0.0s〜2.0s の間、`0.14s` おきにボス本体周辺のランダム座標で大小の連鎖爆発（橙白火球＋黒煙＋衝撃波＋`se('dieHeavy')`＋`shake = 4`）を計 12 回発生。
     - 2.0s で画面一瞬の白フラッシュ（`fxCanvas` 全体白アルファ `0.65 → 0` over `0.4s`）＋大衝撃波、ボススプライトを縮小・暗化しながら海へ沈降させ、2.8s 後にリザルトへ遷移する。

**完了条件**: `tests/logic.mjs` に弾消し→星変換、磁力吸引、ボス決着時の残存エンティティ挙動テストを追加し PASS。`tests/visual.mjs` でボス撃破・星回収を確認。

---

### Phase D: 弾幕コレオグラフィ刷新・弾種拡充・隠し蜂アイテム
**対象ファイル**: `src/render.js`, `src/enemies.js`, `src/stage1.js`, `src/boss.js`, `src/run.js`

1. **高コントラスト CAVE 風 5 弾種（`src/render.js`）**
   - すべての敵弾は「黒極細縁取り＋鮮烈カラーリング＋純白中心芯」で背景から圧倒的に浮く設計にし、サイズと当たり判定を明確に分離する：
     - `orb`（ピンク丸、見た目 22px、判定半径 4）: 標準狙い弾・扇弾
     - `orb_blue`（シアン青丸、見た目 22px、判定半径 4）: 固定交差弾・螺旋弾（ピンクと交互に撃つことで視覚的リズムを生む）
     - `needle`（黄白針弾、見た目 14×34px、判定半径 3）: 高速直線・放水カーテン
     - `ring`（赤橙リング弾、見た目 26px、判定半径 4.5）: 中ボス・ボスのアクセント連射
     - `big`（赤紫大弾、見た目 34px、判定半径 6）: ボスの重い決め弾
2. **中ボス・ボス弾幕の怒首領蜂風コレオグラフィ強化（`src/enemies.js`）**
   - 封印ルール（画面外・自機より下・自機 80px 以内は発射禁止）と「必ず明確な回避レーンがあること」を維持しつつ、見た目の美しさと密度を強化：
     - **中ボス「渡架」**: 左右砲台が交互に `orb`（ピンク 7 発・扇幅 72°・速度 110）と `orb_blue`（青 6 発・扇幅 66°・速度 95）を交差発射。中央コアは 2.8s ごとに `needle` 3 連狙い（速度 145）。
     - **ボス Phase 1（外壁）**: 左右 1.2s 差でピンク 9 発扇（速度 115・間隔 11°）と青 8 発扇（速度 98・間隔 11°、半拍ずらしのワインダー感）を発射。中央コアは 2.6s ごとに `big` 1 発＋`orb` 3 発の狙い撃ち。
     - **ボス Phase 2（放水）**: 針弾列（速度 135、隙間 ±38px、0.7s 前ガイド付き）の合間に、コアから低速の青 12 方向リング（速度 78、回転オフセット付き）を重ね、左右移動と縦抜けの気持ちよさを両立。
     - **ボス Phase 3（炉心）**: 水平往復しながら、`4.5s` 周期でピンク 11 発扇＋青 10 発扇の交差 3 連波（角度 `-8/0/+8°` 回転）→ `2.4s` 予告 → 固定角 `needle` 5 連狙い（0.12s 間隔、速度 155）。
3. **隠し蜂アイテム（×3 箇所）**
   - Stage 1 の 3 箇所（`t = 18s, x = 135` / `t = 55s, x = 345` / `t = 80s, x = 240`）に隠し蜂トリガーを配置。
   - プレイヤーが集中レーザーを 0.25s 以上当てると黄金の蜂アイコン（`kind: 'bee'`）が出現し、取得で `+10,000 × mult`＋チェーン `+15`＋`banner('BEE BONUS!')`＋専用チャイム。

**完了条件**: `tests/fullplay.mjs 18092 240` で最密区間の最大同時敵弾数を記録（目安 40〜120 発、フレーム時間 p95 <= 16.7ms）、`tests/logic.mjs` で封印ルール・隠し蜂テスト PASS。

---

### Phase E: アートディレクション＆ビジュアル全面刷新（Blender 造形・背景高密度化・落ち影・多層爆発）
**対象ファイル**: `tools/blender/core.py`, `tools/blender/materials.py`, `tools/blender/ships.py`, `tools/blender/structures.py`, `tools/blender/env.py`, `src/render.js`, `src/combat.js`, `src/run.js`

現状のデザインが「白飛びした板・レゴ風の単純箱・スカスカな灰色の岸壁・丸粒だけの爆発」に見える問題を、**CAVE プリレンダー 3D アーケード品質**へ根本から引き上げる。

1. **Blender ライティング＆マテリアル刷新（`tools/blender/core.py`, `materials.py`）**
   - フラットな真上照明を廃止し、**斜め 40° からの硬い太陽光キーライト（明確な陰影と落ち影）＋冷色シアン系リムライト＋深めのアンビエントオクルージョン**へ変更。
   - 象牙白 `IVORY` の白飛び（`#FFFFFF` ベタ塗り化）を防止するため、キーライト強度と露出を調整し、白装甲のパネル段差・溝・エッジハイライトがはっきり読めるコントラストにする。
2. **自機・敵・ボスの重厚メカ造形刷新（`tools/blender/ships.py`）**
   - **自機（`build_player`）**: のっぺりした白板を廃止。シャープな前進翼＋カナード翼＋段差装甲パネル（濃い青灰の溝）＋立体インテーク＋青く反射するキャノピー＋赤/金の戦術マーキング＋機体後部の双発ノズルを追加し、一目でエース戦闘機と分かる高密度シルエットにする。
   - **中ボス「渡架」・ボス「潮壁」**: 細長い横一文字のレゴ棒シルエットを廃止し、**縦方向にも厚みと威圧感のある重装甲海上要塞**へ刷新：
     - 多層段差装甲・斜めカットのウィングガード・排気ダクト・冷却フィン・レーダー・二重砲身ターレット・装甲スリットから覗く赤熱炉心を追加。
     - **`boss_phase2`**: 左右外壁が外へ展開し、放水ノズル群が明確に露出するシルエット変化。
     - **`boss_phase3`**: 中央装甲がパージされ、巨大な高出力リアクターコアとエネルギーリングが剥き出しになる劇的な形態変化。
   - **小型敵・迎撃機・砲台**: パネル分割・砲身マズルブレーキ・センサー赤点・エンジン発光を追加。
   - 変更後は必ず Blender で再ビルド（`build_stage1.py`）し、`contact_sheet.png` で `MARGIN_WARN` ゼロ・白飛びゼロ・シルエット視認性を確認する。
3. **背景タイル高密度化 & 海シーム根絶（`tools/blender/structures.py`, `env.py`, `src/render.js`）**
   - **海の十字シーム完全解消**: `sea.png` の中央十字・外周継ぎ目を根絶（`src/render.js` の完全周期ハイトマップ生成、または `env.py` での周期波再生成＋上下左右端ピクセル輝度差 `< 4` を自動テストで保証）。深い濃紺 `#0c1e2b`〜`#183a4e` に繊細な波紋ハイライトを入れる。
   - **ミリタリー港湾ディテール 3 倍化（`structures.py`）**: `quayL/quayR/quayMid/bridge/pier/shutter` の単調な灰色板を廃止し、ガントリークレーン・黒×黄の警戒ハッチング帯・ヘリパッド（`H` 標識）・大型貯油タンク・配管束・甲板誘導灯・コンクリート目地と斜め落ち影を追加。
   - **2 層パララックス & クロスフェード（`src/render.js`）**:
     - `z = -1.8`: 海面の白い波しぶき・航跡粒子。
     - `z = -1.4`: 半透明の低層雲・海霧レイヤー（`opacity: 0.14`、海の 1.6 倍速スクロール）。
     - `bgModuleA` / `bgModuleB` の 2 枚構成で区画切替を `0.8s` クロスフェード。
4. **全飛行ユニットの「落ち影（Drop Shadow）」& 多層アーケード爆発（`src/render.js`, `src/combat.js`, `src/run.js`）**
   - **落ち影**: 自機・小型敵・迎撃機・中ボス・ボスの右下（`+14px, -18px`）に半透明黒のシルエット影（`z = -1.2`, `opacity: 0.38`）を投影し、海上を飛ぶ圧倒的な高度感・立体感を演出。
   - **4 層アーケード爆発**: 単純な丸粒 `burst()` を刷新し、**①純白閃光コア（0.08s）→ ②橙黄ファイアボール拡大（0.25s, Additive）→ ③高速放射スパーク線（6〜12 本）→ ④濃灰スモークリング拡散（0.45s）**の多層爆発エフェクトを実装。
   - **自機バーニア炎 & 破損黒煙**: 自機尾部に点滅する `AdditiveBlending` バーニア炎（フォーカス時は青白く細長く変化）。中ボス・ボス HP 50% 未満または部位破壊時に破損部位から黒煙＋橙火花を継続噴出。

**完了条件**: `contact_sheet.png`, `tiles_preview.png`, `tests/shot_stage.png`, `shot_midboss.png`, `shot_boss.png`, `shot_boss_p2.png`, `shot_boss_p3.png` を再生成し、海面シームゼロ（端ピクセル差分検証）・自機白飛び解消・ボス重厚造形・落ち影・4 層爆発を確認。

---

### Phase F: CAVE 風シンセロック BGM & 爽快 SE 全面強化
**対象ファイル**: `src/audio.js`, `tests/audio.mjs`

1. **16 分音符マルチチャンネル・シンセロック BGM（`src/audio.js`）**
   - BPM: 道中 `156`、ボス `164`（1 ステップ = 16 分音符）。
   - 以下の 5 トラックを `AudioContext.currentTime` ルックアヘッドで正確にスケジューリング：
     1. **Kick**: 150Hz → 42Hz 指数ピッチダウン（0.11s）のパンチあるキック（4 つ打ち＋シンコペーション）。
     2. **Snare**: ハイパス/バンドパスノイズ＋190Hz トーン（2 拍・4 拍＋フィルイン）。
     3. **Hi-Hat**: 16 分刻みのハイパスノイズ（強弱アクセント付き）。
     4. **Driving Bass**: オクターブ駆け上がり 16 分の鋸歯状波＋ローパスフィルタ（cutoff 900Hz）。
     5. **FM/Arcade Lead**: 2 オシレータ（主 `sawtooth` + 微デチューン `+6cent`）で高揚感あるメロディライン。道中 0〜32s（A メロ導入）→ 32〜66s（B メロ・中ボス緊張）→ 66〜96s（サビ・高音リード追加）→ 96s フェードアウト → ボス曲（変拍子感ある重厚リフ＋高速アルペジオ）。
2. **怒首領蜂テイスト SE 強化**
   - `laserHit`: レーザー命中時の「ザクザクザク！」という高密度金属ヒット音（45ms 間隔上限、ピッチ揺らぎ付き）。
   - `pickup`: 星アイテム連続回収時に `0.25s` 以内の連続取得で音階（C5→D5→E5→G5→A5→C6→D6→E6）が駆け上がる「ジャラララッ！」演出。
   - `dieHeavy`: 中型・砲台・ボス用の重低音サブベース（90Hz→28Hz）＋ローパスノイズの重厚爆発。
   - `warn`: アーケード風サイレン（`660Hz ↔ 880Hz` の 2 音往復×3 回＋BGM -4dB ダッキング）。
   - `bee`: 隠し蜂取得時の煌びやかな 3 和音アルペジオ。
   - ポーズ・リトライ・タブ非表示時の全タイマー・ノード停止を完全保証。

**完了条件**: `node tests/audio.mjs` & `node tests/bgm.mjs` PASS、ピーククリッピングなし（`peak < 0.98`）、連射中も `warn`/`bomb`/`diePlayer` が落ちないこと。

---

### Phase G: シャープなアーケード HUD・タイトル画面刷新・WARNING 帯・総合検証
**対象ファイル**: `index.html`, `style.css`, `src/score.js`, `src/boss.js`, `tests/verify.mjs`, `tests/viewports.mjs`, `README.md`, `IMPLEMENTATION_PROGRESS.md`

1. **Web フォーム風 UI の完全脱却（`index.html`, `style.css`, `src/score.js`）**
   - 丸いボタン（`border-radius: 999px`）や単調な角丸バーを全廃し、**45° 面取り（`clip-path: polygon(...)`）のシャープな金属タクティカル枠＋極細シアン/ゴールドのライン装飾＋金属グラデーション**でアーケード STG らしい硬派な UI に統一する。
   - **タイトル画面刷新**: 防潮区・自機のビジュアルを背後に活かし、斜線グリッド＋発光エンブレム風タイトルロゴ（`TIDEBREAK // 潮断線`）＋アーケード風点滅スタートボタン（`INSERT COIN / GAME START`）＋折り畳み式操作・設定パネルを端正にレイアウト。
   - **プレイ中 HUD**:
     - 左上: 等幅フォント（`tabular-nums`）の `SCORE` / `HI-SCORE`、その下に大きく弾む **`XX HIT!`** 表示（30 HIT 以上で金、60 HIT 以上でシアン発光、増加時に CSS `scale(1.25) → scale(1)` バウンス）と鋭角デザインのチェーンゲージ。
     - 右上: 残機アイコン・ボムアイコン・`POWER Lv1〜MAX` バッジ・`MULT ×1〜5`。
     - 上辺ボスバー: 金属フレーム＋**フェーズ残数インジケータ（`◆ ◆ ◆`）**＋現在 HP ゲージの赤熱グラデーション。
2. **WARNING フルワイド帯演出**
   - `96s` のボス警告時に、画面中央を横切る黒×黄/赤の斜線ストライプ帯（`WARNING — APPROACHING HUGE BATTLESHIP "TIDEWALL"`）を `3.2s` 表示（プレイ視界を妨げない半透明＋上下ボーダー）。
3. **最終総合検証 & ドキュメント更新**
   - 以下を全件実行し、実測値を `IMPLEMENTATION_PROGRESS.md` と `README.md` に記録する：
     - `npm run check`
     - `node tests/logic.mjs`
     - `node tests/verify.mjs 18091`
     - `node tests/retry10.mjs`
     - `node tests/fullplay.mjs 18092 240`（p95 フレーム時間、最大同時弾数、スコアを記録）
     - `node tests/viewports.mjs`（`360×800`, `390×844`, `1366×768`）
     - `node tests/visual.mjs`（タイトル・道中・中ボス・ボス第 1〜3 段階・リザルトのスクリーンショット更新・目視確認）
     - `node tests/audio.mjs`

**完了条件**: 上記全テストがエラー 0・全 PASS、未コミット変更なし。
