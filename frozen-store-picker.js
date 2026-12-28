/* 結帳頁「7-11冷凍店到店需自填門市」欄位 → 旁邊多一顆「選擇門市」
   - 用欄位標題文字（含「冷凍店到店」）找欄位，找不到就什麼都不做；欄位保留可手填，選單壞掉也不影響結帳
   - 資料 frozen-stores.json 由 build_711_frozen_stores.py 產生，按下按鈕才下載
   - 填入格式：店號 店名門市（地址）
   - 官網由 GTM 的一行載入（chubbydoo-system/tracking/frozen_store_gtm.html） */
(function () {
  if (window.__cdfs) return;
  window.__cdfs = true;
  var DATA_URL = 'https://25togo.github.io/chubbydoo-delivery-calc/frozen-stores.json';
  var CSS = ".cdfs-btn{display:inline-block;margin:8px 0 4px;padding:11px 20px;min-height:44px;border:0;border-radius:4px;background:#b9812c;color:#fff;font-size:15px;font-weight:700;line-height:1.4;cursor:pointer}.cdfs-btn:focus-visible,.cdfs-box button:focus-visible{outline:3px solid #1f3b4d;outline-offset:2px}.cdfs-note{margin:4px 0 8px;font-size:13px;line-height:1.6;color:#8b5e3c}.cdfs-mask{position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;background:rgba(20,30,38,.5);display:flex;align-items:center;justify-content:center}.cdfs-box{box-sizing:border-box;display:flex;flex-direction:column;width:520px;max-width:100%;height:640px;max-height:88vh;background:#fff;color:#24323b;border-radius:10px;overflow:hidden;font-size:15px;line-height:1.5;text-align:left}.cdfs-box *{box-sizing:border-box}.cdfs-head{display:flex;align-items:center;justify-content:space-between;padding:14px 8px 6px 20px}.cdfs-head b{font-size:18px}.cdfs-x{width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;color:#5b6b75;cursor:pointer}.cdfs-form{display:flex;flex-wrap:wrap;gap:8px;padding:4px 20px 12px;border-bottom:1px solid #e5e8ea}.cdfs-form select,.cdfs-form input{height:44px;margin:0;padding:0 10px;border:1px solid #c3ccd1;border-radius:4px;background:#fff;color:#24323b;font-size:16px;flex:1 1 40%;min-width:0;width:auto}.cdfs-form input{flex:1 1 100%}.cdfs-list{flex:1;overflow-y:auto;-webkit-overflow-scrolling:touch}.cdfs-item{display:block;width:100%;padding:12px 20px;border:0;border-bottom:1px solid #eef0f1;background:#fff;color:inherit;font-size:15px;text-align:left;cursor:pointer}.cdfs-item:hover{background:#fbf6ec}.cdfs-item b{display:block;font-size:16px}.cdfs-item span{display:block;color:#5b6b75;font-size:14px}.cdfs-item em{display:block;color:#b03a2e;font-size:13px;font-style:normal}.cdfs-msg{padding:28px 20px;color:#5b6b75;text-align:center}@media (max-width:600px){.cdfs-mask{align-items:flex-end}.cdfs-box{height:88vh;border-radius:14px 14px 0 0}}";
  var LABEL = /冷凍店到店/;
  var MAX = 80;
  var data = window.CDFS_DATA || null;
  var last = { city: '', town: '' };

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function norm(s) { return String(s || '').replace(/臺/g, '台').replace(/\s|門市$/g, ''); }

  function load(ok, fail) {
    if (data) return ok();
    var x = new XMLHttpRequest();
    x.open('GET', DATA_URL);
    x.timeout = 15000;
    x.onload = function () {
      try { data = JSON.parse(x.responseText); } catch (e) { data = null; }
      if (data && data.cities) ok(); else { data = null; fail(); }
    };
    x.onerror = x.ontimeout = fail;
    x.send();
  }

  // Angular／React 都收得到的寫入方式
  function setValue(input, v) {
    var proto = input.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(input, v);
    ['input', 'change', 'blur'].forEach(function (n) {
      var ev = document.createEvent('Event');
      ev.initEvent(n, true, true);
      input.dispatchEvent(ev);
    });
  }

  function openPicker(input, note, opener) {
    var mask = el('div', 'cdfs-mask'), box = el('div', 'cdfs-box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '選擇 7-11 冷凍取貨門市');
    var head = el('div', 'cdfs-head'), x = el('button', 'cdfs-x', '×');
    x.type = 'button';
    x.setAttribute('aria-label', '關閉');
    head.appendChild(el('b', '', '選擇 7-11 冷凍取貨門市'));
    head.appendChild(x);
    var form = el('div', 'cdfs-form'), city = el('select'), town = el('select'), q = el('input');
    city.setAttribute('aria-label', '縣市');
    town.setAttribute('aria-label', '行政區');
    q.type = 'search';
    q.placeholder = '搜尋店名、路名或店號';
    q.setAttribute('aria-label', '搜尋店名、路名或店號');
    form.appendChild(city); form.appendChild(town); form.appendChild(q);
    var list = el('div', 'cdfs-list');
    list.appendChild(el('div', 'cdfs-msg', '門市載入中…'));
    box.appendChild(head); box.appendChild(form); box.appendChild(list);
    mask.appendChild(box);
    document.body.appendChild(mask);
    var oldOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    function close() {
      document.body.style.overflow = oldOverflow;
      document.removeEventListener('keydown', onKey, true);
      if (mask.parentNode) mask.parentNode.removeChild(mask);
      opener.focus();
    }
    function onKey(e) {
      if (e.key === 'Escape') { e.stopPropagation(); close(); return; }
      if (e.key !== 'Tab') return;
      var f = box.querySelectorAll('button,select,input'), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    }
    document.addEventListener('keydown', onKey, true);
    x.onclick = close;
    mask.onclick = function (e) { if (e.target === mask) close(); };

    function options(sel, first, names, cur) {
      sel.innerHTML = '';
      [first].concat(names).forEach(function (n, i) {
        var o = el('option', '', n);
        o.value = i ? n : '';
        sel.appendChild(o);
      });
      sel.value = names.indexOf(cur) >= 0 ? cur : '';
    }
    function pick(s) {
      setValue(input, s[0] + ' ' + s[1] + '門市（' + s[2] + '）');
      note.textContent = s[3] ? '提醒：這間門市' + s[3] + '，取貨時間請留意。' : '';
      close();
    }
    function render() {
      var key = norm(q.value), rows = [], total = 0;
      list.innerHTML = '';
      list.scrollTop = 0;
      if (!key && !(city.value && town.value)) {
        list.appendChild(el('div', 'cdfs-msg', '選縣市和行政區，或直接搜尋店名、路名'));
        return;
      }
      Object.keys(data.cities).forEach(function (c) {
        if (city.value && c !== city.value) return;
        Object.keys(data.cities[c]).forEach(function (t) {
          if (town.value && t !== town.value) return;
          data.cities[c][t].forEach(function (s) {
            if (key && norm(s[0] + '|' + s[1] + '|' + s[2]).indexOf(key) < 0) return;
            total++;
            if (rows.length < MAX) rows.push(s);
          });
        });
      });
      rows.forEach(function (s) {
        var b = el('button', 'cdfs-item');
        b.type = 'button';
        b.appendChild(el('b', '', s[1] + '門市'));
        b.appendChild(el('span', '', s[2]));
        if (s[3]) b.appendChild(el('em', '', s[3]));
        b.onclick = function () { pick(s); };
        list.appendChild(b);
      });
      if (!total) list.appendChild(el('div', 'cdfs-msg', '找不到可收冷凍的門市，換個關鍵字或行政區試試'));
      if (total > MAX) list.appendChild(el('div', 'cdfs-msg', '還有 ' + (total - MAX) + ' 間，請再縮小範圍'));
    }
    city.onchange = function () {
      last.city = city.value; last.town = '';
      options(town, '行政區', city.value ? Object.keys(data.cities[city.value]) : [], '');
      render();
    };
    town.onchange = function () { last.town = town.value; render(); };
    q.oninput = render;

    load(function () {
      options(city, '縣市', Object.keys(data.cities), last.city);
      options(town, '行政區', city.value ? Object.keys(data.cities[city.value]) : [], last.town);
      render();
      city.focus();
    }, function () {
      list.innerHTML = '';
      list.appendChild(el('div', 'cdfs-msg', '門市清單暫時載不出來，請關閉後直接在欄位填寫門市名稱'));
      x.focus();
    });
  }

  // 從欄位標題往上找，直到容器裡剛好有一個文字輸入框
  function findInput(node) {
    for (var i = 0; node && i < 5; i++, node = node.parentElement) {
      var f = node.querySelectorAll('textarea,input:not([type]),input[type=text]');
      if (f.length === 1) return f[0];
      if (f.length > 1) return null;
    }
    return null;
  }
  function attach(input) {
    if (input.__cdfs && document.contains(input.__cdfs)) return;
    var wrap = el('div'), btn = el('button', 'cdfs-btn', '選擇門市'), note = el('div', 'cdfs-note');
    btn.type = 'button';
    btn.onclick = function () { openPicker(input, note, btn); };
    wrap.appendChild(btn); wrap.appendChild(note);
    // 官網的輸入框外面包一層橫排容器，按鈕要放到那層下面，不然會擠在欄位右邊
    var host = input.parentElement;
    host = host.children.length === 1 && /flex/.test(getComputedStyle(host).display) ? host : input;
    host.insertAdjacentElement('afterend', wrap);
    input.__cdfs = wrap;
  }
  function scan() {
    if (!/checkout|cart/.test(location.pathname) && !window.CDFS_DEMO) return;
    var fields = document.querySelectorAll('textarea,input:not([type]),input[type=text]');
    Array.prototype.forEach.call(fields, function (f) {
      if (LABEL.test(f.placeholder || '')) attach(f);
    });
    var w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false), n;
    while ((n = w.nextNode())) {
      if (!LABEL.test(n.nodeValue) || /^(SCRIPT|STYLE|OPTION)$/.test(n.parentElement.tagName)) continue;
      var f = findInput(n.parentElement);
      if (f) attach(f);
    }
  }
  var st = document.createElement('style');
  st.textContent = CSS;
  document.head.appendChild(st);
  setInterval(scan, 1500);
  scan();
})();
