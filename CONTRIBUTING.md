# 開発に参加する

不具合の報告・要望・プルリクエストを歓迎します。

## 不具合の報告・要望

[Issues](https://github.com/monou-jp/holdconfirm/issues) から送ってください。不具合の場合は、次のことを書いてもらえると助かります。

- ブラウザと OS の種類・版
- 再現する最小の HTML
- 期待した動きと、実際の動き

セキュリティ上の問題は Issues に書かず、[SECURITY.md](SECURITY.md) の方法で知らせてください。

## 開発の準備

Node.js 20 以降が必要です。

```sh
git clone https://github.com/monou-jp/holdconfirm.git
cd holdconfirm
npm install
npx playwright install chromium   # ブラウザのテスト用
```

インストール済みの Chrome や Edge を使う場合は、`npx playwright install` の代わりに `PLAYWRIGHT_CHANNEL=chrome`（または `msedge`）を指定してテストを実行できます。

## 作業の流れ

1. `src/holdconfirm.js` を編集する（`dist/` と `docs/holdconfirm*.js` は直接編集しない）
2. `npm run serve` で http://localhost:8080/ を開き、動きを確かめる
3. テストを足す（`test/browser.test.js`）
4. `npm run build` で `dist/` と `docs/` を作り直す
5. `npm test` がすべて通ることを確かめる
6. 見た目が変わった場合は `npm run screenshots` で画面の例を作り直す

## 方針

- 依存ライブラリは使わない。1ファイルで動くようにする
- もとの click をそのまま起こす仕組みを守る（使う側のコードを書き換えさせない）
- キーボード・読み上げソフトでも使えるようにする
- 文字は `textContent` で表示し、`innerHTML` や `eval` は使わない
- 属性・API を増やすときは、README と `docs/index.html`、`src/holdconfirm.d.ts` も更新する

## 公開の手順（管理者向け）

1. `package.json`、`src/holdconfirm.js` の見出しと `VERSION` の版の番号を上げる
2. `CHANGELOG.md` を書く。README・docs の CDN の URL の版を上げる
3. `npm run build && npm test`
4. コミットして `v1.2.3` の形でタグを付け、push する（GitHub Actions がリリースを作ります）
