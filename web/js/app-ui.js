/* BST Shipment Tracker: sign-in, user accounts & rights, settings, import and backup. */
(function () {
  'use strict';
  var $ = function (i) { return document.getElementById(i); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var B = window.BST;
  var RN = {}; B.rights.forEach(function (r) { RN[r[0]] = r[1]; });

  // ---------------------------------------------------------------- styles + screens
  document.head.insertAdjacentHTML('beforeend', '<style>' +
    '#login{position:fixed;inset:0;z-index:94;background:radial-gradient(circle at 50% 30%,#0b8a4b 0%,#04512c 55%,#022f1a 100%);overflow:auto;display:none;align-items:center;justify-content:center;padding:24px 16px}' +
    '.lg-in{width:100%;max-width:420px;text-align:center;color:#fff}.lg-card{background:#fff;color:var(--tx);border-radius:16px;padding:20px;text-align:left;margin-top:20px;box-shadow:0 18px 50px rgba(0,0,0,.35)}' +
    '.lg-card h2{margin:0 0 4px;font-size:18px}.lg-card label{display:block;margin-top:10px;font-size:13px;font-weight:600}.lg-card input{width:100%;font-size:16px;margin-top:4px}' +
    '.lg-card .p{width:100%;margin-top:14px;padding:11px;font-size:15px}.lg-m{color:var(--er);font-weight:600;font-size:13px;margin-top:8px;min-height:1px}' +
    '.lg-demo{background:#fff4e0;color:#8a5300;border:1px solid #f6d7a7;border-radius:10px;padding:8px 10px;font-size:12.5px;margin-top:12px;text-align:left}' +
    '.lg-lk{background:none;border:0;color:#0b6e3a;text-decoration:underline;font-size:13px;margin-top:10px;padding:0}' +
    '.mcy{border:1px solid var(--bd);border-radius:12px;padding:10px 12px;margin-top:10px}.mcy-h{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:8px}.mcy-h b{font-size:16px}.mcm{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:6px}.mcb{border:1px solid #bfe3cf;background:#e9f7ef;color:#006b35;border-radius:8px;padding:7px 4px;font-weight:600}.mcb.c{background:#fdecea;border-color:#f5c2bd;color:#b42318}.mcb:disabled{opacity:.35}body.m .mcm{grid-template-columns:repeat(4,minmax(0,1fr))}' +
    '#ovacc,#ovusr,#ovset,#ovact{z-index:96}#ovact{z-index:97}.af{grid-template-columns:repeat(4,minmax(0,1fr))}.ak{display:inline-block;padding:2px 8px;border-radius:999px;font-size:12px;font-weight:600;white-space:nowrap;background:#eef2f6;color:#334}.ak.li{background:#e3f4ea;color:#0b6b3a}.ak.lo{background:#f1f1f1;color:#666}.ak.ad{background:#e6effc;color:#1d4f9a}.ak.ed{background:#fff3dc;color:#8a5a00}.ak.dl{background:#fde7e5;color:#b3261e}.ak.uu{background:#efe7fb;color:#5b2d91}' +
    // iPhone/Android: keep windows below the clock bar; big close button on every window
    'body.m .ovl{padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);background:#04512c}body.m .ovl .box{min-height:calc(100% - env(safe-area-inset-top))}' +
    '.mx{display:none}body.m .mx{display:flex;position:fixed;z-index:5;top:calc(env(safe-area-inset-top) + 8px);right:10px;width:42px;height:42px;border-radius:50%;border:0;background:#04512c;color:#fff;font-size:22px;line-height:1;align-items:center;justify-content:center;box-shadow:0 3px 10px rgba(0,0,0,.35);padding:0;cursor:pointer}' +
    'body.m .ovl .box>.uh,body.m .ovl .box>.tr-hd{padding-right:50px}body.m #login{padding-top:calc(env(safe-area-inset-top) + 24px)}' +
    'body.m .af{grid-template-columns:1fr 1fr!important}.ub{max-width:1100px}.uh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap}.uh h2{margin:0;font-size:18px}' +
    '.rch{display:inline-block;font-size:11.5px;font-weight:600;background:#eef4ff;color:#1f4f8f;border-radius:10px;padding:1px 8px;margin:2px 3px 2px 0}.rch.a{background:#e7f7ee;color:#006b35}' +
    '.ut td{vertical-align:top}.ut .off{opacity:.55}.rg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px 14px;margin-top:8px}' +
    '.rg label{display:flex;align-items:center;gap:7px;font-size:13px;font-weight:500;margin:0}.rg input{width:auto;margin:0}' +
    '.us{border:1px solid var(--bd);border-radius:12px;padding:12px 14px;margin-top:12px;background:#fafcfe}.us h3{margin:0 0 6px;font-size:15px}' +
    '.sg{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}.sg label{font-size:12.5px;font-weight:600}.sg textarea{width:100%;min-height:96px;font-size:12.5px}' +
    '.ab{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}.ab button{padding:9px 14px}.mbadge{display:inline-block;margin-left:6px;font-size:11px;font-weight:700;background:#fff4e0;color:#8a5300;border-radius:10px;padding:1px 8px;vertical-align:middle}' +
    'body.m #us-f .g,body.m #ac-pw .g,body.m #st-b .g{grid-template-columns:1fr!important}body.m .rg{grid-template-columns:1fr 1fr}body.m .sg{grid-template-columns:1fr 1fr}#elink,#rlink{display:none!important}' +
    'button.dg{background:#b3261e!important;color:#fff!important;border-color:#b3261e!important}button.dg:disabled{opacity:.5}.dz{margin-top:12px;border:2px solid #b3261e;border-radius:12px;padding:12px;background:#fff5f4;color:#3a0b08}.dz h3{margin:0 0 6px;color:#b3261e}.dz label.dzk{display:flex!important;flex-direction:row!important;gap:8px;align-items:center;margin:10px 0;font-weight:700;color:#3a0b08;font-size:13.5px}.dz label.dzk input{width:18px!important;height:18px;margin:0;flex:none}.dzl{max-height:220px;overflow:auto;margin:8px 0;padding:6px 8px;background:#fff;border:1px solid #f0c9c5;border-radius:8px;font-size:12.5px;line-height:1.6}' +
    '</style>');
  var logo = ($('logo0') && $('logo0').src) || '';
  document.body.insertAdjacentHTML('beforeend',
    '<div id="login"><div class="lg-in"><div class="hm-logo"><img src="' + logo + '" alt="Baniyas Spike Trading Co. L.L.C."></div>' +
    '<div class="hm-t">Import Container Tracking</div>' +
    '<div class="lg-card" id="lg-sign"><h2>Sign in</h2><div class="mu">Use the user ID and password your admin gave you.</div>' +
    '<label>User ID<input id="lg-u" autocomplete="username" autocapitalize="none" spellcheck="false"></label>' +
    '<label>Password<input id="lg-p" type="password" autocomplete="current-password"></label>' +
    '<button class="p" id="lg-go" type="button">Sign in</button><div class="lg-m" id="lg-m"></div>' +
    '<button class="lg-lk" id="lg-first" type="button" style="display:none">First-time setup: create the admin account</button></div>' +
    '<div class="lg-card" id="lg-boot" style="display:none"><h2>First-time setup</h2><div class="mu">Create the main admin. This admin then creates everyone else\'s user ID and password.</div>' +
    '<label>Your name<input id="bt-n"></label><label>Admin user ID<input id="bt-u" autocapitalize="none" spellcheck="false" placeholder="e.g. rashid"></label>' +
    '<label>Password (at least 6 characters)<input id="bt-p" type="password" autocomplete="new-password"></label><label>Repeat password<input id="bt-p2" type="password" autocomplete="new-password"></label>' +
    '<button class="p" id="bt-go" type="button">Create admin and sign in</button><div class="lg-m" id="bt-m"></div></div>' +
    (B.mode === 'demo' ? '<div class="lg-demo"><b>Demo mode.</b> Firebase is not connected yet, so data is saved only on this device. Add your Firebase settings in <code>js/config.js</code> to share live data between all users and devices.</div>' : '') +
    '</div></div>' +
    '<div class="ovl" id="ovacc"><div class="box" style="max-width:520px"><div class="uh"><h2 id="ac-n"></h2><button type="button" data-x="ovacc">Close</button></div>' +
    '<div class="mu" id="ac-u"></div><div id="ac-r" style="margin-top:8px"></div><div class="ab" id="ac-b"></div>' +
    '<div class="us" id="ac-pw" style="display:none"><h3>Change my password</h3><div class="g" style="grid-template-columns:1fr 1fr 1fr"><label>Current password<input id="pw-o" type="password"></label><label>New password<input id="pw-n" type="password"></label><label>Repeat new<input id="pw-n2" type="password"></label></div>' +
    '<div class="ab"><button class="p" id="pw-go" type="button">Change password</button><span class="mu" id="pw-m" style="align-self:center"></span></div></div></div></div>' +
    '<div class="ovl" id="ovusr"><div class="box ub"><div class="uh"><h2>Users &amp; rights</h2><span><button class="p" id="us-add" type="button">+ Add user</button> <button type="button" id="us-act">🕘 Sign-ins &amp; activity</button> <button type="button" data-x="ovusr">Close</button></span></div>' +
    '<div class="mu" style="margin-top:4px">Create a user ID and password for each person, then tick what they may see and do. Switch a person off to block their access at once.</div>' +
    '<div class="us" id="us-f" style="display:none"></div><div class="tw" style="margin-top:12px"><table class="cmp ut"><thead><tr><th>Name</th><th>User ID</th><th>Rights</th><th>Status</th><th>Last sign-in</th><th></th></tr></thead><tbody id="us-l"></tbody></table></div></div></div>' +
    '<div class="ovl" id="ovact"><div class="box ub" style="max-width:1300px"><div class="uh"><h2>Sign-ins &amp; activity</h2><span><button type="button" id="ac-csv">⬇ Download (Excel CSV)</button> <button type="button" data-x="ovact">Close</button></span></div>' +
    '<div class="g af" style="margin-top:10px"><label>User<select id="af-u"><option value="">All users</option></select></label><label>Show<select id="af-t"><option value="">Everything</option><option value="login">Sign-ins &amp; sign-outs</option><option value="chg">Changes only</option></select></label>' +
    '<label>Period<select id="af-d"><option value="1">Today</option><option value="7" selected>Last 7 days</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option><option value="365">Last 12 months</option></select></label><label>Search<input id="af-q" placeholder="Invoice, container, action…"></label></div>' +
    '<h3 style="margin:14px 0 6px;font-size:14px">Users in this period</h3><div class="tw"><table class="cmp"><thead><tr><th>User</th><th>Last sign-in</th><th>Sign-ins</th><th>Changes</th><th>Last activity</th><th>Last device</th></tr></thead><tbody id="ac-sum"></tbody></table></div>' +
    '<h3 style="margin:14px 0 6px;font-size:14px">History <span class="mu" id="ac-cnt"></span></h3><div class="tw" style="max-height:52vh;overflow:auto"><table class="cmp"><thead><tr><th>Date &amp; time</th><th>User</th><th>Action</th><th>Section</th><th>Record</th><th>Details</th><th>Device</th></tr></thead><tbody id="ac-l"></tbody></table></div></div></div>' +
    '<div class="ovl" id="ovset"><div class="box ub"><div class="uh"><h2>Settings &amp; data</h2><button type="button" data-x="ovset">Close</button></div><div id="st-b"></div></div></div>');

  // ---------------------------------------------------------------- sign in
  function showLogin(msg) {
    document.querySelectorAll('.ovl').forEach(function (o) { o.style.display = 'none'; });
    $('home').style.display = 'none'; $('login').style.display = 'flex'; $('lg-sign').style.display = ''; $('lg-boot').style.display = 'none';
    $('lg-m').textContent = msg || ''; $('lg-p').value = ''; $('lg-go').disabled = false;
    B.needsBootstrap().then(function (n) { $('lg-first').style.display = n ? '' : 'none'; if (n === true && !msg) showBoot(); });
    setTimeout(function () { ($('lg-u').value ? $('lg-p') : $('lg-u')).focus(); }, 80);
  }
  function showBoot() { $('lg-sign').style.display = 'none'; $('lg-boot').style.display = ''; setTimeout(function () { $('bt-n').focus(); }, 60); }
  $('lg-first').onclick = showBoot;
  $('lg-go').onclick = function () {
    var u = $('lg-u').value.trim(), p = $('lg-p').value; if (!u || !p) { $('lg-m').textContent = 'Enter your user ID and password.'; return; }
    $('lg-go').disabled = true; $('lg-go').textContent = 'Signing in…'; $('lg-m').textContent = '';
    B.signIn(u, p).then(function () { try { localStorage.setItem('bst_last_user', u); } catch (e) {} afterLogin(); })
      .catch(function (e) { $('lg-m').textContent = e.message; }).then(function () { $('lg-go').disabled = false; $('lg-go').textContent = 'Sign in'; });
  };
  $('lg-p').onkeydown = function (e) { if (e.key === 'Enter') $('lg-go').click(); };
  $('lg-u').onkeydown = function (e) { if (e.key === 'Enter') $('lg-p').focus(); };
  $('bt-go').onclick = function () {
    if ($('bt-p').value !== $('bt-p2').value) { $('bt-m').textContent = 'The two passwords are not the same.'; return; }
    $('bt-go').disabled = true; $('bt-m').textContent = '';
    B.bootstrap($('bt-n').value.trim(), $('bt-u').value, $('bt-p').value).then(function () { try { localStorage.setItem('bst_last_user', $('bt-u').value.trim().toLowerCase()); } catch (e) {} afterLogin(); })
      .catch(function (e) { $('bt-m').textContent = e.message; }).then(function () { $('bt-go').disabled = false; });
  };

  // ---------------------------------------------------------------- after sign-in: sections by rights
  // home: two gateways. UAE = Egypt + Global (UAE); KSA = Global Riyadh + Global Makkah. The Global branches share one screen (window.GB).
  var SECS = { eg: 'uae', rx: 'uae', rr: 'ksa', rm: 'ksa' }, HG = '';
  var KSA_PORTS = ['Jeddah Islamic Port', 'King Abdulaziz Port (Dammam)', 'Riyadh Dry Port', 'King Abdullah Port (Rabigh)', 'Jubail Commercial Port', 'Yanbu Commercial Port', 'Duba Port', 'Al Batha border', 'Al Haditha border', 'King Fahd Causeway', 'King Khalid Airport, Riyadh (RUH)', 'King Abdulaziz Airport, Jeddah (JED)', 'King Fahd Airport, Dammam (DMM)'];
  var KSA_AUTH = ['ZATCA (Saudi Customs)', 'SFDA (Saudi Food & Drug Authority)', 'MEWA (Ministry of Environment, Water & Agriculture)', 'SASO / SABER', 'Port health', 'Third-party surveyor'];
  var DL0 = { port: $('dl-port') ? $('dl-port').innerHTML : '', auth: $('dl-auth') ? $('dl-auth').innerHTML : '' };
  var opts = function (l) { return l.map(function (x) { return '<option>' + esc(x) + '</option>'; }).join(''); };
  window.GBNAME = function (short) { var b = window.GB || 'rx'; return short ? (b === 'rr' ? 'Global · Riyadh' : b === 'rm' ? 'Global · Makkah' : 'Global · UAE') : (b === 'rr' ? 'BST Global Import Shipments · KSA Riyadh' : b === 'rm' ? 'BST Global Import Shipments · KSA Makkah' : 'BST Global Import Shipments · UAE'); };
  var secOk = function (s) { return s === 'eg' ? B.can('egView') : B.canIn(s, 'View'); };
  var gwOk = function (g) { return Object.keys(SECS).some(function (s) { return SECS[s] === g && secOk(s); }); };
  function setBranch(b) {
    if (window.GB === b) return; window.GB = b; LOADED.rx = false;
    D = { stages: [], sizes: [], units: [], payments: [], shipments: [], items: [], containers: [], today: '', months: [] };
    try { INS.rx = []; if (typeof MINIT !== 'undefined') MINIT.rx = 0; } catch (e) {}
    var k = b !== 'rx'; if ($('dl-port')) $('dl-port').innerHTML = k ? opts(KSA_PORTS) : DL0.port; if ($('dl-auth')) $('dl-auth').innerHTML = k ? opts(KSA_AUTH) : DL0.auth;
    SECNAME.rx = GBNAME(); }
  window.setBranch = setBranch;
  function afterLogin() {
    var me = B.me(); $('login').style.display = 'none';
    LOADED = { eg: false, rx: false }; window.GB = ''; setBranch('rx');
    PW.eg = B.can('egView') ? 'session' : ''; PW.rx = 'session';
    ADMIN = false; APW = ''; document.body.classList.remove('admin');
    label(); $('hm-lock').textContent = 'Sign out (' + (me.name || me.userId) + ')';
    var ok = Object.keys(SECS).filter(secOk); if (ok.length === 1) { openSection(ok[0]); return; }
    HG = ''; showHome();
  }
  window.homeRender = function () {
    if (!B.me()) return;
    if (HG && !gwOk(HG)) HG = ''; var only = ['uae', 'ksa'].filter(gwOk); if (!HG && only.length === 1) HG = only[0];
    $('hm-gws').style.display = HG ? 'none' : ''; $('hm-uae').style.display = HG === 'uae' ? '' : 'none'; $('hm-ksa').style.display = HG === 'ksa' ? '' : 'none';
    document.querySelectorAll('.hm-bk button').forEach(function (b) { b.style.visibility = only.length > 1 ? '' : 'hidden'; });
    ['uae', 'ksa'].forEach(function (g) { var ok = gwOk(g); $('hg-' + g).style.opacity = ok ? '' : '.55'; $('hg-' + g).classList.toggle('ok', ok); $('hgs-' + g).textContent = ok ? '🔓 Click to open' : '⛔ No access for your user ID'; });
    Object.keys(SECS).forEach(function (s) { var ok = secOk(s); $('hc-' + s).classList.toggle('ok', ok); $('hc-' + s).style.opacity = ok ? '' : '.55';
      $('hs-' + s).textContent = ok ? '🔓 Click to open' : '⛔ No access for your user ID'; }); };
  $('hg-uae').onclick = function () { if (!gwOk('uae')) return pick('uae'); HG = 'uae'; $('hp').style.display = 'none'; homeRender(); };
  $('hg-ksa').onclick = function () { if (!gwOk('ksa')) return pick('ksa'); HG = 'ksa'; $('hp').style.display = 'none'; homeRender(); };
  document.querySelectorAll('.hm-bk button').forEach(function (b) { b.onclick = function () { HG = ''; $('hp').style.display = 'none'; homeRender(); }; });
  ['rr', 'rm'].forEach(function (s) { $('hc-' + s).onclick = function () { openSection(s); }; });
  window.pick = function (sec) { HSEL = sec; $('home').style.display = 'flex'; $('hp').style.display = 'block'; $('hp-t').textContent = { uae: 'UAE', ksa: 'KSA', rr: 'KSA · Riyadh Global import', rm: 'KSA · Makkah Global import', rx: 'UAE · BST Global Import Shipments' }[sec] || SECNAME[sec];
    document.querySelector('#hp .hm-row').style.display = 'none'; $('hp-m').textContent = 'Your user ID does not have access to this section. Ask your admin to give you the "view" right.'; };
  window.savePw = function (sec, pw) { PW[sec] = pw; };
  window.openSection = function (sec) { if (!secOk(sec)) { pick(sec); return; } HG = SECS[sec]; if (sec !== 'eg') setBranch(sec); enterSec(sec === 'eg' ? 'eg' : 'rx'); };
  // top tabs: the sections of the open gateway
  function tabs() { var cur = window.CURSEC === 'eg' ? 'eg' : window.GB || 'rx', g = SECS[cur], l = [cur];
    var NM = { eg: 'Egypt', rx: 'BST Global Import Shipments', rr: 'Riyadh · Global import', rm: 'Makkah · Global import' };
    var bar = document.querySelector('.tabs'); if (!bar) return;
    bar.innerHTML = '<button type="button" class="gwtag" title="Back to the sections">' + (g === 'ksa' ? 'KSA' : 'UAE') + ' ▾</button>' + l.map(function (s) { return '<button type="button" data-sec="' + s + '" id="t-' + s + '" class="' + (s === cur ? 'on' : '') + '">' + NM[s] + (s === 'eg' ? '<span class="n" id="n-eg"></span>' : s === cur ? '<span class="n" id="n-rx"></span>' : '') + '</button>'; }).join('');
    bar.querySelectorAll('[data-sec]').forEach(function (b) { b.onclick = function () { openSection(b.dataset.sec); }; });
    bar.querySelector('.gwtag').onclick = function () { HG = g; showHome(); }; }
  var _enter = window.enterSec;
  window.enterSec = function (sec) {
    if (sec === 'rx' && !B.canIn(window.GB || 'rx', 'View')) { pick(window.GB || 'rx'); return; }
    if (sec === 'eg' && !PW.eg) { pick('eg'); return; }
    window.CURSEC = sec; if (sec === 'eg') HG = 'uae'; var edit = B.can(sec === 'eg' ? 'egEdit' : 'gEdit') || (sec === 'eg' && B.can('mxEdit')) || B.can('inspEdit');
    ADMIN = !!edit; APW = edit ? 'session' : ''; document.body.classList.toggle('admin', ADMIN);
    document.body.classList.toggle('nodel', !B.can(sec === 'eg' ? 'egDel' : 'gDel'));
    document.body.classList.toggle('ksa', sec === 'rx' && window.GB !== 'rx');
    tabs(); _enter(sec); tabs(); label();
  };
  window.setAdmin = function () { label(); };
  window.adminOut = function () { label(); };
  function label() { var me = B.me(); $('adm').textContent = me ? '👤 ' + (me.name || me.userId) : '👤 Account'; $('adm').title = 'My account, users and settings'; }
  $('adm').onclick = openAccount;
  $('hm-lock').insertAdjacentHTML('beforebegin', '<div><button id="hm-acc" class="hm-lk" type="button" style="text-decoration:none;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.3);border-radius:20px;padding:6px 14px;color:#fff">👤 My account · users · settings</button></div>');
  $('hm-acc').onclick = openAccount;
  $('hm-lock').onclick = function () { if (!confirm('Sign out of the tracker on this device?')) return; signOut(); };
  function signOut() { B.signOut().then(function () { PW.eg = PW.rx = ''; HG = ''; window.GB = 'rx'; LOADED = { eg: false, rx: false }; E = null; D = { stages: [], sizes: [], units: [], payments: [], shipments: [], items: [], containers: [], today: '', months: [] }; ADMIN = false; document.body.classList.remove('admin'); showLogin('You are signed out.'); }); }

  // ---------------------------------------------------------------- my account
  function rightsChips(r) { r = r || {}; if (r.admin) return '<span class="rch a">Full admin</span>';
    var l = B.rights.filter(function (x) { return x[0] !== 'admin' && r[x[0]]; }); return l.length ? l.map(function (x) { return '<span class="rch">' + esc(x[1]) + '</span>'; }).join('') : '<span class="mu">No rights yet</span>'; }
  function openAccount() { var me = B.me(); if (!me) return;
    $('ac-n').innerHTML = esc(me.name || me.userId) + (B.mode === 'demo' ? '<span class="mbadge">Demo mode</span>' : '');
    $('ac-u').textContent = 'User ID: ' + me.userId; $('ac-r').innerHTML = rightsChips(me.rights);
    $('ac-b').innerHTML = '<button type="button" id="ac-cp">🔑 Change my password</button>' + (B.can('users') ? '<button type="button" id="ac-us">👥 Users &amp; rights</button><button type="button" id="ac-ac">🕘 Sign-ins &amp; activity</button>' : '') +
      (B.can('settings') ? '<button type="button" id="ac-st">⚙️ Settings, import &amp; backup</button>' : '') + '<button type="button" id="ac-home">⌂ Sections</button><button type="button" id="ac-out">Sign out</button>';
    $('ac-pw').style.display = 'none'; show('ovacc');
    $('ac-cp').onclick = function () { $('ac-pw').style.display = ''; $('pw-m').textContent = ''; $('pw-o').focus(); };
    if ($('ac-us')) $('ac-us').onclick = function () { hide('ovacc'); openUsers(); };
    if ($('ac-ac')) $('ac-ac').onclick = function () { hide('ovacc'); openActivity(); };
    if ($('ac-st')) $('ac-st').onclick = function () { hide('ovacc'); openSettings(); };
    $('ac-home').onclick = function () { hide('ovacc'); showHome(); };
    $('ac-out').onclick = function () { hide('ovacc'); signOut(); };
  }
  $('pw-go').onclick = function () { if ($('pw-n').value !== $('pw-n2').value) { $('pw-m').textContent = 'The new passwords are not the same.'; return; }
    $('pw-go').disabled = true; B.call('changeMyPassword', $('pw-o').value, $('pw-n').value).then(function () { $('pw-m').textContent = '✓ Password changed.'; $('pw-o').value = $('pw-n').value = $('pw-n2').value = ''; })
      .catch(function (e) { $('pw-m').textContent = e.message; }).then(function () { $('pw-go').disabled = false; }); };

  // ---------------------------------------------------------------- users & rights
  var USERS = [];
  var LASTIN = {};
  function openUsers() { show('ovusr'); $('us-f').style.display = 'none'; $('us-l').innerHTML = '<tr><td colspan="6" class="mu">Loading…</td></tr>';
    B.call('listUsers').then(function (l) { USERS = l; drawUsers();
      B.call('getActivity', { days: 365, max: 4000 }).then(function (a) { LASTIN = {}; a.forEach(function (x) { if (/^Signed in|^Opened app/.test(x.action) && !LASTIN[x.uid]) LASTIN[x.uid] = x; }); drawUsers(); }).catch(function () {}); })
      .catch(function (e) { $('us-l').innerHTML = '<tr><td colspan="6" class="late">' + esc(e.message) + '</td></tr>'; }); }
  function fmtAt(iso) { if (!iso) return ''; var d = new Date(iso); return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) + ' ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }
  function ago(iso) { var m = Math.round((Date.now() - new Date(iso)) / 6e4); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' days ago'; }
  function drawUsers() { $('us-l').innerHTML = USERS.map(function (u, i) { return '<tr class="' + (u.active ? '' : 'off') + '"><td><b>' + esc(u.name) + '</b></td><td>' + esc(u.userId) + '</td><td>' + rightsChips(u.rights) + '</td><td>' +
    (u.active ? '<span class="chip cg">Active</span>' : '<span class="chip cr">Switched off</span>') + '</td><td data-label="Last sign-in">' + (LASTIN[u.uid] ? esc(fmtAt(LASTIN[u.uid].at)) + '<div class="mu" style="font-size:11.5px">' + esc(ago(LASTIN[u.uid].at) + ' · ' + (LASTIN[u.uid].device || '')) + '</div>' : '<span class="mu">—</span>') + '</td><td><button type="button" class="sm" data-ued="' + i + '">Edit</button></td></tr>'; }).join('') || '<tr><td colspan="5" class="mu">No users.</td></tr>'; }
  function userForm(u) { var isNew = !u; u = u || { name: '', userId: '', rights: {}, active: true }; var me = B.me(), self = !isNew && me && u.uid === me.uid;
    $('us-f').style.display = ''; $('us-f').innerHTML = '<h3>' + (isNew ? 'Add a user' : 'Edit ' + esc(u.name)) + '</h3><div class="g" style="grid-template-columns:repeat(3,minmax(0,1fr))">' +
      '<label>Name<input id="uf-n" value="' + esc(u.name) + '" placeholder="e.g. Abdul Nasar"></label><label>User ID (for signing in)<input id="uf-u" value="' + esc(u.userId) + '"' + (isNew ? ' placeholder="e.g. nasar"' : '') + ' autocapitalize="none" autocomplete="off"></label>' +
      (isNew ? '<label>Password (at least 6)<input id="uf-p" type="text" autocomplete="off" placeholder="Give this to the person"></label>' : '<label>Status<select id="uf-a"><option value="1"' + (u.active ? ' selected' : '') + '>Active</option><option value="0"' + (u.active ? '' : ' selected') + '>Switched off (no access)</option></select></label>') +
      (isNew || self ? '' : '<label>New password<input id="uf-p" type="text" autocomplete="off" placeholder="Leave empty to keep the current one"></label>') +
      '</div><div style="margin-top:10px;font-weight:700;font-size:13px">Rights</div><div class="rg">' + B.rights.map(function (r) { var dis = r[0] === 'admin' && !(me.rights && me.rights.admin);
        return '<label><input type="checkbox" data-r="' + r[0] + '"' + (u.rights && u.rights[r[0]] ? ' checked' : '') + (dis ? ' disabled' : '') + '>' + esc(r[1]) + '</label>'; }).join('') + '</div>' +
      '<div class="mu" style="margin-top:6px">Tip: "add &amp; edit" works best together with "view" of the same section. A full admin has every right.</div>' +
      (isNew ? '' : self ? '<div class="mu" style="margin-top:6px">This is you. To change your own user ID or password use "Change my password" in My account.</div>'
        : '<div class="mu" style="margin-top:6px">Changing the user ID needs a new password too. After saving, give the person the new user ID and password: the old ones stop working. Rights and their entries stay the same.</div>') +
      '<div class="ab"><button class="p" id="uf-s" type="button">' + (isNew ? 'Create user' : 'Save changes') + '</button><button type="button" id="uf-c">Cancel</button>' + (isNew ? '' : '<button type="button" id="uf-h">🕘 Activity</button>') +
      (!isNew && !self && me.rights && me.rights.admin ? '<button type="button" id="uf-d" class="dg" style="margin-left:auto">🗑 Delete user…</button>' : '') +
      '<span class="mu" id="uf-m" style="align-self:center"></span></div><div id="uf-x"></div>';
    $('uf-c').onclick = function () { $('us-f').style.display = 'none'; };
    if ($('uf-h')) $('uf-h').onclick = function () { openActivity(u.uid); };
    $('uf-s').onclick = function () { var r = {}; document.querySelectorAll('#us-f [data-r]').forEach(function (c) { if (c.checked) r[c.dataset.r] = true; });
      $('uf-s').disabled = true; $('uf-m').textContent = 'Saving…';
      var nid = $('uf-u').value.trim().toLowerCase(), npw = $('uf-p') ? $('uf-p').value : '', login = !isNew && !self && (nid !== u.userId || npw !== '');
      if (login && nid !== u.userId && !npw) { $('uf-m').textContent = 'Type a new password to go with the new user ID.'; $('uf-s').disabled = false; $('uf-p').focus(); return; }
      if (login && !confirm('Change the login of ' + u.name + '?\n\nNew user ID: ' + nid + (npw ? '\nNew password: ' + npw : '') + '\n\nThe old ' + (nid !== u.userId ? 'user ID and ' : '') + 'password will stop working.')) { $('uf-m').textContent = ''; $('uf-s').disabled = false; return; }
      var p = isNew ? B.call('createUser', { name: $('uf-n').value.trim(), userId: nid, password: npw, rights: r })
        : B.call('updateUser', { uid: u.uid, name: $('uf-n').value.trim(), rights: r, active: $('uf-a').value === '1' })
          .then(function () { return login ? B.call('resetUserLogin', { uid: u.uid, userId: nid, password: npw }) : null; });
      p.then(function () { $('us-f').style.display = 'none';
        if (isNew) alert('User created.\n\nUser ID: ' + nid + '\nPassword: ' + npw + '\n\nGive these to the person. They can change the password after signing in.');
        else if (login) alert('Login changed for ' + u.name + '.\n\nUser ID: ' + nid + '\nPassword: ' + npw + '\n\nGive these to the person.');
        openUsers(); })
        .catch(function (e) { $('uf-m').textContent = e.message; $('uf-s').disabled = false; }); };
    if ($('uf-d')) $('uf-d').onclick = function () { var x = $('uf-x'); $('uf-d').disabled = true; x.innerHTML = '<div class="mu" style="margin-top:10px">Checking the entries made by ' + esc(u.userId) + '…</div>';
      B.call('userEntries', u.uid).then(function (r) { var c = r.counts, tot = c.eg + c.rx + c.insp + c.matex;
        x.innerHTML = '<div class="dz"><h3>Delete ' + esc(u.name) + ' (' + esc(u.userId) + ')?</h3>' +
          '<div>Entries added or last changed by this user: <b>' + tot + '</b> &nbsp; <span class="chip">Egypt ' + c.eg + '</span> <span class="chip">Global import ' + c.rx + '</span> <span class="chip">Inspections ' + c.insp + '</span> <span class="chip">Matex ' + c.matex + '</span></div>' +
          (tot ? '<div class="dzl">' + r.list.slice(0, 200).map(function (t) { return '<div>' + esc(t) + '</div>'; }).join('') + (r.list.length > 200 ? '<div class="mu">… and ' + (r.list.length - 200) + ' more</div>' : '') + '</div>' : '<div class="mu" style="margin:6px 0">No entries found for this user.</div>') +
          '<div class="mu">Deleting removes the user ID and its rights. The person can no longer sign in. Their entries above are <b>kept</b>. To block someone for a while instead, set Status to "Switched off".</div>' +
          '<label class="dzk"><input type="checkbox" id="uf-dk">I have checked the entries above and want to delete this user</label>' +
          '<div class="ab"><button type="button" class="dg" id="uf-dy" disabled>Delete user</button><button type="button" id="uf-dn">Keep user</button><span class="mu" id="uf-dm"></span></div></div>';
        $('uf-dk').onchange = function () { $('uf-dy').disabled = !this.checked; };
        $('uf-dn').onclick = function () { x.innerHTML = ''; $('uf-d').disabled = false; };
        $('uf-dy').onclick = function () { $('uf-dy').disabled = true; $('uf-dm').textContent = 'Deleting…';
          B.call('deleteUser', u.uid).then(function () { alert(u.name + ' (' + u.userId + ') was deleted.'); openUsers(); }).catch(function (e) { $('uf-dm').textContent = e.message; $('uf-dy').disabled = false; }); };
        x.scrollIntoView({ block: 'nearest' });
      }).catch(function (e) { x.innerHTML = '<div class="late" style="margin-top:8px">' + esc(e.message) + '</div>'; $('uf-d').disabled = false; }); };
    setTimeout(function () { (isNew ? $('uf-n') : $('uf-n')).focus(); }, 50); }
  // floating ✕ on phones for every window (forms still ask Save / Don't save)
  [].forEach.call(document.querySelectorAll('.ovl'), function (o) { if (!o.id || o.querySelector(':scope>.mx')) return; var b = document.createElement('button'); b.type = 'button'; b.className = 'mx'; b.setAttribute('data-x', o.id); b.setAttribute('aria-label', 'Close'); b.textContent = '✕'; o.insertBefore(b, o.firstChild); });
  $('us-add').onclick = function () { userForm(null); };
  $('us-act').onclick = function () { openActivity(); };
  // ---------------------------------------------------------------- sign-ins & activity history
  var ACT = [], ACTDAYS = 0;
  var isLogin = function (a) { return /^Signed (in|out)|^Opened app/.test(a); };
  var akCls = function (a) { return /^Signed in|^Opened/.test(a) ? 'li' : /^Signed out/.test(a) ? 'lo' : /^Deleted/.test(a) ? 'dl' : /user|password/i.test(a) ? 'uu' : /^Added|^Created|^Imported/.test(a) ? 'ad' : 'ed'; };
  function openActivity(uid) { show('ovact'); var sel = $('af-u'); sel.innerHTML = '<option value="">All users</option>' + USERS.map(function (u) { return '<option value="' + esc(u.uid) + '">' + esc(u.name + ' (' + u.userId + ')') + '</option>'; }).join('');
    if (uid) sel.value = uid; loadActivity(); }
  function loadActivity() { var d = +$('af-d').value; $('ac-l').innerHTML = '<tr><td colspan="7" class="mu">Loading…</td></tr>'; $('ac-sum').innerHTML = '';
    B.call('getActivity', { days: d, max: 5000 }).then(function (a) { ACT = a; ACTDAYS = d; drawActivity(); })
      .catch(function (e) { $('ac-l').innerHTML = '<tr><td colspan="7" class="late">' + esc(e.message) + (/permission|insufficient/i.test(e.message) ? ' — publish the latest database rules in Firebase (Firestore → Rules).' : '') + '</td></tr>'; }); }
  function actRows() { var u = $('af-u').value, t = $('af-t').value, q = $('af-q').value.trim().toLowerCase(), start = new Date(); start.setHours(0, 0, 0, 0);
    return ACT.filter(function (x) { if (ACTDAYS === 1 && new Date(x.at) < start) return false; if (u && x.uid !== u) return false; if (t === 'login' && !isLogin(x.action)) return false; if (t === 'chg' && isLogin(x.action)) return false;
      return !q || [x.name, x.userId, x.action, x.section, x.ref, x.detail, x.device].join(' ').toLowerCase().indexOf(q) >= 0; }); }
  function drawActivity() { var rows = actRows(), sum = {};
    rows.forEach(function (x) { var s = sum[x.uid] = sum[x.uid] || { name: x.name, userId: x.userId, uid: x.uid, ins: 0, chg: 0, lastIn: '', last: '', dev: '' };
      if (!s.last) { s.last = x.at; s.dev = x.device; } if (/^Signed in|^Opened/.test(x.action)) { s.ins++; if (!s.lastIn) s.lastIn = x.at; } else if (!isLogin(x.action)) s.chg++; });
    var sl = Object.keys(sum).map(function (k) { return sum[k]; }).sort(function (a, b) { return a.last < b.last ? 1 : -1; });
    $('ac-sum').innerHTML = sl.map(function (s) { return '<tr><td><b>' + esc(s.name) + '</b> <span class="mu">' + esc(s.userId) + '</span></td><td data-label="Last sign-in">' + (s.lastIn ? esc(fmtAt(s.lastIn)) + ' <span class="mu">(' + ago(s.lastIn) + ')</span>' : '<span class="mu">—</span>') +
      '</td><td data-label="Sign-ins">' + s.ins + '</td><td data-label="Changes">' + s.chg + '</td><td data-label="Last activity">' + esc(fmtAt(s.last)) + '</td><td data-label="Last device">' + esc(s.dev || '') + '</td></tr>'; }).join('') || '<tr><td colspan="6" class="mu">No activity in this period.</td></tr>';
    $('ac-cnt').textContent = '(' + rows.length + (rows.length >= 5000 ? '+, showing the latest 5000' : '') + ')';
    $('ac-l').innerHTML = rows.slice(0, 1500).map(function (x) { return '<tr><td style="white-space:nowrap">' + esc(fmtAt(x.at)) + '</td><td data-label="User"><b>' + esc(x.name) + '</b> <span class="mu">' + esc(x.userId) + '</span></td><td data-label="Action"><span class="ak ' + akCls(x.action) + '">' + esc(x.action) + '</span></td><td data-label="Section">' + esc(x.section) +
      '</td><td data-label="Record">' + esc(x.ref) + '</td><td data-label="Details">' + esc(x.detail) + '</td><td data-label="Device" class="mu" style="white-space:nowrap">' + esc(x.device) + '</td></tr>'; }).join('') + (rows.length > 1500 ? '<tr><td colspan="7" class="mu">Showing the latest 1500. Download the CSV for all of them.</td></tr>' : '') || '<tr><td colspan="7" class="mu">No activity for this filter.</td></tr>'; }
  $('af-d').onchange = loadActivity; $('af-u').onchange = drawActivity; $('af-t').onchange = drawActivity; $('af-q').oninput = drawActivity;
  $('ac-csv').onclick = function () { var q = function (v) { v = String(v == null ? '' : v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
    var csv = '﻿' + [['Date & time', 'Name', 'User ID', 'Action', 'Section', 'Record', 'Details', 'Device']].concat(actRows().map(function (x) { return [fmtAt(x.at), x.name, x.userId, x.action, x.section, x.ref, x.detail, x.device]; })).map(function (r) { return r.map(q).join(','); }).join('\r\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'BST activity ' + new Date().toISOString().slice(0, 10) + '.csv'; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  $('us-l').addEventListener('click', function (e) { var b = e.target.closest('[data-ued]'); if (b) userForm(USERS[+b.dataset.ued]); });

  // ---------------------------------------------------------------- settings, import, backup
  var EGL = [['po', 'Supplier PO status'], ['supPay', 'Supplier payment'], ['frPay', 'Freight payment'], ['loading', 'Loading & dispatch'], ['ksa', 'KSA border'], ['ghu', 'Ghuwaifat border'], ['wh', 'Warehouse delivery'], ['purchase', 'Purchase entry']];
  var RXL = [['stages', 'Stages (in order)'], ['sizes', 'Container sizes'], ['units', 'Units'], ['payments', 'Payment stages']];
  function openSettings() { show('ovset'); $('st-b').innerHTML = '<div class="mu">Loading…</div>';
    B.call('getSettings').then(function (s) { var lines = function (a) { return esc((a || []).join('\n')); };
      var mons = (s.egMonths || []).slice();
      $('st-b').innerHTML = '<div class="us"><h3>Egypt</h3><div class="g" style="grid-template-columns:1fr 2fr"><label>Transit days (Egypt dispatch → UAE arrival)<input id="st-td" type="number" min="0" max="90" value="' + esc(s.transitDays) + '"></label>' +
        '<div><div style="font-size:12.5px;font-weight:600">Month tabs</div><div id="st-mo" style="margin-top:6px">' + mons.map(function (m) { return '<span class="rch">' + esc(m) + '</span>'; }).join('') + '</div><button type="button" id="st-nm" style="margin-top:6px">+ Add next month</button></div></div>' +
        '<div style="font-size:12.5px;font-weight:600;margin-top:10px">Dropdown lists (one option per line)</div><div class="sg" style="margin-top:6px">' + EGL.map(function (l) { return '<label>' + l[1] + '<textarea data-egl="' + l[0] + '">' + lines(s.egLists[l[0]]) + '</textarea></label>'; }).join('') + '</div></div>' +
        '<div class="us"><h3>Global import</h3><div class="sg">' + RXL.map(function (l) { return '<label>' + l[1] + '<textarea data-rxl="' + l[0] + '">' + lines(s.rx[l[0]]) + '</textarea></label>'; }).join('') + '</div></div>' +
        '<div class="ab"><button class="p" id="st-sv" type="button">Save settings</button><span class="mu" id="st-m" style="align-self:center"></span></div>' +
        '<div class="us" id="mc-box"><h3>🔒 Month closing</h3><div class="mu">Close a month (or a whole year) when its work is finished. A closed month stays in every list and report. Its <b>delivered / finished</b> shipments become <b>view only</b>, and no new entries can be added to it. Shipments <b>not delivered yet</b> (carried over to the next month) can still be edited until they are delivered.</div>' +
        '<div class="ab"><label style="display:flex;align-items:center;gap:8px;font-size:13px">Section <select id="mc-sc" style="width:auto"><option value="eg">UAE · Egypt</option><option value="rx">UAE · Global import</option><option value="rr">KSA · Riyadh Global</option><option value="rm">KSA · Makkah Global</option></select></label><span class="mu" id="mc-m"></span></div><div id="mc-b"></div></div>' +
        '<div class="us"><h3>Import data</h3><div class="mu">Bring in the file made by <b>exportForNewApp</b> in the old Google Apps Script, or a backup file from this app.</div>' +
        '<div class="ab"><input type="file" id="im-f" accept=".json,application/json"><label style="display:flex;align-items:center;gap:6px;font-size:13px"><input type="checkbox" id="im-r" style="width:auto"> Replace all existing shipments, containers, inspections and payments</label></div>' +
        '<div class="ab"><button class="p" id="im-go" type="button">Import</button><span class="mu" id="im-m" style="align-self:center"></span></div></div>' +
        '<div class="us"><h3>Backup</h3><div class="mu">Download everything as one file. Keep it safe: it can be imported back here at any time.</div><div class="ab"><button type="button" id="bk-go">⬇ Download backup</button><span class="mu" id="bk-m" style="align-self:center"></span></div></div>' +
        (B.mode === 'demo' ? '<div class="lg-demo"><b>Demo mode.</b> Data is saved only on this device until Firebase is connected (js/config.js).</div>' : '');
      // month closing
      var CL = s.closed || {}, MNL = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      var tdk = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Dubai' }).format(new Date()).slice(0, 7), cy = +tdk.slice(0, 4);
      var drawMc = function () { var sc = $('mc-sc').value, l = CL[sc] || [], y0 = cy - 1;
        (s.egMonths || []).concat(l).forEach(function (m) { var y = +(String(m).match(/\d{4}/) || [0])[0]; if (y && y < y0) y0 = y; });
        var h = ''; for (var y = cy; y >= y0; y--) { var ks = [], nC = 0; for (var i = 1; i <= 12; i++) { var k = y + '-' + ('0' + i).slice(-2); if (k <= tdk) { ks.push(k); if (l.indexOf(k) >= 0) nC++; } }
          h += '<div class="mcy"><div class="mcy-h"><b>' + y + '</b><span class="mu">' + (nC ? nC + ' of ' + ks.length + ' closed' : 'all open') + '</span>' +
            (nC < ks.length ? '<button type="button" class="sm" data-mcy="' + y + '" data-c="1">🔒 Close whole year</button>' : '') + (nC ? '<button type="button" class="sm" data-mcy="' + y + '" data-c="0">🔓 Reopen year</button>' : '') + '</div><div class="mcm">' +
            MNL.map(function (n, i) { var k = y + '-' + ('0' + (i + 1)).slice(-2), c = l.indexOf(k) >= 0, fut = k > tdk; return '<button type="button" class="mcb' + (c ? ' c' : '') + '"' + (fut ? ' disabled' : '') + ' data-mck="' + k + '" title="' + (fut ? 'Not started yet' : c ? 'Closed: click to reopen' : 'Open: click to close') + '">' + (c ? '🔒 ' : '') + n + '</button>'; }).join('') + '</div></div>'; }
        $('mc-b').innerHTML = h; };
      var setMc = function (keys, close, what) { var sc = $('mc-sc').value, nm = $('mc-sc').selectedOptions[0].textContent;
        if (!confirm((close ? 'Close ' : 'Reopen ') + what + ' in ' + nm + '?\n\n' + (close ? 'Its delivered shipments become view only for everyone until it is reopened. Shipments not delivered yet stay editable.' : 'Its entries can be edited again.'))) return;
        $('mc-m').textContent = 'Saving…'; B.call('setMonthClosed', sc, keys, close).then(function (c) { CL = c; $('mc-m').textContent = '✓ Saved'; drawMc(); }, function (e) { $('mc-m').textContent = e.message; }); };
      $('mc-sc').onchange = drawMc; drawMc();
      $('mc-b').onclick = function (e) { var b = e.target.closest('[data-mck],[data-mcy]'); if (!b || b.disabled) return; var sc = $('mc-sc').value, l = CL[sc] || [];
        if (b.dataset.mck) { var k = b.dataset.mck; return setMc([k], l.indexOf(k) < 0, MNL[+k.slice(5) - 1] + ' ' + k.slice(0, 4)); }
        var y = b.dataset.mcy, ks = []; for (var i = 1; i <= 12; i++) { var k2 = y + '-' + ('0' + i).slice(-2); if (k2 <= tdk) ks.push(k2); } setMc(ks, b.dataset.c === '1', 'the whole year ' + y); };
      $('st-nm').onclick = function () { var M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'], last = mons[mons.length - 1] || (M[new Date().getMonth()] + ' ' + new Date().getFullYear()), p = last.split(' '),
        mi = M.indexOf(p[0]) + 1, y = Number(p[1]); if (!mons.length) mi--; if (mi > 11) { mi = 0; y++; } var n = M[mi] + ' ' + y; if (mons.indexOf(n) < 0) mons.push(n);
        $('st-mo').innerHTML = mons.map(function (m) { return '<span class="rch">' + esc(m) + '</span>'; }).join(''); $('st-m').textContent = 'Added ' + n + '. Click Save settings.'; };
      $('st-sv').onclick = function () { var x = { transitDays: $('st-td').value, egMonths: mons, egLists: {}, rx: {} }, split = function (t) { return t.value.split('\n').map(function (v) { return v.trim(); }).filter(Boolean); };
        document.querySelectorAll('[data-egl]').forEach(function (t) { x.egLists[t.dataset.egl] = split(t); }); document.querySelectorAll('[data-rxl]').forEach(function (t) { x.rx[t.dataset.rxl] = split(t); });
        if (!x.rx.stages.length) { $('st-m').textContent = 'The stage list cannot be empty.'; return; }
        $('st-sv').disabled = true; B.call('saveSettings', x).then(function () { $('st-m').textContent = '✓ Saved.'; reloadData(); }).catch(function (e) { $('st-m').textContent = e.message; }).then(function () { $('st-sv').disabled = false; }); };
      $('im-go').onclick = function () { var f = $('im-f').files[0]; if (!f) { $('im-m').textContent = 'Choose the file first.'; return; } var rep = $('im-r').checked;
        if (rep && !confirm('Replace ALL existing data with the data in this file?')) return; var rd = new FileReader();
        rd.onload = function () { var j; try { j = JSON.parse(rd.result); } catch (e) { $('im-m').textContent = 'This file is not valid JSON.'; return; }
          $('im-go').disabled = true; $('im-m').textContent = 'Importing…';
          B.call('importData', j, rep).then(function (r) { $('im-m').textContent = '✓ Imported ' + r.eg + ' Egypt containers, ' + r.rx + ' shipments, ' + r.insp + ' inspections, ' + r.matex + ' payments' + (r.removed ? ' (' + r.removed + ' old records replaced)' : '') + '.'; reloadData(); })
            .catch(function (e) { $('im-m').textContent = e.message; }).then(function () { $('im-go').disabled = false; }); };
        rd.readAsText(f); };
      $('bk-go').onclick = function () { $('bk-m').textContent = 'Preparing…'; B.call('exportBackup').then(function (j) { var a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(j, null, 1)], { type: 'application/json' })); a.download = 'bst-tracker-backup-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove(); $('bk-m').textContent = '✓ Downloaded.'; }).catch(function (e) { $('bk-m').textContent = e.message; }); };
    }).catch(function (e) { $('st-b').innerHTML = '<div class="late">' + esc(e.message) + '</div>'; }); }
  function reloadData() { if (LOADED.eg) loadEg(); if (LOADED.rx) loadRx(); }

  // ---------------------------------------------------------------- start
  window.BSTUI = { showLogin: showLogin, account: openAccount, users: openUsers, settings: openSettings };
  try { $('lg-u').value = localStorage.getItem('bst_last_user') || ''; } catch (e) {}
  B.start().then(function (me) { if (me) afterLogin(); else showLogin(); }).catch(function (e) { showLogin(e.message); });
})();
