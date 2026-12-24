// 実際のブラウザ（Chromium）で動きを確かめる
const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { LIB, launch, page, holdMouse, events } = require('./helpers.js');

let browser;
before(async () => { browser = await launch(); });
after(async () => { if (browser) await browser.close(); });
const it = (name, fn) => test(name, async (t) => {
    if (!browser && process.env.CI) throw new Error('CI ではブラウザのテストを飛ばせません');
    if (!browser) return t.skip('ブラウザを起動できません（npx playwright install chromium を実行してください）');
    await fn();
});

// ---------- 長押し
it('hold: 押し続けると実行される', async () => {
    const p = await page(browser, '<button id="h" data-holdconfirm="hold" data-holdconfirm-seconds="0.3">削除</button>');
    await holdMouse(p, '#h', 600);
    assert.deepEqual(await events(p), ['start:h', 'confirm:h', 'click:h']);
    assert.equal(await p.locator('.holdconfirm-bar').count(), 0, '進み具合の帯は消える');
});

it('hold: 途中で離すと実行されず、案内が出る', async () => {
    const p = await page(browser, '<button id="h" data-holdconfirm="hold" data-holdconfirm-seconds="1">削除</button>');
    await holdMouse(p, '#h', 150);
    assert.deepEqual(await events(p), ['start:h', 'release:h']);
    assert.equal(await p.textContent('.holdconfirm-hint'), '長押しで実行');
});

it('hold: ほかの入力欄にフォーカスがあっても、長押しで実行できる', async () => {
    const p = await page(browser, '<input id="i"><button id="h" data-holdconfirm="hold" data-holdconfirm-seconds="0.3">削除</button>');
    await p.focus('#i');
    await holdMouse(p, '#h', 600);
    assert.ok((await events(p)).includes('click:h'));
});

it('hold: ボタンの外へ指を動かすとやめる', async () => {
    const p = await page(browser, '<button id="h" data-holdconfirm="hold" data-holdconfirm-seconds="0.5">削除</button>');
    const box = await p.locator('#h').boundingBox();
    await p.mouse.move(box.x + 5, box.y + 5); await p.mouse.down();
    await p.mouse.move(box.x + 300, box.y + 300);
    await p.waitForTimeout(800); await p.mouse.up();
    assert.ok(!(await events(p)).includes('click:h'));
});

it('hold: キーボード（Space / Enter）の長押しでも実行でき、短く押しただけでは実行されない', async () => {
    const p = await page(browser, '<button id="h" data-holdconfirm="hold" data-holdconfirm-seconds="0.3">削除</button>');
    await p.focus('#h');
    await p.keyboard.press('Enter');
    assert.ok(!(await events(p)).includes('click:h'));
    await p.keyboard.down(' '); await p.waitForTimeout(600); await p.keyboard.up(' ');
    assert.ok((await events(p)).includes('click:h'));
});

it('hold: 読み上げソフトなど、押し続けられない操作では確認画面に切り替わる', async () => {
    const p = await page(browser, '<button id="h" data-holdconfirm="hold">削除</button>');
    await p.evaluate(() => document.getElementById('h').click());   // detail=0 の click
    assert.equal(await p.locator('dialog.holdconfirm[open]').count(), 1);
    await p.click('.holdconfirm-ok');
    assert.ok((await events(p)).includes('click:h'));
});

it('hold: 負の秒数などは既定値として扱う', async () => {
    const p = await page(browser, '<button id="h" data-holdconfirm="hold" data-holdconfirm-seconds="-1">削除</button>');
    await holdMouse(p, '#h', 2000);
    assert.ok((await events(p)).includes('click:h'));
});

it('hold: input type=submit でも長押しでフォームが送信される', async () => {
    const p = await page(browser, '<form id="f" onsubmit="event.preventDefault();window.events.push(\'submit\')"><input type="submit" id="s" value="送信" data-holdconfirm="hold" data-holdconfirm-seconds="0.3"></form>');
    await p.click('#s');
    assert.ok(!(await events(p)).includes('submit'));
    await holdMouse(p, '#s', 600);
    assert.ok((await events(p)).includes('submit'));
});

// ---------- 確認画面
it('ask: 「やめる」から始まり、Enter を押しても実行されない', async () => {
    const p = await page(browser, '<button id="a" data-holdconfirm="ask" data-holdconfirm-message="消します" data-holdconfirm-ok="消す" data-holdconfirm-cancel="戻る">x</button>');
    await p.click('#a');
    assert.equal(await p.textContent('dialog p'), '消します');
    assert.equal(await p.textContent('.holdconfirm-ok'), '消す');
    assert.equal(await p.evaluate(() => document.activeElement.textContent), '戻る');
    await p.keyboard.press('Enter');
    assert.equal(await p.locator('dialog').count(), 0);
    assert.deepEqual(await events(p), ['cancel:a']);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'a', 'フォーカスがボタンに戻る');
});

