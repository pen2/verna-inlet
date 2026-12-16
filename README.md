# ヴェルナの入り江 | Verna Inlet

嵐がやむと、船は入り江の底にいた。誰もいない島を歩き、古い機械を動かして、もう一度船を浮かべる方法を探す一人称3D探索ゲームです。

**[ブラウザでプレイする](https://cygnus2.jp/games/verna-inlet/)**　·　日本語　·　PC / スマートフォン　·　v2.1.0

[![夕暮れのヴェルナ島と漁船のキービジュアル](dist/share.jpg)](https://cygnus2.jp/games/verna-inlet/)

## ローカルで遊ぶ

WebGL が使えるブラウザと Python 3 があれば起動できます。ゲーム本体は HTML、CSS、JavaScript と画像だけで動きます。パッケージのインストールや事前ビルドは不要です。

```sh
git clone https://github.com/pen2/verna-inlet.git
cd verna-inlet
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

[http://127.0.0.1:8000/](http://127.0.0.1:8000/) を開き、「探索を始める」を選びます。サーバーは `Ctrl+C` で停止できます。

| 操作 | マウス・タッチ | キーボード |
| --- | --- | --- |
| 見回す | ドラッグまたはスワイプ | 矢印キー |
| 移動する・調べる | 目印をクリックまたはタップ | `Tab` で選択 → `Enter` |
| 操作できる対象を一覧で見る | 周囲を調べる | `E` |
| 集めた資料を読む | 手帳 | `J` |
| メニューを開く・ダイアログを閉じる | メニューまたは閉じるボタン | `Esc` |

進行はブラウザの `localStorage` に自動保存されます。公開サイトとローカル環境ではセーブデータが別になります。ローカルで前回の続きを遊ぶときはホスト名とポート番号を揃えてください。

## コードの読み方

[`dist/`](dist/) にあるファイルを直接編集します。[`index.html`](dist/index.html) の末尾で、基礎処理、シーン、描画、ゲーム進行の順にスクリプトを読み込みます。各ファイルは即時実行関数で内部の変数を閉じ、ほかのファイルから使う機能を `window` に公開します。

> **ネタバレ注意**　`story.js` と `check-game.cjs` には謎解きの条件と結末が含まれています。

| 変更したいもの | 主なファイル |
| --- | --- |
| 画面、入力、セーブ、演出 | [game.js](dist/game.js) · [style.css](dist/style.css) |
| 行動の条件、資料、分岐、旧セーブの移行 | [story.js](dist/story.js) |
| 視点間の歩行経路 | [walk.js](dist/walk.js) |
| 立体の組み立て、家具、建物、機械 | [geometry.js](dist/geometry.js) · [props.js](dist/props.js) · [buildings.js](dist/buildings.js) · [machines.js](dist/machines.js) |
| 入り江と旧浴場、集会所と住宅街 | [inlet-maps.js](dist/inlet-maps.js) · [settlement.js](dist/settlement.js) |
| 共通の組み立て処理と揚水場、船渠周辺 | [scenes.js](dist/scenes.js) · [harbor-end.js](dist/harbor-end.js) |
| 光、影、水面、マテリアル | [renderer.js](dist/renderer.js) · [shaders.js](dist/shaders.js) · [assets/mat/](dist/assets/mat/) |
| 足音、機械音、環境音、残響 | [soundscape.js](dist/soundscape.js) |

### 水位を変える操作が画面に届くまで

1. 各エリアの `views` がカメラの位置と注視点、`spots` がレバーなどの操作位置を定義します。`InletStory.actions(state)` が現在地と進行状況から操作の候補を組み立て、`InletRenderer.project()` が3D座標を画面上の目印に変換します。
2. プレイヤーがレバーを操作すると、ゲームの判定に使う `state` が更新されます。描画用の `levels` は毎フレーム少しずつ目標値に近づきます。この分離により、水面や浮き桟橋が移動中でも、セーブには確定した状態を記録できます。
3. 移動時は `paths` の経由点をたどります。`walk.js` が角を二次ベジェ曲線で丸め、経路上の累積距離からカメラ位置を求めます。船渠のように複数の部屋が一つの3D空間を共有する場合は、`sameScene()` が共通の `world` を認識し、部屋を行き来するたびに戻る確認が出るのを防ぎます。

セーブのキーは `verna-inlet:harbor:v4` です。チェックポイントと音声設定にはそれぞれ `:before-pump` と `:audio` を付けます。旧版の `verna-inlet:survey:v3` を読み込む移行処理もあります。

### WebGL 1 で描く島

- **建物と道具**　メートル単位で部品を組み合わせ、JavaScript で三角形のメッシュを生成します。動かない部品は材質ごとにまとめ、可動部は個別に姿勢を更新します。
- **光と風**　太陽と、シーンや視点に応じて選んだ照明の影を別々のシャドウマップに描きます。吊り灯のモデルと光源は同じ振り子の動きを使います。電線は両端を固定し、風を受ける中央部を大きく揺らします。
- **海面**　水面の高さを基準にカメラを反転し、空と地形の映り込みを描きます。通常の視点では水面を描く直前に背景をコピーし、波の傾きに合わせて参照位置をずらして屈折を表現します。視線の角度で反射の強さを変え、水深に応じて海底の色を減衰させます。波しぶきは独立した粒子です。
- **端末差への対応**　`WEBGL_depth_texture` を利用できない場合は画面の奥行きを使う屈折と後処理を省き、波と映り込みを残します。材質の凹凸には対応端末で `OES_standard_derivatives` を使います。

### Web Audio API で作る音

足音は石、タイル、木、金属、梯子、泥の6種類です。床材ごとに衝撃音や共鳴を変え、各6通りの波形を生成します。必要な音を初回に合成して再利用し、歩行時間に合わせて再生を予約します。機械の連続音は視点との距離や向きで音量と左右の定位を変えます。室内の響きには合成したステレオのインパルス応答を使います。

## 開発とテスト

リポジトリのルートで実行します。検証とテクスチャ生成には Node.js、配布ファイルの作成には Python 3 の標準ライブラリを使います。

```sh
node scripts/check-game.cjs
node scripts/check-sound.cjs
```

- [check-game.cjs](scripts/check-game.cjs) はゲーム本体の定義を読み込み、9エリア、28視点、13件の記録、2つの結末を含む進行条件、旧セーブ、経路と可動部の座標を検査します。
- [check-sound.cjs](scripts/check-sound.cjs) は36通りの足音、10種の効果音、モーターのループ境界、4つのサンプルレートでの残響を音声デバイスなしで検査します。

描画と音の聞こえ方はブラウザで確認します。水位が変わる前後の映り込み、照明と影の揺れ、床材をまたぐときの足音が主な確認箇所です。

### テクスチャの再生成

素材は同梱済みです。木の裂け目や石の風化、塗装の傷、細かな波の生成方法を変更する場合は [weather.cjs](scripts/weather.cjs) を編集して次を実行します。

```sh
node scripts/weather.cjs
```

固定シードで `dist/assets/mat/` の `weather.png`、`workshop.png`、`fracture.png`、`capillary.png` を上書きします。色や凹凸など複数の情報を各画像のチャンネルに格納するため、生成側とシェーダー側で読み書きするチャンネルを揃えてください。

## 配布方法

| 形式 | 手順 | 出力 |
| --- | --- | --- |
| 静的サイト | `dist/` の中身をディレクトリ構成ごと配置 | `index.html` を入口として配信 |
| 単一 HTML | `python3 scripts/build-offline.py` | `Verna-Inlet.html` |
| WordPress プラグイン | `python3 scripts/package-wordpress.py verna-inlet.zip` | `verna-inlet.zip` |

[オフライン版](scripts/build-offline.py) は JavaScript、CSS、プレイに必要な画像を HTML 内に埋め込みます。[WordPress 版](scripts/package-wordpress.py) は JS と CSS の内容からキャッシュ更新用のハッシュを生成します。[プラグイン](scripts/wordpress-entry.php) を有効化すると、`/games/verna-inlet/` でゲームを配信し、末尾のスラッシュがないアクセスを正規の URL に転送します。

別のドメインやパスで配信する場合は、`index.html` の canonical、OGP、X カードの絶対 URL と、WordPress を使う場合はプラグインの配信パスを更新してください。X の投稿文は canonical の URL を使います。共有画像は [share.jpg](dist/share.jpg)（1200 × 630）です。
