# DODONPACHI-STORM

怒首領蜂風のド派手縦シューティング。Three.js + WebAudio（音は全て合成音）で、ブラウザで遊べます。PC・スマホ対応、初心者向けに当たり判定は小さめ・弾速は控えめです。

## 遊び方
- PC: **矢印 / WASD** で移動、**X / スペース** でボム、**P** で一時停止。射撃は自動です。
- スマホ: **ドラッグ**で移動（指で自機を隠さない相対移動）、画面下の **BOMB** ボタンでボム。射撃は自動です。

敵を撃って **CHAIN / GP** を伸ばし、弾をかすって **GRAZE** で得点UP。弾を撃って敵弾を消す（弾消し）や、蜂（BEE）アイテム、ボス「緋蜂 HIBACHI」の3パターン攻撃まで、1ステージ＋ボス戦です。

## 公開URL
GitHub Pages: https://mogiken.github.io/dodonpachi/

## 技術
- `index.html` / `style.css` / `game.js`（Three.js CDN、importmap、ビルド不要）
- 自機・敵・ボスは Blender 5.2 でレンダリングした PNG スプライト（`assets/`、`blender_sprites.py`）＋ Canvas フォールバック
- 敵・弾・パーティクル・衝撃波リング・画面シェイク・バナー・ボス3パターン・パワーアップ・ボム・ハイスコア保存（localStorage）
