/* BST Shipment Tracker: monthly container arrival report (Baniyas Spike warehouse), one per section.
   Lists every container that reached the warehouse in the chosen month: container no., origin departure date, arrival date,
   transit days, temperature and reefer condition at arrival, and the items. Print / PDF for the boss, or Excel (CSV).
   Opens from the section toolbar ("🧾 Arrival report"); anyone who can open the section can use it. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var MONS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SCN = { eg: 'Egypt', rx: 'UAE · BST Global Import Shipments', rr: 'KSA · Riyadh Global import', rm: 'KSA · Makkah Global import' };
  var A = { sc: 'eg', mon: '' };
  var num = function (v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; };
  var d10 = function (v) { var m = /^(\d{4}-\d{2}-\d{2})/.exec(String(v || '')); return m ? m[1] : ''; };
  var show = function (d) { if (!d) return '-'; var p = d.split('-'); return p[2] + ' ' + MONS[+p[1] - 1] + ' ' + p[0]; };
  var monLab = function (k) { return MONS[+k.slice(5, 7) - 1] + ' ' + k.slice(0, 4); };
  var days = function (a, b) { if (!a || !b) return ''; var x = (Date.parse(b) - Date.parse(a)) / 864e5; return isFinite(x) && x >= 0 ? Math.round(x) : ''; };
  var okReefer = function (r) { return !r || r === 'Reefer OK' || r === 'Not a reefer (dry cargo)'; };
  var todayK = function () { try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date()).slice(0, 7); } catch (e) { return new Date().toISOString().slice(0, 7); } };

  // every container that has reached the warehouse, with what the report needs
  function arrivals(sc) {
    var out = [];
    if (sc === 'eg') {
      var parse = typeof egParseItems === 'function' ? egParseItems : function () { return []; };
      ((window.E && E.rows) || []).forEach(function (r) {
        var arr = d10(r.delivered); if (!arr) return;
        var it = parse(r.items), ctn = it.reduce(function (a, i) { return a + num(i.c); }, 0) || num(r.ctn);
        out.push({ cont: r.container || '-', truck: r.vehicle || '', supplier: r.supplier || '', inv: r.inv || '', origin: r.origin || 'Egypt', via: '',
          dep: d10(r.actual) || d10(r.sched), depEst: !d10(r.actual), arr: arr, items: it.map(function (i) { return i.n + (i.p ? ' (' + i.p + ')' : '') + ': ' + Math.round(num(i.c)).toLocaleString('en-US') + ' ctn' + (i.b ? ' · batch ' + i.b : ''); }), ctn: ctn,
          temp: r.temp || '', reefer: r.reefer || '', note: r.tempNote || '', ref: r.month + ' · #' + r.sr });
      });
    } else {
      var D0 = window.D || {};
      (D0.shipments || []).forEach(function (s) {
        var cs = (D0.containers || []).filter(function (c) { return c.key === s.key; }), its = (D0.items || []).filter(function (i) { return i.invoice === s.key; });
        var n = cs.length || 1, items = its.map(function (i) { return i.desc + ': ' + (i.qty || '') + ' ' + (i.unit || '') + (n > 1 ? ' (whole shipment)' : ''); });
        var qty = its.reduce(function (a, i) { return a + num(i.qty); }, 0);
        (cs.length ? cs : [{ no: s.ref || '-', size: s.contSize }]).forEach(function (c) {
          var arr = d10(c.arr) || d10(s.whDate); if (!arr) return;
          out.push({ cont: c.no || '-', truck: c.size || s.contSize || '', supplier: s.supplier || s.shipper || '', inv: s.invoice || s.key, origin: s.country || '', via: [s.vessel, s.bl ? 'B/L ' + s.bl : ''].filter(Boolean).join(' · '),
            dep: d10(s.atd) || d10(s.etd), depEst: !d10(s.atd), arr: arr, items: items, ctn: n > 1 ? qty / n : qty, temp: c.temp || '', reefer: c.reefer || '', note: c.remarks || '', ref: s.port || '' });
        });
      });
    }
    return out.sort(function (a, b) { return a.arr.localeCompare(b.arr) || String(a.cont).localeCompare(String(b.cont)); });
  }

  document.body.insertAdjacentHTML('beforeend', '<div id="ovarr"><div class="acbar noprint" style="background:#1f3b63"><b>🧾 Monthly container arrival report</b><select id="ar-m" style="width:auto"></select>' +
    '<button type="button" id="ar-pr" class="cl" style="margin-left:auto">🖨 Print / PDF</button><button type="button" id="ar-csv" class="cl" style="margin-left:0">⬇ Excel (CSV)</button><button type="button" class="cl" id="ar-x" style="margin-left:0">Close</button></div><div id="ar-o"></div></div>');
  var css = document.createElement('style'); css.textContent =
    '#ovarr{position:fixed;inset:0;background:#eef1f5;z-index:73;display:none;overflow:auto;padding-bottom:calc(30px + env(safe-area-inset-bottom))}#ovarr.on{display:block}#ar-o{max-width:1400px;margin:0 auto;padding:14px 16px}' +
    '.arpg{background:#fff;border-radius:12px;padding:18px 20px;box-shadow:0 1px 4px rgba(0,0,0,.06)}.arhd{display:flex;justify-content:space-between;gap:16px;flex-wrap:wrap;border-bottom:3px solid #04512c;padding-bottom:10px;margin-bottom:12px}.arhd h1{margin:0;font-size:20px;color:#04512c}.arhd h2{margin:2px 0 0;font-size:15px;font-weight:600;color:#374151}.arhd .mu{text-align:right}' +
    '.arkp{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px;margin-bottom:12px}.arkp div{border:1px solid #e5e7eb;border-radius:10px;padding:8px 12px}.arkp span{display:block;font-size:11px;color:#6b7280}.arkp b{font-size:18px}' +
    '.artb{width:100%;border-collapse:collapse;font-size:12px}.artb th{background:#04512c;color:#fff;text-align:left;padding:7px 6px;font-weight:600;white-space:nowrap}.artb td{border-bottom:1px solid #e5e7eb;padding:6px;vertical-align:top}.artb tr:nth-child(even) td{background:#f8faf9}.artb td.n{text-align:right;white-space:nowrap}.artb .it{margin:0;padding-left:14px;min-width:230px}.artb td:nth-child(7),.artb td:nth-child(8){white-space:nowrap}.artb .bad{color:#b42318;font-weight:700}.artb .est{color:#9a6700}' +
    '.arsg{display:flex;gap:40px;margin-top:34px;font-size:13px}.arsg div{flex:1;border-top:1px solid #9ca3af;padding-top:6px;color:#4b5563}' +
    '@media print{body.arpr>*:not(#ovarr){display:none!important}body.arpr #ovarr{position:static;display:block;background:#fff;overflow:visible}body.arpr .noprint{display:none!important}body.arpr #ar-o{max-width:none;padding:0}body.arpr .arpg{box-shadow:none;padding:0}.artb tr{page-break-inside:avoid}@page{size:A4 landscape;margin:9mm}}';
  document.head.appendChild(css);

  function months(sc) { var m = {}; arrivals(sc).forEach(function (r) { m[r.arr.slice(0, 7)] = 1; }); m[todayK()] = 1; return Object.keys(m).sort().reverse(); }
  window.openArrivals = function (sc) {
    A.sc = sc; var ms = months(sc), t = todayK(), has = function (k) { return arrivals(sc).some(function (r) { return r.arr.slice(0, 7) === k; }); };
    if (!A.mon || ms.indexOf(A.mon) < 0) { var pd = new Date(Date.parse(t + '-01') - 864e5).toISOString().slice(0, 7); A.mon = has(t) ? t : has(pd) ? pd : t; }   // early in a month the last month is usually the one to submit
    $('ar-m').innerHTML = ms.map(function (k) { return '<option value="' + k + '"' + (k === A.mon ? ' selected' : '') + '>' + monLab(k) + '</option>'; }).join('');
    $('ovarr').classList.add('on'); document.body.style.overflow = 'hidden'; draw();
  };
  $('ar-m').onchange = function () { A.mon = this.value; draw(); };
  $('ar-x').onclick = function () { $('ovarr').classList.remove('on'); document.body.style.overflow = ''; };
  $('ar-pr').onclick = function () { document.body.classList.add('arpr'); setTimeout(function () { window.print(); setTimeout(function () { document.body.classList.remove('arpr'); }, 500); }, 50); };
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('ovarr').classList.contains('on')) $('ar-x').click(); });

  function draw() {
    var sc = A.sc, eg = sc === 'eg', rs = arrivals(sc).filter(function (r) { return r.arr.slice(0, 7) === A.mon; });
    var tr = rs.map(function (r) { return days(r.dep, r.arr); }).filter(function (x) { return x !== ''; }), avg = tr.length ? Math.round(tr.reduce(function (a, b) { return a + b; }, 0) / tr.length * 10) / 10 : null;
    var bad = rs.filter(function (r) { return !okReefer(r.reefer); }).length, noT = rs.filter(function (r) { return r.temp === ''; }).length, ctn = rs.reduce(function (a, r) { return a + r.ctn; }, 0);
    $('ar-o').innerHTML = '<div class="arpg"><div class="arhd"><div><h1>Baniyas Spike Trading · Container arrival report</h1><h2>' + esc(SCN[sc]) + ' · ' + monLab(A.mon) + '</h2></div>' +
      '<div class="mu">Containers that reached the Baniyas Spike warehouse in ' + monLab(A.mon) + (eg ? '<br>Route: supplier → Safaga → ferry → Duba → Al Batha → Ghuwaifat → warehouse' : '') + '<br>Printed ' + esc(new Date().toLocaleString('en-GB', { timeZone: 'Asia/Dubai' })) + ' (UAE time)</div></div>' +
      '<div class="arkp"><div><span>Containers arrived</span><b>' + rs.length + '</b></div><div><span>' + (eg ? 'Cartons' : 'Quantity') + '</span><b>' + Math.round(ctn).toLocaleString('en-US') + '</b></div>' +
      '<div><span>Average transit (origin → warehouse)</span><b>' + (avg == null ? '-' : avg + ' days') + '</b></div><div><span>Reefer / temperature issues</span><b' + (bad ? ' style="color:#b42318"' : '') + '>' + bad + '</b></div>' + (noT ? '<div><span>Temperature not entered</span><b style="color:#9a6700">' + noT + '</b></div>' : '') + '</div>' +
      (rs.length ? '<div class="tw"><table class="artb"><thead><tr><th>#</th><th>Container no.</th><th>' + (eg ? 'Truck' : 'Size') + '</th><th>Supplier</th><th>Invoice</th><th>Origin</th><th>Departed origin</th><th>Arrived warehouse</th><th class="n">Transit days</th><th class="n">Temp. °C</th><th>Reefer condition</th><th>Items</th><th>Remarks</th></tr></thead><tbody>' +
        rs.map(function (r, i) { return '<tr><td>' + (i + 1) + '</td><td><b>' + esc(r.cont) + '</b></td><td>' + esc(r.truck) + '</td><td>' + esc(r.supplier) + '</td><td>' + esc(r.inv) + '</td><td>' + esc(r.origin) + (r.via ? '<div class="mu">' + esc(r.via) + '</div>' : '') + '</td>' +
          '<td>' + (r.dep ? show(r.dep) + (r.depEst ? ' <span class="est" title="Planned date (ETD); actual departure not entered">(ETD)</span>' : '') : '-') + '</td><td><b>' + show(r.arr) + '</b></td><td class="n">' + days(r.dep, r.arr) + '</td>' +
          '<td class="n' + (okReefer(r.reefer) ? '' : ' bad') + '">' + (r.temp !== '' ? esc(r.temp) : '<span class="est">-</span>') + '</td><td' + (okReefer(r.reefer) ? '' : ' class="bad"') + '>' + esc(r.reefer || '-') + '</td>' +
          '<td><ul class="it">' + (r.items.length ? r.items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') : '<li>-</li>') + '</ul></td><td>' + esc(r.note) + '</td></tr>'; }).join('') + '</tbody></table></div>'
        : '<div class="mu" style="padding:20px 0">No container reached the warehouse in ' + monLab(A.mon) + ' in this section.' + (eg ? ' (A truck counts once its delivered date is entered.)' : ' (A container counts once its warehouse arrival date, or the shipment\'s warehouse date, is entered.)') + '</div>') +
      '<div class="arsg"><div>Prepared by</div><div>Checked by</div><div>Approved by</div></div></div>';
    $('ar-csv').onclick = function () { var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
      var L = [['#', 'Container no.', eg ? 'Truck' : 'Size', 'Supplier', 'Invoice', 'Origin', 'Route / vessel', 'Departed origin', 'Departure is planned (ETD)', 'Arrived warehouse', 'Transit days', 'Temperature C', 'Reefer condition', 'Items', 'Remarks'].join(',')];
      rs.forEach(function (r, i) { L.push([i + 1, r.cont, r.truck, r.supplier, r.inv, r.origin, r.via, r.dep, r.depEst ? 'yes' : '', r.arr, days(r.dep, r.arr), r.temp, r.reefer, r.items.join(' | '), r.note].map(q).join(',')); });
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + L.join('\n')], { type: 'text/csv' })); a.download = 'Arrival report ' + SCN[sc].replace(/[^A-Za-z ]/g, '').trim() + ' ' + monLab(A.mon) + '.csv'; a.click(); };
  }

  // "🧾 Arrival report" button in every section toolbar
  function btns() { document.querySelectorAll('.xbar').forEach(function (bar) { if (!bar.querySelector('[data-xar]')) bar.insertAdjacentHTML('beforeend', '<button type="button" data-xar="1">🧾 Arrival report</button>'); }); }
  document.addEventListener('click', function (e) { var b = e.target.closest('[data-xar]'); if (!b) return; var bar = b.closest('.xbar'); openArrivals(bar && bar.dataset.sc === 'eg' ? 'eg' : (window.GB || 'rx')); });
  setInterval(btns, 3000); btns();
  window.BSTAR = { arrivals: arrivals };
})();