it('ask: 実行を選ぶと、もとの click が起きる。Esc ではやめる', async () => {
    const p = await page(browser, '<button id="a" data-holdconfirm>x</button>');
    await p.click('#a'); await p.keyboard.press('Escape');
    await p.click('#a'); await p.click('.holdconfirm-ok');
    assert.deepEqual(await events(p), ['cancel:a', 'confirm:a', 'click:a']);
});

it('ask: フォームの送信ボタンでは、Enter での送信も確認してから送る', async () => {
    const p = await page(browser, '<form onsubmit="event.preventDefault();window.events.push(\'submit\')"><input id="t"><button id="a" data-holdconfirm="ask">送信</button></form>');
    await p.focus('#t'); await p.keyboard.press('Enter');
    assert.equal(await p.locator('dialog[open]').count(), 1);
    assert.ok(!(await events(p)).includes('submit'));
    await p.click('.holdconfirm-ok');
    assert.ok((await events(p)).includes('submit'));
});

it('ask: requestSubmit(button) による送信も止める', async () => {
    const p = await page(browser, '<form id="f" onsubmit="event.preventDefault();window.events.push(\'submit\')"><button id="a" data-holdconfirm="ask">送信</button></form>');
    await p.evaluate(() => document.getElementById('f').requestSubmit(document.getElementById('a')));
    assert.equal(await p.locator('dialog[open]').count(), 1);
    assert.ok(!(await events(p)).includes('submit'));
});

it('ask: 無効なボタンでは何もしない', async () => {
    const p = await page(browser, '<button id="a" data-holdconfirm aria-disabled="true">x</button>');
    await p.click('#a', { force: true });
    assert.equal(await p.locator('dialog').count(), 0);
    assert.deepEqual(await events(p), []);
});

it('ask: 文字入力の input には反応しない', async () => {
    const p = await page(browser, '<input id="t" data-holdconfirm="ask">');
    await p.click('#t');
    assert.equal(await p.locator('dialog').count(), 0);
});

it('ask: リンクでは、確認してから移動する', async () => {
    const p = await page(browser, '<a id="l" href="#moved" data-holdconfirm>移動</a>');
    await p.click('#l');
    assert.equal(await p.evaluate(() => location.hash), '');
    await p.click('.holdconfirm-ok');
    assert.equal(await p.evaluate(() => location.hash), '#moved');
});

// ---------- 言葉の入力
it('type: 言葉が一致するまで実行できない（全角・半角の違いは許す）', async () => {
    const p = await page(browser, '<button id="t" data-holdconfirm="type" data-holdconfirm-word="山田 太郎">x</button>');
    await p.click('#t');
    assert.equal(await p.textContent('dialog label'), '確認のため「山田 太郎」と入力してください');
    assert.ok(await p.isDisabled('.holdconfirm-ok'));
    await p.fill('dialog input', '山田');
    await p.keyboard.press('Enter');
    assert.equal(await p.locator('dialog').count(), 1, '一致しないうちは Enter でも実行されない');
    await p.fill('dialog input', '山田　太郎');
    assert.ok(!(await p.isDisabled('.holdconfirm-ok')));
    await p.keyboard.press('Enter');
    assert.deepEqual(await events(p), ['confirm:t', 'click:t']);
});

it('type: 言葉の中の $& などをそのまま表示する', async () => {
    const p = await page(browser, '<button id="t" data-holdconfirm="type" data-holdconfirm-word="A$&amp;B">x</button>');
    await p.click('#t');
    assert.equal(await p.textContent('dialog label'), '確認のため「A$&B」と入力してください');
});

it('type: 言葉の指定がないときは何もせず、コンソールに知らせる', async () => {
    const p = await page(browser, '<button id="t" data-holdconfirm="type">x</button>');
    const errors = []; p.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await p.click('#t');
    assert.equal(await p.locator('dialog').count(), 0);
    assert.equal(errors.length, 1);
});

it('type: 確認の文は HTML として解釈されない', async () => {
    const p = await page(browser, '<button id="t" data-holdconfirm="type" data-holdconfirm-word="<b>x</b>" data-holdconfirm-message="<img src=x onerror=alert(1)>">x</button>');
    await p.click('#t');
    assert.equal(await p.locator('dialog img, dialog b').count(), 0);
    assert.equal(await p.textContent('dialog p'), '<img src=x onerror=alert(1)>');
});

// ---------- 取り消し時間
it('undo: 時間が過ぎると実行され、フォーカスはボタンに戻る', async () => {
    const p = await page(browser, '<button id="u" data-holdconfirm="undo" data-holdconfirm-undo="1" data-holdconfirm-message="お知らせを送ります">送信</button>');
    await p.click('#u');
    assert.match(await p.textContent('.holdconfirm-undo span'), /お知らせを送ります\n1秒後に実行します/);
    await p.waitForTimeout(1400);
    assert.deepEqual(await events(p), ['confirm:u', 'click:u']);
    assert.equal(await p.evaluate(() => document.activeElement.id), 'u');
});

