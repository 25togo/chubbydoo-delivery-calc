/* 購物車：選過的寄出日已經過了（規格每天早上會刪）→ 底部出現提示，一鍵改成最近可寄的日期
   - 判斷：購物車商品的 variation_id 已不在該商品目前的規格裡，且該商品有「M/D 寄出」規格
   - 一張訂單只能一個出貨日 → 車裡有還沒過期的日期就跟它同一天，否則挑所有過期商品都有的最早一天
   - 數量不變；不自動改，要客人按（可能是算好日子的禮物） */
(function () {
  if (window.__cdfix || (!/^\/cart/.test(location.pathname) && !window.CDFIX_DEMO)) return;
  window.__cdfix = true;
  var M = '/api/merchants/62c39b809ce9ba000778256b';
  var RE = /(\d{1,2})\/(\d{1,2}).*(寄出|出貨)/;

  function api(method, path, body) {
    var t = document.querySelector('meta[name=csrf-token]');
    return fetch(M + path, {
      method: method, credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-Token': t ? t.content : '' },
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function label(v) { var f = v && v.fields_translations && v.fields_translations['zh-hant']; return (f || []).join(' '); }
  function day(text) { // 回傳可排序的數字，12 月看到 1、2 月算明年
    var m = RE.exec(text || ''); if (!m) return null;
    var now = new Date(), d = new Date(now.getFullYear(), m[1] - 1, +m[2]);
    if (now - d > 180 * 864e5) d.setFullYear(d.getFullYear() + 1);
    return d.getTime();
  }
  function vid(v) { return v.key || v._id || v.id; }

  function plan(items, products) {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    var stale = [], keep = null;
    items.forEach(function (it) {
      var p = products[it.product_id], opts = {}, n = 0;
      if (!p || !it.variation_id) return;
      var vs = p.variations || [];
      vs.forEach(function (v) {
        var d = day(label(v));
        if (d === null) return;
        n++;
        if (d > today.getTime() && (p.unlimited_quantity || v.unlimited_quantity || v.quantity >= it.quantity)) opts[d] = v;
      });
      var cur = vs.filter(function (v) { return vid(v) === it.variation_id; })[0];
      if (cur) { var c = day(label(cur)); if (c !== null && (keep === null || c > keep)) keep = c; }
      else if (n) stale.push({ item: it, opts: opts });
    });
    if (!stale.length) return null;
    var days = Object.keys(stale[0].opts).map(Number).filter(function (d) {
      return stale.every(function (s) { return s.opts[d]; });
    }).sort(function (a, b) { return a - b; });
    var target = keep !== null ? (days.indexOf(keep) >= 0 ? keep : null) : (days.length ? days[0] : null);
    return { stale: stale, target: target, text: target === null ? '' : label(stale[0].opts[target]).trim() };
  }

  function show(p) {
    var st = document.createElement('style');
    st.textContent = '.cdfix{position:fixed;left:12px;right:12px;bottom:12px;z-index:2147482000;max-width:520px;margin:0 auto;box-sizing:border-box;padding:16px 18px;background:#fff;color:#24323b;border:1px solid #d9b36a;border-radius:8px;box-shadow:0 6px 24px rgba(20,30,38,.22);font-size:15px;line-height:1.6;text-align:left}' +
      '.cdfix p{margin:0 0 10px}.cdfix button{min-height:44px;padding:10px 18px;border-radius:4px;font-size:15px;font-weight:700;cursor:pointer}' +
      '.cdfix .go{border:0;background:#b9812c;color:#fff}.cdfix .no{border:0;background:none;color:#5b6b75}.cdfix button:disabled{opacity:.6}';
    document.head.appendChild(st);
    var box = document.createElement('div'), msg = document.createElement('p');
    box.className = 'cdfix'; box.setAttribute('role', 'status');
    msg.textContent = '購物車裡有 ' + p.stale.length + ' 項商品，當初選的寄出日已經過了，' +
      (p.target === null ? '請刪除後重新選擇寄出日。' : '要改成最近可以寄的日期嗎？');
    box.appendChild(msg);
    var no = document.createElement('button'); no.type = 'button'; no.className = 'no'; no.textContent = p.target === null ? '知道了' : '我自己選';
    no.onclick = function () { box.parentNode.removeChild(box); };
    if (p.target !== null) {
      var go = document.createElement('button'); go.type = 'button'; go.className = 'go'; go.textContent = '改成 ' + p.text;
      go.onclick = function () {
        go.disabled = true; go.textContent = '更新中…';
        p.stale.reduce(function (q, s) {
          return q.then(function () {
            return api('PUT', '/cart/items/' + s.item.id, { item: { product_id: s.item.product_id, variation_id: vid(s.opts[p.target]), quantity: s.item.quantity, type: s.item.type || 'product' } });
          });
        }, Promise.resolve()).then(function () { location.reload(); }, function () {
          msg.textContent = '沒有更新成功，請重新整理再試，或刪除後重新選擇寄出日。';
          box.removeChild(go);
        });
      };
      box.appendChild(go);
    }
    box.appendChild(no);
    document.body.appendChild(box);
  }

  api('GET', '/cart?skip_reapply_promotion=true').then(function (r) {
    var items = (r.data.items || []).filter(function (i) { return i.variation_id && (i.type || 'product') === 'product'; });
    var ids = items.map(function (i) { return i.product_id; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    return Promise.all(ids.map(function (id) {
      return api('GET', '/products/' + id).then(function (x) { return [id, x.data]; }, function () { return [id, null]; });
    })).then(function (rows) {
      var ps = {}; rows.forEach(function (x) { ps[x[0]] = x[1]; });
      var p = plan(items, ps);
      if (p) show(p);
    });
  }).catch(function () {});
})();
