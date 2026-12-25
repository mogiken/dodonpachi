# Blender スキル学習ロードマップ（縦シューティング制作向け）

対象プロジェクト: `dodonpachi`（TIDEBREAK Stage1 / Three.js + Blender 5.3.1）
方針: **Blender でモデリング → EEVEE 正投影レンダー → 透過 PNG スプライト → Three.js で表示**。
弾幕 STG は画面内オブジェクト数が多いため、3D モデルをそのまま描画せず「事前レンダーした 2D スプライト」を使うのが基本。Blender はその素材工場として使う。

---

## 0. 環境と再現性（最初の 1 日）

| 学ぶこと | このプロジェクトでの実例 |
|---|---|
| ヘッドレス実行（`--background --python`） | `blender.exe --background --python tools/blender/build_stage1.py` |
| 引数で対象を絞る（`-- player boss`） | `FUNCS` ディクショナリと `sys.argv` |
| 出力先をスクリプト基準にする（OS 非依存） | `ROOT = dirname(dirname(dirname(__file__)))` |
| 部分再ビルドでも manifest を壊さない | 対象指定時は既存 `manifest.json` を読み込みマージ |

**練習課題**: `-- sea` だけで再レンダーし、`assets/stage1/manifest.json` の他エントリが消えないことを確認する。

---

## 1. モデリング基礎 — シルエットとハードサーフェス

| 学ぶこと | このプロジェクトでの実例 |
|---|---|
| プリミティブ + 数値指定（box / cone / cylinder / sphere） | `tools/blender/build_stage1.py` の `box()`, `prism()`, `hull()`, `cyl()` |
| Bevel でエッジに光を拾わせる | `_finish()` の BEVEL モディファイア（segments=3） |
| 翼・テーパー形状を自前メッシュで作る | `prism()`（root_chord / tip_chord / sweep） |
| Mirror 的発想（左右を side=±1 で生成） | `wingL` / `wingR`、`carriage("left"/"right")` |
| パレットを仕様書から固定する | `IVORY #E7F0ED`, `RUST #A34E35`, `QUAY #384956`, `SEA #102532`, `YELLOW #C99A2E` |
| sRGB → リニア変換を正しく行う | `srgb()` / `_lin()`（Principled の Base Color はリニア値） |
| 太い面の明暗を優先し、ボルトは後回し | 自機のデッキ・翼・インテークの段差 → 後からリベット追加 |

**練習課題**: 小型機の翼を 1 枚作り、`sweep` を変えて 3 パターン描き比べる。シルエットだけで機種が判別できるか確認する。

---

## 2. 撮影・ライティング — スプライトの読みやすさを作る

| 学ぶこと | このプロジェクトでの実例 |
|---|---|
| 正投影（ORTHO）カメラを +Z に固定 | `setup_scene()` の `cam.data.type="ORTHO"` / `ortho_scale` |
| 座標系の約束（自機の鼻 +Y、敵の鼻 −Y、画像は上端が +Y） | 各ビルダーの配置と `anchor()` |
| 透過 RGBA + sRGB 出力 | `film_transparent=True` / `image_settings.color_mode="RGBA"` |
| 色を仕様どおりに出す（AgX に潰されない） | `view_settings.view_transform="Standard"` |
| 3 点照明（暖色キー左上・寒色リム右下・正面フィル） | AREA ライト `key` / `rim` / `fill` |
| 環境光で影側を黒潰れさせない | ワールド背景 `SEA` × strength `ambient` |
| 余白 8% 以上を機械的に検証する | `_measure()` がアルファ境界を測り `MARGIN_WARN` を出す |
| 解像度は表示サイズ×レンダースケール（2〜4 倍） | `render(..., display, scale)`、`display_w` と `opaque_w` を分けて記録 |

**練習課題**: `rim` の色と energy を変えて、白い自機の縁が背景（濃紺）に沈まないか比べる。`alpha>0.03` のバウンディングボックスを確認し、余白 8% を割ったら `ortho_scale` を広げる。

---

## 3. バリエーションと可動部 — 1 モデルから何枚も作る

| 学ぶこと | このプロジェクトでの実例 |
|---|---|
| 全体回転でバンク／傾き差分 | `rotate_all()` / `player_-24..24` / `small_-12,12` |
| パーツだけ回す（砲塔の照準） | `turret_aimL/R`（`barrel*` を Z 回転） |
| 後退（リコイル）＝ パーツ平行移動 | `turret_recoil`（+Y 0.08） |
| 予告発光（警告）と発射フラッシュ | `turret_open` / `turret_fire` |
| 開閉アニメーションの段階フレーム | `interceptor_open1`（6°）→ `interceptor_open`（12°） |
| 破損差分・部位破壊差分 | `boss_damaged` / `midboss_left_destroyed` / `midboss_right_destroyed` |
| フェーズ別の変形（可動部の移動） | `boss_phase2`（防潮板を外へ 0.28） / `boss_phase3`（炉心を前方へ、シャッター開口） |
| 破片用の分離パーツを別レンダー | `debris_small_l` / `debris_small_r` |

**コツ**: 状態違いは「同じシーンでパーツを動かして連続レンダー」する。シーンを作り直すとライティングや位置がズレるので、可動部はオブジェクト名で選んで動かす（`is_barrel()` / `left_parts`）。

**練習課題**: 迎撃機の翼開きを 4 フレーム（0° / 4° / 8° / 12°）に増やし、ゲーム側で時間に応じて切り替える。

---

## 4. 背景モジュールとタイル

