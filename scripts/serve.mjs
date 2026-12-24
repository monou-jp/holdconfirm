// 手元で試すための簡単なサーバー（開発用。公開サーバーには使わないでください）
//   npm run serve            http://localhost:8080/
//   PORT=3000 npm run serve
// /          → docs/（GitHub Pages と同じページ）
// /examples/ → examples/
// /dist/     → dist/
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 8080;
const host = process.env.HOST || '127.0.0.1';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.ts': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8' };
const MOUNTS = [['/examples/', 'examples'], ['/dist/', 'dist'], ['/', 'docs']];

function locate(url) {
    let path;
    try { path = decodeURIComponent(new URL(url, 'http://x').pathname); } catch { return null; }
    if (path.includes('\0')) return null;
    for (const [prefix, dir] of MOUNTS) {
        if (!path.startsWith(prefix)) continue;
        const base = join(root, dir);
        const file = normalize(join(base, path.slice(prefix.length)));
        // ディレクトリの外（../ など）は返さない
        if (file !== base && !file.startsWith(base + sep)) return null;
        return file;
    }
    return null;
}

createServer(async (req, res) => {
    let file = locate(req.url);
    if (!file) { res.writeHead(400).end('Bad Request'); return; }
    try {
        if ((await stat(file)).isDirectory()) {
            if (!req.url.split('?')[0].endsWith('/')) { res.writeHead(301, { Location: req.url.split('?')[0] + '/' }).end(); return; }
            file = join(file, 'index.html');
        }
        const body = await readFile(file);
        res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
        res.end(body);
    } catch {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('Not Found');
    }
}).on('error', (e) => {
    console.error(e.code === 'EADDRINUSE' ? `ポート ${port} は使われています。PORT=8081 npm run serve のように別のポートを指定してください` : e.message);
    process.exit(1);
}).listen(port, host, () => {
    console.log(`http://localhost:${port}/          説明とデモ（docs/）`);
    console.log(`http://localhost:${port}/examples/ 使い方の例（examples/）`);
});
