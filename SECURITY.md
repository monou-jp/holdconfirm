# セキュリティ

## 対応している版

最新の版のみ修正します。

## 問題の知らせ方

セキュリティ上の問題を見つけた場合は、公開の Issue には書かず、GitHub の [Private vulnerability reporting](https://github.com/monou-jp/holdconfirm/security/advisories/new) から知らせてください。

できるだけ早く確認し、修正の予定をお知らせします。

## HoldConfirm が守るもの・守らないもの

HoldConfirm は、画面上の操作ミスを減らすための道具です。

- 守るもの: 利用者が、意図せずに取り返しのつかない操作を実行してしまうこと
- 守らないもの: 悪意のある利用者による操作。開発ツールやスクリプトを使えば、確かめを飛ばして送信できます

削除などの操作は、必ずサーバー側で権限を確かめてください。

## 実装上の配慮

- 確認の文・言葉は `textContent` で表示し、HTML として解釈しません
- `eval`・`new Function`・`innerHTML` は使いません
- 外部と通信しません
- Content-Security-Policy の nonce に対応しています