it('undo: 「取り消す」や Esc で取り消せる', async () => {
    const p = await page(browser, '<button id="u" data-holdconfirm="undo">送信</button>');
    await p.click('#u'); await p.click('.holdconfirm-undo button');
    await p.click('#u'); await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    assert.deepEqual(await events(p), ['cancel:u', 'cancel:u']);
    assert.equal(await p.locator('.holdconfirm-undo').count(), 0);
});

it('undo: 待っている間に同じボタンを押しても、二重に実行されない', async () => {
    const p = await page(browser, '<button id="u" data-holdconfirm="undo" data-holdconfirm-undo="1">送信</button>');
    await p.click('#u');
    await p.locator('#u').click({ force: true });
    await p.waitForTimeout(1500);
    assert.deepEqual(await events(p), ['confirm:u', 'click:u']);
});

it('undo: モーダルの dialog の中のボタンでも「取り消す」を押せる', async () => {
    const p = await page(browser, '<dialog id="d"><button id="u" data-holdconfirm="undo">送信</button></dialog>');
    await p.evaluate(() => document.getElementById('d').showModal());
    await p.click('#u');
    await p.click('.holdconfirm-undo button', { timeout: 2000 });
    assert.deepEqual(await events(p), ['cancel:u']);
});

// ---------- スクリプトから
it('HoldConfirm.ask: 選んだ結果が Promise で返る', async () => {
    const p = await page(browser, '');
    const r1 = p.evaluate(() => HoldConfirm.ask({ message: '消します', ok: '消す' }));
    await p.click('.holdconfirm-ok');
    assert.equal(await r1, true);
    const r2 = p.evaluate(() => HoldConfirm.ask({ word: '削除' }));
    await p.click('.holdconfirm-cancel');
    assert.equal(await r2, false);
    assert.deepEqual(await events(p), [], 'ボタンを作って click させたりはしない');
});

it('HoldConfirm.ask: 同時に開いても id が重ならない', async () => {
    const p = await page(browser, '');
    await p.evaluate(() => { HoldConfirm.ask({ message: 'a' }); HoldConfirm.ask({ message: 'b' }); });
    const ids = await p.evaluate(() => [...document.querySelectorAll('dialog p')].map((e) => e.id));
    assert.equal(new Set(ids).size, 2);
});

it('HoldConfirm.undo / flush: 取り消し時間を Promise で使える', async () => {
    const p = await page(browser, '');
    const r1 = p.evaluate(() => HoldConfirm.undo({ seconds: 0.5, message: '送信します' }));
    assert.equal(await r1, true);
    const r2 = p.evaluate(() => HoldConfirm.undo());
    await p.click('.holdconfirm-undo button');
    assert.equal(await r2, false);
    const r3 = p.evaluate(() => HoldConfirm.undo({ seconds: 60 }));
    await p.evaluate(() => HoldConfirm.flush(true));
    assert.equal(await r3, true);
});

// ---------- 設定
it('lang: <html lang="en"> では英語で表示する', async () => {
    const p = await page(browser, '<button id="a" data-holdconfirm>x</button>', { lang: 'en' });
    await p.click('#a');
    assert.equal(await p.textContent('.holdconfirm-cancel'), 'Cancel');
    assert.equal(await p.textContent('dialog p'), 'Are you sure?');
});

it('config: 既定値を変えられる', async () => {
    const p = await page(browser, '<button id="a" data-holdconfirm>x</button>');
    await p.evaluate(() => HoldConfirm.config({ ok: 'はい', cancel: 'いいえ' }));
    await p.click('#a');
    assert.equal(await p.textContent('.holdconfirm-ok'), 'はい');
    assert.equal(await p.textContent('.holdconfirm-cancel'), 'いいえ');
});

it('二重に読み込んでも、確認が二重に出ない', async () => {
    const p = await page(browser, '<button id="a" data-holdconfirm>x</button>');
    await p.addScriptTag({ content: LIB });
    await p.click('#a');
    assert.equal(await p.locator('dialog').count(), 1);
    assert.equal(await p.locator('style[data-holdconfirm-style]').count(), 1);
});

it('CSP: script の nonce を style に引き継ぐ', async () => {
    const p = await browser.newPage();
    await p.route('https://example.test/', (r) => r.fulfill({
        contentType: 'text/html',
        headers: { 'Content-Security-Policy': "script-src 'nonce-abc'; style-src 'nonce-abc'" },
        body: '<!doctype html><html lang="ja"><head><script nonce="abc">' + LIB.replace(/<\/script/gi, '<\\/script') + '</script></head><body><button id="h" data-holdconfirm="hold">x</button></body></html>'
    }));
    await p.goto('https://example.test/');
    assert.equal(await p.evaluate(() => getComputedStyle(document.getElementById('h')).userSelect), 'none', 'CSS が適用されている');
});

it('css: false で組み込みの CSS を入れない', async () => {
    const p = await page(browser, '', { head: '<script>window.HOLDCONFIRM_CONFIG = { css: false }</script>' });
    assert.equal(await p.locator('style[data-holdconfirm-style]').count(), 0);
});
