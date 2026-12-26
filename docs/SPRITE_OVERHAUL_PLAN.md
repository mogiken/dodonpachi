# TIDEBREAK Stage 1 スプライト＆ビジュアル全面刷新 実装計画書（怒首領蜂クオリティ目標）

作成日: 2026-12-26
対象: `C:\Users\mogi\code-projects\dodonpachi`（Three.js + Blender 5.3.1）
作業担当想定: Glimmer（OpenCode ハーネス + インストール済み Blender Agent Skills）

---

## 1. 現状の致命的問題（実画像・実コード確認済み）

`assets/stage1/*.png`、`tests/shot_stage.png`、`tests/shot_boss.png`、`tools/blender/build_stage1.py`、`src/*.js`、`assets/stage1/manifest.json` を直接確認した結果を記録する。

### 1.1 スプライト造形・配色・余白の破綻（`tools/blender/build_stage1.py` / `assets/stage1/`）

| 問題 | 確認された事実 |
|---|---|
| **ネオン汚染・仕様逸脱** | `STAGE1_PLAN.md` §7 の軍用・海上発電都市パレットが無視され、`IVORY` が `#FFFFFF`（白飛び）、`RUST` が `#D95B2B`（玩具オレンジ＋`e_strength=0.6` 発光で陰影消失）。さらに全機体・全背景タイルに `#22D8FF` / `#FF4FA8` / `#39FF6A` / `#FFD84D` / `#FF8A2E` の発光棒が乱打されている。 |
| **余白 8% 違反が 24 / 26 非タイル画像** | `player*`（5枚）は `top=0.0000`（機銃先端切断）、`small*`（3枚）は `bottom=0.0000`（砲口・ノズル切断）、`turret` / `turret_fire` / `turret_open` は `bottom=0.0000`（砲身切断）。`supply`（左3.1%）、`interceptor*`（下6.7%）、`midboss*`（左右7.6%）、`boss_phase2`（7.0%）、`boss_phase3`（6.6%）も基準割れ。 |
| **浮遊パーツ・クリッピング** | `interceptor.png` は `tipL` / `tipR` が翼から完全に切り離されて浮遊し、背面の茶色い三角が Z 干渉。`player.png` は機首・機銃・X 字ネオン棒が噛み合っていない。 |
| **ローポリ多面体・玩具造形** | `hull()` がスムースシェード無しの UV 球のため、ボス・中ボスの球体が多面体ディスコボール状に光る。`boss.png` は巨大なピンクのトーラスに斜めの木板2枚が貼られた外観。`midboss.png` は白四角にシアン丸。`turret.png` は灰色八角形にオレンジ平円盤。 |
| **背景タイルの破壊** | `sea.png` に虹色の直線・斜線・丸（ピックアップスティック状）が描かれている。`quayL.png` は暗いベタ板にネオン dashes の箱が4つ並んでいるだけで、コンクリート・錆・配管・濡れ・段差がない。 |
| **PBR 質感・照明の欠如** | 全マテリアルが単色 Principled BSDF のみ（パネル線、リベット、摩耗、油汚れ、塩害、AO、バンプ/法線マップなし）。`ambient=0.45` / `fill=260` で影が潰れた真俯瞰の平板な見た目。 |

### 1.2 ゲーム側レンダリングの視覚破壊バグ（`src/*.js`, `style.css`）

| 箇所 | 問題 |
|---|---|
| `src/enemies.js:5-6` | **ボス・中ボス三重描画バグ**。`part:'core'`（scale 460）だけでなく、`part:'left'` / `part:'right'` にもフルの `boss` スプライト（scale 200）を生成している。`shot_boss.png` でボス右横にミニボス本体が貼り付いている直接原因（中ボスも同様）。 |
| `src/render.js:53-56` | **`streaks` レイヤー**。虹色の太い棒 20 本が画面を縦断し続け、弾の視認性を著しく損なう。 |
| `src/render.js` 表示スケール / `anchors` 未使用 | `player`（90px→130）、`small`（64px→110）、`turret`（90px→124）、`interceptor`（90px→140）と過大拡大し、`manifest.json` の `anchors` を読まず固定オフセットから発射している。 |
| `src/render.js` 背景モジュール | 正方形 140×140 の `bgModule`（`bridge` 不透明高 33px、`quayMid` 幅 52px）を `220×640` 平面に `repeat(1,3)` で引き伸ばしている。切替ごとに `new THREE.MeshBasicMaterial()` を生成するリークもある。 |
| `src/render.js` / `src/run.js` 弾・描画順 | `drawBullet` が巨大でぼやけたシアン塊、`drawOrb` が黒縁の厚いピンク丸。さらに `run.js` が 0.22 秒ごとに残像スプライトを量産。`renderOrder` が未設定で敵弾（`z=1`）が自弾（`z=2`）・パーティクル（`z=3`）・命中フラッシュ（`z=4`）の裏に潜る。 |
| `src/enemies.js` 弾数（参考・別切り分け） | 雑魚 25 発ファン、砲台 35 発ファン、ボス 50〜58 発リングと異常密集しているため `shot_stage.png` の視認性をさらに悪化させている。ゲームバランス変更は本計画の絵刷新とは分離して扱うか、確認後に最小調整する。 |
| `style.css` | `#wrap::after` の常時走査線、虹グラデ `h1`、強ネオン `text-shadow`、`box-shadow: 0 0 60px #4af`、画面端分散 HUD。 |

