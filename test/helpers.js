// ブラウザでのテストの準備
//   既定では Playwright の Chromium を使う（npx playwright install chromium）
//   PLAYWRIGHT_CHANNEL=chrome や msedge を指定すると、インストール済みのブラウザを使う
//   どれも使えないときは、ブラウザのテストを飛ばす
const fs = require('node:fs');
const path = require('node:path');

// HOLDCONFIRM_LIB=dist/holdconfirm.min.js で、圧縮版を確かめられる
const LIB = fs.readFileSync(path.join(__dirname, '..', process.env.HOLDCONFIRM_LIB || 'src/holdconfirm.js'), 'utf8');

async function launch() {
    let pw;
    try { pw = require('playwright'); } catch { return null; }
    const tries = process.env.PLAYWRIGHT_CHANNEL ? [{ channel: process.env.PLAYWRIGHT_CHANNEL }] : [{}, { channel: 'chrome' }, { channel: 'msedge' }];
    for (const opt of tries) {
        try { return await pw.chromium.launch(opt); } catch { /* 次を試す */ }
    }
    return null;
}

// body の HTML を置いて、ライブラリを読み込んだページを返す
async function page(browser, body, { head = '', lang = 'ja' } = {}) {
    const p = await browser.newPage();
    await p.setContent(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8">${head}</head><body>${body}<p id="log"></p></body></html>`);
    await p.addScriptTag({ content: LIB });
    // ボタンの click が本当に起きたか、イベントが起きたかを記録する
    await p.evaluate(() => {
        window.events = [];
        document.querySelectorAll('[data-holdconfirm]').forEach((b) => {
            b.addEventListener('click', () => window.events.push('click:' + b.id));
            ['confirm', 'cancel', 'start', 'release'].forEach((t) => b.addEventListener('holdconfirm:' + t, () => window.events.push(t + ':' + b.id)));
        });
    });
    return p;
}

async function holdMouse(p, selector, ms) {
    const box = await p.locator(selector).boundingBox();
    await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await p.mouse.down();
    await p.waitForTimeout(ms);
    await p.mouse.up();
}

const events = (p) => p.evaluate(() => window.events);

module.exports = { LIB, launch, page, holdMouse, events };
