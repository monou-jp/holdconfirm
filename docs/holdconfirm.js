/*!
 * HoldConfirm v1.0.0 - 削除などの取り返しのつかない操作を、うっかり実行させないライブラリ
 * Copyright (c) 2026 門王 (https://monou.jp)
 * SPDX-License-Identifier: BSD-3-Clause
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
(function (root, factory) {
    'use strict';
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    else root.HoldConfirm = api;
})(typeof window !== 'undefined' ? window : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.0.0';
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) { for (var k in from) if (has(from, k) && from[k] != null) to[k] = from[k]; return to; }

    var DEFAULTS = { seconds: 1.5, undo: 5, message: '実行してよいですか？', ok: '実行する', cancel: 'やめる', hint: '長押しで実行', typeLabel: '確認のため「{word}」と入力してください', undoText: '{sec}秒後に実行します', undoButton: '取り消す' };
    // 見た目の違い（全角・半角、前後の空白）だけでは弾かない
    function same(a, b) {
        function n(s) { s = String(s == null ? '' : s); return (s.normalize ? s.normalize('NFKC') : s).replace(/[\s\u3000]+/g, ' ').trim(); }
        return n(b) !== '' && n(a) === n(b);
    }
    var api = { version: VERSION, same: same };
    if (!document) return api;

    var CSS = '[data-holdconfirm=hold]{position:relative;overflow:hidden;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
        '.holdconfirm-bar{position:absolute;left:0;bottom:0;height:100%;width:0;background:currentColor;opacity:.28;pointer-events:none}' +
        '.holdconfirm{border:0;border-radius:.5rem;padding:1.4rem 1.5rem;width:min(26rem,calc(100vw - 2rem));box-sizing:border-box;color:#1b2a36;background:#fff;line-height:1.7;font:inherit;box-shadow:0 8px 32px rgba(0,0,0,.3)}.holdconfirm::backdrop{background:rgba(15,25,35,.55)}' +
        '.holdconfirm p{margin:0 0 1rem;white-space:pre-line}.holdconfirm label{display:block;margin:0 0 1rem}.holdconfirm input{display:block;width:100%;box-sizing:border-box;font:inherit;padding:.5em .6em;border:1px solid #8a95a3;border-radius:.35rem;margin-top:.3rem}' +
        '.holdconfirm div{display:flex;gap:.6rem;justify-content:flex-end;flex-wrap:wrap}.holdconfirm button,.holdconfirm-undo button{font:inherit;padding:.45em 1.2em;border:1px solid #526371;border-radius:.35rem;background:#fff;color:#1b2a36;cursor:pointer}' +
        '.holdconfirm .holdconfirm-ok{background:var(--holdconfirm-key,#b3261e);border-color:var(--holdconfirm-key,#b3261e);color:#fff;font-weight:700}.holdconfirm .holdconfirm-ok:disabled{opacity:.45;cursor:not-allowed}' +
        '.holdconfirm-undo{position:fixed;left:50%;bottom:1.25rem;transform:translateX(-50%);z-index:2147483000;display:flex;gap:1rem;align-items:center;padding:.7rem 1rem;border-radius:.5rem;background:#1d2b3a;color:#fff;box-shadow:0 4px 18px rgba(0,0,0,.35);max-width:calc(100vw - 2rem);box-sizing:border-box}' +
        '.holdconfirm-hint{position:fixed;z-index:2147483000;padding:.3rem .7rem;border-radius:.35rem;background:#1d2b3a;color:#fff;font-size:.9rem;pointer-events:none}';
    var css = document.createElement('style'); css.textContent = CSS; document.head.insertBefore(css, document.head.firstChild);

    function opt(n) {
        var o = extend(extend({}, DEFAULTS), window.HOLDCONFIRM_CONFIG || {}), a = function (k) { return n.getAttribute('data-holdconfirm-' + k); };
        extend(o, { message: a('message'), word: a('word'), ok: a('ok') });
        if (a('seconds')) o.seconds = +a('seconds') || o.seconds;
        if (a('undo')) o.undo = +a('undo') || o.undo;
        return o;
    }
    function mode(n) { return n.getAttribute('data-holdconfirm') || 'ask'; }
    function owner(t) { return t && t.closest ? t.closest('button[data-holdconfirm],a[data-holdconfirm],input[data-holdconfirm]') : null; }
    function disabled(n) { return n.disabled || n.getAttribute('aria-disabled') === 'true'; }
    function emit(n, what) { n.dispatchEvent(new CustomEvent('holdconfirm:' + what, { bubbles: true })); }

    // 確認が済んだら、もとのクリックをそのまま起こす。送信やリンク、ほかのスクリプトの処理は変わらない
    var pass = null;
    function run(n) {
        if (!n.isConnected || disabled(n)) return;
        emit(n, 'confirm');
        pass = n; try { n.click(); } finally { pass = null; }
    }
    window.addEventListener('click', function (e) {
        var n = owner(e.target);
        if (!n || pass === n) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (disabled(n)) return;
        var m = mode(n);
        if (m === 'hold') {
            // 読み上げソフトや音声操作では長押しができないため、確認の画面に切り替える
            if (!e.pointerType && e.detail === 0 && !held.key) dialog(n, null);
            else if (!held.fired) hint(n);
            held.fired = false; held.key = false;
        } else if (m === 'type') dialog(n, opt(n).word || '');
        else if (m === 'undo') undo(n);
        else dialog(n, null);
    }, true);
    // Enter での送信は、送信ボタンの click として届く。ボタンのないフォームのために submit も見る
    window.addEventListener('submit', function (e) {
        var b = e.submitter;
        if (b && owner(b) && pass !== b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
    }, true);

    // ---------- 長押し
    var held = { node: null, raf: 0, fired: false, key: false, bar: null };
    function press(n) {
        if (held.node || disabled(n)) return;
        var o = opt(n), t0 = 0, bar = document.createElement('span');
        bar.className = 'holdconfirm-bar'; n.appendChild(bar);
        held.node = n; held.fired = false; held.bar = bar;
        (function tick(t) {
            if (held.node !== n) return;
            if (t && !t0) t0 = t;
            var p = t ? Math.min(1, (t - t0) / (o.seconds * 1000)) : 0;
            bar.style.width = p * 100 + '%';
            if (p >= 1) { release(); held.fired = true; if (window.navigator.vibrate) window.navigator.vibrate(30); run(n); return; }
            held.raf = window.requestAnimationFrame(tick);
        })(0);
    }
    function release() { if (!held.node) return; window.cancelAnimationFrame(held.raf); held.bar.remove(); held.node = null; }
    window.addEventListener('pointerdown', function (e) { var n = owner(e.target); if (n && mode(n) === 'hold' && e.button === 0) { held.fired = false; held.key = false; press(n); } }, true);
    ['pointerup', 'pointercancel', 'blur'].forEach(function (t) { window.addEventListener(t, release, true); });
    window.addEventListener('pointermove', function (e) {
        if (!held.node || held.key) return;
        var r = held.node.getBoundingClientRect();
        if (e.clientX < r.left - 10 || e.clientX > r.right + 10 || e.clientY < r.top - 10 || e.clientY > r.bottom + 10) release();
    }, true);
    window.addEventListener('contextmenu', function (e) { var n = owner(e.target); if (n && mode(n) === 'hold' && held.node) e.preventDefault(); }, true);
    window.addEventListener('keydown', function (e) {
        var n = owner(e.target);
        if (!n || mode(n) !== 'hold' || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        if (!e.repeat) { held.key = true; press(n); }
    }, true);
    window.addEventListener('keyup', function (e) {
        var n = owner(e.target);
        if (!n || mode(n) !== 'hold' || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        if (held.node) { release(); hint(n); }
        held.key = false; held.fired = false;
    }, true);
    function hint(n) {
        var r = n.getBoundingClientRect(), s = document.createElement('span');
        s.className = 'holdconfirm-hint'; s.setAttribute('role', 'status'); s.textContent = opt(n).hint; document.body.appendChild(s);
        s.style.left = Math.max(8, Math.min(r.left, window.innerWidth - s.offsetWidth - 8)) + 'px';
        s.style.top = (r.top > s.offsetHeight + 10 ? r.top - s.offsetHeight - 6 : r.bottom + 6) + 'px';
        setTimeout(function () { s.remove(); }, 1500);
    }

    // ---------- 確認の画面
    function dialog(n, word) {
        var o = opt(n), d = document.createElement('dialog'), f = document.createElement('form'), p = document.createElement('p'), row = document.createElement('div'), no = document.createElement('button'), ok = document.createElement('button'), input;
        if (word === '') { console.error('HoldConfirm: data-holdconfirm-word を指定してください', n); return; }
        d.className = 'holdconfirm'; f.method = 'dialog'; p.textContent = o.message; p.id = 'holdconfirm-text'; d.setAttribute('aria-labelledby', p.id);
        no.type = 'button'; no.textContent = o.cancel; ok.type = 'submit'; ok.textContent = o.ok; ok.className = 'holdconfirm-ok';
        f.appendChild(p);
        if (word) {
            var l = document.createElement('label'); l.textContent = o.typeLabel.replace('{word}', word);
            input = document.createElement('input'); input.autocomplete = 'off'; input.spellcheck = false; l.appendChild(input); f.appendChild(l); ok.disabled = true;
            input.addEventListener('input', function () { ok.disabled = !same(input.value, word); });
        }
        row.appendChild(no); row.appendChild(ok); f.appendChild(row); d.appendChild(f); (n.closest('dialog[open]') || document.body).appendChild(d);
        function close(yes) { d.remove(); if (n.focus) n.focus(); if (yes) run(n); else emit(n, 'cancel'); }
        no.addEventListener('click', function () { close(false); });
        d.addEventListener('cancel', function (e) { e.preventDefault(); close(false); });
        f.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); if (!ok.disabled) close(true); });
        d.showModal(); (input || no).focus();                 // 勢いで Enter を押しても実行されないよう、「やめる」から始める
    }

    // ---------- 数秒待ってから実行（取り消せる）
    var wait = null;
    function undo(n) {
        if (wait) { if (wait.node === n) return; finish(true); }
        var o = opt(n), left = Math.max(1, Math.round(o.undo)), box = document.createElement('div'), s = document.createElement('span'), b = document.createElement('button');
        box.className = 'holdconfirm-undo'; box.setAttribute('role', 'status'); b.type = 'button'; b.textContent = o.undoButton;
        s.textContent = o.undoText.replace('{sec}', left); box.appendChild(s); box.appendChild(b); document.body.appendChild(box); b.focus({ preventScroll: true });
        wait = { node: n, box: box, timer: setInterval(function () { left--; if (left <= 0) finish(true); else s.textContent = o.undoText.replace('{sec}', left); }, 1000) };
        b.addEventListener('click', function () { finish(false); });
    }
    function finish(yes) { var w = wait; if (!w) return; wait = null; clearInterval(w.timer); w.box.remove(); if (yes) run(w.node); else { emit(w.node, 'cancel'); w.node.focus(); } }
    // 待っている間に画面を離れたら、実行しない
    window.addEventListener('pagehide', function () { finish(false); });

    api.ask = function (o) {          // HoldConfirm.ask({ message, word }) → Promise<boolean>
        return new Promise(function (done) {
            var b = document.createElement('button'), focus = document.activeElement; b.hidden = true; b.setAttribute('data-holdconfirm', o && o.word ? 'type' : 'ask');
            ['message', 'word', 'ok'].forEach(function (k) { if (o && o[k]) b.setAttribute('data-holdconfirm-' + k, o[k]); });
            document.body.appendChild(b);
            function end(v) { b.remove(); if (focus && focus.focus) focus.focus(); done(v); }
            b.addEventListener('holdconfirm:confirm', function () { end(true); }); b.addEventListener('holdconfirm:cancel', function () { end(false); });
            dialog(b, o && o.word ? o.word : null);
        });
    };
    return api;
});
