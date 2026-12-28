# インストール済み無償ツール記録（2026-12-29）

アート/サウンド刷新用に導入した無償ツールの記録。インストール先ルート: `C:\Users\mogi\Apps\`
（管理者権限は未使用。UAC が必要なインストーラは実行せず、7-Zip で内容を展開した）
ユーザー PATH に上記ルート配下の実行ファイル置き場を追加済み（新規シェルから有効）。

## 安全性チェック方法

- 入手元は **公式 GitHub リポジトリのリリース/生ファイルのみ**（winget マニフェストは参照用）
- ダウンロード後にローカルで **SHA-256 を計算し、公式公開ダイジェスト/チェックサムファイルと一致を確認**
- Authenticode 署名を PowerShell `Get-AuthenticodeSignature` で確認（記録あり）
- インストーラ（.exe/.msi）は**実行せず** 7-Zip / `msiexec /a` / 展開のみで導入（UAC 回避）
- ライセンスを確認（下記）

## インストール一覧

| ツール | Ver | 用途 | DLサイズ | 導入後サイズ | 導入先 | 入手元 | SHA-256（DLファイル） | 検証 | ライセンス |
|---|---|---|---|---|---|---|---|---|---|
| LibreSprite | v1.3 | ピクセルアート作成（Aseprite系、無償） | 43,595,037 B (41.6 MiB) | 190 files / 99,520,214 B (94.9 MiB) | `Apps\LibreSprite` | github.com/LibreSprite/LibreSprite releases v1.3 (`libresprite-v1.3-windows-x86_64.zip`) | `8408d2f962121948e9fbee053756b5e1e7e88d6d645120574d13fca66d475874` | GitHub API asset digest と一致 | GPL-2.0 |
| LMMS | 1.2.2 | 無償DAW（BGM作曲・ミックス、SF2プレイヤー内蔵） | 36,829,951 B (35.1 MiB) | 3064 files / 106,411,487 B (101.5 MiB) | `Apps\LMMS` | github.com/LMMS/lmms releases v1.2.2 (`lmms-1.2.2-win64.exe`) | `5f20af1d782468507417d0785826b1f064fadba88ed1691e2def269922ace56b` | winget マニフェスト記載SHA256・GitHub asset と一致。Authenticode なし（NSIS） | GPL-2.0-or-later |
| ImageMagick | 7.1.2-39 Q16 x64 | 画像処理（パレット量子化・縮小・比較・PNG最適化） | 12,372,959 B (11.8 MiB) | 23 files / 265,424,381 B (253.1 MiB) | `Apps\ImageMagick` | github.com/ImageMagick/ImageMagick releases 7.1.2-39 (`ImageMagick-7.1.2-39-portable-Q16-x64.7z`) | `8b84337dbd326ee28c691b53e184c6014c7ec9b977c8001b82d34a0136ffcf4e` | GitHub API asset digest と一致 | ImageMagick License |
| Dexed | 1.1.1 | 無償FMシンセ（DX7系、VST3/CLAP/スタンドアロン） | 12,355,520 B (11.8 MiB) | 9 files / 27,777,604 B (26.5 MiB) | `Apps\Dexed` | github.com/asb2m10/dexed releases v1.1.1 (`Dexed-1.1.1-win.zip`) | `567eabcfd15674aaae51ca8cbe30b003c6562aeb18ee5bef1f86249cbb3e319c` | リリースの `artifact_sha256sum.txt` と一致 | GPL-3.0 |
| FluidSynth | 2.6.4 | SoundFont→WAV レンダ用シンセ（CLI） | 2,731,260 B (2.6 MiB) | 28 files / 6,436,806 B (6.1 MiB) | `Apps\FluidSynth` | github.com/FluidSynth/fluidsynth releases v2.6.4 (`fluidsynth-v2.6.4-win10-x64-cpp11.zip`) | `c61d0a5df1228b67efed6d7265ca51075153f6d7edb5d38bbb5fc4b806282ac4` | GitHub API asset digest と一致 | LGPL-2.1 |
| GeneralUser GS | v2.0.3 | 無償SoundFont（GM/GS 261音色+13ドラムキット） | 32,319,396 B (30.8 MiB) | `GeneralUser-GS.sf2` 32,319,396 B + `GeneralUser-GS-LICENSE.txt` 2,317 B | `Apps\SoundFonts` | github.com/mrbumpy409/GeneralUser-GS `main` の `GeneralUser-GS.sf2` | `9575028c7a1f589f5770fccc8cff2734566af40cd26ed836944e9a5152688cfe` | 公式リポジトリ本体から取得（公開ダイジェストなし）、サイズ一致 32,319,396 | GeneralUser GS License v2.0（商用含め自由） |
| DotGothic16 | Regular | 日本語ピクセルフォント（OFL） | 2,069,236 B (2.0 MiB) + OFL 4,492 B | `Fonts\` 2 files / 2,073,728 B (2.0 MiB) | `Apps\Fonts` | github.com/google/fonts `ofl/dotgothic16` | TTF `3ad9af88726d42b40f7f365f0dcac785af73cf20ea6f1d5b44e57cc21150b8f1` / OFL `b6630c61ea078cacd7fabe37d14ffe557a0b45b06683374a9aa9e24262993e33` | Google Fonts 公式リポジトリから取得 | SIL OFL 1.1 |
| 7-Zip | 26.06 | 展開・アーカイブ（msiexec /a で導入） | 2,003,456 B (1.9 MiB) | 107 files / 5,968,044 B (5.7 MiB) | `Apps\7-Zip` | github.com/ip7z/7zip releases 26.06 (`7z2606-x64.msi`) | `6dc822569e777d9a3ecd5ffcbc22b55600af87e6c5d9810a64e8566cf5a4af9f` | GitHub API asset digest と一致 | LGPL / BSD |
| innoextract | 1.9 | Inno Setup 展開ユーティリティ（今回未使用・将来用） | 520,705 B (0.5 MiB) | 10 files / 1,300,144 B (1.2 MiB) | `Apps\innoextract` | github.com/dscharrer/innoextract releases 1.9 (`innoextract-1.9-windows.zip`) | `6989342c9b026a00a72a38f23b62a8e6a22cc5de69805cf47d68ac2fec993065` | GitHub リリース本体から取得（digest公開なし） | Boost Software License |

合計（導入済み実体）: 547,234,121 B（521.9 MiB、`Apps\` 全体、SoundFonts/Fonts 含む）

## 未インストール（要管理者権限）

| ツール | Ver | 状況 |
|---|---|---|
| Surge XT | 1.4.2 | `surge-xt-win64-1.4.2-setup.exe`（207,803,712 B / 198.2 MiB）をダウンロード・検証済み: SHA-256 `33f3d6875dec94646cb42af8c64c5fae4b61d98b9b1179a83b2b8f52e584e6bf` は winget マニフェストと一致、Authenticode = **Valid**（CN=Paul Walker）。Inno Setup インストーラが UAC を要求するため**未導入**。導入する場合はユーザーが UAC を承認して実行するか、管理者権限で `Apps\` 外にインストール。当面は LMMS 内蔵シンセ＋GeneralUser GS で代替可能 |

## glimmer 向けメモ

- `magick`（ImageMagick）、`7z`、`fluidsynth`、`innoextract` は新規シェルで PATH から呼び出し可能
- LibreSprite: `C:\Users\mogi\Apps\LibreSprite\libresprite.exe`（ポータブル。GUIでピクセルアート作成）
- LMMS: `C:\Users\mogi\Apps\LMMS\lmms.exe`（内蔵 SoundFont Player で `C:\Users\mogi\Apps\SoundFonts\GeneralUser-GS.sf2` を読み込み可）
- Dexed: VST3/CLAP のみ（LMMS 1.2.2 は VST2 までのためそのままでは使えない。VST3対応ホストが必要）
- フォント: `C:\Users\mogi\Apps\Fonts\DotGothic16-Regular.ttf` と `OFL-DotGothic16.txt`（Web掲載時は OFL 表示が必要）
- ダウンロード一時ファイル: `C:\Users\mogi\AppData\Local\Temp\opencode\dl\`（検証済みインストーラあり）