---

## 2. 怒首領蜂クオリティに近づけるアートディレクション

**キーワード: 「軍事重工業 × プリレンダ 3D × 朝の斜光 × 徹底した視認性」**

1. **ネオン完全撤廃 & 仕様パレット厳守**
   - `STAGE1_PLAN.md` §7 の基準色へ戻す：
     - 自機（象牙白）: `#E7F0ED` ＋ 暗青灰パネル `#3A4A56` ＋ 極細の朱/黄識別ライン
     - 敵機（酸化赤銅）: `#A34E35` 〜 `#6E3323`（**ベース色の発光は原則 0**）＋ ガンメタル `#455059`
     - 岸壁・構造物（青灰）: `#384956` / `#2A3742` ＋ 錆 `#6B3E2B` ＋ 暗部 `#141D24`
     - 海面（濃紺）: `#102532`（波の明部は `#1D3B4C` 以下、中央は特に暗く）
     - 黄色（`#C99A2E`）: **工業標識・ハザード帯・得点回収物のみ**
     - 機能発光（極小面積限定）: ノズル奥（琥珀/青白）、砲口予告（赤橙）、ボス炉心奥（白橙）
   - **危険弾（赤紫 `#FF2D78`＋白芯＋濃紺外縁）** がどんな場面でも最優先で読めるよう、背景・敵側に彩度の高いピンク/シアン/ライムを一切置かない。

2. **立体感・シルエット・シェーディング基準**
   - 全スプライトは「黒一色のシルエット」だけで機種が即判別できる鋭いアウトラインにする。
   - **箱や円盤の積み上げを卒業**。機首フェアリング、翼断面のテーパー・段差、フラップ/エルロン分割線、エアインテークの奥行き、背骨スパイン、露出したエンジンナセル、装甲板の重なりを実ジオメトリで彫る。
   - 曲面は必ず **Smooth Shading + Auto Smooth / Weighted Normal（シャープエッジ維持）** を適用し、ローポリ多面体感を根絶する。
   - 正投影（ORTHO）カメラは +Z 基軸としつつ、**側面・段差・落とし影が読める厚い Z 造形（+必要ならごくわずかな後傾チルト 8〜12° を検証）** を採用。機体内部への自己影（self-shadow）を効かせる。

3. **プロシージャル PBR 質感（共通マテリアルライブラリ `tools/blender/materials.py`）**
   単色 BSDF を廃止し、Blender シェーダーノードで以下を構築する：
   - **Painted Armor**: 塗装ベース + Noise/Voronoi 粒状ムラ + `Ambient Occlusion` ノードによるパネル溝の暗部 + 露出エッジ摩耗（Pointiness/Bevel）+ Roughness 0.35〜0.55 変調 + 微細バンプ。
   - **Gunmetal / Machined Steel**: Metallic 0.85, Roughness 0.25〜0.42、異方性/筋目ノイズ、油汚れグラデ。
   - **Oxidized Copper / Rust**: `#A34E35` 基調に暗赤褐の酸化ムラ・煤汚れ（発光 0）、Roughness 0.45〜0.72。
   - **Weathered Concrete / Wet Steel**: 骨材ノイズ + 縦方向の水垂れ汚れ + 海面際（端）の濡れ Roughness 0.15〜0.22。
   - **Canopy Glass**: 暗いスモーク濃紺 `#0F222D`、Roughness 0.08、Metallic 0.2、**全面発光ベタ塗り禁止**。朝の斜光スペキュラだけを鋭く拾わせる。
   - **Micro Panel / Rivet Relief**: ジオメトリの大きい段差を優先し、細かなパネル目地・ハッチ境界・リベット列は Bump / 溝ジオメトリで補う。

