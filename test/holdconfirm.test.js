const test = require('node:test'), assert = require('node:assert/strict');
const { same } = require('../holdconfirm.js');
test('入力した言葉の比較', () => { assert.ok(same('山田　太郎 ', '山田 太郎')); assert.ok(same('ＡＢＣ', 'ABC')); assert.ok(!same('山田', '山田 太郎')); assert.ok(!same('', '')); assert.ok(!same('abc', 'ABC')); });
