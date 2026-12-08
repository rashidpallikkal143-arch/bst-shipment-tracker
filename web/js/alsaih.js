/* BST Shipment Tracker: Al Saih For Investment and General Supply (Egypt company) P&L per loaded container, in EGP.
   Per container: product-wise purchase cost from the Egyptian suppliers + Egypt expenses = total cost;
   Al Saih's invoice to BST (product price × cartons, or a total) = sales; profit, margin % and markup %.
   Opens from the Egypt toolbar ("🇪🇬 Al Saih P&L"). Saved in Firestore 'aspl'; rights asView / asEdit. */
(function () {
  var B = window.BST; if (!B) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var HEADS = ['Packing materials', 'Carton cost', 'Packing cover / bags', 'Travel allowance', 'Safaga clearing agent', 'Cold storage', 'Loading / labour', 'Transport to port', 'Export customs & clearance', 'Certificates (origin, phyto, health)', 'Port & terminal (Safaga)', 'Ferry / sea freight', 'Truck freight to UAE', 'Inspection / lab', 'Bank charges', 'Commission', 'Other'];
  var CURS = ['EGP', 'USD', 'EUR', 'AED', 'SAR'];
  var MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var A = { list: [], by: {}, mon: '', st: '', q: '', tab: 'list' };
  var can = function (k) { return !!(B.canRaw && B.canRaw('as' + k)); };
  var num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x0660; }).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; };
  var money = function (n, d) { if (n == null || !isFinite(n)) return '-'; return Number(n).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); };
  var pct = function (n) { return n == null || !isFinite(n) ? '-' : (Math.round(n * 10) / 10).toFixed(1) + '%'; };
  var monLab = function (k) { return k && /^\d{4}-\d{2}/.test(k) ? MONS[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4) : 'No date'; };
  var lab2k = function (l) { var m = /^([A-Za-z]{3}) (\d{4})$/.exec(String(l || '').trim()); if (!m) return ''; var i = MONS.map(function (x) { return x.toLowerCase(); }).indexOf(m[1].toLowerCase()); return i < 0 ? '' : m[2] + '-' + ('0' + (i + 1)).slice(-2); };
  var lastRate = function (c) { try { return num(localStorage.getItem('bst.asr.' + c)) || ''; } catch (e) { return ''; } };
  var keepRate = function (c, v) { if (num(v)) try { localStorage.setItem('bst.asr.' + c, String(num(v))); } catch (e) {} };

  // the loaded containers (Egypt trucks / containers that have left the supplier) from the tracker
  function units() {
    var parse = typeof egParseItems === 'function' ? egParseItems : function () { return []; };
    return ((window.E && E.rows) || []).map(function (r) {
      return { row: r.row, ref: r.container || r.vehicle || ('#' + r.sr), sub: (r.vehicle && r.container ? 'Truck ' + r.vehicle + ' · ' : '') + r.month + ' · #' + r.sr, month: lab2k(r.month), supplier: r.supplier || '', inv: r.inv || '',
        loaded: !!(r.actual || /dispatch/i.test(r.loading || '')), invAmt: (window.EGFIN && EGFIN.as(r).amt) || r.invAmt || '', invCur: window.EGFIN && EGFIN.as(r).amt ? EGFIN.as(r).cur : 'USD', hint: expHints(r), items: parse(r.items).map(function (i) { return { name: i.n, qty: num(i.c), pack: i.p || '' }; }) };
    });
  }
  // Egypt costs already entered on the shipment (5 · Payments & costs), offered as one-click expense lines
  function expHints(r) { var F = window.EGFIN; if (!F) return []; var h = [], c = F.finOf(r, 'finCost') || {}, sf = F.finOf(r, 'finSaf') || {}, fr = F.finOf(r, 'finFr') || {};
    [['packing', 'Packing materials'], ['carton', 'Carton cost'], ['cover', 'Packing cover / bags'], ['travel', 'Travel allowance'], ['other', 'Other']].forEach(function (k) { if (num(c[k[0]])) h.push({ head: k[1], amt: num(c[k[0]]), cur: 'EGP', note: k[0] === 'other' ? c.otherNote || 'from the shipment' : 'from the shipment' }); });
    if (num(sf.amt)) h.push({ head: 'Safaga clearing agent', amt: num(sf.amt), cur: 'EGP', note: sf.agent || 'from the shipment' });
    (fr.adv || []).forEach(function (a) { if (num(a.amt)) h.push({ head: 'Truck freight to UAE', amt: num(a.amt), cur: a.cur || 'USD', note: 'freight advance ' + (a.d || '') }); });
    return h; }
  // the sheet joined to the container's current product lines (lines follow the tracker; prices stay with the product name)
  function lines(u, sh) {
    var buy = (sh && sh.buy) || [], sale = (sh && sh.sale && sh.sale.lines) || [];
    var pick = function (l, n, i) { return l[i] && l[i].name === n ? l[i] : l.filter(function (x) { return x.name === n; })[0] || null; };
    return u.items.map(function (it, i) { var b = pick(buy, it.name, i) || {}, s = pick(sale, it.name, i) || {};
      return { name: it.name, pack: it.pack, qty: it.qty, supplier: b.supplier != null ? b.supplier : u.supplier, inv: b.inv || '', cur: b.cur || 'EGP', price: b.price || '', sprice: s.price || '' }; });
  }
  var rate = function (sh, c) { return !c || c === 'EGP' ? 1 : num(sh && sh.rates && sh.rates[c]); };
  function calc(u, sh) {
    var L = lines(u, sh), qty = 0, buy = 0, miss = false;
    L.forEach(function (l) { qty += l.qty; var v = num(l.price) * rate(sh, l.cur) * l.qty; if (!num(l.price)) miss = true; l.cost = v; buy += v; });
    var exp = ((sh && sh.exp) || []).reduce(function (a, c) { return a + num(c.amt) * rate(sh, c.cur); }, 0), cost = buy + exp, sa = (sh && sh.sale) || {}, sr = rate(sh, sa.cur || 'USD'), sales;
    L.forEach(function (l) { l.expShare = qty ? exp * l.qty / qty : 0; l.sale = num(l.sprice) * sr * l.qty; });
    if (sa.mode === 'total') { sales = num(sa.total) * sr; L.forEach(function (l) { l.sale = qty ? sales * l.qty / qty : 0; }); } else sales = L.reduce(function (a, l) { return a + l.sale; }, 0);
    var pr = sales - cost, st = !buy && !exp ? 'nocost' : !sales ? 'nosale' : pr >= 0 ? 'profit' : 'loss';
    return { L: L, qty: qty, buy: buy, exp: exp, cost: cost, sales: sales, pr: pr, mg: sales ? pr / sales * 100 : null, mk: cost ? pr / cost * 100 : null, st: st, miss: miss && !!buy };
  }
  var STN = { profit: ['Profit', 'acp'], loss: ['Loss', 'acl'], nocost: ['No costs yet', 'acn'], nosale: ['No invoice price', 'acw'] };
  var badge = function (st) { return '<span class="acb ' + STN[st][1] + '">' + STN[st][0] + '</span>'; };

  document.body.insertAdjacentHTML('beforeend', '<div id="ovsa"><div class="acbar noprint" style="background:#7a1f1f"><b>🇪🇬 Al Saih For Investment &amp; General Supply · P&amp;L (EGP)</b><div class="actabs"><button type="button" data-sat="list" class="on">Loaded containers</button><button type="button" data-sat="rep">P&amp;L report</button></div>' +
    '<button type="button" class="cl" id="sa-x">Close</button></div><div class="acf noprint" id="sa-f"></div><div id="sa-o" class="saw"></div></div><div id="ovsas"><div class="acs-in" id="sa-s"></div></div>');
  var css = document.createElement('style'); css.textContent = '#ovsa{position:fixed;inset:0;background:#f6f3f3;z-index:73;display:none;overflow:auto;padding-bottom:calc(30px + env(safe-area-inset-bottom))}#ovsa.on{display:block}.saw{max-width:1300px;margin:0 auto;padding:12px 16px}' +
    '#ovsas{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:74;display:none;overflow:auto;padding:calc(20px + env(safe-area-inset-top)) 12px 30px}#ovsas.on{display:block}#ovsas .acs-in{max-width:1080px}.sarates{display:flex;gap:10px;flex-wrap:wrap;align-items:center;background:#fff7e6;border:1px solid #f3c66b;border-radius:10px;padding:8px 12px;margin:8px 0;font-size:13px}.sarates input{width:110px;padding:5px 7px}' +
    '.sa-t{table-layout:fixed;min-width:860px}.sa-t input,.sa-t select{width:100%;min-width:0;box-sizing:border-box;padding:6px 7px;font-size:13px}.sa-t td{padding:4px 5px}.sa-h3{margin:16px 0 4px;font-size:15px}' +
    '@media print{body.sapr>*:not(#ovsa){display:none!important}body.sapr #ovsa{position:static;display:block;background:#fff;overflow:visible}body.sapr .noprint{display:none!important}body.sapr .saw{max-width:none;padding:0}@page{size:A4 landscape;margin:10mm}}';
  document.head.appendChild(css);

  function load() { $('sa-o').innerHTML = '<div class="mu">Loading…</div>';
    return B.call('getAspl').then(function (l) { A.list = l || []; A.by = {}; A.list.forEach(function (d) { A.by[d.row] = d; }); draw(); }, function (e) { $('sa-o').innerHTML = '<div class="acsec">' + esc(e.message || e) + '</div>'; }); }
  window.openAlSaih = function () { if (!can('View')) return alert('You do not have the Al Saih P&L right. Ask the admin.'); if (!window.E) return alert('Egypt data is still loading.');
    A.mon = ''; A.q = ''; A.st = ''; A.tab = 'list'; document.querySelectorAll('#ovsa [data-sat]').forEach(function (x) { x.classList.toggle('on', x.dataset.sat === 'list'); });
    $('ovsa').classList.add('on'); document.body.style.overflow = 'hidden'; load(); };
  var closeSa = function () { $('ovsa').classList.remove('on'); document.body.style.overflow = ''; };
  $('sa-x').onclick = closeSa;
  document.querySelector('#ovsa .actabs').onclick = function (e) { var b = e.target.closest('[data-sat]'); if (!b) return; A.tab = b.dataset.sat; [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); draw(); };

  function rowsNow() { var q = A.q.toLowerCase();
    return units().filter(function (u) { if (A.mon && u.month !== A.mon) return false; if (!A.by[u.row] && !u.loaded && !A.q) return false;
      return !q || (u.ref + ' ' + u.sub + ' ' + u.supplier + ' ' + u.inv + ' ' + u.items.map(function (i) { return i.name; }).join(' ')).toLowerCase().indexOf(q) >= 0; })
      .map(function (u) { return { u: u, sh: A.by[u.row] || null, c: calc(u, A.by[u.row]) }; }).filter(function (r) { return !A.st || r.c.st === A.st; })
      .sort(function (a, b) { return String(b.u.month).localeCompare(String(a.u.month)) || String(a.u.ref).localeCompare(String(b.u.ref)); }); }
  function filters() { var ms = {}; units().forEach(function (u) { if (u.month) ms[u.month] = 1; });
    $('sa-f').innerHTML = '<select id="sa-m"><option value="">All months</option>' + Object.keys(ms).sort().reverse().map(function (k) { return '<option value="' + k + '"' + (k === A.mon ? ' selected' : '') + '>' + monLab(k) + '</option>'; }).join('') + '</select>' +
      '<select id="sa-st"><option value="">All results</option>' + Object.keys(STN).map(function (k) { return '<option value="' + k + '"' + (k === A.st ? ' selected' : '') + '>' + STN[k][0] + '</option>'; }).join('') + '</select>' +
      '<input id="sa-q" type="search" placeholder="Search container, supplier, invoice, product" value="' + esc(A.q) + '" style="flex:1;min-width:200px">' + (A.tab === 'rep' ? '<button type="button" id="sa-pr">🖨 Print / PDF</button><button type="button" id="sa-csv">⬇ Excel (CSV)</button>' : '');
    $('sa-m').onchange = function () { A.mon = this.value; draw(); }; $('sa-st').onchange = function () { A.st = this.value; draw(); };
    var t; $('sa-q').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { A.q = v; draw(true); }, 250); };
    if ($('sa-pr')) $('sa-pr').onclick = function () { document.body.classList.add('sapr'); setTimeout(function () { window.print(); setTimeout(function () { document.body.classList.remove('sapr'); }, 500); }, 50); };
    if ($('sa-csv')) $('sa-csv').onclick = csv; }
  function draw(keep) {
    if (!keep) filters(); var rs = rowsNow(); if (A.tab === 'rep') return report(rs);
    if (!rs.length) { $('sa-o').innerHTML = '<div class="acsec mu">No loaded containers here. A truck / container appears once it is dispatched in the Egypt tracker (search finds the others).</div>'; return; }
    var T = rs.reduce(function (a, r) { if (r.c.st === 'profit' || r.c.st === 'loss') { a.c += r.c.cost; a.s += r.c.sales; a.n++; } return a; }, { c: 0, s: 0, n: 0 });
    $('sa-o').innerHTML = '<div class="mu" style="margin-bottom:8px">' + rs.length + ' loaded container' + (rs.length > 1 ? 's' : '') + ' · click one to enter purchase costs, expenses and the invoice to BST' + (can('Edit') ? '' : ' (view only)') + '</div>' +
      '<table class="actb mob"><thead><tr><th>Container</th><th>Month</th><th>Supplier / invoice</th><th class="n">Cartons</th><th class="n">Purchase cost</th><th class="n">Expenses</th><th class="n">Total cost</th><th class="n">Invoice to BST</th><th class="n">Profit</th><th class="n">Margin %</th><th>Result</th></tr></thead><tbody>' +
      rs.map(function (r) { var c = r.c, ok = c.cost && c.sales; return '<tr class="cl" data-r="' + esc(r.u.row) + '"><td data-l="Container"><b>' + esc(r.u.ref) + '</b><div class="mu">' + esc(r.u.sub) + '</div></td><td data-l="Month">' + monLab(r.u.month) + '</td><td data-l="Supplier">' + esc(r.u.supplier || '-') + (r.u.inv ? '<div class="mu">' + esc(r.u.inv) + '</div>' : '') + '</td>' +
        '<td class="n" data-l="Cartons">' + money(c.qty, 0) + '</td><td class="n" data-l="Purchase">' + (c.buy ? money(c.buy) : '-') + (c.miss ? ' ⚠' : '') + '</td><td class="n" data-l="Expenses">' + (c.exp ? money(c.exp) : '-') + '</td><td class="n" data-l="Total cost">' + (c.cost ? money(c.cost) : '-') + '</td>' +
        '<td class="n" data-l="Invoice">' + (c.sales ? money(c.sales) : '-') + '</td><td class="n ' + (c.pr < 0 ? 'neg' : 'pos') + '" data-l="Profit">' + (ok ? money(c.pr) : '-') + '</td><td class="n" data-l="Margin">' + (ok ? pct(c.mg) : '-') + '</td><td data-l="Result">' + badge(c.st) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="6">Costed: ' + T.n + '</td><td class="n">' + money(T.c) + '</td><td class="n">' + money(T.s) + '</td><td class="n ' + (T.s - T.c < 0 ? 'neg' : 'pos') + '">' + money(T.s - T.c) + '</td><td class="n">' + (T.s ? pct((T.s - T.c) / T.s * 100) : '-') + '</td><td>EGP</td></tr></tfoot></table>';
    $('sa-o').querySelectorAll('tr[data-r]').forEach(function (tr) { tr.onclick = function () { sheet(tr.dataset.r); }; });
  }
  function report(rs) {
    var done = rs.filter(function (r) { return r.c.st === 'profit' || r.c.st === 'loss'; }), open = rs.length - done.length;
    var T = done.reduce(function (a, r) { a.b += r.c.buy; a.e += r.c.exp; a.c += r.c.cost; a.s += r.c.sales; a.q += r.c.qty; if (r.c.st === 'profit') a.p++; else a.x++; return a; }, { b: 0, e: 0, c: 0, s: 0, q: 0, p: 0, x: 0 }), pr = T.s - T.c;
    var prod = {}, sup = {}, mon = {}, heads = {}, add = function (g, k, o) { g[k] = g[k] || { q: 0, b: 0, e: 0, s: 0, n: 0 }; Object.keys(o).forEach(function (x) { g[k][x] += o[x]; }); };
    done.forEach(function (r) { r.c.L.forEach(function (l) { add(prod, l.name || '-', { q: l.qty, b: l.cost, e: l.expShare, s: l.sale, n: 1 }); add(sup, l.supplier || '-', { q: l.qty, b: l.cost, e: l.expShare, s: l.sale, n: 1 }); });
      add(mon, r.u.month, { q: r.c.qty, b: r.c.buy, e: r.c.exp, s: r.c.sales, n: 1 }); (r.sh.exp || []).forEach(function (c) { heads[c.head || 'Other'] = (heads[c.head || 'Other'] || 0) + num(c.amt) * rate(r.sh, c.cur); }); });
    var gt = function (title, g, lab, fmt, sorter) { var ks = Object.keys(g).sort(sorter || function (a, b) { return (g[b].s - g[b].b - g[b].e) - (g[a].s - g[a].b - g[a].e); });
      return '<div class="acsec"><h3>' + title + '</h3><div class="tw"><table class="actb"><thead><tr><th>' + lab + '</th><th class="n">Cartons</th><th class="n">Purchase / ctn</th><th class="n">Expenses / ctn</th><th class="n">Cost / ctn</th><th class="n">Invoice / ctn</th><th class="n">Profit / ctn</th><th class="n">Total profit</th><th class="n">Margin %</th><th class="n">Markup %</th></tr></thead><tbody>' +
        ks.map(function (k) { var x = g[k], c = x.b + x.e, p = x.s - c, q = x.q || 0; return '<tr><td>' + esc(fmt ? fmt(k) : k) + '</td><td class="n">' + money(q, 0) + '</td><td class="n">' + (q ? money(x.b / q) : '-') + '</td><td class="n">' + (q ? money(x.e / q) : '-') + '</td><td class="n">' + (q ? money(c / q) : '-') + '</td><td class="n">' + (q ? money(x.s / q) : '-') + '</td>' +
          '<td class="n ' + (p < 0 ? 'neg' : 'pos') + '">' + (q ? money(p / q) : '-') + '</td><td class="n ' + (p < 0 ? 'neg' : 'pos') + '">' + money(p) + '</td><td class="n">' + pct(x.s ? p / x.s * 100 : null) + '</td><td class="n">' + pct(c ? p / c * 100 : null) + '</td></tr>'; }).join('') + '</tbody></table></div></div>'; };
    var hk = Object.keys(heads).sort(function (a, b) { return heads[b] - heads[a]; }), ht = hk.reduce(function (a, k) { return a + heads[k]; }, 0);
    $('sa-o').innerHTML = '<div class="acsec" style="padding:10px 14px"><b style="font-size:17px">Al Saih For Investment &amp; General Supply · Loaded containers P&amp;L · ' + (A.mon ? monLab(A.mon) : 'All months') + '</b><div class="mu">Amounts in EGP · printed ' + new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dubai' }) + (open ? ' · ' + open + ' container(s) not fully costed yet are left out of the totals' : '') + '</div></div>' +
      '<div class="ackp"><div><span>Containers costed</span><b>' + done.length + '</b></div><div><span>Purchase cost</span><b>' + money(T.b, 0) + '</b></div><div><span>Other expenses</span><b>' + money(T.e, 0) + '</b></div><div><span>Total cost</span><b>' + money(T.c, 0) + '</b></div>' +
      '<div><span>Invoiced to BST</span><b>' + money(T.s, 0) + '</b></div><div><span>Profit</span><b class="' + (pr < 0 ? 'neg' : 'pos') + '">' + money(pr, 0) + '</b></div><div><span>Margin % (of invoice)</span><b>' + pct(T.s ? pr / T.s * 100 : null) + '</b></div><div><span>Markup % (on cost)</span><b>' + pct(T.c ? pr / T.c * 100 : null) + '</b></div>' +
      '<div><span>In profit / in loss</span><b style="white-space:nowrap"><span class="pos">' + T.p + '</span> / <span class="neg">' + T.x + '</span></b></div></div>' +
      (done.length ? '<div class="acsec"><h3>Per container</h3><div class="tw"><table class="actb mob"><thead><tr><th>Container</th><th>Month</th><th class="n">Cartons</th><th class="n">Purchase</th><th class="n">Expenses</th><th class="n">Total cost</th><th class="n">Invoice to BST</th><th class="n">Profit</th><th class="n">Margin %</th><th class="n">Markup %</th><th>Result</th></tr></thead><tbody>' +
        done.map(function (r) { var c = r.c; return '<tr class="cl" data-r="' + esc(r.u.row) + '"><td data-l="Container"><b>' + esc(r.u.ref) + '</b><div class="mu">' + esc(r.u.inv) + '</div></td><td data-l="Month">' + monLab(r.u.month) + '</td><td class="n" data-l="Cartons">' + money(c.qty, 0) + '</td><td class="n" data-l="Purchase">' + money(c.buy) + '</td><td class="n" data-l="Expenses">' + money(c.exp) + '</td>' +
          '<td class="n" data-l="Total cost">' + money(c.cost) + '</td><td class="n" data-l="Invoice">' + money(c.sales) + '</td><td class="n ' + (c.pr < 0 ? 'neg' : 'pos') + '" data-l="Profit">' + money(c.pr) + '</td><td class="n" data-l="Margin">' + pct(c.mg) + '</td><td class="n" data-l="Markup">' + pct(c.mk) + '</td><td data-l="Result">' + badge(c.st) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="2">Total</td><td class="n">' + money(T.q, 0) + '</td><td class="n">' + money(T.b) + '</td><td class="n">' + money(T.e) + '</td><td class="n">' + money(T.c) + '</td><td class="n">' + money(T.s) + '</td><td class="n ' + (pr < 0 ? 'neg' : 'pos') + '">' + money(pr) + '</td><td class="n">' + pct(T.s ? pr / T.s * 100 : null) + '</td><td class="n">' + pct(T.c ? pr / T.c * 100 : null) + '</td><td></td></tr></tfoot></table></div></div>' +
        gt('By product (expenses shared by cartons)', prod, 'Product') + gt('By supplier', sup, 'Supplier') + gt('By month', mon, 'Month', monLab, function (a, b) { return b.localeCompare(a); }) +
        '<div class="acsec"><h3>Other expenses make-up</h3><table class="actb"><thead><tr><th>Expense</th><th class="n">Amount (EGP)</th><th class="n">Share</th></tr></thead><tbody>' + hk.map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="n">' + money(heads[k]) + '</td><td class="n">' + pct(ht ? heads[k] / ht * 100 : null) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="acsec mu">No container has both costs and an invoice price yet. Open Loaded containers, click a container and enter its purchase cost, expenses and invoice.</div>');
    $('sa-o').querySelectorAll('tr[data-r]').forEach(function (tr) { tr.onclick = function () { sheet(tr.dataset.r); }; });
  }
  function csv() { var rs = rowsNow(), q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var L = [['Container', 'Details', 'Month', 'Supplier', 'Invoice', 'Product', 'Cartons', 'Product supplier', 'Purchase EGP', 'Expenses share EGP', 'Total cost EGP', 'Invoice to BST EGP', 'Profit EGP', 'Margin %', 'Markup %'].join(',')];
    rs.forEach(function (r) { r.c.L.forEach(function (l) { var c = l.cost + l.expShare, p = l.sale - c; L.push([r.u.ref, r.u.sub, monLab(r.u.month), r.u.supplier, r.u.inv, l.name, l.qty, l.supplier, l.cost.toFixed(2), l.expShare.toFixed(2), c.toFixed(2), l.sale.toFixed(2), p.toFixed(2), l.sale ? (p / l.sale * 100).toFixed(1) : '', c ? (p / c * 100).toFixed(1) : ''].map(q).join(',')); }); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + L.join('\n')], { type: 'text/csv' })); a.download = 'Al Saih PL ' + (A.mon ? monLab(A.mon) : 'all months') + '.csv'; a.click(); }

  // ------------------------------------------------------------------ entry sheet of one loaded container
  function sheet(row) {
    var u = units().filter(function (x) { return x.row === row; })[0]; if (!u) return;
    var ed = can('Edit'), dis = ed ? '' : ' disabled', old = A.by[row];
    var sh = JSON.parse(JSON.stringify(old || { rates: {}, buy: [], exp: [], sale: { mode: 'items', cur: 'USD', total: '', lines: [] }, notes: '' }));
    sh.rates = sh.rates || {}; sh.sale = sh.sale || { mode: 'items', cur: 'USD', lines: [] }; sh.buy = lines(u, sh).map(function (l) { return { name: l.name, qty: l.qty, supplier: l.supplier, inv: l.inv, cur: l.cur, price: l.price }; });
    sh.sale.lines = lines(u, sh).map(function (l) { return { name: l.name, price: l.sprice }; });
    // last purchase / invoice price used for the same product (and supplier) in other containers
    var lastBuy = function (n, s) { var find = function (same) { var best = null; A.list.forEach(function (d) { if (d.row === row) return; (d.buy || []).forEach(function (b) { if (b.name === n && b.price && (!same || b.supplier === s) && (!best || d.updated > best.t)) best = { p: b.price, c: b.cur, t: d.updated, s: b.supplier }; }); }); return best; }; return (s && find(true)) || find(false); };
    var lastSale = function (n) { var best = null; A.list.forEach(function (d) { if (d.row === row) return; ((d.sale && d.sale.lines) || []).forEach(function (l) { if (l.name === n && l.price && (!best || d.updated > best.t)) best = { p: l.price, c: d.sale.cur, t: d.updated }; }); }); return best; };
    function used() { var c = {}; sh.buy.forEach(function (b) { if (b.cur && b.cur !== 'EGP') c[b.cur] = 1; }); sh.exp.forEach(function (x) { if (x.cur && x.cur !== 'EGP') c[x.cur] = 1; }); if (sh.sale.cur && sh.sale.cur !== 'EGP') c[sh.sale.cur] = 1; Object.keys(c).forEach(function (k) { if (!sh.rates[k]) sh.rates[k] = lastRate(k); }); return Object.keys(c); }
    var curSel = function (attr, v) { return '<select ' + attr + dis + '>' + CURS.concat(CURS.indexOf(v) < 0 && v ? [v] : []).map(function (x) { return '<option' + (x === (v || 'EGP') ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select>'; };
    function paint() {
      var cu = used(), c = calc(u, sh);
      $('sa-s').innerHTML = '<div class="acs-h"><div><h2>' + esc(u.ref) + '</h2><div class="mu">' + esc(u.sub) + ' · ' + esc(u.supplier) + (u.inv ? ' · Invoice ' + esc(u.inv) : '') + '</div></div><div>' + badge(c.st) + '</div></div>' +
        '<div class="acs-sum"><div><span>Purchase cost</span><b>' + money(c.buy) + '</b></div><div><span>Other expenses</span><b>' + money(c.exp) + '</b></div><div><span>Total cost (EGP)</span><b>' + money(c.cost) + '</b></div><div><span>Cost / carton</span><b>' + (c.qty ? money(c.cost / c.qty) : '-') + '</b></div>' +
        '<div><span>Invoice to BST (EGP)</span><b>' + money(c.sales) + '</b></div><div><span>Profit</span><b class="' + (c.pr < 0 ? 'neg' : 'pos') + '">' + (c.cost && c.sales ? money(c.pr) : '-') + '</b></div><div><span>Margin % (of invoice)</span><b>' + (c.cost && c.sales ? pct(c.mg) : '-') + '</b></div><div><span>Markup % (on cost)</span><b>' + (c.cost && c.sales ? pct(c.mk) : '-') + '</b></div></div>' +
        (cu.length ? '<div class="sarates"><b>Exchange rates for this container:</b>' + cu.map(function (k) { return '<label>1 ' + k + ' = <input data-rate="' + k + '" inputmode="decimal" value="' + esc(sh.rates[k] || '') + '"' + dis + '> EGP</label>'; }).join('') + '</div>' : '') +
        '<h3 class="sa-h3">1 · Purchase cost from the suppliers (product wise)</h3>' +
        (u.items.length ? '<div class="tw"><table class="actb sa-t"><colgroup><col style="width:24%"><col style="width:9%"><col style="width:20%"><col style="width:12%"><col style="width:9%"><col style="width:12%"><col style="width:14%"></colgroup><thead><tr><th>Product</th><th class="n">Cartons</th><th>Supplier</th><th>Supplier invoice</th><th>Currency</th><th>Price / carton</th><th class="n">Cost (EGP)</th></tr></thead><tbody>' +
          sh.buy.map(function (b, i) { var lb = !num(b.price) && lastBuy(b.name, b.supplier); return '<tr data-b="' + i + '"><td><b>' + esc(b.name) + '</b>' + (lb && ed ? '<div><a class="eglnk" data-lb="' + i + '">use last price ' + esc(money(lb.p)) + ' ' + esc(lb.c) + (lb.s && lb.s !== b.supplier ? ' (' + esc(lb.s) + ')' : '') + '</a></div>' : '') + '</td><td class="n">' + money(b.qty, 0) + '</td>' +
            '<td><input data-k="supplier" list="sa-sup" value="' + esc(b.supplier || '') + '"' + dis + '></td><td><input data-k="inv" value="' + esc(b.inv || '') + '" placeholder="optional"' + dis + '></td><td>' + curSel('data-k="cur"', b.cur) + '</td>' +
            '<td><input data-k="price" inputmode="decimal" value="' + esc(b.price || '') + '"' + dis + '></td><td class="n"><b data-bt="' + i + '">' + money(c.L[i] ? c.L[i].cost : 0) + '</b></td></tr>'; }).join('') +
          '</tbody><tfoot><tr><td colspan="6">Purchase cost</td><td class="n" data-sum="buy">' + money(c.buy) + '</td></tr></tfoot></table></div>' : '<div class="mu">This truck has no product lines in the Egypt tracker yet. Add the items there first (Name: N ctn).</div>') +
        '<datalist id="sa-sup">' + Object.keys(units().reduce(function (a, x) { if (x.supplier) a[x.supplier] = 1; return a; }, (window.EGSUP || []).reduce(function (a, x) { if (x.active !== 'no') a[x.name] = 1; return a; }, {}))).sort().map(function (s) { return '<option value="' + esc(s) + '">'; }).join('') + '</datalist>' +
        '<h3 class="sa-h3">2 · Other expenses in Egypt</h3>' + (ed && u.hint.length ? '<div class="achint">' + u.hint.map(function (x, i) { var have = sh.exp.some(function (e) { return e.head === x.head && num(e.amt) === x.amt; }); return have ? '' : '<button type="button" data-sh="' + i + '">+ ' + esc(x.head) + ': ' + esc(money(x.amt, 0)) + ' ' + esc(x.cur) + ' <span class="mu">(' + esc(x.note) + ')</span></button>'; }).join('') + (u.hint.every(function (x) { return sh.exp.some(function (e) { return e.head === x.head && num(e.amt) === x.amt; }); }) ? '' : '<button type="button" data-sh="all">+ Add all</button>') + '</div>' : '') +
        '<div class="tw"><table class="actb sa-t"><colgroup><col style="width:30%"><col style="width:28%"><col style="width:10%"><col style="width:14%"><col style="width:14%"><col style="width:4%"></colgroup><thead><tr><th>Expense</th><th>Note</th><th>Currency</th><th>Amount</th><th class="n">EGP</th><th></th></tr></thead><tbody>' +
          (sh.exp.length ? sh.exp.map(function (x, i) { return '<tr data-e="' + i + '"><td><input data-k="head" list="sa-heads" value="' + esc(x.head || '') + '"' + dis + '></td><td><input data-k="note" value="' + esc(x.note || '') + '"' + dis + '></td><td>' + curSel('data-k="cur"', x.cur) + '</td>' +
            '<td><input data-k="amt" inputmode="decimal" value="' + esc(x.amt || '') + '"' + dis + '></td><td class="n"><b data-et="' + i + '">' + money(num(x.amt) * rate(sh, x.cur)) + '</b></td><td>' + (ed ? '<button type="button" class="x" style="border:0;background:none;color:#b42318;font-size:18px" data-ed="' + i + '">×</button>' : '') + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="mu">No expenses yet.</td></tr>') +
          '</tbody><tfoot><tr><td colspan="4">Other expenses</td><td class="n" data-sum="exp">' + money(c.exp) + '</td><td></td></tr></tfoot></table></div>' + (ed ? '<div style="margin-top:6px"><button type="button" id="sa-add">+ Add expense</button></div>' : '') +
        '<datalist id="sa-heads">' + HEADS.map(function (h) { return '<option value="' + esc(h) + '">'; }).join('') + '</datalist>' +
        '<h3 class="sa-h3">3 · Al Saih invoice to BST</h3><div class="acmode"><label><input type="radio" name="sam" value="items"' + (sh.sale.mode !== 'total' ? ' checked' : '') + dis + '> Price per carton for each product</label><label><input type="radio" name="sam" value="total"' + (sh.sale.mode === 'total' ? ' checked' : '') + dis + '> Invoice total</label>' +
        '<label>Currency ' + curSel('id="sa-sc" style="width:auto"', sh.sale.cur || 'USD') + '</label></div>' +
        (sh.sale.mode === 'total' ? '<div class="ab"><label>Invoice total (' + esc(sh.sale.cur) + ')<input id="sa-tot" inputmode="decimal" value="' + esc(sh.sale.total || '') + '"' + dis + '></label>' + (u.invAmt && ed ? '<button type="button" id="sa-useinv">Use the Al Saih invoice amount on the shipment: ' + esc(u.invAmt) + ' ' + esc(u.invCur) + '</button>' : '') + '</div><div class="mu">The total is shared over the products by cartons for the product figures.</div>'
          : (u.items.length ? '<div class="tw"><table class="actb sa-t" style="min-width:600px"><colgroup><col style="width:34%"><col style="width:14%"><col style="width:22%"><col style="width:15%"><col style="width:15%"></colgroup><thead><tr><th>Product</th><th class="n">Cartons</th><th>Price / carton (' + esc(sh.sale.cur) + ')</th><th class="n">Invoice (EGP)</th><th class="n">Margin %</th></tr></thead><tbody>' +
            sh.sale.lines.map(function (l, i) { var ls = !num(l.price) && lastSale(l.name), L = c.L[i] || {}, lc = (L.cost || 0) + (L.expShare || 0);
              return '<tr><td><b>' + esc(l.name) + '</b>' + (ls && ed ? '<div><a class="eglnk" data-ls="' + i + '">use last price ' + esc(money(ls.p)) + ' ' + esc(ls.c) + '</a></div>' : '') + '</td><td class="n">' + money(u.items[i] ? u.items[i].qty : 0, 0) + '</td><td><input data-sp="' + i + '" inputmode="decimal" value="' + esc(l.price || '') + '"' + dis + '></td>' +
                '<td class="n"><b data-st="' + i + '">' + money(L.sale || 0) + '</b></td><td class="n" data-sm="' + i + '">' + (L.sale && lc ? pct((L.sale - lc) / L.sale * 100) : '-') + '</td></tr>'; }).join('') +
            '</tbody><tfoot><tr><td colspan="3">Invoice to BST</td><td class="n" data-sum="sale">' + money(c.sales) + '</td><td></td></tr></tfoot></table></div>' + (u.invAmt ? '<div class="mu">The tracker shows an invoice amount of ' + esc(u.invAmt) + ' for this truck.</div>' : '') : '<div class="mu">No product lines: use "Invoice total".</div>')) +
        (c.L.length && c.cost ? '<h3 class="sa-h3">4 · Product wise result (per carton, EGP)</h3><div class="tw"><table class="actb"><thead><tr><th>Product</th><th class="n">Purchase</th><th class="n">Expenses</th><th class="n">Cost</th><th class="n">Invoice</th><th class="n">Profit</th><th class="n">Margin %</th><th class="n">Markup %</th></tr></thead><tbody>' +
          c.L.map(function (l) { var q = l.qty || 0, co = l.cost + l.expShare, p = l.sale - co; return '<tr><td>' + esc(l.name) + '</td><td class="n">' + (q ? money(l.cost / q) : '-') + '</td><td class="n">' + (q ? money(l.expShare / q) : '-') + '</td><td class="n">' + (q ? money(co / q) : '-') + '</td><td class="n">' + (q ? money(l.sale / q) : '-') + '</td><td class="n ' + (p < 0 ? 'neg' : 'pos') + '">' + (q ? money(p / q) : '-') + '</td><td class="n">' + pct(l.sale ? p / l.sale * 100 : null) + '</td><td class="n">' + pct(co ? p / co * 100 : null) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
        '<label style="display:block;margin-top:12px">Notes<textarea id="sa-n" rows="2"' + dis + '>' + esc(sh.notes || '') + '</textarea></label>' +
        '<div class="mu" id="sa-msg" style="margin-top:8px">' + (old ? 'Last saved ' + esc(new Date(old.updated).toLocaleString('en-GB', { timeZone: 'Asia/Dubai' })) + ' by ' + esc(old.by || '') : 'Not saved yet') + '</div>' +
        '<div class="acs-btn">' + (ed && old ? '<button type="button" id="sa-del" style="margin-right:auto;color:#b42318">Remove costing</button>' : '') + '<button type="button" id="sa-cx">' + (ed ? 'Cancel' : 'Close') + '</button>' + (ed ? '<button type="button" class="p" id="sa-sv">Save</button>' : '') + '</div>';
      wire();
    }
    function read() { var S = $('sa-s');
      S.querySelectorAll('tr[data-b]').forEach(function (tr) { var b = sh.buy[+tr.dataset.b]; tr.querySelectorAll('[data-k]').forEach(function (f) { b[f.dataset.k] = f.value; }); });
      S.querySelectorAll('tr[data-e]').forEach(function (tr) { var x = sh.exp[+tr.dataset.e]; tr.querySelectorAll('[data-k]').forEach(function (f) { x[f.dataset.k] = f.value; }); });
      S.querySelectorAll('[data-sp]').forEach(function (f) { sh.sale.lines[+f.dataset.sp].price = f.value; }); S.querySelectorAll('[data-rate]').forEach(function (f) { sh.rates[f.dataset.rate] = f.value; });
      if ($('sa-tot')) sh.sale.total = $('sa-tot').value; if ($('sa-n')) sh.notes = $('sa-n').value; }
    function refresh() { read(); var c = calc(u, sh), S = $('sa-s'), b = S.querySelectorAll('.acs-sum b'), ok = c.cost && c.sales;
      [money(c.buy), money(c.exp), money(c.cost), c.qty ? money(c.cost / c.qty) : '-', money(c.sales), ok ? money(c.pr) : '-', ok ? pct(c.mg) : '-', ok ? pct(c.mk) : '-'].forEach(function (t, i) { b[i].textContent = t; }); b[5].className = c.pr < 0 ? 'neg' : 'pos';
      S.querySelectorAll('[data-bt]').forEach(function (x) { x.textContent = money(c.L[+x.dataset.bt].cost); }); S.querySelectorAll('[data-et]').forEach(function (x) { var e = sh.exp[+x.dataset.et]; x.textContent = money(num(e.amt) * rate(sh, e.cur)); });
      S.querySelectorAll('[data-st]').forEach(function (x) { x.textContent = money(c.L[+x.dataset.st].sale); }); S.querySelectorAll('[data-sm]').forEach(function (x) { var L = c.L[+x.dataset.sm], lc = L.cost + L.expShare; x.textContent = L.sale && lc ? pct((L.sale - lc) / L.sale * 100) : '-'; });
      var sm = function (k, v) { var x = S.querySelector('[data-sum=' + k + ']'); if (x) x.textContent = money(v); }; sm('buy', c.buy); sm('exp', c.exp); sm('sale', c.sales); S.querySelector('.acs-h > div:last-child').innerHTML = badge(c.st); }
    function wire() { var S = $('sa-s'); $('sa-cx').onclick = function () { $('ovsas').classList.remove('on'); }; if (!ed) return;
      S.querySelectorAll('input[data-k],input[data-sp],input[data-rate],#sa-tot').forEach(function (f) { f.oninput = refresh; });
      S.querySelectorAll('select[data-k]').forEach(function (f) { f.onchange = function () { read(); paint(); }; });
      S.querySelectorAll('[data-ed]').forEach(function (x) { x.onclick = function () { read(); sh.exp.splice(+x.dataset.ed, 1); paint(); }; });
      S.querySelectorAll('[data-lb]').forEach(function (x) { x.onclick = function () { read(); var b = sh.buy[+x.dataset.lb], l = lastBuy(b.name, b.supplier); if (l) { b.price = l.p; b.cur = l.c; } paint(); }; });
      S.querySelectorAll('[data-ls]').forEach(function (x) { x.onclick = function () { read(); var l = lastSale(sh.sale.lines[+x.dataset.ls].name); if (l) { sh.sale.lines[+x.dataset.ls].price = l.p; if (l.c) sh.sale.cur = l.c; } paint(); }; });
      S.querySelectorAll('[data-sh]').forEach(function (x) { x.onclick = function () { read(); (x.dataset.sh === 'all' ? u.hint : [u.hint[+x.dataset.sh]]).forEach(function (hh) { if (!sh.exp.some(function (e) { return e.head === hh.head && num(e.amt) === hh.amt; })) sh.exp.push({ head: hh.head, note: hh.note, cur: hh.cur, amt: hh.amt }); }); paint(); }; });
      if ($('sa-add')) $('sa-add').onclick = function () { read(); sh.exp.push({ head: '', note: '', cur: 'EGP', amt: '' }); paint(); var l = S.querySelectorAll('tr[data-e]'); if (l.length) l[l.length - 1].querySelector('[data-k=head]').focus(); };
      S.querySelectorAll('input[name=sam]').forEach(function (r) { r.onchange = function () { read(); sh.sale.mode = r.value; paint(); }; });
      $('sa-sc').onchange = function () { read(); sh.sale.cur = this.value; paint(); };
      if ($('sa-useinv')) $('sa-useinv').onclick = function () { read(); sh.sale.total = num(u.invAmt); sh.sale.cur = u.invCur || sh.sale.cur; paint(); };
      $('sa-sv').onclick = function () { read(); var b = this; b.disabled = true; $('sa-msg').textContent = 'Saving…'; Object.keys(sh.rates).forEach(function (k) { keepRate(k, sh.rates[k]); });
        B.call('saveAspl', { row: u.row, ref: u.ref, month: u.month, inv: u.inv, rates: sh.rates, buy: sh.buy, exp: sh.exp, sale: sh.sale, notes: sh.notes })
          .then(function () { $('ovsas').classList.remove('on'); return load(); }, function (e) { b.disabled = false; $('sa-msg').textContent = e.message || String(e); }); };
      if ($('sa-del')) $('sa-del').onclick = function () { if (!confirm('Remove the Al Saih costing of ' + u.ref + '? The truck itself stays in the tracker.')) return; B.call('deleteAspl', old.id).then(function () { $('ovsas').classList.remove('on'); return load(); }, function (e) { $('sa-msg').textContent = e.message; }); }; }
    paint(); $('ovsas').classList.add('on'); $('ovsas').scrollTop = 0;
  }
  $('ovsas').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('on'); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if ($('ovsas').classList.contains('on')) $('ovsas').classList.remove('on'); else if ($('ovsa').classList.contains('on')) closeSa(); });

  // "🇪🇬 Al Saih P&L" button in the Egypt toolbar, only for users with the Al Saih right
  function btn() { var bar = document.querySelector('#eg .xbar'); if (!bar) return; var b = bar.querySelector('[data-xsa]');
    if (!b) { bar.insertAdjacentHTML('beforeend', '<button type="button" data-xsa="1">🇪🇬 Al Saih P&amp;L</button>'); b = bar.querySelector('[data-xsa]'); } b.style.display = can('View') ? '' : 'none'; }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-xsa]')) openAlSaih(); });
  setInterval(btn, 3000); btn();
  window.BSTSA = { units: units, calc: calc };
})();