4. **朝の斜光ライティング（コントラスト重視）**
   - キーライト: 左上 35〜45° から角度の締まった暖色光（朝光 `#FFE2BA`、サイズ小さめ AREA または SUN）で、装甲面に明暗の稜線とシャープな落とし影を作る。
   - リムライト: 右下から控えめな冷色青灰 `#8CC4E8` で、濃紺背景からシルエットの縁を起こす。
   - フィル・ワールド環境光: 控えめ（`ambient=0.14〜0.20`）にし、**黒潰れしない範囲で重厚な陰影**を残す。
   - View Transform: `Standard`（色指定の一貫性維持）または露出調整済み `AgX` を P1 で比較し、パレットが濁らない方を固定する。

---

## 3. 各アセットの具体デザイン仕様

| アセット | 表示寸法 / 倍率 | デザイン方針（怒首領蜂アプローチ） | 差分・部位・注意点 |
|---|---|---|---|
| **自機 `player`** | 90px @4x（実体幅 約56〜64px） | 象牙白の双発ステルス/重迎撃機。鋭い針状ノーズ＋カナード、スモークガラスの細長いキャノピー（フレーム付き）、角型エアインテークの深い暗部、二股の後退複合翼（翼端パイロン・ナビライト極小）、装甲背骨、双発可変ノズル（内部のみ青白/琥珀発光）。 | バンク `-24 / -12 / 0 / +12 / +24°`（可能なら実 3D ロールで撮影し、翼の裏表や影の変化まで出す！）。全辺余白 ≥ 9%。 |
| **小型 `small`** | 64px @4x（実体幅 約36px） | 無人ステルス/逆デルタ攻撃機（クワガタ/ arrowhead 系）。酸化赤銅のシャープな装甲板＋中央の黒い切り欠きスリット＋ガンメタル機首センサー＋小型推進口。 | `0 / -12 / +12°` の3枚。撃破時に分離する `debris_small_l/r` と翼形状を厳密に一致させる。 |
| **補給 `supply`** | 64px @4x | 小型と明確に違う無骨な双発輸送ドローン。角型カーゴポッド、ガンメタル枠、工業標識の黄帯 `#C99A2E`（発光なし）。 | 単体1枚。一目でボーナス機と判別可能に。 |
| **迎撃機 `interceptor`** | 90px @4x（実体幅 約60〜68px） | 重装甲ハサミ/前進半月翼の強襲機。機体中央に深い吸気ダクト・連装砲2門・重厚な装甲肩部。**浮遊 `tip` 完全根絶**（全パーツに構造接続アームを入れる）。 | 翼閉 `interceptor` / 半開 `open1` (6°) / 全開 `open` (12°)。アンカーも開閉に追従。 |
| **砲台 `turret`** | 90px @4x（実体幅 約64px） | コンクリート＆鋼鉄の八角防潮バンカー土台＋接地影＋ボルト列。その上に分厚い酸化赤銅の傾斜装甲砲塔、油圧ダクト、マズルブレーキ付き長砲身。 | `idle` / `aimL` / `aimR` / `recoil` / `open`（砲口赤熱＋警告灯） / `fire`（鋭い白橙マズルフラッシュ）。**砲身・フラッシュ含め余白 ≥ 9%**。 |
| **中ボス `midboss`「渡架」** | 本体 300px @3x（＋砲座別パーツ化推奨） | 水門に架かる鋼製トラス横桁。リベット、送水管、作業デッキ、中央の重装甲制御コア（開閉シャッター奥に炉心）。左右の砲座は重量級の双連装砲台車。 | **二重/三重描画防止**: 破壊差分 `midboss_left_destroyed` / `midboss_right_destroyed` / `midboss_core_open` を用意し、ゲーム側では 1 枚（または本体＋独立砲座スプライト）で正しく切り替える。 |
| **ボス `boss`「潮壁」** | 本体 336px @3x（部位別パーツ化推奨） | 海上発電所の巨大な**可動防潮要塞ゲート**。ピンクのトーラスと木板を完全廃止。重厚な鋼製トラス・階層装甲板・リベット・極細の黄黒工業警戒線・大型連装砲塔×2・中央の重厚機械シャッター＆深層原子/タービン炉心。 | `boss`（通常）/ `boss_damaged`（被弾黒焦げ・装甲剥離）/ `boss_phase2`（防潮板が外へスライドし内部油圧シリンダー・配管露出）/ `boss_phase3`（シャッターが機械的に収納され深層炉心が迫り出す）。可能なら左右砲塔 `boss_turret_L/R` を独立スプライト化し、ゲーム側三重描画バグを根本解消。 |
| **海面 `sea`** | 480×640 @1x（または 512×512 @1x 縦シームレス） | 濃紺 `#102532` の重厚なうねり・細波・微細な白波の筋。**ネオン線・丸・斜線完全ゼロ**。明暗差は小さく、中央を暗く落ち着かせ、淡い朝の斜め反射は左右端にのみ逃がす。 | 上下左右シームレス。`1×3` タイル確認画像で継ぎ目ゼロを確認。 |
| **岸壁 `quayL` / `quayR`** | 128×256 または 140×280 @2x（**縦長比率で歪み回避**） | 発電都市の重厚な防潮コンクリート岸壁。段差、係船ビット、防舷材、錆びた配管、クレーンレール、作業通路、濡れた水面際の暗帯＋細い朝日のリム反射。 | 縦シームレス。左右で内海側の縁と外陸側の構造を明確に分ける。 |
| **中央背景モジュール** `quayMid` / `pipe` / `pier` / `shutter` / `bridge` | 各実表示アスペクトに合わせたタイル（歪み禁止） | ・`pipe`: 太い工業導水管＋ボルトフランジ＋錆垂れ＋サポート架台<br>・`quayMid`: 低い保守デッキ＋グレーチング＋排水溝<br>・`pier`: 海面に突き出るコンクリート橋脚・係留柱<br>・`shutter`: ボス「潮壁」の伏線となる**黄色い工業識別帯付きの巨大防潮隔壁**<br>・`bridge`: 画面を横切る鋼製トラス橋桁と落とし影 | ネオンゼロ。敵弾より明確に暗く（低明度・低彩度）。 |

