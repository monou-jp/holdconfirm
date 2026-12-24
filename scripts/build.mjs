// src/ から dist/ を作り、GitHub Pages 用に docs/ へもコピーする
//   node scripts/build.mjs          作る
//   node scripts/build.mjs --check  作り直した結果が、置いてあるものと同じか確かめる（CI 用）
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { minify } from 'terser';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const check = process.argv.includes('--check');
const read = (p) => readFile(join(root, p), 'utf8');

const pkg = JSON.parse(await read('package.json'));
const src = await read('src/holdconfirm.js');
const types = await read('src/holdconfirm.d.ts');

// 版の番号が、package.json・ソースの見出し・VERSION でそろっているか
const head = src.match(/HoldConfirm v(\d+\.\d+\.\d+)/)?.[1];
const ver = src.match(/var VERSION = '([^']+)'/)?.[1];
if (head !== pkg.version || ver !== pkg.version) {
    console.error(`版の番号がそろっていません: package.json=${pkg.version} 見出し=${head} VERSION=${ver}`);
    process.exit(1);
}

const min = await minify(src, {
    compress: { passes: 2 },
    mangle: true,
    format: { comments: /^!/, ascii_only: false }
});

const out = {
    'dist/holdconfirm.js': src,
    'dist/holdconfirm.min.js': min.code + '\n',
    'dist/holdconfirm.d.ts': types,
    'docs/holdconfirm.js': src,
    'docs/holdconfirm.min.js': min.code + '\n'
};

let stale = [];
for (const [p, body] of Object.entries(out)) {
    if (check) {
        const now = await read(p).catch(() => null);
        if (now !== body) stale.push(p);
    } else {
        await mkdir(dirname(join(root, p)), { recursive: true });
        await writeFile(join(root, p), body);
    }
}
if (check) {
    if (stale.length) { console.error('作り直しが必要です（npm run build）:\n  ' + stale.join('\n  ')); process.exit(1); }
    console.log('dist/ と docs/ は最新です');
} else {
    const kb = (Buffer.byteLength(min.code) / 1024).toFixed(1);
    console.log(`v${pkg.version} を作りました（圧縮版 ${kb} KB）`);
}
