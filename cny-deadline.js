/* 春節商品頁：除夕前想收到，最晚選哪天寄出（2027 除夕 2/5）
   截止日改 RULES 就好。過了 END 自動消失；明年換檔期要更新 */
(function () {
  if (window.__cdcny || !/\/products\//.test(location.pathname)) return;
  window.__cdcny = true;
  var RULES = {
    frozen: { cat: [2027, 2, 1], seven: [2027, 1, 27] },   // 雲朵奶糕（冷凍）：商品頁寫的日期
    normal: { cat: [2027, 2, 1], seven: [2027, 1, 29] }    // 牡丹花束（常溫）
  };
  var END = new Date(2027, 1, 2), NAME = /牡丹|雲朵奶糕/, DATE_RE = /(\d{1,2})\/(\d{1,2}).*(寄出|出貨)/;
  if (new Date() >= END) return;
  function D(a) { return new Date(a[0], a[1] - 1, a[2]); }
  function md(d) { return (d.getMonth() + 1) + '/' + d.getDate() + '（' + '日一二三四五六'.charAt(d.getDay()) + '）'; }
  function parse(t) {
    var m = DATE_RE.exec(t || ''); if (!m) return null;
    return new Date(+m[1] >= 11 ? 2026 : 2027, m[1] - 1, +m[2]);
  }
  var st = document.createElement('style');
  st.textContent = '.cdcny{margin:8px 0 12px;padding:10px 14px;border-radius:4px;background:#fbeceb;color:#7d1f1a;font-size:14px;line-height:1.7;text-align:left}.cdcny b{font-weight:700}.cdcny .w{display:block;margin-top:4px;font-weight:700}';
  document.head.appendChild(st);

  function run() {
    var h = document.querySelector('h1'), title = (h && h.textContent) || document.title;
    if (!NAME.test(title)) return;
    var r = /冷凍/.test(title) ? RULES.frozen : RULES.normal, cat = D(r.cat), seven = D(r.seven);
    Array.prototype.forEach.call(document.querySelectorAll('select[ng-model^="variationName"]'), function (sel) {
      if (!Array.prototype.some.call(sel.options, function (o) { return DATE_RE.test(o.textContent); })) return;
      var box = sel.closest('.select-box') || sel.parentElement, el = box.parentElement.querySelector('.cdcny');
      if (!el) { el = document.createElement('div'); el.className = 'cdcny'; box.insertAdjacentElement('beforebegin', el); }
      var today = new Date(); today.setHours(0, 0, 0, 0);
      var left = Math.round((cat - today) / 864e5);
      var o = sel.options[sel.selectedIndex], d = parse(o && o.textContent), warn = '';
      if (d && d > cat) warn = '你選的 ' + md(d) + ' 是年後寄出，除夕前收不到';
      else if (d && d > seven) warn = '你選的 ' + md(d) + ' 用 7-11 可能來不及，建議選黑貓';
      var html = '除夕 2/5（五）前想收到（最後寄出日倒數 <b>' + left + '</b> 天）<br>黑貓宅配：最晚選 <b>' + md(cat) + '</b>寄出<br>' +
        '7-11 店到店：最晚選 <b>' + md(seven) + '</b>寄出' + (warn ? '<span class="w">' + warn + '</span>' : '');
      if (el.__h !== html) { el.innerHTML = html; el.__h = html; }
    });
  }
  setInterval(run, 700);
  document.addEventListener('change', function () { setTimeout(run, 30); }, true);
  run();
})();