---

## 4. Blender パイプライン整備方針

既存の `tools/blender/build_stage1.py` は CLI エントリポイント（`blender.exe --background --python tools/blender/build_stage1.py -- <targets>`）として維持しつつ、肥大化と破壊的書き換えを防ぐため内部を整理する。

```
tools/blender/
  build_stage1.py      # CLI エントリポイント（引数解析・manifest マージ・MARGIN チェック）
  core.py              # パレット定数、sRGB変換、シーン/照明/カメラ、Smooth+WeightedNormal、render/anchor/_measure
  materials.py         # プロシージャル PBR マテリアル工場（Armor/Steel/Rust/Concrete/Wet/Glass/Emissive）
  ships.py             # player, small, supply, debris, interceptor
  structures.py        # turret, midboss, boss
  env.py               # sea, quayL, quayR, quayMid, pipe, pier, shutter, bridge
  contact_sheet.py     # 拡張: 1:1一覧 + 3倍拡大 + グレースケール + アンカー十字 + 背景タイル結合シート
```

- 既存の `blender_sprites.py` は旧版として触らない。
- Blender 実行環境（システム Python なしのため同梱 Python を使う）:
  - Blender: `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`
  - Python: `C:\Program Files\Blender Foundation\Blender 5.3\5.3\python\bin\python.exe`