| 学ぶこと | このプロジェクトでの実例 |
|---|---|
| 縦スクロール用のタイル制作（左右端・上下端の扱い） | `quayL` / `quayR` / `quayMid` / `pipe` / `pier` / `shutter` |
| 横断構造物（橋・高架）を別モジュールに | `bridge` |
| 濡れた縁のハイライトで質感を足す | `wet` マテリアル（Roughness 0.18） |
| モジュールを区間ごとに差し替える | `game.js` の `bgModuleFor()` が `stageT` で `quayMid → pipe → bridge → pier → shutter → quayMid` を切替 |
| 背景は主役より暗く、明るい反射は端へ逃がす | 仕様書 §7 の配色方針 |

**練習課題**: `bridge` に縦方向の継ぎ目（上端と下端で同じ高さに来る柱）を追加し、`repeat.set(1,3)` で 3 枚つないだときに段差が出ないか確認する。

---

## 5. 自動化とパイプライン

| 学ぶこと | このプロジェクトでの実例 |
|---|---|
| manifest にメタデータを残す | `assets/stage1/manifest.json`：`display_w/h`, `render_scale`, `bounds`, `margin`, `opaque_w/h`, `anchors` |
| アンカーをワールド座標から正規化（左上原点） | `anchor(wx, wy)`：`x = 0.5 + wx/ortho`, `y = 0.5 - wy/ortho` |
| 回転する可動部のアンカーも回す | `rot2(x, y, deg)` を使った `player_-24..` の muzzle/nozzle |
| ゲーム側の表示名とファイル名を一致させる | 例: `bossPhase===1 → 'boss_phase2'`, `fireT<0.35 → 'interceptor_open'` |
| 確認用コンタクトシートを自動生成 | `tools/blender/contact_sheet.py`（bpy + numpy のみ、海背景に論理 1:1 で並べる） |
| 画像から不透明領域を測る | `bpy.data.images.load` → `pixels.foreach_get` → numpy で alpha 境界 |
| ゲーム内アンカー検証（十字を重ねる） | manifest の `anchors` を読み、デバッグ表示で砲口・判定中心を重ねる（次段階） |

### 実行コマンド

```powershell
# 全スプライト再生成 + manifest 更新
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\build_stage1.py

# 対象を絞って再生成（他エントリは保持）
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\build_stage1.py -- player boss

# コンタクトシート生成（assets/stage1/contact_sheet.png）
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python tools\blender\contact_sheet.py

# 構文チェック / E2E 検証
npm run check
node tests/verify.mjs 18091
```

**練習課題**: manifest を読み込んで「砲口アンカーに赤い十字を描いたデバッグ画像」を `contact_sheet.py` に追加する。

---

## 6. 発展スキル（次の段階）

| スキル | 用途 | この作品での候補 |
|---|---|---|
| Geometry Nodes | 配管・岸壁・高架の繰り返し構造をノードで生成 | `bridge` / `pipe` のバリエーション量産 |
| コンポジット（グロー） | 排気・砲口発光のブルーム | 砲塔 `turret_fire` やボス炉心（弾の視認性を潰さない強さで） |
| テクスチャ / UV / ノーマルマップ | 細かいパネル線・摩耗を低ポリで表現 | ボス装甲の傷、岸壁の濡れ |
| ベイク | ライティングをテクスチャに焼いてゲーム側負荷を下げる | 背景モジュール |
| アニメーションレンダー | 連番 → スプライトシート化 | 迎撃機の翼開閉、ボス崩壊 |
| glTF 書き出し | 3D のまま Three.js に載せる | ボスだけ 3D 表示にする選択肢（弾幕にはスプライトが有利） |
| 画像処理（numpy） | コンタクトシート、自動余白チェック、色検査 | `contact_sheet.py` を拡張 |

---

## 7. このリポジトリで今回追加・整備したもの

- `tools/blender/build_stage1.py`
  - パレットを仕様書の HEX に統一（sRGB→リニア変換）
  - Standard ビュー変換・ワールドアンビエント・AREA 3 点照明に変更
  - manifest に `bounds` / `margin` / `opaque_w/h` / `anchors` を自動記録、8% 余白を自動チェック
  - 新規: `supply`, `debris_small_l/r`, `turret_fire`, `interceptor_open1`,
    `midboss_left_destroyed`, `midboss_right_destroyed`, `midboss_core_open`,
    `boss_phase2`, `boss_phase3`, `quayMid`, `bridge`
  - 盤面アンカーを左上原点の正規化値で正しく計算（旧来の上下逆の値も修正）
- `tools/blender/contact_sheet.py`（新規）: 全スプライトを海背景に並べた確認画像を生成
- `game.js`: 新スプライトを配線（補給機、破片、砲塔発射フレーム、迎撃機の翼開閉 2 段階、
  ボスのフェーズ別スプライト切替）。既存の背景モジュール切替（`bgModuleFor`）が
  `quayMid` / `bridge` を利用できる状態
- `assets/stage1/contact_sheet.png`: 確認用一覧画像

## 8. 学習の進め方（目安）

1. **週 1**: 0〜2（ヘッドレス実行、プリミティブ、Bevel、パレット、Ortho、3 点照明、余白チェック）
2. **週 2**: 3（回転・平行移動・開閉・破損差分の作り方）
3. **週 3**: 4〜5（背景モジュール、manifest、アンカー計算、コンタクトシート、ゲーム配線）
4. **週 4 以降**: 6（Geometry Nodes、テクスチャ、コンポジット、glTF など必要になった時点で）
