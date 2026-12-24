# 変更履歴

このプロジェクトは [Semantic Versioning](https://semver.org/lang/ja/) に従います。

## [1.1.0] - 2026-12-24

### 追加

- `HoldConfirm.undo({ message, seconds })`: 取り消し時間を Promise で使える
- `HoldConfirm.flush(run)`: 待っている取り消し時間を今すぐ終える
- `HoldConfirm.config(options)`: サイト全体の既定値を変える
- 英語の表示（`<html lang="en">` または `config({ lang: 'en' })`）
- 属性 `data-holdconfirm-cancel`・`data-holdconfirm-hint`
- `undo` で `data-holdconfirm-message` を表示する
- 取り消し時間を Esc で取り消せる。待っている間にページを離れようとすると知らせる
- イベント `holdconfirm:start`・`holdconfirm:release`。すべてのイベントに `detail.mode`
- CSS 変数 `--holdconfirm-bg`・`--holdconfirm-fg`・`--holdconfirm-toast`
- Content-Security-Policy の nonce に対応。`css: false` で組み込みの CSS を入れない
- `<input type="submit">` などでも長押しの進み具合を表示する
- TypeScript の型定義（`dist/holdconfirm.d.ts`）
- 使い方の例（`examples/`）、開発用サーバー（`npm run serve`）、ブラウザでの自動テスト

### 修正

- ほかの入力欄にフォーカスがあると、長押しがすぐに止まってしまう
- モーダルの `<dialog>` の中のボタンで `undo` を使うと、「取り消す」が押せない
- `undo` で実行した後、フォーカスが失われる
- 確認画面を同時に開くと、要素の id が重なる
- `data-holdconfirm-word` に `$&` などがあると、案内の文が崩れる
- `data-holdconfirm-seconds` に負の値を書くと、長押しが終わらない
- 文字入力の `<input data-holdconfirm>` をクリックすると確認画面が出る
- 二重に読み込むと、イベントが二重に登録される
- `HoldConfirm.ask()` が、内部でボタンを作って click を起こしていた（ページのクリックの記録などに混ざる）

### 変更

- ファイルの配置を変更: ソースは `src/`、配布用は `dist/`。CDN の URL は `.../holdconfirm@v1.1.0/dist/holdconfirm.min.js` になります（1.0.0 の URL はそのまま使えます）
- 確認画面を `role="alertdialog"` にした

## [1.0.0] - 2026-12-23

- 最初の公開

[1.1.0]: https://github.com/monou-jp/holdconfirm/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/monou-jp/holdconfirm/releases/tag/v1.0.0