- 活用するインストール済み Blender Agent Skills（`C:\Users\mogi\.config\opencode\skills\`）:
  - 必読: `blender-core`
  - 造形: `blender-hardsurface-modeling`
  - 質感: `blender-pbr-materials`
  - 照明/見栄え: `blender-lighting-lookdev`
  - カメラ/余白: `blender-camera-framing`
  - レンダー: `blender-rendering`
  - 背景タイル: `blender-environment-kits`
  - 品質検査: `blender-asset-qa`
  - 可動部・バンク差分: `blender-animation`

---

## 5. ゲーム側レンダリング修復計画（P4）

スプライトだけ刷新しても `src/` のバグが残っていると再び「ださい」画面になる。最低限以下をセットで直す。

1. **`src/enemies.js` 三重描画バグ修正**
   - `midboss` / `boss` の `part:'left'` / `part:'right'` にフル本体スプライトを生成しない（独立砲塔スプライトを付けるか、当たり判定のみの透明ノードにして本体 1 枚の `damaged` / `left_destroyed` / `right_destroyed` / `phase2` / `phase3` 差分に切り替える）。
2. **`src/render.js` 視覚ノイズ除去 & レイヤー整理**
   - `streaks`（虹色棒 20 本）を完全削除（必要なら極細・低不透明度の海面ミスト/朝光粒のみ）。
   - `renderOrder` と `depthWrite: false` を明示：
     `sea(0) → bgModule(1) → shore(2) → 接地影(3) → turret(4) → 敵機/ボス(5) → 自弾(6) → 破片/煙/爆発(7) → 回収物(8) → 自機(9) → 敵弾(10) → 自機判定芯(11)`
   - `manifest.json` をロードし、各スプライトの `display_w/h` と `anchors`（`muzzle` / `nozzle` / `hit` / `core`）を実行時サイズと発射位置に反映。
   - `bgModule` の引き伸ばしを解消し、`updateBgModule()` の毎フレーム `new MeshBasicMaterial()` リークを修正（キャッシュ再利用＋不要リソース `dispose`）。
3. **`src/render.js` / `src/run.js` 弾・エフェクト刷新**
   - **敵丸弾**: 直径約 13px、白芯 → 鮮やかな赤紫 `#FF2D78` → 引き締まった濃紺 `#1A0614` 外縁（ぼやけた大ハロー廃止）。
   - **敵針弾**: 細長くシャープな白芯＋赤紫/橙縁、進行方向へ正確に回転。
   - **自弾**: 細く鋭い淡青緑/白芯のトレーサー（画面を覆う太いシアン塊を廃止）。集中射線は引き締まった中心ビーム。
   - **`src/run.js` の 0.22 秒残像スプライト量産を廃止**。
   - 命中時の短い白フラッシュ（50ms）と破片・煙に絞り、重厚な撃破感にする。
4. **`style.css` クリーンアップ**
   - `#wrap::after` の常時走査線、虹グラデ `h1`、`text-shadow` 過剰光彩、キャンバス周囲の青い強発光を撤去。
   - 軍事計器寄りの引き締まった等幅 HUD（白・象牙＋警告赤/黄）へ整理。
5. **（後続フェーズ連携）弾幕パターン密度・ゲーム品質完成**
   - `src/enemies.js` の 25〜58 発スパム解消、タイムライン増殖バグ、集中射線直線化、音・HUD・最終QA は、本計画（Phase 0〜5）完了後に [GAME_QUALITY_PLAN.md](./GAME_QUALITY_PLAN.md)（Phase 6〜10）で実施する。

---

## 6. 作業フェーズと合格ゲート（Glimmer 実行順）

### Phase 0: 基盤・検査ツール整備
- **実施**: `tools/blender/` を `core.py` / `materials.py` に整理し、仕様パレット・Smooth+WeightedNormal・朝の斜光リグ・プロシージャル PBR マテリアル工場を実装。`contact_sheet.py` を拡張して以下を出力可能にする：
  - `assets/stage1/contact_sheet.png`（海背景・論理 1:1・アンカー十字線）
  - `assets/stage1/contact_sheet_zoom.png`（主要機の 3 倍拡大）
  - `assets/stage1/contact_sheet_gray.png`（グレースケール版：シルエット＆明度差検査）
  - `assets/stage1/tiles_preview.png`（海・岸壁・中央モジュールを縦 3 枚つないだシームレス検査画像）
- **合格**: エラーゼロでテスト出力完了。

### Phase 1: パイロット 4 種（品質確定・一旦レビュー停止）
- **実施**: `player`（5バンク）、`small`（3傾き）、`turret`（6状態）、`sea` を新規品質で制作・レンダー。
- **合格**:
  1. 対象全非タイル画像で **`MARGIN_WARN` = 0 件**（各辺 8% 以上）。
  2. ネオン色・浮遊パーツ・ポリゴン面割れがゼロ。
  3. 3 倍拡大画像で「パネル段差・エッジ摩耗・金属反射・キャノピー質感・接地影」が確認できる。
  4. グレースケール画像で、海（暗）＜敵（中暗）＜自機（明）が一目で分離。
  5. `sea` の 1×3 結合画像に継ぎ目・虹線・丸ノイズがない。
- **※ここで一度実画像を示してユーザー承認を取る（自律完結モードの場合は基準満たし確認後に次へ進む）。**

### Phase 2: 残りの敵＆背景モジュール刷新
- **実施**: `supply`, `debris_small_l/r`, `interceptor`（3開閉）, `quayL`, `quayR`, `quayMid`, `pipe`, `pier`, `shutter`, `bridge`。
- **合格**: `MARGIN_WARN` = 0 件、`interceptor` の浮遊パーツゼロ、全背景タイルで 1×3 継ぎ目ゼロ＆ネオンゼロ。

