# DODONPACHI-STORM

怒首領蜂風のド派手縦シューティング。Three.js + WebAudio（音は全て合成音）で、ブラウザで遊べます。PC・スマホ対応、初心者向けに当たり判定は小さめ・弾速は控えめです。

## 遊び方
- PC: **矢印 / WASD** で移動、**X / スペース** でボム、**P** で一時停止。射撃は自動です。
- スマホ: **ドラッグ**で移動（指で自機を隠さない相対移動）、画面下の **BOMB** ボタンでボム。射撃は自動です。

敵を撃って **CHAIN / GP** を伸ばし、弾をかすって **GRAZE** で得点UP。弾を撃って敵弾を消す（弾消し）や、蜂（BEE）アイテム、ボス「緋蜂 HIBACHI」の3パターン攻撃まで、1ステージ＋ボス戦です。

## ローカルで遊ぶ（Windows）
- `start.bat` をダブルクリック（Node.js が必要）。ブラウザが自動で開きます。
- またはターミナルで `npm start` / `node serve.mjs`（`node serve.mjs 3000` でポート指定、`--no-open` でブラウザ自動起動なし）。
- `index.html` を直接ダブルクリックすると ES Module の読み込みがブラウザにブロックされるため、必ずローカルサーバー経由で開いてください。Three.js は CDN から読み込むためネット接続が必要です。

## スプライト再生成（Blender）
`tools/blender/build_stage1.py` が `assets/stage1/` に PNG と `manifest.json` を出力します（Blender 5.3.1 / EEVEE 正投影 / 透過 RGBA / 余白 8% 以上を自動チェック）。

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
- 自機・敵・ボスは Blender 5.2 でレンダリングした PNG スプライト（`assets/`、`blender_sprites.py`）＋ Canvas フォールバック
- 敵・弾・パーティクル・衝撃波リング・画面シェイク・バナー・ボス3パターン・パワーアップ・ボム・ハイスコア保存（localStorage）
- 演出: キル/ピックアップ/グレイズ時のスコアポップアップ、弾・敵・ピックアップ・背景の脈動、ステージ進行バー、10秒/20秒のウェーブバナー、ボス接近警告、当たり判定リング表示
- 演出: スコアポップアップ、弾・敵の脈動、エンジン炎、速度線、星の瞬き・星雲の回転、ステージ進行バー、ウェーブバナー、当たり判定リング表示
- 演出: キル/ピックアップ/グレイズ時のスコアポップアップ、弾・敵・ピックアップ・背景の脈動、ステージ進行バー、10秒/20秒のウェーブバナー、ボス接近警告、当たり判定リング表示
