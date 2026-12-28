/* 結帳頁小提醒（只提醒、不擋送出）
   1. 送貨方式是 7-11 冷凍、但「冷凍店到店」門市欄位空白 → 欄位下方＋提交按鈕上方紅字
   2. 統一編號不是 8 碼或檢查碼不對 → 欄位下方紅字（離開欄位後才檢查，不邊打邊罵）
   用欄位標題文字找欄位，找不到就什麼都不做 */
(function () {
  if (window.__cdck) return;
  window.__cdck = true;
  var st = document.createElement('style');
  st.textContent = '.cdck{margin:6px 0;color:#b3261e;font-size:14px;line-height:1.5;font-weight:700;text-align:left}' +
    '.cdck button{margin:0;padding:0;border:0;background:none;color:inherit;font:inherit;text-align:left;text-decoration:underline;cursor:pointer;min-height:32px}';
  document.head.appendChild(st);

  function fieldByLabel(re) {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), n;
    while ((n = w.nextNode())) {
      if (!re.test(n.nodeValue) || /^(SCRIPT|STYLE|OPTION)$/.test(n.parentElement.tagName)) continue;
      for (var i = 0, e = n.parentElement; e && i < 5; i++, e = e.parentElement) {
        var f = e.querySelectorAll('textarea,input:not([type]),input[type=text]');
        if (f.length === 1) return f[0];
        if (f.length > 1) break;
      }
    }
    return null;
  }
  // 送貨方式區塊寫的是「7-11冷凍出貨店到店」；欄位標題是「7-11冷凍店到店需自填門市」，要避開
  function isFrozenStorePickup() {
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), n;
    while ((n = w.nextNode())) {
      var t = n.nodeValue;
      if (/7-?11\s*冷凍/.test(t) && !/門市/.test(t) && !/^(SCRIPT|STYLE|OPTION)$/.test(n.parentElement.tagName)) return true;
    }
    return false;
  }
  function submitButton() {
    return Array.prototype.filter.call(document.querySelectorAll('button'), function (b) {
      return /^提交訂單$/.test((b.textContent || '').trim()) && b.offsetParent;
    });
  }
  function rowOf(input) {
    var p = input.parentElement;
    return /flex/.test(getComputedStyle(p).display) ? p : input;
  }
  function note(anchor, where, key, text, onClick) {
    var id = '__cdck_' + key, old = anchor[id];
    if (old && !document.contains(old)) old = null;
    if (!text) { if (old) old.parentNode.removeChild(old); anchor[id] = null; return; }
    if (old) { if (old.__t !== text) { (old.firstElementChild || old).textContent = text; old.__t = text; } return; }
    var d = document.createElement('div');
    d.className = 'cdck';
    d.setAttribute('role', 'status');
    if (onClick) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = text; b.onclick = onClick; d.appendChild(b);
    } else d.textContent = text;
    d.__t = text;
    anchor.insertAdjacentElement(where, d);
    anchor[id] = d;
  }
  // 財政部檢查碼規則（可被 5 整除；第 7 碼是 7 時加總可多 1）
  function taxIdOk(s) {
    var w = [1, 2, 1, 2, 1, 2, 4, 1], sum = 0;
    for (var i = 0; i < 8; i++) { var p = +s.charAt(i) * w[i]; sum += Math.floor(p / 10) + p % 10; }
    return sum % 5 === 0 || (s.charAt(6) === '7' && (sum + 1) % 5 === 0);
  }
  function taxMsg(v) {
    v = v.replace(/[\s-]/g, '').replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); });
    if (!v) return '';
    if (!/^\d{8}$/.test(v)) return '統編要 8 個數字，請再確認一次';
    return taxIdOk(v) ? '' : '這組統編好像不對，請再確認一次';
  }

  function check() {
    if (!/checkout/.test(location.pathname) && !window.CDCK_DEMO) return;
    var tax = fieldByLabel(/統一編號/), store = fieldByLabel(/冷凍店到店/);
    var taxText = tax && document.activeElement !== tax ? taxMsg(tax.value) : '';
    if (tax && document.activeElement !== tax) note(rowOf(tax), 'afterend', 'tax', taxText);
    var miss = !!(store && !store.value.trim() && isFrozenStorePickup());
    if (store) note(rowOf(store), 'afterend', 'store', miss ? '選了 7-11 冷凍店到店，請選擇取貨門市' : '');
    submitButton().forEach(function (b) {
      note(b, 'beforebegin', 'store', miss ? '還沒選 7-11 取貨門市，點這裡去選' : '', function () {
        store.scrollIntoView({ block: 'center', behavior: 'smooth' });
        store.focus({ preventScroll: true });
      });
    });
  }
  setInterval(check, 1000);
  document.addEventListener('focusout', function () { setTimeout(check, 50); }, true);
  check();
})();
