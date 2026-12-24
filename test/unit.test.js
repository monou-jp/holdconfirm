// ブラウザを使わずに確かめられるもの
const test = require('node:test');
const assert = require('node:assert/strict');
const HoldConfirm = require('../src/holdconfirm.js');
const pkg = require('../package.json');

test('入力した言葉の比較（全角・半角、空白の違いは同じとみなす）', () => {
    const { same } = HoldConfirm;
    assert.ok(same('山田　太郎 ', '山田 太郎'));
    assert.ok(same('ＡＢＣ', 'ABC'));
    assert.ok(same(' 山田  太郎', '山田 太郎'));
    assert.ok(same('ｶﾀｶﾅ', 'カタカナ'));
    assert.ok(!same('山田', '山田 太郎'));
    assert.ok(!same('', ''));
    assert.ok(!same('   ', '  '));
    assert.ok(!same('abc', 'ABC'), '大文字・小文字は区別する');
    assert.ok(!same(null, 'a'));
    assert.ok(!same(undefined, undefined));
});

test('版の番号が package.json とそろっている', () => {
    assert.equal(HoldConfirm.version, pkg.version);
});

test('ブラウザ以外で読み込んでもエラーにならず、画面を使う機能は持たない', () => {
    assert.equal(typeof HoldConfirm.same, 'function');
    assert.equal(typeof HoldConfirm.config, 'function');
    assert.equal(HoldConfirm.ask, undefined);
});

test('config: 既定値の変更と、危険なキーの無視', () => {
    const c = HoldConfirm.config({ seconds: 3, ok: '消す', __proto__: { polluted: true } });
    assert.equal(c.seconds, 3);
    assert.equal(c.ok, '消す');
    assert.equal({}.polluted, undefined);
    const en = HoldConfirm.config({ lang: 'en' });
    assert.equal(en.cancel, 'Cancel');
    assert.equal(en.ok, '消す', '自分で決めた値は言語より優先される');
    HoldConfirm.config({ lang: 'ja', seconds: 1.5, ok: '実行する' });
});

test('dist/ が src/ と同じ内容になっている', () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const read = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');
    assert.equal(read('dist/holdconfirm.js'), read('src/holdconfirm.js'), 'npm run build を実行してください');
    assert.equal(read('docs/holdconfirm.js'), read('src/holdconfirm.js'), 'npm run build を実行してください');
});
