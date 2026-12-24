// docs/img/ の画面の例（hold / undo / type / ask）と、SNS 用の og.png を作り直す
//   npm run screenshots
//   PLAYWRIGHT_CHANNEL=chrome npm run screenshots   インストール済みの Chrome を使う場合
// 日本語のフォントが入っている環境で実行してください
import { chromium } from 'playwright';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const img = (n) => join(root, 'docs', 'img', n);
const url = pathToFileURL(join(root, 'docs', 'index.html')).href;

const browser = await chromium.launch(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {});
const page = await browser.newPage({ viewport: { width: 900, height: 520 }, deviceScaleFactor: 2, locale: 'ja-JP' });

async function open() {
    await page.goto(url);
    await page.addStyleTag({ content: '.toc{display:none}.lay{display:block!important}html{scroll-behavior:auto!important}' });
    await page.locator('#d1').scrollIntoViewIfNeeded();
    await page.evaluate(() => { const r = document.querySelector('#d1').closest('.demo').getBoundingClientRect(); window.scrollBy(0, r.top - 16); });
}

// 長押し: 帯が半分ほど伸びたところ
await open();
const hold = page.locator('#d1').locator('xpath=ancestor::section').locator('.live');
const b = await page.locator('[data-holdconfirm=hold]').first().boundingBox();
await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
await page.mouse.down();
await page.waitForTimeout(800);
await hold.screenshot({ path: img('hold.png') });
await page.mouse.up();

// 取り消し時間
await open();
await page.click('[data-holdconfirm=undo]');
await page.screenshot({ path: img('undo.png') });
await page.keyboard.press('Escape');

// 言葉の入力
await open();
await page.click('[data-holdconfirm=type]');
await page.fill('dialog input', '見本 太郎');
await page.screenshot({ path: img('type.png') });
await page.keyboard.press('Escape');

// 確認画面
await open();
await page.click('[data-holdconfirm=ask]');
await page.screenshot({ path: img('ask.png') });
await page.keyboard.press('Escape');

// og.png（1200×630）
const shot = (await readFile(img('type.png'))).toString('base64');
const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await og.setContent(`<!doctype html><html lang="ja"><meta charset="utf-8"><style>
body{margin:0;width:1200px;height:630px;background:#0b5c7a;color:#fff;font-family:"Hiragino Sans","Noto Sans JP","Yu Gothic UI",Meiryo,sans-serif;display:grid;grid-template-columns:560px 1fr;align-items:center;overflow:hidden}
.l{padding:0 0 0 64px}h1{font-size:76px;margin:0;line-height:1.1}p{font-size:28px;line-height:1.55;white-space:nowrap;margin:22px 0 0;font-weight:700}
ul{list-style:none;padding:0;margin:30px 0 0;display:flex;flex-wrap:wrap;gap:12px}li{border:2px solid #fff;border-radius:8px;padding:5px 12px;font-size:20px}
small{display:block;margin-top:34px;font-size:22px;opacity:.85}
.r img{width:720px;border-radius:14px;box-shadow:0 14px 40px rgba(0,0,0,.35);margin-left:10px}
</style><div class="l"><h1>HoldConfirm</h1><p>削除などの取り返しのつかない操作を、<br>うっかり実行させないライブラリ</p>
<ul><li>長押し</li><li>取り消し時間</li><li>言葉の入力</li><li>確認画面</li></ul><small>github.com/monou-jp/holdconfirm</small></div>
<div class="r"><img src="data:image/png;base64,${shot}"></div></html>`);
await og.screenshot({ path: img('og.png') });

await browser.close();
console.log('docs/img/ を作り直しました');
