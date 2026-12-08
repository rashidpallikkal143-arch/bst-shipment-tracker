/* BST Shipment Tracker: Egypt supplier master ("🏭 Suppliers" in the Egypt toolbar).
   Add / edit / delete suppliers with their contact, tax and bank details; each shipment's supplier is picked from this list.
   Shows per supplier: shipments, cartons, last shipment and the open supplier payment balance. Saved in Firestore 'suppliers'. */
(function () {
  var B = window.BST; if (!B) return;
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
  var nf = function (n) { return Math.round(n).toLocaleString('en-US'); };
  var low = function (s) { return String(s || '').trim().toLowerCase(); };
  var OWN = /al[\s-]?saih|baniyas|\bbst\b/i;
  var FIELDS = [['name', 'Supplier name *'], ['nameAr', 'Name in Arabic'], ['contact', 'Contact person'], ['phone', 'Phone / WhatsApp'], ['phone2', 'Other phone'], ['email', 'Email'], ['city', 'City / governorate'],
    ['address', 'Address'], ['taxNo', 'Tax registration no.'], ['crNo', 'Commercial registry no.'], ['currency', 'Usual invoice currency'], ['terms', 'Payment terms'], ['bank', 'Bank name & branch'], ['iban', 'Account no. / IBAN'], ['products', 'Products supplied'], ['notes', 'Notes']];
  var A = { list: [], q: '', st: 'active' };

  document.body.insertAdjacentHTML('beforeend', '<div id="ovsup"><div class="acbar" style="background:#04512c"><b>🏭 Egypt suppliers</b><input id="sp-q" type="search" placeholder="Search name, phone, city, product" style="width:auto;min-width:220px">' +
    '<select id="sp-st" style="width:auto"><option value="active">Active</option><option value="all">All</option><option value="no">Inactive</option></select><button type="button" id="sp-add" class="cl" style="margin-left:auto">+ Add supplier</button><button type="button" class="cl" id="sp-x" style="margin-left:0">Close</button></div><div id="sp-o" style="max-width:1300px;margin:0 auto;padding:12px 16px"></div></div>' +
    '<div id="ovsupf"><div class="acs-in" id="sp-f" style="max-width:820px"></div></div>');
  var css = document.createElement('style'); css.textContent = '#ovsup{position:fixed;inset:0;background:#f3f5f8;z-index:75;display:none;overflow:auto;padding-bottom:calc(30px + env(safe-area-inset-bottom))}#ovsup.on{display:block}' +
    '#ovsupf{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:76;display:none;overflow:auto;padding:calc(20px + env(safe-area-inset-top)) 12px 30px}#ovsupf.on{display:block}.spg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.spg .w{grid-column:1/-1}body.m .spg{grid-template-columns:1fr}' +
    '.spnew{background:#fff7e6;border:1px solid #f3c66b;border-radius:10px;padding:10px 12px;margin-bottom:12px;font-size:13px}';
  document.head.appendChild(css);

  var can = function (r) { return !!(B.can && B.can(r)); };
  function stats() { var m = {}; ((window.E && E.rows) || []).forEach(function (r) { var k = low(r.supplier); if (!k) return; var x = m[k] = m[k] || { n: 0, ctn: 0, last: '', bal: {}, names: r.supplier };
      x.n++; x.ctn += num(r.ctn) || (typeof egParseItems === 'function' ? egParseItems(r.items).reduce(function (a, i) { return a + num(i.c); }, 0) : 0); var d = r.actual || r.sched || ''; if (d > x.last) x.last = d;
      if (window.EGFIN && (!r.grp || !E.rows.some(function (y) { return y.grp === r.grp && y.row !== r.row && (E.months.indexOf(y.month) < E.months.indexOf(r.month) || (y.month === r.month && num(y.sr) < num(r.sr))); }))) { var i = EGFIN.sup(r); if (i.bal > 0) x.bal[i.cur] = (x.bal[i.cur] || 0) + i.bal; } });
    return m; }
  var balTxt = function (b) { var k = Object.keys(b || {}); return k.length ? k.map(function (c) { return (c === 'USD' ? '$ ' : c + ' ') + nf(b[c]); }).join(' + ') : '-'; };
  function load() { $('sp-o').innerHTML = '<div class="mu">Loading…</div>'; return (window.EGSUPLOAD ? EGSUPLOAD(true) : B.call('getSuppliers')).then(function (l) { A.list = l || []; window.EGSUP = A.list; draw(); }, function (e) { $('sp-o').innerHTML = '<div class="acsec">' + esc(e.message || e) + '</div>'; }); }
  window.openSuppliers = function () { if (!can('egView')) return alert('You do not have access to Egypt.'); $('ovsup').classList.add('on'); document.body.style.overflow = 'hidden'; $('sp-add').style.display = can('egEdit') ? '' : 'none'; load(); };
  $('sp-x').onclick = function () { $('ovsup').classList.remove('on'); document.body.style.overflow = ''; };
  $('sp-q').oninput = function () { A.q = this.value; draw(); }; $('sp-st').onchange = function () { A.st = this.value; draw(); };
  $('sp-add').onclick = function () { form(null); };
  function draw() {
    var S = stats(), have = {}; A.list.forEach(function (x) { have[low(x.name)] = 1; });
    var missing = Object.keys(S).filter(function (k) { return !have[k] && !OWN.test(k); }).map(function (k) { return String(S[k].names).trim(); });
    var q = low(A.q), l = A.list.filter(function (x) { if (A.st === 'active' && x.active === 'no') return false; if (A.st === 'no' && x.active !== 'no') return false;
      return !q || low([x.name, x.nameAr, x.contact, x.phone, x.phone2, x.city, x.products, x.taxNo].join(' ')).indexOf(q) >= 0; });
    $('sp-o').innerHTML = (missing.length && can('egEdit') ? '<div class="spnew"><b>' + missing.length + ' supplier name' + (missing.length > 1 ? 's are' : ' is') + ' used in shipments but not in this list:</b> ' + esc(missing.slice(0, 8).join(', ')) + (missing.length > 8 ? '…' : '') +
        ' <button type="button" class="sm" id="sp-imp">Add them to the list</button></div>' : '') +
      '<div class="mu" style="margin-bottom:8px">' + l.length + ' supplier' + (l.length === 1 ? '' : 's') + ' · click one to see or edit details · shipments pick their supplier from this list</div>' +
      (l.length ? '<table class="actb mob"><thead><tr><th>Supplier</th><th>Contact</th><th>City</th><th>Payment terms</th><th class="n">Shipments</th><th class="n">Cartons</th><th>Last shipment</th><th class="n">Open supplier balance</th><th>Status</th></tr></thead><tbody>' +
        l.map(function (x) { var s = S[low(x.name)] || {}; return '<tr class="cl" data-sp="' + esc(x.id) + '"><td data-l="Supplier"><b>' + esc(x.name) + '</b>' + (x.nameAr ? '<div class="mu" dir="rtl">' + esc(x.nameAr) + '</div>' : '') + '</td><td data-l="Contact">' + esc(x.contact || '') + (x.phone ? '<div class="mu">' + esc(x.phone) + '</div>' : '') + '</td><td data-l="City">' + esc(x.city || '-') + '</td><td data-l="Terms">' + esc(x.terms || '-') + '</td>' +
          '<td class="n" data-l="Shipments">' + (s.n || 0) + '</td><td class="n" data-l="Cartons">' + nf(s.ctn || 0) + '</td><td data-l="Last shipment">' + esc(s.last || '-') + '</td><td class="n" data-l="Open balance">' + balTxt(s.bal) + '</td><td data-l="Status">' + (x.active === 'no' ? '<span class="acb acn">Inactive</span>' : '<span class="acb acp">Active</span>') + '</td></tr>'; }).join('') + '</tbody></table>'
        : '<div class="acsec mu">No suppliers yet.' + (can('egEdit') ? ' Use "+ Add supplier"' + (missing.length ? ' or "Add them to the list" above' : '') + '.' : '') + '</div>');
    $('sp-o').querySelectorAll('tr[data-sp]').forEach(function (tr) { tr.onclick = function () { form(A.list.filter(function (x) { return x.id === tr.dataset.sp; })[0]); }; });
    if ($('sp-imp')) $('sp-imp').onclick = function () { var b = this; b.disabled = true; B.call('importSuppliers', missing).then(function (n) { b.textContent = n + ' added'; return load(); }, function (e) { b.disabled = false; alert(e.message); }); };
  }
  function form(x) {
    var ed = can('egEdit'), dis = ed ? '' : ' disabled', S = stats()[low(x && x.name)] || {};
    var ships = x ? ((window.E && E.rows) || []).filter(function (r) { return low(r.supplier) === low(x.name); }).sort(function (a, b) { return String(b.actual || b.sched || '').localeCompare(String(a.actual || a.sched || '')); }).slice(0, 12) : [];
    $('sp-f').innerHTML = '<div class="acs-h"><div><h2>' + (x ? esc(x.name) : 'New Egypt supplier') + '</h2>' + (x ? '<div class="mu">' + (S.n || 0) + ' shipments · ' + nf(S.ctn || 0) + ' cartons · open balance ' + balTxt(S.bal) + '</div>' : '') + '</div></div>' +
      '<div class="spg">' + FIELDS.map(function (f) { var v = x ? x[f[0]] || '' : '', w = /address|products|notes|bank/.test(f[0]);
        return '<label class="' + (w ? 'w' : '') + '">' + f[1] + (f[0] === 'notes' || f[0] === 'products' || f[0] === 'address' ? '<textarea data-sk="' + f[0] + '" rows="2"' + dis + '>' + esc(v) + '</textarea>' : f[0] === 'currency' ? '<select data-sk="currency"' + dis + '>' + ['', 'EGP', 'USD', 'EUR'].map(function (c) { return '<option' + (c === v ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' : '<input data-sk="' + f[0] + '" value="' + esc(v) + '"' + (f[0] === 'nameAr' ? ' dir="rtl"' : '') + dis + '>') + '</label>'; }).join('') +
      '<label>Status<select data-sk="active"' + dis + '><option value="yes"' + (!x || x.active !== 'no' ? ' selected' : '') + '>Active</option><option value="no"' + (x && x.active === 'no' ? ' selected' : '') + '>Inactive (hidden from the dropdown)</option></select></label></div>' +
      (ships.length ? '<h3 style="font-size:15px;margin:16px 0 6px">Latest shipments</h3><table class="actb"><thead><tr><th>Container</th><th>Month</th><th>Invoice</th><th>Dispatched</th><th>Supplier payment</th></tr></thead><tbody>' +
        ships.map(function (r) { var i = window.EGFIN ? EGFIN.sup(r) : null; return '<tr class="cl" data-spr="' + r._i + '"><td><b>' + esc(r.container || r.vehicle || '#' + r.sr) + '</b></td><td>' + esc(r.month) + '</td><td>' + esc(r.inv || '-') + '</td><td>' + esc(r.actual || r.sched || '-') + '</td><td>' + (i ? esc(i.st) + (i.amt ? ' · bal ' + (i.cur === 'USD' ? '$ ' : i.cur + ' ') + nf(i.bal) : '') : '-') + '</td></tr>'; }).join('') + '</tbody></table>' : '') +
      '<div class="mu" id="sp-m" style="margin-top:8px"></div><div class="acs-btn">' + (ed && x && can('egDel') ? '<button type="button" id="sp-del" style="margin-right:auto;color:#b42318">Delete</button>' : '') + '<button type="button" id="sp-c">' + (ed ? 'Cancel' : 'Close') + '</button>' + (ed ? '<button type="button" class="p" id="sp-sv">Save</button>' : '') + '</div>';
    $('ovsupf').classList.add('on'); $('ovsupf').scrollTop = 0;
    $('sp-c').onclick = function () { $('ovsupf').classList.remove('on'); };
    $('sp-f').querySelectorAll('[data-spr]').forEach(function (tr) { tr.onclick = function () { $('ovsupf').classList.remove('on'); $('sp-x').click(); if (typeof egDetail === 'function') egDetail(E.rows[+tr.dataset.spr]); }; });
    if ($('sp-sv')) $('sp-sv').onclick = function () { var o = { id: x && x.id }; $('sp-f').querySelectorAll('[data-sk]').forEach(function (f) { o[f.dataset.sk] = f.value; }); var b = this; b.disabled = true; $('sp-m').textContent = 'Saving…';
      var renamed = x && low(x.name) !== low(o.name) && (S.n || 0);
      B.call('saveSupplier', o).then(function () { $('ovsupf').classList.remove('on'); if (renamed) alert('Renamed. Shipments already entered keep the old name "' + x.name + '" until they are edited; it shows as "not in the supplier list" in their dropdown.'); return load(); }, function (e) { b.disabled = false; $('sp-m').textContent = e.message || e; }); };
    if ($('sp-del')) $('sp-del').onclick = function () { if (!confirm('Delete supplier ' + x.name + ' from the list?' + (S.n ? '\n\nIts ' + S.n + ' shipment(s) keep the name; it just leaves the dropdown. Setting it Inactive instead keeps the details.' : ''))) return;
      B.call('deleteSupplier', x.id).then(function () { $('ovsupf').classList.remove('on'); return load(); }, function (e) { $('sp-m').textContent = e.message; }); };
  }
  $('ovsupf').addEventListener('click', function (e) { if (e.target === this) this.classList.remove('on'); });
  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; if ($('ovsupf').classList.contains('on')) $('ovsupf').classList.remove('on'); else if ($('ovsup').classList.contains('on')) $('sp-x').click(); });
  // "🏭 Suppliers" button in the Egypt toolbar
  function btn() { var bar = document.querySelector('#eg .xbar'); if (!bar || bar.querySelector('[data-xsup]')) return; bar.insertAdjacentHTML('afterbegin', '<button type="button" data-xsup="1">🏭 Suppliers</button>'); }
  document.addEventListener('click', function (e) { if (e.target.closest('[data-xsup]')) openSuppliers(); });
  setInterval(btn, 3000); btn();
})();
