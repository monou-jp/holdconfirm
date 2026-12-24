// このページの「試す」の動き。HoldConfirm 自体の使い方とは関係ありません
(function () {
    'use strict';
    function time() { return new Date().toLocaleTimeString('ja-JP'); }
    function logOf(el) {
        var live = el.closest('.live'), p = live.querySelector('.log');
        if (!p) { p = document.createElement('p'); p.className = 'log'; p.setAttribute('aria-live', 'polite'); p.textContent = 'まだ何も実行していません。'; live.appendChild(p); }
        return p;
    }
    function say(el, text) { logOf(el).textContent = time() + '  ' + text; }
    function label(b) { return (b.textContent || b.value || '').trim(); }

    document.querySelectorAll('.live').forEach(function (live) { logOf(live.firstElementChild || live); });

    // 4つの確かめ方
    document.querySelectorAll('.demo [data-holdconfirm]').forEach(function (b) {
        if (b.closest('#rows')) return;
        b.addEventListener('click', function () { say(b, '「' + label(b) + '」を実行しました'); });
    });
    document.addEventListener('holdconfirm:cancel', function (e) { say(e.target, '「' + label(e.target) + '」をやめました'); });
    document.addEventListener('holdconfirm:release', function (e) { say(e.target, '途中で離したので、実行しませんでした'); });

    // 一覧の行ごとの削除
    var rows = document.getElementById('rows');
    var ITEMS = ['見積書 No.1024　株式会社みほん', '請求書 No.2048　見本商事', '納品書 No.4096　サンプル工業'];
    function fill() {
        rows.textContent = '';
        ITEMS.forEach(function (t) {
            var li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
            s.textContent = t; b.type = 'button'; b.textContent = '削除';
            b.setAttribute('data-holdconfirm', 'hold'); b.setAttribute('data-holdconfirm-seconds', '1');
            li.appendChild(s); li.appendChild(b); rows.appendChild(li);
        });
    }
    rows.addEventListener('click', function (e) {
        var b = e.target.closest('button');
        if (!b) return;
        var li = b.closest('li');
        say(rows, '「' + li.firstChild.textContent + '」を削除しました');
        li.remove();
    });
    document.getElementById('reset').addEventListener('click', function () { fill(); say(rows, '一覧を戻しました'); });
    document.getElementById('clear').addEventListener('click', function () { rows.textContent = ''; });
    fill();

    // フォームの送信（このページでは実際には送らない）
    var form = document.getElementById('form');
    form.addEventListener('submit', function (e) { e.preventDefault(); say(form, '会員 ' + form.elements.id.value + ' を退会させました（見本なので、実際には送信していません）'); });

    // JavaScript から
    function api(id, fn) {
        var b = document.getElementById(id);
        b.addEventListener('click', function () { fn().then(function (r) { say(b, label(b) + ' → ' + r); }); });
    }
    api('api-ask', function () { return HoldConfirm.ask({ message: '選んだ 3 件を削除します。', ok: '削除する' }); });
    api('api-word', function () { return HoldConfirm.ask({ message: 'プロジェクト demo-project を削除します。', word: 'demo-project', ok: '削除する' }); });
    api('api-undo', function () { return HoldConfirm.undo({ message: 'メールを送信します。', seconds: 5 }); });
})();
