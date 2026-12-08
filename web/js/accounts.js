/* BST Shipment Tracker: Accounts (landed cost vs selling price, gross profit per container)
   One screen per section: Egypt, UAE Global, KSA Riyadh, KSA Makkah. Opens from the section toolbar ("💰 Accounts").
   Each container gets a cost sheet: cost lines in any currency with a rate to the base currency (AED; SAR for Riyadh/Makkah)
   and a selling price (product selling price × quantity, or a typed total). Saved in Firestore 'acct'. */
(function () {
  var B = window.BST; if (!B) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var SCN = { eg: 'Egypt', rx: 'UAE · Global import', rr: 'KSA · Riyadh Global', rm: 'KSA · Makkah Global' };
  var AC = { eg: 'acEg', rx: 'acRx', rr: 'acRr', rm: 'acRm' };
  var HEADS = ['Supplier invoice (product cost)', 'Freight', 'Insurance', 'Customs duty', 'Clearing / agent charges', 'Port, DO & terminal charges', 'Transport to warehouse', 'Inspection, lab & municipality', 'Storage / demurrage', 'Bank charges', 'Other'];
  var CURS = ['AED', 'SAR', 'USD', 'EUR', 'EGP', 'GBP', 'INR', 'CNY', 'TRY', 'OMR', 'KWD'];
  var RATE0 = { AED: { USD: 3.6725, SAR: 0.9793 }, SAR: { USD: 3.75, AED: 1.0211 } };   // USD pegs; others typed once and remembered
  var MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var A = { sc: 'eg', list: [], by: {}, prods: [], mx: [], mon: '', st: '', q: '', tab: 'list' };

  var baseOf = function (sc) { return sc === 'rr' || sc === 'rm' ? 'SAR' : 'AED'; };
  var canAc = function (sc, k) { return !!(B.canRaw && B.canRaw(AC[sc] + k)); };
  var curSc = function () { return window.CURSEC === 'eg' ? 'eg' : (window.GB || 'rx'); };
  var num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/[٠-٩]/g, function (d) { return d.charCodeAt(0) - 0x0660; }).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; };
  var money = function (n, d) { if (n == null || !isFinite(n)) return '-'; return Number(n).toLocaleString('en-US', { minimumFractionDigits: d == null ? 2 : d, maximumFractionDigits: d == null ? 2 : d }); };
  var pct = function (n) { return n == null || !isFinite(n) ? '-' : (Math.round(n * 10) / 10).toFixed(1) + '%'; };
  var monLab = function (k) { return k && /^\d{4}-\d{2}/.test(k) ? MONS[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4) : 'No date'; };
  var lab2k = function (l) { var m = /^([A-Za-z]{3}) (\d{4})$/.exec(String(l || '').trim()); if (!m) return ''; var i = MONS.map(function (x) { return x.toLowerCase(); }).indexOf(m[1].toLowerCase()); return i < 0 ? '' : m[2] + '-' + ('0' + (i + 1)).slice(-2); };
  function rateOf(base, cur) { if (!cur || cur === base) return 1; try { var v = num(localStorage.getItem('bst.acr.' + base + '.' + cur)); if (v) return v; } catch (e) {} return (RATE0[base] || {})[cur] || ''; }
  function keepRate(base, cur, r) { if (cur && cur !== base && num(r)) try { localStorage.setItem('bst.acr.' + base + '.' + cur, String(num(r))); } catch (e) {} }

  // ------------------------------------------------------------------ the containers of the open section, from the tracker's own data
  function units(sc) {
    if (sc === 'eg') {
      var parse = typeof egParseItems === 'function' ? egParseItems : function () { return []; };
      return ((window.E && E.rows) || []).map(function (r) {
        return { unit: 'eg:' + r.row, ref: r.container || r.vehicle || ('#' + r.sr), sub: (r.vehicle && r.container ? 'Truck ' + r.vehicle + ' · ' : '') + r.month + ' · #' + r.sr, month: lab2k(r.month), supplier: r.supplier || '', inv: r.inv || '',
          items: parse(r.items).map(function (i) { return { name: i.n, qty: num(i.c), unit: 'CTN', bc: i.bc || '' }; }), src: r,
          hint: egHints(r) };
      });
    }
    var D0 = window.D || {}, out = [], mkf = typeof mk === 'function' ? mk : function (s) { return String(s.piDate || '').slice(0, 7); };
    (D0.shipments || []).forEach(function (s) {
      var cs = (D0.containers || []).filter(function (c) { return c.key === s.key; }), its = (D0.items || []).filter(function (i) { return i.invoice === s.key; }), n = cs.length || 1;
      (cs.length ? cs : [{ no: '', size: s.contSize }]).forEach(function (c) {
        out.push({ unit: 'rx:' + s.key + '|' + (c.no || '*'), ref: c.no || (s.invoice || s.key), sub: (c.no ? 'Invoice ' + (s.invoice || s.key) + ' · ' : 'Whole shipment · ') + (c.size || s.contSize || '') + (n > 1 ? ' · 1 of ' + n + ' containers' : ''),
          month: mkf(s), supplier: s.supplier || '', inv: s.invoice || '', split: n,
          items: its.map(function (i) { return { name: i.desc, qty: num(i.qty) / n, unit: i.unit || '', bc: i.barcode || '' }; }), src: s, hint: [] });
      });
    });
    return out;
  }
  // BST's costs for an Egypt container, from the shipment's Payments & costs: Al Saih invoice, freight (advance + driver cash), Matex
  function egHints(r) { var F = window.EGFIN, h = []; if (!F) return [r.invAmt ? ['Supplier invoice (product cost)', r.invAmt, 'Invoice amount in the tracker', 'USD'] : null, r.frAmt ? ['Freight', r.frAmt, 'Freight amount in the tracker', 'USD'] : null].filter(Boolean);
    var a = F.as(r), fr = F.finOf(r, 'finFr') || {}, mx = F.mx(r);
    if (a.amt) h.push(['Supplier invoice (product cost)', a.amt, 'Al Saih invoice', a.cur]); else if (r.invAmt) h.push(['Supplier invoice (product cost)', r.invAmt, 'Invoice amount in the tracker', 'USD']);
    (fr.adv || []).forEach(function (x) { if (num(x.amt)) h.push(['Freight', x.amt, 'freight advance ' + (x.d || ''), x.cur || 'USD']); });
    (fr.cash || []).forEach(function (x) { if (num(x.aed)) h.push(['Freight', x.aed, 'driver cash ' + (x.d || ''), 'AED']); });
    if (!(fr.adv || []).length && !(fr.cash || []).length && r.frAmt) h.push(['Freight', r.frAmt, 'Freight amount in the tracker', 'USD']);
    mx.forEach(function (x) { if (num(x.amount)) h.push(['Clearing / agent charges', x.amount, 'Matex ' + (x.inv || '') + (x.desc ? ' · ' + x.desc : ''), 'AED']); });
    return h; }
  function prodPrice(it) {
    var P = A.prods, bc = String(it.bc || '').replace(/\s+/g, ''), nm = String(it.name || '').trim().toLowerCase(), p = null;
    if (bc) p = P.filter(function (x) { return x.barcode === bc; })[0];
    if (!p && nm) p = P.filter(function (x) { return String(x.name || '').trim().toLowerCase() === nm; })[0];
    if (!p && nm) p = P.filter(function (x) { var n = String(x.name || '').trim().toLowerCase(); return n && (nm.indexOf(n) === 0 || n.indexOf(nm) === 0); })[0];
    var v = p ? num(baseOf(A.sc) === 'SAR' ? p.sellSar : p.sell) : 0; return v || 0;
  }
  // selling lines: the container's items × price (product master price unless the accountant set one for this container)
  function salesLines(u, sh) {
    var saved = (sh && sh.sales && sh.sales.lines) || [];
    return u.items.map(function (it, i) { var sv = saved[i] && saved[i].name === it.name ? saved[i] : saved.filter(function (x) { return x.name === it.name; })[0];
      var price = sv && sv.set ? num(sv.price) : prodPrice(it); return { name: it.name, qty: it.qty, unit: it.unit, price: price, set: !!(sv && sv.set), master: prodPrice(it) }; });
  }
  function calc(u, sh) {
    var base = baseOf(A.sc), costs = (sh && sh.costs) || [], landed = costs.reduce(function (a, c) { return a + num(c.amt) * (c.cur === base ? 1 : num(c.rate)); }, 0);
    var qty = u.items.reduce(function (a, i) { return a + num(i.qty); }, 0), lines = salesLines(u, sh), sa = (sh && sh.sales) || {}, sales;
    if (sa.mode === 'total') sales = num(sa.total) * (sa.cur === base || !sa.cur ? 1 : num(sa.rate)); else sales = lines.reduce(function (a, l) { return a + l.qty * l.price; }, 0);
    var gp = sales - landed, st = !landed ? 'nocost' : !sales ? 'noprice' : gp >= 0 ? 'profit' : 'loss';
    return { landed: landed, sales: sales, gp: gp, gpp: sales ? gp / sales * 100 : null, mku: landed ? gp / landed * 100 : null, qty: qty, lines: lines, st: st, missing: sa.mode !== 'total' && lines.some(function (l) { return !l.price; }) };
  }
  var STN = { profit: ['Profit', 'acp'], loss: ['Loss', 'acl'], nocost: ['No costs yet', 'acn'], noprice: ['No selling price', 'acw'] };
  var badge = function (st) { return '<span class="acb ' + STN[st][1] + '">' + STN[st][0] + '</span>'; };

  // ------------------------------------------------------------------ overlay
  document.body.insertAdjacentHTML('beforeend', '<div id="ovac"><div class="acbar noprint"><b id="pl-t">💰 Accounts</b><div class="actabs"><button type="button" data-act="list" class="on">Containers</button><button type="button" data-act="rep">P&amp;L report</button></div>' +
    '<button type="button" class="cl" id="pl-x">Close</button></div><div class="acf noprint" id="pl-f"></div><div id="pl-o"></div></div><div id="ovacs"><div class="acs-in" id="pl-s"></div></div>');
  var css = document.createElement('style'); css.textContent =
    '#ovac{position:fixed;inset:0;background:#f3f5f8;z-index:73;display:none;overflow:auto;padding-bottom:calc(30px + env(safe-area-inset-bottom))}#ovac.on{display:block}' +
    '.acbar{position:sticky;top:0;z-index:2;display:flex;gap:12px;align-items:center;padding:calc(10px + env(safe-area-inset-top)) 16px 10px;background:#04512c;color:#fff;flex-wrap:wrap}.acbar b{font-size:17px}.acbar .cl{margin-left:auto;background:rgba(255,255,255,.15);color:#fff;border:1px solid rgba(255,255,255,.35)}' +
    '.actabs{display:flex;gap:4px;background:rgba(255,255,255,.12);border-radius:10px;padding:3px}.actabs button{background:none;border:0;color:#d8f3e4;padding:6px 14px;border-radius:8px;font-weight:600}.actabs button.on{background:#fff;color:#04512c}' +
    '.acf{display:flex;gap:10px;flex-wrap:wrap;align-items:center;padding:12px 16px 0;max-width:1300px;margin:0 auto}.acf select,.acf input{width:auto;min-width:150px}#pl-o{max-width:1300px;margin:0 auto;padding:12px 16px}' +
    '.acb{display:inline-block;padding:2px 9px;border-radius:20px;font-size:12px;font-weight:700;white-space:nowrap}.acp{background:#e6f7ee;color:#007a3d}.acl{background:#fdecea;color:#b42318}.acn{background:#eef0f3;color:#6b7280}.acw{background:#fff4dc;color:#9a6700}' +
    '.actb{width:100%;border-collapse:collapse;background:#fff;border-radius:12px;overflow:hidden;font-size:13px}.actb th{background:#f8faf9;text-align:left;padding:9px 10px;font-size:12px;color:#4b5563;border-bottom:1px solid var(--bd);white-space:nowrap}.actb td{padding:8px 10px;border-bottom:1px solid #eef0f3;vertical-align:top}.actb td.n,.actb th.n{text-align:right;white-space:nowrap}.actb tr.cl{cursor:pointer}.actb tr.cl:hover td{background:#f6fbf8}.actb tfoot td{font-weight:800;background:#f8faf9}' +
    '.neg{color:#b42318}.pos{color:#007a3d}.ackp{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px}.ackp div{background:#fff;border-radius:12px;padding:12px 14px;box-shadow:0 1px 3px rgba(0,0,0,.05)}.ackp span{display:block;font-size:12px;color:#6b7280}.ackp b{font-size:20px}' +
    '.acsec{background:#fff;border-radius:12px;padding:14px;margin-bottom:14px;box-shadow:0 1px 3px rgba(0,0,0,.05)}.acsec h3{margin:0 0 10px;font-size:15px}' +
    '#ovacs{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:74;display:none;overflow:auto;padding:calc(20px + env(safe-area-inset-top)) 12px 30px}#ovacs.on{display:block}.acs-in{max-width:980px;margin:0 auto;background:#fff;border-radius:14px;padding:16px}' +
    '.acs-h{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;flex-wrap:wrap;margin-bottom:10px}.acs-h h2{margin:0;font-size:19px}.acs-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0}.acs-sum div{background:#f6f8f7;border-radius:10px;padding:9px 11px}.acs-sum span{display:block;font-size:11px;color:#6b7280}.acs-sum b{font-size:17px}' +
    '.acl-t.cost{table-layout:fixed}.acl-t input,.acl-t select{padding:6px 7px;font-size:13px;width:100%;min-width:0;box-sizing:border-box}.acl-t.cost{min-width:720px}.acl-t td{padding:4px 5px}.acl-t .x{border:0;background:none;color:#b42318;font-size:18px;cursor:pointer}.achint{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}.achint button{font-size:12px;padding:5px 9px;border-radius:16px;border:1px dashed #8fd3ae;background:#f1fbf5;color:#006b35}' +
    '.acs-btn{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}.acmode{display:flex;gap:14px;flex-wrap:wrap;margin:6px 0 8px;font-size:14px}.acmode label{display:flex;gap:6px;align-items:center}.acmode input{width:auto}' +
    'body.m .actb.mob thead{display:none}body.m .actb.mob tr{display:block;border-bottom:1px solid var(--bd);padding:6px 0}body.m .actb.mob td{display:flex;justify-content:space-between;border:0;padding:3px 10px}body.m .actb.mob td:before{content:attr(data-l);color:#6b7280;font-size:12px;margin-right:10px}' +
    '@media print{body.acpr>*:not(#ovac){display:none!important}body.acpr #ovac{position:static;display:block;background:#fff;overflow:visible}body.acpr .noprint{display:none!important}body.acpr #pl-o{max-width:none;padding:0}body.acpr .acsec,.acpr .ackp div{box-shadow:none;border:1px solid #ddd}@page{size:A4 landscape;margin:10mm}}';
  document.head.appendChild(css);

  function load() {
    var sc = A.sc;
    $('pl-o').innerHTML = '<div class="mu">Loading costs…</div>';
    return Promise.all([B.call('getAcct', sc), B.call('getProducts').catch(function () { return []; }),
      sc === 'eg' && B.canRaw('mxView') ? B.call('getTab', 'matex').catch(function () { return []; }) : Promise.resolve([])]).then(function (x) {
      A.list = x[0] || []; A.by = {}; A.list.forEach(function (d) { A.by[d.unit] = d; }); A.prods = x[1] || []; A.mx = x[2] || []; draw(); },
      function (e) { $('pl-o').innerHTML = '<div class="acsec">' + esc(e.message || e) + '</div>'; });
  }
  window.openAccounts = function (sc) {
    sc = sc || curSc(); if (!canAc(sc, 'View')) return alert('You do not have the Accounts right for ' + SCN[sc] + '. Ask the admin.');
    A.sc = sc; A.mon = ''; A.q = ''; A.st = ''; A.tab = 'list'; document.querySelectorAll('#ovac [data-act]').forEach(function (x) { x.classList.toggle('on', x.dataset.act === 'list'); });
    $('pl-t').textContent = '💰 Accounts · ' + SCN[sc] + ' (' + baseOf(sc) + ')'; $('ovac').classList.add('on'); document.body.style.overflow = 'hidden'; load();
  };
  function closeAc() { $('ovac').classList.remove('on'); document.body.style.overflow = ''; }
  $('pl-x').onclick = closeAc;
  document.querySelector('#ovac .actabs').onclick = function (e) { var b = e.target.closest('[data-act]'); if (!b) return; A.tab = b.dataset.act; [].forEach.call(this.children, function (x) { x.classList.toggle('on', x === b); }); draw(); };

  function rowsNow() {
    var us = units(A.sc), q = A.q.toLowerCase();
    return us.filter(function (u) { if (A.mon && u.month !== A.mon) return false; if (q && (u.ref + ' ' + u.sub + ' ' + u.supplier + ' ' + u.inv + ' ' + u.items.map(function (i) { return i.name; }).join(' ')).toLowerCase().indexOf(q) < 0) return false; return true; })
      .map(function (u) { return { u: u, sh: A.by[u.unit] || null, c: calc(u, A.by[u.unit]) }; })
      .filter(function (r) { return !A.st || r.c.st === A.st; })
      .sort(function (a, b) { return String(b.u.month).localeCompare(String(a.u.month)) || String(a.u.ref).localeCompare(String(b.u.ref)); });
  }
  function filters() {
    var ms = {}; units(A.sc).forEach(function (u) { if (u.month) ms[u.month] = 1; }); var ks = Object.keys(ms).sort().reverse();
    $('pl-f').innerHTML = '<select id="pl-m"><option value="">All months</option>' + ks.map(function (k) { return '<option value="' + k + '"' + (k === A.mon ? ' selected' : '') + '>' + monLab(k) + '</option>'; }).join('') + '</select>' +
      '<select id="pl-st"><option value="">All results</option>' + Object.keys(STN).map(function (k) { return '<option value="' + k + '"' + (k === A.st ? ' selected' : '') + '>' + STN[k][0] + '</option>'; }).join('') + '</select>' +
      '<input id="pl-q" type="search" placeholder="Search container, supplier, invoice, product" value="' + esc(A.q) + '" style="flex:1;min-width:200px">' +
      (A.tab === 'rep' ? '<button type="button" id="pl-pr">🖨 Print / PDF</button><button type="button" id="pl-csv">⬇ Excel (CSV)</button>' : '');
    $('pl-m').onchange = function () { A.mon = this.value; draw(); }; $('pl-st').onchange = function () { A.st = this.value; draw(); };
    var t; $('pl-q').oninput = function () { var v = this.value; clearTimeout(t); t = setTimeout(function () { A.q = v; draw(true); }, 250); };
    if ($('pl-pr')) $('pl-pr').onclick = function () { document.body.classList.add('acpr'); setTimeout(function () { window.print(); setTimeout(function () { document.body.classList.remove('acpr'); }, 500); }, 50); };
    if ($('pl-csv')) $('pl-csv').onclick = csv;
  }
  function draw(keepFilters) {
    if (!keepFilters) filters(); var base = baseOf(A.sc), rs = rowsNow();
    if (A.tab === 'rep') return report(rs, base);
    if (!rs.length) { $('pl-o').innerHTML = '<div class="acsec mu">No containers here. Shipments entered in the tracker appear here automatically.</div>'; return; }
    var T = rs.reduce(function (a, r) { if (r.c.st === 'profit' || r.c.st === 'loss') { a.l += r.c.landed; a.s += r.c.sales; a.n++; } return a; }, { l: 0, s: 0, n: 0 });
    $('pl-o').innerHTML = '<div class="mu" style="margin-bottom:8px">' + rs.length + ' container' + (rs.length > 1 ? 's' : '') + ' · click one to enter its costs and selling price' + (canAc(A.sc, 'Edit') ? '' : ' (view only)') + '</div>' +
      '<table class="actb mob"><thead><tr><th>Container</th><th>Month</th><th>Supplier / invoice</th><th class="n">Qty</th><th class="n">Landed cost</th><th class="n">Sales</th><th class="n">Gross profit</th><th class="n">GP %</th><th>Result</th></tr></thead><tbody>' +
      rs.map(function (r) { var c = r.c; return '<tr class="cl" data-u="' + esc(r.u.unit) + '"><td data-l="Container"><b>' + esc(r.u.ref) + '</b><div class="mu">' + esc(r.u.sub) + '</div></td><td data-l="Month">' + monLab(r.u.month) + '</td><td data-l="Supplier">' + esc(r.u.supplier || '-') + (r.u.inv ? '<div class="mu">' + esc(r.u.inv) + '</div>' : '') + '</td>' +
        '<td class="n" data-l="Qty">' + money(c.qty, 0) + '</td><td class="n" data-l="Landed cost">' + (c.landed ? money(c.landed) : '-') + '</td><td class="n" data-l="Sales">' + (c.sales ? money(c.sales) : '-') + (c.missing && c.sales ? ' <span title="Some products have no selling price">⚠</span>' : '') + '</td>' +
        '<td class="n ' + (c.gp < 0 ? 'neg' : 'pos') + '" data-l="Gross profit">' + (c.landed && c.sales ? money(c.gp) : '-') + '</td><td class="n" data-l="GP %">' + (c.landed && c.sales ? pct(c.gpp) : '-') + '</td><td data-l="Result">' + badge(c.st) + '</td></tr>'; }).join('') +
      '</tbody><tfoot><tr><td colspan="4">Costed containers: ' + T.n + '</td><td class="n">' + money(T.l) + '</td><td class="n">' + money(T.s) + '</td><td class="n ' + (T.s - T.l < 0 ? 'neg' : 'pos') + '">' + money(T.s - T.l) + '</td><td class="n">' + (T.s ? pct((T.s - T.l) / T.s * 100) : '-') + '</td><td>' + base + '</td></tr></tfoot></table>';
    $('pl-o').querySelectorAll('tr[data-u]').forEach(function (tr) { tr.onclick = function () { sheet(tr.dataset.u); }; });
  }

  // ------------------------------------------------------------------ P&L report: landed cost vs selling price variance
  function report(rs, base) {
    var done = rs.filter(function (r) { return r.c.st === 'profit' || r.c.st === 'loss'; }), open = rs.length - done.length;
    var T = done.reduce(function (a, r) { a.l += r.c.landed; a.s += r.c.sales; a.q += r.c.qty; if (r.c.st === 'profit') a.p++; else a.x++; return a; }, { l: 0, s: 0, q: 0, p: 0, x: 0 }), gp = T.s - T.l;
    var grp = function (f) { var g = {}; done.forEach(function (r) { var k = f(r) || '-'; g[k] = g[k] || { l: 0, s: 0, n: 0, q: 0 }; g[k].l += r.c.landed; g[k].s += r.c.sales; g[k].n++; g[k].q += r.c.qty; }); return g; };
    var gtab = function (title, g, lab, sortKey) { var ks = Object.keys(g).sort(sortKey || function (a, b) { return (g[b].s - g[b].l) - (g[a].s - g[a].l); });
      return '<div class="acsec"><h3>' + title + '</h3><table class="actb"><thead><tr><th>' + lab + '</th><th class="n">Containers</th><th class="n">Qty</th><th class="n">Landed cost</th><th class="n">Sales</th><th class="n">Gross profit</th><th class="n">GP %</th></tr></thead><tbody>' +
        ks.map(function (k) { var x = g[k], p = x.s - x.l; return '<tr><td>' + esc(k) + '</td><td class="n">' + x.n + '</td><td class="n">' + money(x.q, 0) + '</td><td class="n">' + money(x.l) + '</td><td class="n">' + money(x.s) + '</td><td class="n ' + (p < 0 ? 'neg' : 'pos') + '">' + money(p) + '</td><td class="n">' + pct(x.s ? p / x.s * 100 : null) + '</td></tr>'; }).join('') + '</tbody></table></div>'; };
    $('pl-o').innerHTML = '<div class="acsec" style="padding:10px 14px"><b style="font-size:17px">' + esc(SCN[A.sc]) + ' · Landed cost vs selling price · ' + (A.mon ? monLab(A.mon) : 'All months') + '</b><div class="mu">Amounts in ' + base + ' · printed ' + new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dubai' }) + (open ? ' · ' + open + ' container(s) not fully costed yet are left out of the totals' : '') + '</div></div>' +
      '<div class="ackp"><div><span>Containers costed</span><b>' + done.length + '</b></div><div><span>Landed cost</span><b>' + money(T.l, 0) + '</b></div><div><span>Sales value</span><b>' + money(T.s, 0) + '</b></div>' +
      '<div><span>Gross profit (variance)</span><b class="' + (gp < 0 ? 'neg' : 'pos') + '">' + money(gp, 0) + '</b></div><div><span>GP % of sales</span><b>' + pct(T.s ? gp / T.s * 100 : null) + '</b></div><div><span>Markup on cost</span><b>' + pct(T.l ? gp / T.l * 100 : null) + '</b></div>' +
      '<div><span>In profit / in loss</span><b style="white-space:nowrap"><span class="pos">' + T.p + '</span> / <span class="neg">' + T.x + '</span></b></div></div>' +
      (done.length ? '<div class="acsec"><h3>Per container: landed cost vs selling price</h3><table class="actb mob"><thead><tr><th>Container</th><th>Month</th><th>Supplier</th><th class="n">Qty</th><th class="n">Landed cost</th><th class="n">Cost / unit</th><th class="n">Sales</th><th class="n">Sell / unit</th><th class="n">Variance (GP)</th><th class="n">GP %</th><th>Result</th></tr></thead><tbody>' +
        done.map(function (r) { var c = r.c; return '<tr class="cl" data-u="' + esc(r.u.unit) + '"><td data-l="Container"><b>' + esc(r.u.ref) + '</b><div class="mu">' + esc(r.u.inv) + '</div></td><td data-l="Month">' + monLab(r.u.month) + '</td><td data-l="Supplier">' + esc(r.u.supplier) + '</td><td class="n" data-l="Qty">' + money(c.qty, 0) + '</td>' +
          '<td class="n" data-l="Landed cost">' + money(c.landed) + '</td><td class="n" data-l="Cost / unit">' + (c.qty ? money(c.landed / c.qty) : '-') + '</td><td class="n" data-l="Sales">' + money(c.sales) + '</td><td class="n" data-l="Sell / unit">' + (c.qty ? money(c.sales / c.qty) : '-') + '</td>' +
          '<td class="n ' + (c.gp < 0 ? 'neg' : 'pos') + '" data-l="Variance">' + money(c.gp) + '</td><td class="n" data-l="GP %">' + pct(c.gpp) + '</td><td data-l="Result">' + badge(c.st) + '</td></tr>'; }).join('') +
        '</tbody><tfoot><tr><td colspan="3">Total</td><td class="n">' + money(T.q, 0) + '</td><td class="n">' + money(T.l) + '</td><td class="n">' + (T.q ? money(T.l / T.q) : '-') + '</td><td class="n">' + money(T.s) + '</td><td class="n">' + (T.q ? money(T.s / T.q) : '-') + '</td><td class="n ' + (gp < 0 ? 'neg' : 'pos') + '">' + money(gp) + '</td><td class="n">' + pct(T.s ? gp / T.s * 100 : null) + '</td><td></td></tr></tfoot></table></div>' +
        gtab('By supplier', grp(function (r) { return r.u.supplier; }), 'Supplier') + gtab('By month', grp(function (r) { return monLab(r.u.month); }), 'Month', function (a, b) { return lab2k(b).localeCompare(lab2k(a)); }) + costHeads(done, base)
        : '<div class="acsec mu">No container has both costs and a selling price yet. Open the Containers tab, click a container and enter its costs.</div>');
    $('pl-o').querySelectorAll('tr[data-u]').forEach(function (tr) { tr.onclick = function () { sheet(tr.dataset.u); }; });
  }
  function costHeads(done, base) {
    var g = {}, tot = 0; done.forEach(function (r) { (r.sh.costs || []).forEach(function (c) { var v = num(c.amt) * (c.cur === base ? 1 : num(c.rate)); g[c.head || 'Other'] = (g[c.head || 'Other'] || 0) + v; tot += v; }); });
    var ks = Object.keys(g).sort(function (a, b) { return g[b] - g[a]; });
    return '<div class="acsec"><h3>Landed cost make-up</h3><table class="actb"><thead><tr><th>Cost head</th><th class="n">Amount</th><th class="n">Share</th></tr></thead><tbody>' + ks.map(function (k) { return '<tr><td>' + esc(k) + '</td><td class="n">' + money(g[k]) + '</td><td class="n">' + pct(tot ? g[k] / tot * 100 : null) + '</td></tr>'; }).join('') + '</tbody></table></div>';
  }
  function csv() {
    var base = baseOf(A.sc), rs = rowsNow(), q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var L = [['Section', 'Container', 'Details', 'Month', 'Supplier', 'Invoice', 'Qty', 'Landed cost ' + base, 'Cost per unit', 'Sales ' + base, 'Sell per unit', 'Gross profit (variance)', 'GP %', 'Markup %', 'Result'].join(',')];
    rs.forEach(function (r) { var c = r.c; L.push([SCN[A.sc], r.u.ref, r.u.sub, monLab(r.u.month), r.u.supplier, r.u.inv, Math.round(c.qty), c.landed.toFixed(2), c.qty ? (c.landed / c.qty).toFixed(2) : '', c.sales.toFixed(2), c.qty ? (c.sales / c.qty).toFixed(2) : '',
      c.landed && c.sales ? c.gp.toFixed(2) : '', c.gpp != null && c.landed ? c.gpp.toFixed(1) : '', c.mku != null && c.sales ? c.mku.toFixed(1) : '', STN[c.st][0]].map(q).join(',')); });
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + L.join('\n')], { type: 'text/csv' })); a.download = 'BST Accounts ' + SCN[A.sc].replace(/[^A-Za-z ]/g, '') + ' ' + (A.mon ? monLab(A.mon) : 'all months') + '.csv'; a.click();
  }

  // ------------------------------------------------------------------ cost sheet of one container
  function sheet(unitId) {
    var u = units(A.sc).filter(function (x) { return x.unit === unitId; })[0]; if (!u) return;
    var base = baseOf(A.sc), ed = canAc(A.sc, 'Edit'), sh = JSON.parse(JSON.stringify(A.by[unitId] || { costs: [], sales: { mode: 'items', cur: base, total: 0, rate: 1, lines: [] }, notes: '' }));
    if (!sh.sales) sh.sales = { mode: 'items', cur: base, total: 0, rate: 1, lines: [] };
    var lines = salesLines(u, sh);
    var hints = u.hint.slice(); if (A.sc === 'eg' && !(window.EGFIN && EGFIN.mx(u.src).length)) A.mx.filter(function (m) { var c = String(m.container || '').trim().toUpperCase(); return c && (c === String(u.src.container || '').toUpperCase() || c === String(u.src.vehicle || '').toUpperCase()); })
      .forEach(function (m) { hints.push(['Clearing / agent charges', m.amount, 'Matex ' + (m.desc || m.inv || ''), 'AED']); });
    var dis = ed ? '' : ' disabled';
    function costRow(c, i) { var other = c.cur && c.cur !== base;
      return '<tr data-i="' + i + '"><td style="min-width:180px"><input data-k="head" list="ac-heads" value="' + esc(c.head || '') + '"' + dis + '></td><td><input data-k="note" value="' + esc(c.note || '') + '" placeholder="note / ref"' + dis + '></td>' +
        '<td><select data-k="cur"' + dis + '>' + CURS.concat(CURS.indexOf(c.cur) < 0 && c.cur ? [c.cur] : []).map(function (x) { return '<option' + (x === (c.cur || base) ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></td>' +
        '<td><input data-k="amt" inputmode="decimal" value="' + esc(c.amt === '' || c.amt == null ? '' : c.amt) + '"' + dis + '></td>' +
        '<td><input data-k="rate" inputmode="decimal" title="' + base + ' for 1 ' + esc(c.cur || '') + '" value="' + (other ? esc(c.rate || '') : '1') + '"' + (other && ed ? '' : ' disabled') + '></td>' +
        '<td class="n"><b data-k="base">' + money(num(c.amt) * (other ? num(c.rate) : 1)) + '</b></td><td>' + (ed ? '<button type="button" class="x" data-del="' + i + '" title="Remove">×</button>' : '') + '</td></tr>'; }
    function paint() {
      var c = calc(u, sh);
      $('pl-s').innerHTML = '<div class="acs-h"><div><h2>' + esc(u.ref) + '</h2><div class="mu">' + esc(u.sub) + ' · ' + esc(u.supplier || '') + (u.inv ? ' · Invoice ' + esc(u.inv) : '') + '</div>' +
        '<div class="mu">' + esc(u.items.map(function (i) { return i.name + ': ' + money(i.qty, 0) + ' ' + (i.unit || ''); }).join(' · ') || 'No items entered in the tracker') + '</div></div><div>' + badge(c.st) + '</div></div>' +
        '<div class="acs-sum"><div><span>Landed cost (' + base + ')</span><b>' + money(c.landed) + '</b></div><div><span>Landed cost / unit</span><b>' + (c.qty ? money(c.landed / c.qty) : '-') + '</b></div><div><span>Sales value (' + base + ')</span><b>' + money(c.sales) + '</b></div>' +
        '<div><span>Gross profit</span><b class="' + (c.gp < 0 ? 'neg' : 'pos') + '">' + (c.landed && c.sales ? money(c.gp) : '-') + '</b></div><div><span>GP % of sales</span><b>' + (c.landed && c.sales ? pct(c.gpp) : '-') + '</b></div><div><span>Markup on cost</span><b>' + (c.landed && c.sales ? pct(c.mku) : '-') + '</b></div></div>' +
        '<h3 style="margin:14px 0 4px;font-size:15px">1 · Landed cost</h3><div class="mu">Every cost to bring this container to the warehouse. Rate = ' + base + ' for 1 unit of the currency (USD is pegged; other rates are remembered on this device).</div>' +
        (ed && hints.length ? '<div class="achint">' + hints.map(function (h, i) { return '<button type="button" data-hint="' + i + '" title="' + esc(h[2]) + '">+ ' + esc(h[0]) + ': ' + esc(h[1]) + (h[3] ? ' ' + h[3] : '') + ' <span class="mu">(' + esc(h[2]) + ')</span></button>'; }).join('') + '</div>' : '') +
        '<div class="tw"><table class="actb acl-t cost"><colgroup><col style="width:27%"><col style="width:21%"><col style="width:10%"><col style="width:14%"><col style="width:10%"><col style="width:14%"><col style="width:4%"></colgroup><thead><tr><th>Cost head</th><th>Note</th><th>Currency</th><th>Amount</th><th>Rate</th><th class="n">In ' + base + '</th><th></th></tr></thead><tbody>' + sh.costs.map(costRow).join('') +
        (sh.costs.length ? '' : '<tr><td colspan="7" class="mu">No costs yet.' + (ed ? ' Add the supplier invoice, freight, duty, clearing and transport.' : '') + '</td></tr>') + '</tbody><tfoot><tr><td colspan="5">Landed cost</td><td class="n">' + money(c.landed) + '</td><td></td></tr></tfoot></table></div>' +
        (ed ? '<div style="margin-top:6px"><button type="button" id="acs-add">+ Add cost line</button></div>' : '') +
        '<h3 style="margin:18px 0 4px;font-size:15px">2 · Selling price</h3><div class="acmode"><label><input type="radio" name="acm" value="items"' + (sh.sales.mode !== 'total' ? ' checked' : '') + dis + '> Product selling price × quantity</label><label><input type="radio" name="acm" value="total"' + (sh.sales.mode === 'total' ? ' checked' : '') + dis + '> Total sales value</label></div>' +
        (sh.sales.mode === 'total' ? '<div class="ab"><label>Currency<select id="acs-sc"' + dis + '>' + CURS.map(function (x) { return '<option' + (x === (sh.sales.cur || base) ? ' selected' : '') + '>' + x + '</option>'; }).join('') + '</select></label><label>Total sales<input id="acs-st" inputmode="decimal" value="' + esc(sh.sales.total || '') + '"' + dis + '></label>' +
          ((sh.sales.cur || base) !== base ? '<label>Rate (' + base + ' for 1)<input id="acs-sr" inputmode="decimal" value="' + esc(sh.sales.rate || '') + '"' + dis + '></label>' : '') + '</div>'
          : (lines.length ? '<div class="tw"><table class="actb acl-t"><thead><tr><th>Product</th><th class="n">Qty</th><th>Selling price / unit (' + base + ')</th><th class="n">Sales</th></tr></thead><tbody>' + lines.map(function (l, i) {
            return '<tr><td>' + esc(l.name) + (l.set ? ' <span class="mu">(price for this container)</span>' : l.master ? ' <span class="mu">(from Products)</span>' : ' <span class="acb acw">no price in Products</span>') + '</td><td class="n">' + money(l.qty, u.split > 1 ? 2 : 0) + ' ' + esc(l.unit || '') + '</td>' +
              '<td style="width:150px"><input data-lp="' + i + '" inputmode="decimal" value="' + (l.price ? l.price : '') + '"' + dis + '></td><td class="n">' + money(l.qty * l.price) + '</td></tr>'; }).join('') + '</tbody><tfoot><tr><td colspan="3">Sales value</td><td class="n">' + money(c.sales) + '</td></tr></tfoot></table></div>' +
            (u.split > 1 ? '<div class="mu">The shipment\'s quantities are shared equally over its ' + u.split + ' containers.</div>' : '') + '<div class="mu">Set the usual selling prices once in 🏷 Products & barcodes; a price typed here is kept for this container only.</div>'
            : '<div class="mu">This container has no product lines in the tracker. Use "Total sales value".</div>')) +
        '<label style="display:block;margin-top:12px">Notes<textarea id="acs-n" rows="2"' + dis + '>' + esc(sh.notes || '') + '</textarea></label>' +
        '<datalist id="pl-heads">' + HEADS.map(function (h) { return '<option value="' + esc(h) + '">'; }).join('') + '</datalist>' +
        '<div class="mu" id="acs-m" style="margin-top:8px">' + (A.by[unitId] ? 'Last saved ' + esc(new Date(A.by[unitId].updated).toLocaleString('en-GB', { timeZone: 'Asia/Dubai' })) + ' by ' + esc(A.by[unitId].by || '') : 'Not saved yet') + '</div>' +
        '<div class="acs-btn">' + (ed && A.by[unitId] ? '<button type="button" id="acs-del" style="margin-right:auto;color:#b42318">Remove costing</button>' : '') + '<button type="button" id="acs-x">' + (ed ? 'Cancel' : 'Close') + '</button>' + (ed ? '<button type="button" class="p" id="acs-sv">Save</button>' : '') + '</div>';
      wire();
    }
    function readCosts() { $('pl-s').querySelectorAll('tbody tr[data-i]').forEach(function (tr) { var c = sh.costs[+tr.dataset.i]; tr.querySelectorAll('[data-k]').forEach(function (f) { if (f.tagName === 'B') return; c[f.dataset.k] = f.value; }); }); }
    function wire() {
      var S = $('pl-s'); $('acs-x').onclick = function () { $('ovacs').classList.remove('on'); };
      if (!ed) return;
      S.querySelectorAll('tbody tr[data-i] [data-k]').forEach(function (f) { f.oninput = f.onchange = function () { readCosts(); var c = sh.costs[+f.closest('tr').dataset.i];
        if (f.dataset.k === 'cur') { c.rate = c.cur === base ? 1 : rateOf(base, c.cur); paint(); return; } if (f.dataset.k === 'amt' || f.dataset.k === 'rate') refresh(); }; });
      S.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () { readCosts(); sh.costs.splice(+b.dataset.del, 1); paint(); }; });
      S.querySelectorAll('[data-hint]').forEach(function (b) { b.onclick = function () { readCosts(); var h = hints[+b.dataset.hint], cur = h[3] || base; sh.costs.push({ head: h[0], note: h[2], cur: cur, amt: num(h[1]), rate: cur === base ? 1 : rateOf(base, cur) }); paint(); }; });
      if ($('acs-add')) $('acs-add').onclick = function () { readCosts(); sh.costs.push({ head: sh.costs.length ? '' : HEADS[0], note: '', cur: base, amt: '', rate: 1 }); paint(); var l = S.querySelectorAll('tbody tr[data-i]'); if (l.length) l[l.length - 1].querySelector('[data-k=amt]').focus(); };
      S.querySelectorAll('input[name=acm]').forEach(function (r) { r.onchange = function () { readCosts(); sh.sales.mode = r.value; paint(); }; });
      if ($('acs-sc')) $('acs-sc').onchange = function () { readCosts(); sh.sales.cur = this.value; sh.sales.rate = this.value === base ? 1 : rateOf(base, this.value); paint(); };
      if ($('acs-st')) $('acs-st').oninput = function () { sh.sales.total = this.value; refresh(); };
      if ($('acs-sr')) $('acs-sr').oninput = function () { sh.sales.rate = this.value; refresh(); };
      S.querySelectorAll('[data-lp]').forEach(function (f) { f.oninput = function () { var i = +f.dataset.lp, L = salesLines(u, sh); sh.sales.lines = L.map(function (l, j) { return { name: l.name, qty: l.qty, price: j === i ? num(f.value) : l.price, set: j === i ? true : l.set }; }); refresh(); }; });
      $('acs-n').oninput = function () { sh.notes = this.value; };
      $('acs-sv').onclick = function () { readCosts(); var b = this; b.disabled = true; $('acs-m').textContent = 'Saving…';
        sh.costs.forEach(function (c) { keepRate(base, c.cur, c.rate); }); if (sh.sales.mode === 'total') keepRate(base, sh.sales.cur, sh.sales.rate);
        if (sh.costs.some(function (c) { return num(c.amt) && c.cur !== base && !num(c.rate); })) { b.disabled = false; $('acs-m').textContent = 'Enter the rate for every cost line in another currency.'; return; }
        B.call('saveAcct', { sc: A.sc, unit: u.unit, ref: u.ref + (u.inv ? ' · ' + u.inv : ''), month: u.month, costs: sh.costs, sales: { mode: sh.sales.mode, cur: sh.sales.cur || base, total: sh.sales.total, rate: sh.sales.rate, lines: sh.sales.mode === 'total' ? [] : salesLines(u, sh).map(function (l) { return { name: l.name, qty: l.qty, price: l.price, set: l.set }; }) }, notes: sh.notes })
          .then(function () { $('ovacs').classList.remove('on'); return load(); }, function (e) { b.disabled = false; $('acs-m').textContent = e.message || String(e); }); };
      if ($('acs-del')) $('acs-del').onclick = function () { if (!confirm('Remove the costing of ' + u.ref + '? The shipment itself stays in the tracker.')) return; B.call('deleteAcct', A.sc, A.by[unitId].id).then(function () { $('ovacs').classList.remove('on'); return load(); }, function (e) { $('acs-m').textContent = e.message; }); };
    }
    function refresh() { readCosts(); var c = calc(u, sh), S = $('pl-s');
      S.querySelectorAll('tbody tr[data-i]').forEach(function (tr) { var x = sh.costs[+tr.dataset.i]; tr.querySelector('[data-k=base]').textContent = money(num(x.amt) * (x.cur === base ? 1 : num(x.rate))); });
      var sum = S.querySelectorAll('.acs-sum b'); sum[0].textContent = money(c.landed); sum[1].textContent = c.qty ? money(c.landed / c.qty) : '-'; sum[2].textContent = money(c.sales);
      sum[3].textContent = c.landed && c.sales ? money(c.gp) : '-'; sum[3].className = c.gp < 0 ? 'neg' : 'pos'; sum[4].textContent = c.landed && c.sales ? pct(c.gpp) : '-'; sum[5].textContent = c.landed && c.sales ? pct(c.mku) : '-';
      var tf = S.querySelectorAll('tfoot td.n'); if (tf[0]) tf[0].textContent = money(c.landed); if (tf[1]) tf[1].textContent = money(c.sales);
      S.querySelector('.acs-h > div:last-child').innerHTML = badge(c.st); }
    paint(); $('ovacs').classList.add('on'); $('ovacs').scrollTop = 0;
  }
  $('ovacs').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('on'); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if ($('ovacs').classList.contains('on')) $('ovacs').classList.remove('on'); else if ($('ovac').classList.contains('on')) closeAc(); });

  // ------------------------------------------------------------------ "💰 Accounts" button in each section toolbar (only for users with an Accounts right)
  function btns() {
    document.querySelectorAll('.xbar').forEach(function (bar) { var sc = bar.dataset.sc === 'eg' ? 'eg' : (window.GB || 'rx'), b = bar.querySelector('[data-xac]');
      if (!b) { bar.insertAdjacentHTML('beforeend', '<button type="button" data-xac="1" class="xac">💰 Accounts · P&amp;L</button>'); b = bar.querySelector('[data-xac]'); }
      b.style.display = canAc(sc, 'View') ? '' : 'none'; });
  }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-xac]'); if (!b) return; var bar = b.closest('.xbar'); openAccounts(bar && bar.dataset.sc === 'eg' ? 'eg' : (window.GB || 'rx')); });
  var _enter = window.enterSec; if (_enter) window.enterSec = function () { var r = _enter.apply(this, arguments); setTimeout(btns, 0); return r; };
  setInterval(btns, 3000); btns();
  window.BSTAC = { units: units, calc: calc, open: function (sc) { openAccounts(sc); } };
})();
