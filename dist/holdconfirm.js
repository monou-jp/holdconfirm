/*!
 * HoldConfirm v1.1.0 - 削除などの取り返しのつかない操作を、うっかり実行させないライブラリ
 * https://github.com/monou-jp/holdconfirm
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
    // 二重に読み込まれても、イベントが二重に登録されないようにする
    if (root && root.HoldConfirm && root.HoldConfirm.version) { if (typeof module === 'object' && module.exports) module.exports = root.HoldConfirm; return; }
    var api = factory(root);
    if (typeof module === 'object' && module.exports) module.exports = api;
    if (root && root.document) root.HoldConfirm = api;
})(typeof window !== 'undefined' ? window : this, function (window) {
    'use strict';

    var document = window && window.document;
    var VERSION = '1.1.0';
    function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
    function extend(to, from) {
        for (var k in from) if (has(from, k) && k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && from[k] != null) to[k] = from[k];
        return to;
    }
    // '{word}' などを置き換える。String#replace の '$&' などの特殊な並びを解釈させない
    function fill(s, k, v) { return String(s).split('{' + k + '}').join(String(v)); }
    // 0 以下や数でない値は使わない
    function num(v, d) { v = parseFloat(v); return isFinite(v) && v > 0 ? v : d; }

    var TEXT = {
        ja: { message: '実行してよいですか？', ok: '実行する', cancel: 'やめる', hint: '長押しで実行', typeLabel: '確認のため「{word}」と入力してください', undoText: '{sec}秒後に実行します', undoButton: '取り消す' },
        en: { message: 'Are you sure?', ok: 'Continue', cancel: 'Cancel', hint: 'Press and hold', typeLabel: 'Type "{word}" to confirm', undoText: 'Running in {sec}s', undoButton: 'Undo' }
    };
    var BASE = { seconds: 1.5, undo: 5 };
    var user = {};                                     // HoldConfirm.config() で変えた既定値

    // 見た目の違い（全角・半角、前後の空白）だけでは弾かない
    function same(a, b) {
        function n(s) { s = String(s == null ? '' : s); return (s.normalize ? s.normalize('NFKC') : s).replace(/[\s　]+/g, ' ').trim(); }
        return n(b) !== '' && n(a) === n(b);
    }
    function settings() {
        var c = extend(extend({}, (window && window.HOLDCONFIRM_CONFIG) || {}), user);
        var lang = String(c.lang || (document && document.documentElement.lang) || 'ja').toLowerCase();
        return extend(extend(extend({}, BASE), TEXT[lang.indexOf('ja') === 0 ? 'ja' : 'en']), c);
    }
    var api = { version: VERSION, same: same };
    api.config = function (o) { extend(user, o || {}); if (document && user.css === false) removeCss(); return settings(); };
    if (!document) return api;

    // ---------- 見た目
    var CSS = '[data-holdconfirm=hold]{position:relative;overflow:hidden;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
        'input[data-holdconfirm=hold]{background-image:linear-gradient(90deg,rgba(127,127,127,.35) calc(var(--holdconfirm-p,0) * 100%),transparent 0)}' +
        '.holdconfirm-bar{position:absolute;left:0;bottom:0;height:100%;width:0;background:currentColor;opacity:.28;pointer-events:none}' +
        '.holdconfirm{border:0;border-radius:.5rem;padding:1.4rem 1.5rem;width:min(26rem,calc(100vw - 2rem));box-sizing:border-box;color:var(--holdconfirm-fg,#1b2a36);background:var(--holdconfirm-bg,#fff);line-height:1.7;font:inherit;box-shadow:0 8px 32px rgba(0,0,0,.3)}.holdconfirm::backdrop{background:rgba(15,25,35,.55)}' +
        '.holdconfirm p{margin:0 0 1rem;white-space:pre-line;overflow-wrap:anywhere}.holdconfirm label{display:block;margin:0 0 1rem}.holdconfirm input{display:block;width:100%;box-sizing:border-box;font:inherit;color:inherit;background:transparent;padding:.5em .6em;border:1px solid #8a95a3;border-radius:.35rem;margin-top:.3rem}' +
        '.holdconfirm-row{display:flex;gap:.6rem;justify-content:flex-end;flex-wrap:wrap}.holdconfirm button,.holdconfirm-undo button{font:inherit;padding:.45em 1.2em;border:1px solid #526371;border-radius:.35rem;background:var(--holdconfirm-bg,#fff);color:var(--holdconfirm-fg,#1b2a36);cursor:pointer}' +
        '.holdconfirm .holdconfirm-ok{background:var(--holdconfirm-key,#b3261e);border-color:var(--holdconfirm-key,#b3261e);color:#fff;font-weight:700}.holdconfirm .holdconfirm-ok:disabled{opacity:.45;cursor:not-allowed}' +
        '.holdconfirm-undo{position:fixed;left:50%;bottom:1.25rem;transform:translateX(-50%);z-index:2147483000;display:flex;gap:1rem;align-items:center;padding:.7rem 1rem;border-radius:.5rem;background:var(--holdconfirm-toast,#1d2b3a);color:#fff;box-shadow:0 4px 18px rgba(0,0,0,.35);max-width:calc(100vw - 2rem);box-sizing:border-box}' +
        '.holdconfirm-undo span{white-space:pre-line}' +
        '.holdconfirm-hint{position:fixed;z-index:2147483000;padding:.3rem .7rem;border-radius:.35rem;background:var(--holdconfirm-toast,#1d2b3a);color:#fff;font-size:.9rem;pointer-events:none}' +
        '@media (prefers-reduced-motion:reduce){.holdconfirm-bar{opacity:.4}}';
    var style = null, script = document.currentScript;
    function removeCss() { if (style) { style.remove(); style = null; } }
    (function () {
        var c = settings();
        if (c.css === false) return;
        style = document.createElement('style'); style.setAttribute('data-holdconfirm-style', '');
        var nonce = c.nonce || (script && (script.nonce || script.getAttribute('nonce')));  // Content-Security-Policy の nonce を引き継ぐ
        if (nonce) style.setAttribute('nonce', nonce);
        style.textContent = CSS;
        var head = document.head || document.documentElement;
        head.insertBefore(style, head.firstChild);   // 先頭に置き、サイト側の CSS で上書きしやすくする
    })();

    // ---------- 共通
    var SELECTOR = 'button[data-holdconfirm],a[data-holdconfirm],input[data-holdconfirm][type=submit],input[data-holdconfirm][type=button],input[data-holdconfirm][type=image],input[data-holdconfirm][type=reset]';
    var MODES = { hold: 1, type: 1, undo: 1, ask: 1 };
    function opt(n) {
        var o = settings(), a = function (k) { return n.getAttribute('data-holdconfirm-' + k); };
        extend(o, { message: a('message'), word: a('word'), ok: a('ok'), cancel: a('cancel'), hint: a('hint') });
        o.seconds = num(a('seconds'), num(o.seconds, BASE.seconds));
        o.undo = num(a('undo'), num(o.undo, BASE.undo));
        o.undoMessage = a('message');
        return o;
    }
    function mode(n) { var m = n.getAttribute('data-holdconfirm'); return has(MODES, m) ? m : 'ask'; }
    function owner(t) { return t && t.closest ? t.closest(SELECTOR) : null; }
    function disabled(n) { return n.disabled || n.getAttribute('aria-disabled') === 'true'; }
    function emit(n, what) { n.dispatchEvent(new CustomEvent('holdconfirm:' + what, { bubbles: true, detail: { mode: mode(n) } })); }
    // モーダルの dialog の中にあるボタンは、その中に出さないと操作できない（外側は inert になる）
    function layer(n) { return (n && n.closest && n.closest('dialog[open]')) || document.body; }
    function focus(n) { try { if (n && n.isConnected && n.focus) n.focus({ preventScroll: true }); } catch (e) { /* 何もしない */ } }

    // 確認が済んだら、もとのクリックをそのまま起こす。送信やリンク、ほかのスクリプトの処理は変わらない
    var pass = null;
    function run(n) {
        if (!n.isConnected || disabled(n)) return;
        emit(n, 'confirm');
        pass = n; try { n.click(); } finally { pass = null; }
    }
    function settle(n, yes) { if (yes) run(n); else emit(n, 'cancel'); }

    window.addEventListener('click', function (e) {
        var n = owner(e.target);
        if (!n || pass === n) return;
        e.preventDefault(); e.stopImmediatePropagation();
        if (disabled(n)) return;
        var m = mode(n);
        if (m === 'hold') {
            // 読み上げソフトや音声操作では長押しができないため、確認の画面に切り替える
            if (!e.pointerType && e.detail === 0 && !held.key) ask(n);
            else if (!held.fired) hint(n);
            held.fired = false; held.key = false;
        } else if (m === 'undo') wait(n);
        else ask(n);
    }, true);
    // Enter での送信は、送信ボタンの click として届く。requestSubmit(button) のように click を通らない送信も止める
    window.addEventListener('submit', function (e) {
        var b = e.submitter;
        if (b && owner(b) === b && pass !== b) { e.preventDefault(); e.stopImmediatePropagation(); b.click(); }
    }, true);

    // ---------- 長押し
    var held = { node: null, raf: 0, fired: false, key: false, bar: null };
    function press(n) {
        if (held.node || disabled(n)) return;
        var o = opt(n), t0 = 0, bar = null, input = n.tagName === 'INPUT';
        if (!input) { bar = document.createElement('span'); bar.className = 'holdconfirm-bar'; bar.setAttribute('aria-hidden', 'true'); n.appendChild(bar); }
        held.node = n; held.fired = false; held.bar = bar;
        emit(n, 'start');
        (function tick(t) {
            if (held.node !== n) return;
            if (t && !t0) t0 = t;
            var p = t ? Math.min(1, (t - t0) / (o.seconds * 1000)) : 0;
            if (bar) bar.style.width = p * 100 + '%'; else n.style.setProperty('--holdconfirm-p', p);
            if (p >= 1) { release(true); held.fired = true; if (window.navigator.vibrate) try { window.navigator.vibrate(30); } catch (e) { /* 何もしない */ } run(n); return; }
            held.raf = window.requestAnimationFrame(tick);
        })(0);
    }
    function release(done) {
        var n = held.node;
        if (!n) return;
        window.cancelAnimationFrame(held.raf);
        if (held.bar) held.bar.remove(); else n.style.removeProperty('--holdconfirm-p');
        held.node = null; held.bar = null;
        if (done !== true) emit(n, 'release');
    }
    window.addEventListener('pointerdown', function (e) {
        var n = owner(e.target);
        if (n && mode(n) === 'hold' && e.button === 0 && e.isPrimary !== false) { held.fired = false; held.key = false; press(n); }
    }, true);
    ['pointerup', 'pointercancel'].forEach(function (t) { window.addEventListener(t, release, true); });
    // 別の画面に切り替えたときや、押しているボタンからフォーカスが外れたときだけやめる
    // （ほかの入力欄からフォーカスが移るときの blur では止めない）
    window.addEventListener('blur', function (e) { if (e.target === window || e.target === held.node) release(); }, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden) release(); });
    window.addEventListener('pointermove', function (e) {
        if (!held.node || held.key) return;
        var r = held.node.getBoundingClientRect();
        if (e.clientX < r.left - 10 || e.clientX > r.right + 10 || e.clientY < r.top - 10 || e.clientY > r.bottom + 10) release();
    }, true);
    window.addEventListener('contextmenu', function (e) { var n = owner(e.target); if (n && mode(n) === 'hold' && held.node) e.preventDefault(); }, true);
    function holdKey(e) { var n = owner(e.target); return n && mode(n) === 'hold' && (e.key === 'Enter' || e.key === ' ') && !e.altKey && !e.ctrlKey && !e.metaKey ? n : null; }
    window.addEventListener('keydown', function (e) {
        var n = holdKey(e);
        if (!n) return;
        e.preventDefault();
        if (!e.repeat && !held.node) { held.key = true; press(n); }
    }, true);
    window.addEventListener('keyup', function (e) {
        var n = holdKey(e);
        if (!n) return;
        e.preventDefault();
        if (held.node) { release(); hint(n); }
        held.key = false; held.fired = false;
    }, true);
    function hint(n) {
        var r = n.getBoundingClientRect(), s = document.createElement('span');
        s.className = 'holdconfirm-hint'; s.setAttribute('role', 'status'); s.textContent = opt(n).hint; layer(n).appendChild(s);
        s.style.left = Math.max(8, Math.min(r.left, window.innerWidth - s.offsetWidth - 8)) + 'px';
        s.style.top = (r.top > s.offsetHeight + 10 ? r.top - s.offsetHeight - 6 : r.bottom + 6) + 'px';
        setTimeout(function () { s.remove(); }, 1500);
    }

    // ---------- 確認の画面
    var uid = 0;
    // o: { message, word, ok, cancel, typeLabel }。done(true|false) を1回だけ呼ぶ
    function dialog(o, within, done) {
        var d = document.createElement('dialog'), f = document.createElement('form'), p = document.createElement('p'), row = document.createElement('div'), no = document.createElement('button'), ok = document.createElement('button'), input, word = o.word, closed = false;
        d.className = 'holdconfirm'; d.setAttribute('role', 'alertdialog'); f.method = 'dialog';
        p.textContent = o.message; p.id = 'holdconfirm-text-' + (++uid); d.setAttribute('aria-labelledby', p.id);
        row.className = 'holdconfirm-row';
        no.type = 'button'; no.textContent = o.cancel; no.className = 'holdconfirm-cancel';
        ok.type = 'submit'; ok.textContent = o.ok; ok.className = 'holdconfirm-ok';
        f.appendChild(p);
        if (word) {
            var l = document.createElement('label'); l.textContent = fill(o.typeLabel, 'word', word);
            input = document.createElement('input'); input.type = 'text'; input.autocomplete = 'off'; input.spellcheck = false; input.setAttribute('autocapitalize', 'off');
            l.appendChild(input); f.appendChild(l); ok.disabled = true;
            input.addEventListener('input', function () { ok.disabled = !same(input.value, word); });
        }
        row.appendChild(no); row.appendChild(ok); f.appendChild(row); d.appendChild(f); (within || document.body).appendChild(d);
        function close(yes) { if (closed) return; closed = true; if (d.open) d.close(); d.remove(); done(yes); }
        no.addEventListener('click', function () { close(false); });
        d.addEventListener('cancel', function (e) { e.preventDefault(); close(false); });
        f.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); if (!ok.disabled) close(true); });
        d.showModal(); (input || no).focus();                 // 勢いで Enter を押しても実行されないよう、「やめる」から始める
        return close;
    }
    function ask(n) {
        var o = opt(n);
        if (mode(n) === 'type' && !o.word) { if (window.console) console.error('HoldConfirm: data-holdconfirm-word を指定してください', n); return; }
        if (mode(n) !== 'type') o.word = null;
        dialog(o, layer(n), function (yes) { focus(n); settle(n, yes); });
    }

    // ---------- 数秒待ってから実行（取り消せる）
    var pending = null;
    // o: { undo(秒), undoText, undoButton, undoMessage }。done(true|false) を1回だけ呼ぶ
    function toast(o, within, done) {
        if (pending) pending.finish(true);             // 待っているものがあれば、先に実行する
        var end = Date.now() + num(o.undo, BASE.undo) * 1000, box = document.createElement('div'), s = document.createElement('span'), b = document.createElement('button'), back = document.activeElement;
        var shown = 0;
        function text() {                              // 数字が変わったときだけ書き換える（読み上げが繰り返されないように）
            var left = Math.max(1, Math.ceil((end - Date.now()) / 1000));
            if (left !== shown) { shown = left; s.textContent = (o.undoMessage ? o.undoMessage + '\n' : '') + fill(o.undoText, 'sec', left); }
        }
        box.className = 'holdconfirm-undo'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite');
        b.type = 'button'; b.textContent = o.undoButton;
        text(); box.appendChild(s); box.appendChild(b); (within || document.body).appendChild(box); b.focus({ preventScroll: true });
        var me = {
            timer: setInterval(function () { if (Date.now() >= end) me.finish(true); else text(); }, 250),
            finish: function (yes) {
                if (pending !== me) return;
                pending = null; clearInterval(me.timer);
                var lost = box.contains(document.activeElement);
                box.remove();
                if (lost) focus(back);                  // 「取り消す」にあったフォーカスを、もとの場所に戻す
                done(yes);
            }
        };
        b.addEventListener('click', function () { me.finish(false); });
        pending = me;
        return me.finish;
    }
    function wait(n) {
        if (pending && pending.node === n) return;
        toast(opt(n), layer(n), function (yes) { settle(n, yes); });
        pending.node = n;
    }
    // Esc で取り消す
    window.addEventListener('keydown', function (e) { if (pending && (e.key === 'Escape' || e.key === 'Esc')) { e.preventDefault(); pending.finish(false); } }, true);
    // 待っている間にページを離れようとしたら知らせる。それでも離れたら、実行しない
    window.addEventListener('beforeunload', function (e) { if (pending) { e.preventDefault(); e.returnValue = ''; return ''; } });
    window.addEventListener('pagehide', function () { if (pending) pending.finish(false); });

    // ---------- スクリプトから使う
    function options(o) {
        var c = extend(settings(), o || {});
        if (o && o.seconds != null) c.undo = o.seconds;   // HoldConfirm.undo({ seconds }) の書き方も受け付ける
        if (o && o.message != null) c.undoMessage = o.message;
        return c;
    }
    // HoldConfirm.ask({ message, word, ok, cancel }) → Promise<boolean>
    api.ask = function (o) {
        return new Promise(function (resolve) {
            var c = options(o), back = document.activeElement;
            if (!c.word) c.word = null;
            dialog(c, layer(back), function (yes) { focus(back); resolve(yes); });
        });
    };
    // HoldConfirm.undo({ message, seconds }) → Promise<boolean>。取り消されなければ true
    api.undo = function (o) {
        return new Promise(function (resolve) { toast(options(o), layer(document.activeElement), resolve); });
    };
    // 待っている「取り消せる時間」を今すぐ終える。yes が true なら実行、それ以外は取り消し
    api.flush = function (yes) { if (pending) pending.finish(yes === true); };
    return api;
});
