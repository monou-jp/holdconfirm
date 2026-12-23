# HoldConfirm

**削除などの取り返しのつかない操作を、うっかり実行させないライブラリ**

「本当に削除しますか？」は、慣れると読まずに押してしまいます。長押し、名前の入力、数秒の取り消し時間から、操作の重さに合った確かめ方を選べます。

![長押ししているところ](docs/img/hold.png)

## こんなときに

- 確認画面を読まずに「OK」を押してしまう
- スマホで、隣の削除ボタンに触れてしまった
- 一斉送信の直後に、間違いに気づくことがある
- 利用者を丸ごと消す操作だけは、慎重にさせたい

## デモ・マニュアル

[https://monou-jp.github.io/holdconfirm/](https://monou-jp.github.io/holdconfirm/)

手元で確認する場合は、`docs/index.html` をブラウザで開いてください。

## 特徴

- ボタンに属性を付けるだけ。送信やリンク、ほかのスクリプトの動きは変わらない
- 長押し: 押し続けている間だけ進み、離すとやめられる
- 言葉の入力: 消す相手の名前を入力させる
- 取り消し時間: 数秒待ってから実行し、その間は取り消せる
- 確認画面: 「やめる」が選ばれた状態で開くので、Enterの連打で実行されない
- キーボードでも長押しでき、読み上げソフトでは確認画面に切り替わる
- スクリプトからも `await HoldConfirm.ask()` で使える
- 依存ライブラリなし、1ファイル（圧縮版は約8KB）

## 使い方の流れ

![使い方の流れ](docs/img/flow.svg)

## 使い方

```html
<button data-holdconfirm="hold">削除（長押し）</button>

<button data-holdconfirm="type" data-holdconfirm-word="山田 太郎"
        data-holdconfirm-message="山田 太郎さんの記録をすべて消します。">記録を消す</button>

<button data-holdconfirm="undo">一斉送信</button>

<script src="holdconfirm.js" defer></script>
```

圧縮版を使う場合は、`holdconfirm.min.js` に読み替えてください。

CDN から読み込む場合:

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/holdconfirm@1.0.0/holdconfirm.min.js" defer></script>
```

## 画面の例

### 名前を入力させる確認

![名前を入力させる確認](docs/img/type.png)

### 取り消せる時間

![取り消せる時間](docs/img/undo.png)

## 指定できる項目

| 指定 | 既定値 | 内容 |
|---|---|---|
| `data-holdconfirm` | `ask` | `hold`: 長押し / `type`: 言葉の入力 / `undo`: 待ってから実行 / `ask`: 確認画面 |
| `data-holdconfirm-message` | `実行してよいですか？` | 確認の文。何が起きるかを具体的に書く |
| `data-holdconfirm-word` | なし | `type` で入力させる言葉 |
| `data-holdconfirm-ok` | `実行する` | 実行ボタンの文字 |
| `data-holdconfirm-seconds` | `1.5` | 長押しの秒数 |
| `data-holdconfirm-undo` | `5` | 取り消せる秒数 |

## JavaScript から使う

```js
if (await HoldConfirm.ask({ message: '3件を削除します。', ok: '削除する' })) remove();
if (await HoldConfirm.ask({ message: 'すべて消えます。', word: '削除' })) removeAll();

button.addEventListener('holdconfirm:cancel', () => {});    // やめたとき
```

**選び方の目安**

| 操作 | 確かめ方 |
|---|---|
| 1件の削除など、よく使うもの | `hold` |
| 一斉送信など、間違いに直後に気づくもの | `undo` |
| 利用者や顧客を丸ごと消すもの | `type` |
| たまにしか使わないもの | `ask` |

## 注意点

- うっかりを減らすための道具です。権限の確認や、消した後に戻せる仕組み（ゴミ箱、バックアップ）の代わりにはなりません。
- 何にでも付けると、かえって読まれなくなります。取り返しのつかない操作だけに付けてください。
- `undo` で待っている間にページを離れると、実行されません。
- `button`・`a`・`input` に付けてください。リンクでの削除は、そもそも POST のフォームにすることをおすすめします。

## 動作環境

Chrome・Edge・Firefox・Safari の最近の版を想定しています。Internet Explorer では動きません。
動作確認は Chromium で行っています。ほかのブラウザで使う場合は、公開前に確認してください。

## テスト

```
npm test
```

Node.js 18 以降で動きます。

## ライセンス

[BSD 3-Clause License](LICENSE)

制作: [門王](https://monou.jp)