### Phase 3: 中ボス・ボス完全再設計
- **実施**: `midboss`（+破壊差分 3 種）、`boss`（+`damaged` / `phase2` / `phase3`、必要なら独立砲塔スプライト `boss_turret_L/R`）。
- **合格**: `MARGIN_WARN` = 0 件、ピンクのトーラス・木板・ローポリ球が完全消滅。`phase1 → phase2 → phase3` で可動機構（防潮板スライド・内部油圧・シャッター収納・炉心露出）が明瞭に変化し、アンカーが実際の砲口・炉心中心に一致。

### Phase 4: ゲーム側レンダリング修復＆実機反映
- **実施**: 第 5 節の `src/render.js`, `src/enemies.js`, `src/combat.js`, `src/boss.js`, `src/run.js`, `style.css` 修正。`manifest.json` の表示サイズ・アンカー配線。
- **合格**:
  - `npm run check` PASS
  - `node tests/verify.mjs 18091` ALL PASS（コンソール/ページエラー 0）
  - `tests/visual.mjs` を拡張し、冒頭（`shot_stage.png`）・砲台戦・中ボス・ボス第 1〜3 段階を撮影して目視確認。三重描画・虹色 `streaks`・残像ゴミ・走査線ネオンが完全に消えていること。

### Phase 5: 最終 QA & レポート
- 全スプライト一括再ビルド → 全確認シート再生成 → `npm run check` / `tests/verify.mjs` / `tests/visual.mjs` 実行。
- 変更ファイル一覧、実行コマンド、`MARGIN_WARN` 件数（目標 0）、manifest エントリ数、前後比較ポイント、未確認事項・残課題を報告し、最終コミット＆プッシュを完了する。

### コミット & プッシュ運用（各 Phase 完了時に必須）
ユーザーが途中で進捗・画像を確認できるよう、**全作業を最後にまとめず Phase ごとにこまめに commit & push** する（ブランチ: `main` / リモート: `origin`）。

- コミット前に対象 Phase の検証（Blender 再レンダー、`contact_sheet.py`、margin チェック、ゲーム側変更時は `npm run check` / `tests/verify.mjs` / `tests/visual.mjs`）を通す。
- 確認用画像（`assets/stage1/contact_sheet*.png`, `assets/stage1/tiles_preview.png`, `tests/shot_*.png` 等）も必要に応じて同じコミットに含め、GitHub 上で見た目を確認できるようにする。
- 既存の未関係な未コミット変更は混ぜず、自分の変更ファイルだけを明示して `git add` する（`git add -A` 禁止、`--force` プッシュ禁止）。
- コミットメッセージ例:
  - Phase 0: `blender: overhaul pipeline, PBR materials, lighting, and QA sheets`
  - Phase 1: `sprites(p1): redesign player, small, turret, and sea`
  - Phase 2: `sprites(p2): redesign supply, interceptor, and background tiles`
  - Phase 3: `sprites(p3): redesign midboss and boss phases`
  - Phase 4: `render: fix boss triple-draw, bullet/HUD clarity, and manifest wiring`
  - Phase 5: `qa: final full rebuild, visual verification, and docs update`
- 各 push 後に **コミットハッシュ（短縮 SHA）・コミットメッセージ・確認すべき画像パス・検証結果** を短く報告する。

---

## 7. 検証コマンド一覧（Windows PowerShell）

```powershell
# 変更前の状態確認
git status --short; git diff --stat

# 個別ビルド（manifest マージ）
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\build_stage1.py -- player small turret sea

# 全再ビルド（manifest 完全再生成）
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\build_stage1.py

# コンタクトシート / 拡大 / グレースケール / タイル結合生成
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\contact_sheet.py

# margin 機械チェック（0件であること）
node -e "const m=require('./assets/stage1/manifest.json'); let bad=0; for(const [k,e] of Object.entries(m)){ if(!e.tile && e.margin){ const w=Math.min(...Object.values(e.margin)); if(w<0.08){ console.log('MARGIN_WARN',k,w.toFixed(4),e.margin); bad++; } } } console.log('TOTAL:',Object.keys(m).length,'MARGIN_WARN:',bad); process.exit(bad?1:0);"

# 構文・E2E・実機スクリーンショット検証
npm run check
node tests/verify.mjs 18091
node tests/visual.mjs
```
