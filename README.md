# HoldConfirm

[![CI](https://github.com/monou-jp/holdconfirm/actions/workflows/ci.yml/badge.svg)](https://github.com/monou-jp/holdconfirm/actions/workflows/ci.yml)
[![License: BSD-3-Clause](https://img.shields.io/badge/License-BSD_3--Clause-blue.svg)](LICENSE)

**削除などの取り返しのつかない操作を、うっかり実行させないライブラリ**

「本当に削除しますか？」は、慣れると読まずに押してしまいます。HoldConfirm は、**長押し・名前の入力・数秒の取り消し時間・確認画面**から、操作の重さに合った確かめ方を選べる JavaScript ライブラリです。ボタンに属性を1つ付けるだけで動きます。

English: [README.en.md](README.en.md)

![長押ししているところ](docs/img/hold.png)

**デモ・説明ページ: <https://monou-jp.github.io/holdconfirm/>**

## こんなときに

- 確認画面を読まずに「OK」を押してしまう
- スマホで、隣の削除ボタンに触れてしまった
- 一斉送信の直後に、間違いに気づくことがある
- 利用者を丸ごと消す操作だけは、慎重にさせたい

## 特徴

- ボタンに属性を付けるだけ。送信やリンク、`onclick`、React・Vue などの処理は書き換えない
- **長押し** (`hold`): 押し続けている間だけ進み、離すとやめられる
- **取り消し時間** (`undo`): 数秒待ってから実行し、その間は取り消せる
- **言葉の入力** (`type`): 消す相手の名前を入力するまで実行できない
- **確認画面** (`ask`): 「やめる」が選ばれた状態で開くので、Enter の連打で実行されない
- キーボードでも長押しでき、読み上げソフトでは確認画面に切り替わる
- スクリプトからも `await HoldConfirm.ask()` / `await HoldConfirm.undo()` で使える
- 日本語・英語。文言・秒数・色を変えられる。CSP（nonce）に対応
- 依存ライブラリなし、1ファイル（圧縮版 約12KB・gzip 約5KB）、TypeScript の型定義つき

## 使い方の流れ

![使い方の流れ: 読み込む → 方法を選ぶ → そのまま動く](docs/img/flow.svg)

## 導入

### ファイルを置く（おすすめ）

[`dist/holdconfirm.min.js`](dist/holdconfirm.min.js) をダウンロードしてサイトに置き、読み込みます（[リリース](https://github.com/monou-jp/holdconfirm/releases)からも取得できます）。

```html
<script src="/js/holdconfirm.min.js" defer></script>
```

### CDN

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/holdconfirm@v1.1.0/dist/holdconfirm.min.js" defer></script>
```

版の番号は固定してください。業務システムや外部に接続できない環境では、ファイルを置く方法を使ってください。

### npm（バンドラーを使う場合）

```sh
npm install github:monou-jp/holdconfirm#v1.1.0
```

```js
import HoldConfirm from 'holdconfirm';   // 読み込んだ時点で、ページの data-holdconfirm が有効になる
```

## 使い方

```html
<!-- 長押し -->
<button data-holdconfirm="hold">削除</button>

<!-- 取り消し時間 -->
<button data-holdconfirm="undo" data-holdconfirm-message="お知らせを全員に送ります。">一斉送信</button>

<!-- 言葉の入力 -->
<button data-holdconfirm="type" data-holdconfirm-word="山田 太郎"
        data-holdconfirm-message="山田 太郎さんの記録をすべて消します。">記録を消す</button>

<!-- 確認画面 -->
<button data-holdconfirm="ask" data-holdconfirm-ok="初期化する"
        data-holdconfirm-message="設定を最初の状態に戻します。">設定の初期化</button>
```

もとの処理は今までどおり `click` や `submit` で書きます。HoldConfirm は、確かめが済んだ後にもとの click をそのまま起こします。

### 選び方の目安

| 操作 | 確かめ方 |
|---|---|
| 1件の削除など、よく使うもの | `hold` |
| 一斉送信など、間違いに直後に気づくもの | `undo` |
| 利用者や顧客を丸ごと消すもの | `type` |
| たまにしか使わないもの | `ask` |

## 画面の例

| 取り消し時間 | 名前を入力させる確認 |
|---|---|
| ![取り消し時間](docs/img/undo.png) | ![名前を入力させる確認](docs/img/type.png) |

## 指定できる項目

| 属性 | 既定値 | 内容 |
|---|---|---|
| `data-holdconfirm` | `ask` | `hold` / `type` / `undo` / `ask` |
| `data-holdconfirm-message` | `実行してよいですか？` | 確認の文。`&#10;` で改行。`undo` では取り消し時間の間に表示 |
| `data-holdconfirm-word` | なし | `type` で入力させる言葉（必須） |
| `data-holdconfirm-ok` | `実行する` | 実行ボタンの文字 |
| `data-holdconfirm-cancel` | `やめる` | やめるボタンの文字 |
| `data-holdconfirm-seconds` | `1.5` | 長押しの秒数 |
| `data-holdconfirm-undo` | `5` | 取り消せる秒数 |
| `data-holdconfirm-hint` | `長押しで実行` | 長押しせずに押したときの案内 |

付けられるのは `<button>`・`<a>`・`<input type="submit|button|image|reset">` です。

## JavaScript から使う

```js
if (await HoldConfirm.ask({ message: '3件を削除します。', ok: '削除する' })) remove();
if (await HoldConfirm.ask({ message: 'すべて消えます。', word: '削除' })) removeAll();
if (await HoldConfirm.undo({ message: 'メールを送信します。', seconds: 5 })) send();

HoldConfirm.config({ seconds: 1, ok: '削除する' });   // サイト全体の既定値
HoldConfirm.flush(true);                              // 待っている取り消し時間を今すぐ実行

button.addEventListener('holdconfirm:confirm', (e) => {});  // 確かめが済んだ（e.detail.mode）
button.addEventListener('holdconfirm:cancel', (e) => {});   // やめた・取り消した
```

`<html lang="en">` のページでは英語で表示します。既定値・CSS 変数・CSP・イベントなどの詳細は[説明ページ](https://monou-jp.github.io/holdconfirm/#options)を見てください。

## 注意点

- うっかりを減らすための道具です。**権限の確認やサーバー側での検証の代わりにはなりません**。確かめを飛ばして送信することはできるので、消してよいかは必ずサーバー側でも確かめてください。
- 消した後に戻せる仕組み（ゴミ箱、バックアップ）があれば、そちらのほうが確実です。
- 何にでも付けると、かえって読まれなくなります。取り返しのつかない操作だけに付けてください。
- `undo` で待っている間にページを離れると、実行されません（離れる前にブラウザが知らせます）。
- リンクでの削除は、そもそも POST のフォームにすることをおすすめします。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版（`<dialog>` に対応しているもの）。Internet Explorer では動きません。自動テストは Chromium で行っています。

## 開発

```sh
git clone https://github.com/monou-jp/holdconfirm.git
cd holdconfirm
npm install
npx playwright install chromium   # ブラウザのテスト用（初回のみ）

npm run serve        # http://localhost:8080/ で説明ページ、/examples/ で使い方の例
npm test             # テスト（Node.js 20 以降）
npm run build        # src/ から dist/ と docs/ を作る
```

```
src/          ソース（ここを編集する）
dist/         配布用（npm run build で作る）
docs/         GitHub Pages の説明ページ
examples/     使い方の例
test/         テスト（node:test + Playwright）
scripts/      ビルド・開発用サーバー・画面の例の作成
```

詳しくは [CONTRIBUTING.md](CONTRIBUTING.md) を見てください。変更の履歴は [CHANGELOG.md](CHANGELOG.md) にあります。セキュリティ上の問題は [SECURITY.md](SECURITY.md) の方法で知らせてください。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)
説明ページの写真: [Glenn Carstens-Peters](https://unsplash.com/@glenncarstenspeters)（[Unsplash License](https://unsplash.com/license)）
