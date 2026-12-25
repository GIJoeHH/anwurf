// Managerkarriere 3.0 – Oberfläche (gemeinsam für ANPFIFF und ANWURF)
// Gesprächsfenster mit Bildzuständen und sichtbaren Reaktionen, Abstellungs-/Rückkehrberichte mit Entscheidungen,
// Menüs „Nationalspieler“, „Kabine“, „Umfeld“ (Fans/Medien/Vorstand/Sponsoren/Stab/Berater), „Vereinsgedächtnis“, „Privatleben“.
(function (R) {
  'use strict';
  var U = R.ui, MX = R.mx, MN = R.mnt, S = R.season, W = R.world, D = R.data, NT = R.nt;
  if (!U || !MX) return;
  var esc = R.esc, money = R.fmtMoney, HB = MX.HB, TM = MX.TERM;
  function on(st) { return MX.on(st); }
  function tick(st) { return st.tick || 0; }
  function bar(v, col) { return U.bar(v, 100, col || (v < 30 ? 'var(--red)' : v > 70 ? 'var(--green)' : '')); }
  function row(l, v, extra, inv) { return '<tr><td>' + esc(l) + '</td><td style="width:46%">' + (inv ? bar(v, v > 60 ? 'var(--red)' : v < 30 ? 'var(--green)' : 'var(--amber)') : bar(v)) + '</td><td class="num">' + Math.round(v) + '</td>' + (extra != null ? '<td class="muted small">' + esc(extra) + '</td>' : '') + '</tr>'; }
  function lc(n, s) { return U.lc ? U.lc(n, s || 16) : ''; }
  function flagName(code) { return MN ? MN.natName(code) : code; }
  function flagHtml(code) { var sv = NT && NT.flagSvg ? NT.flagSvg(code) : ''; return (sv ? '<span style="display:inline-block;width:18px;height:12px;vertical-align:-1px;margin-right:5px;border-radius:2px;overflow:hidden;box-shadow:0 0 0 1px rgba(0,0,0,.15)">' + sv.replace('<svg ', '<svg style="width:100%;height:100%;display:block" ') + '</span>' : '') + esc(flagName(code)); }

  if (typeof document !== 'undefined' && !document.getElementById('mx-style')) {
    var css = document.createElement('style'); css.id = 'mx-style';
    css.textContent = [
      '.mx-badge{display:inline-block;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:99px;border:1px solid var(--line);background:var(--bg2);margin-left:6px;vertical-align:middle}',
      '.mx-badge.krise{border-color:var(--red);color:var(--red)}.mx-badge.wichtig{border-color:var(--amber);color:var(--amber)}.mx-badge.highlight{border-color:var(--green);color:var(--green)}',
      '.mx-state{position:absolute;top:8px;left:8px;background:rgba(0,0,0,.55);color:#fff;font-size:11px;font-weight:700;padding:3px 8px;border-radius:99px}',
      '.mx-feed li{display:flex;gap:8px;padding:6px 0;border-bottom:1px solid var(--line);font-size:13px}.mx-feed li b{white-space:nowrap}',
      '.mx-chron li{display:flex;gap:10px;padding:8px 0;border-bottom:1px solid var(--line)}.mx-chron .ic{font-size:20px;flex:0 0 28px;text-align:center}',
      '.mx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:10px}',
      '.mx-it{border:1px solid var(--line);border-radius:10px;padding:10px;background:var(--panel2);margin-bottom:8px}.mx-it .acts{display:flex;flex-wrap:wrap;gap:5px;margin-top:8px}',
      '.mx-st{font-size:11px;padding:1px 7px;border-radius:99px;margin-right:4px;border:1px solid var(--line)}.mx-st.gefeiert{color:var(--green);border-color:var(--green)}.mx-st.verletzt,.mx-st.erschöpft{color:var(--red);border-color:var(--red)}.mx-st.frustriert,.mx-st.enttäuscht{color:var(--amber);border-color:var(--amber)}',
      '.mx-pl{cursor:pointer;color:var(--text)}.mx-pl:hover{text-decoration:underline}.mx-tbl td,.mx-tbl th{padding:5px 6px}.mx-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}',
      '@media (max-width:640px){.mx-grid{grid-template-columns:1fr}.mx-hide-s{display:none}}'
    ].join('\n');
    document.head.appendChild(css);
  }

  // ---------- Szenenbilder mit Zuständen (a Beginn · b Angebot/Entwicklung · c Gegenangebot/Kampf · d Konflikt · e Einigung/Erfolg · f Abbruch) ----------
  var SCN = { presse: ['#831843', '#ec4899', '🎙️'], vertrag: ['#334155', '#64748b', '✍️'], kabine: ['#1f2937', '#475569', '🧥'], talent: ['#065f46', '#10b981', '🌱'], staff: ['#1e3a8a', '#3b82f6', '📋'], medizin: ['#7f1d1d', '#ef4444', '🩺'],
    fans: ['#7c2d12', '#f97316', '📣'], ultras: ['#450a0a', '#dc2626', '🔥'], fanprotest: ['#3f3f46', '#ef4444', '🪧'], social: ['#312e81', '#6366f1', '📱'], vorstand: ['#1e293b', '#0ea5e9', '🏛️'], sponsor: ['#713f12', '#eab308', '💼'],
    stadionbau: ['#44403c', '#f59e0b', '🏗️'], trainerkrise: ['#18181b', '#71717a', '🌩️'], entlassung: ['#0f172a', '#334155', '📦'], meister: ['#78350f', '#facc15', '🏆'], abstieg: ['#1c1917', '#57534e', '⬇️'],
    nominierung: ['#14532d', '#22c55e', '📨'], ntjubel: ['#14532d', '#facc15', '🌟'], ntverletzt: ['#7f1d1d', '#f97316', '🩹'], rueckkehr: ['#1e3a8a', '#14b8a6', '🧳'], date: ['#881337', '#f43f5e', '🌹'], familie: ['#134e4a', '#14b8a6', '🏡'], buero: ['#1e293b', '#0ea5e9', '🏛️'] };
  var STN = { a: 'Beginn', b: 'Entwicklung', c: 'Verhandlung', d: 'Konflikt', e: 'Einigung', f: 'Abbruch' };
  var STX = { a: '', b: '💬', c: '⚖️', d: '⚡', e: '🤝', f: '🚪' };
  // eigene Ereignisfotos (ohne echte Wappen/Marken/Personen) – je Szene, Zustand als Einblendung
  var PHOTO = { presse: ['img/events/ev_press_conference_01', ['webp', 'jpg']], vertrag: ['img/events/ev_contract_signing_01', ['avif', 'jpg']], fans: ['img/events/ev_fanclub_meeting_01', ['webp', 'jpg']],
    kabine: ['img/events/ev_locker_down_01', ['avif', 'jpg']], trainerkrise: ['img/events/ev_locker_down_01', ['avif', 'jpg']], talent: ['img/events/ev_academy_training_01', ['avif', 'jpg']], ntjubel: ['img/events/ev_stadium_night_01', ['avif', 'jpg']], meister: ['img/events/ev_stadium_night_01', ['avif', 'jpg']] };
  if (HB) { // Handball-Motive statt Fußballbildern
    var hbJ = function (n) { return ['img/events/' + n, ['jpg']]; };
    PHOTO.meister = hbJ('ev_hb_title_01'); PHOTO.ntjubel = hbJ('ev_hb_winner_01'); PHOTO.abstieg = hbJ('ev_hb_bench_01'); PHOTO.trainerkrise = hbJ('ev_hb_bench_01');
    PHOTO.medizin = hbJ('ev_hb_injury_01'); PHOTO.ntverletzt = hbJ('ev_hb_injury_01'); delete PHOTO.talent;
  }
  MX.SCENES = SCN;
  U.mxSvg = function (scene, state) {
    var s = SCN[scene] || SCN.buero, id = 'mx' + Math.floor(Math.random() * 1e6), dark = state === 'd' || state === 'f', ok = state === 'e';
    var emo = s[2]; if (scene === 'talent' && HB) emo = '🤾';
    return '<svg viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + s[0] + '"/><stop offset="1" stop-color="' + (dark ? '#111827' : ok ? '#16a34a' : s[1]) + '"/></linearGradient></defs>' +
      '<rect width="320" height="140" fill="url(#' + id + ')"/><circle cx="260" cy="20" r="70" fill="#fff" opacity="' + (ok ? '.14' : '.07') + '"/><circle cx="40" cy="140" r="60" fill="#000" opacity=".12"/><rect x="0" y="104" width="320" height="36" fill="#000" opacity=".15"/>' +
      '<text x="' + (STX[state] ? 140 : 160) + '" y="86" text-anchor="middle" font-size="58">' + emo + '</text>' + (STX[state] ? '<text x="218" y="70" text-anchor="middle" font-size="36">' + STX[state] + '</text>' : '') + '</svg>';
  };
  U.mxImg = function (img, cls, cap) {
    img = img || {}; var ph = PHOTO[img.scene], src = img.src ? [img.src, ['webp', 'jpg']] : ph, pic = '';
    if (src) { var fm = src[1], last = fm[fm.length - 1]; pic = '<picture>' + fm.slice(0, -1).map(function (f) { return '<source type="image/' + f + '" srcset="' + esc(src[0] + '.' + f) + '">'; }).join('') + '<img src="' + esc(src[0] + '.' + last) + '" alt="' + esc(img.alt || '') + '" loading="lazy" decoding="async" onerror="this.parentNode.style.display=\'none\'"' + (img.state === 'd' || img.state === 'f' ? ' style="filter:grayscale(.6) brightness(.8)"' : '') + '></picture>'; }
    var stl = img.state && img.state !== 'a' ? '<span class="mx-state">' + (STX[img.state] || '') + ' ' + esc(STN[img.state] || '') + '</span>' : '';
    return '<div class="' + (cls || 'lf-img') + '" role="img" aria-label="' + esc(img.alt || '') + '">' + U.mxSvg(img.scene, img.state) + pic + stl + (cap || '') + '</div>';
  };

  // ---------- Gesprächsfenster ----------
  function chips(list) { return list && list.length ? '<div class="lf-chips">' + list.map(function (c) { return '<span class="lf-chip ' + (c.pos ? 'pos' : c.neg ? 'neg' : '') + '">' + esc(c.t) + '</span>'; }).join('') + '</div>' : ''; }
  var IMPN = { normal: '', wichtig: 'Wichtig', krise: 'Krise', highlight: 'Höhepunkt' };
  function key(st) { var d = MX.active(st); return d ? d.id + ':' + d.t0 : ''; }
  U.mxPending = function (st) { return on(st) && MX.pending(st); };
  U.mxShow = function () {
    var st = U.st, v = MX.view(st); if (!v) return;
    U._mxSeen = key(st);
    var steps = ''; for (var i = 1; i <= v.max; i++) steps += '<i class="' + (i <= v.step ? 'on' : '') + '"></i>';
    var h = U.mxImg(v.img, 'lf-img', '<div class="cap"><div>' + esc(v.title || 'Gespräch') + (IMPN[v.imp] ? '<span class="mx-badge ' + v.imp + '">' + IMPN[v.imp] + '</span>' : '') + '</div><span>' + (v.done ? 'Abgeschlossen' : 'Runde ' + v.step + ' von ' + v.max) + '</span></div>');
    var hp = U.whoPair && U.whoPair(v.who, '<div class="cap"><div>' + esc(v.title || 'Gespräch') + '</div><span>' + (v.done ? 'Abgeschlossen' : 'Runde ' + v.step + ' von ' + v.max) + '</span></div>', v.step);
    var dp = !hp && v.who && v.who.pt && v.img && v.img.scene === 'date' && !v.img.src && U.datePairHtml && U.datePairHtml(v.who && v.who.n, '<div class="cap"><div>' + esc(v.title || 'Gespräch') + '</div><span>' + (v.done ? 'Abgeschlossen' : 'Runde ' + v.step + ' von ' + v.max) + '</span></div>', v.title || '');
    if (hp) h = hp; else if (dp) h = dp; else if (U.whoInset) h = U.whoInset(h, v.who);
    h += '<div class="lf-steps">' + steps + '</div>';
    h += '<div class="lf-who">' + ((U.whoAv && U.whoAv(v.who, 44)) || '<div class="av">' + esc(v.who.ic || '👤') + '</div>') + '<div><b>' + esc(v.who.n || '') + '</b><div class="muted small">' + esc(v.who.role || '') + '</div></div></div>';
    h += U.mxPlayerBox(st);
    if (v.react && (v.react.txt || v.react.eff.length)) h += '<div class="lf-react">' + (v.react.txt ? esc(v.react.txt) : '<span class="muted">Reaktion</span>') + chips(v.react.eff) + '</div>';
    if (!v.done) {
      h += '<div class="lf-say">' + esc(v.say || '') + '</div><div class="lf-opts">' + v.opts.map(function (o) { return '<button data-act="mxPick" data-i="' + o.i + '">' + esc(o.l) + (o.hint ? '<span class="hint">' + esc(o.hint) + '</span>' : '') + '</button>'; }).join('') + '</div>';
    } else {
      h += '<div class="panel" style="margin-top:10px"><b>Ergebnis</b><p class="small">' + esc(v.sum || 'Das Gespräch ist beendet.') + '</p><ol class="lf-log">' + v.log.map(function (x) { return '<li><b>' + esc(x.a) + '</b>' + (x.r ? ' – ' + esc(x.r) : '') + (x.eff ? ' <span class="muted">(' + esc(x.eff) + ')</span>' : '') + '</li>'; }).join('') + '</ol><p class="muted small">Die Beteiligten merken sich deine Aussagen und Zusagen.</p></div>';
    }
    var more = MX.ensure(st).dq.length;
    var foot = v.done ? '<button class="primary" data-act="mxClose">' + (more ? 'Weiter (' + more + ' weitere)' : 'Schließen') + '</button>' : (v.imp === 'normal' ? '<button class="ghost" data-act="mxAuto" title="Der Assistent antwortet mit der zurückhaltenden Standardoption">Assistent entscheidet</button>' : '') + '<button class="ghost" data-act="closeModal" title="Das Gespräch bleibt offen">Später</button>';
    U.modal(esc({ medien: 'Medien', vertrag: 'Verhandlung', vorstand: 'Vereinsführung', fans: 'Fans', nati: 'Nationalmannschaft', privat: 'Privatleben', stab: 'Trainerstab', sponsoren: 'Sponsoren', infrastruktur: 'Infrastruktur', nachwuchs: 'Nachwuchs', transfer: 'Transfers', kabine: 'Kabine', karriere: 'Karriere' }[v.cat] || 'Gespräch'), h, foot, true);
  };
  // Spielerwerte direkt im Gespräch: Stärke, Vertrag, Konkurrenz auf der Position, Einsätze, Tore, Form …
  U.mxPlayerBox = function (st) {
    var d = MX.active(st), p = d && d.ctx && d.ctx.pid && st.players[d.ctx.pid], c = S.userClub(st); if (!p || !c || p.clubId !== c.id) return '';
    var s = p.stats || {}, apps = s.apps || 0, avg = apps && s.rsum ? (s.rsum / apps).toFixed(1).replace('.', ',') : '–', open = d.id === 'contract_talk' || d.id === 'agent_offer' || /vertrag|transfer/.test((MX.def(st) || {}).cat || '');
    var mates = W.squad(st, c.id).filter(function (q) { return q.id !== p.id && !q.youth && (q.pos === p.pos); }).sort(function (a, b) { return b.ovr - a.ovr; });
    var rk = 1 + mates.filter(function (q) { return q.ovr > p.ovr; }).length;
    var td = function (l, v) { return '<tr><td>' + esc(l) + '</td><td class="num"><b>' + v + '</b></td></tr>'; };
    return '<details class="panel mx-pbox" style="margin:8px 0"' + (open ? ' open' : '') + '><summary style="cursor:pointer"><b>' + lc('user-round', 15) + ' ' + esc(p.first + ' ' + p.last) + '</b> <span class="muted small">' + esc(p.pos) + ' · ' + p.age + ' J. · Stärke ' + p.ovr + '</span></summary>' +
      '<div class="grid g2" style="margin-top:6px"><table class="t small">' + td('Stärke / Potenzial', p.ovr + ' / ' + (p.pot || '–')) + td('Form', (p.form || 6).toFixed(1).replace('.', ',')) + td('Moral', Math.round(p.morale || 0)) + td('Vertrag bis', st.season + (p.contract || 0)) + td('Gehalt', money(p.wage || 0)) + td('Marktwert', money(p.value || 0)) + '</table>' +
      '<table class="t small">' + td('Einsätze (Saison)', apps) + td(HB ? 'Tore' : 'Tore', s.goals || 0) + (HB ? '' : td('Vorlagen', s.assists || 0)) + td('Ø-Note', avg) + td('Rang auf ' + esc(p.pos), rk + '. von ' + (mates.length + 1)) + '</table></div>' +
      (mates.length ? '<p class="small" style="margin:6px 0 0"><b>Weitere Spieler auf ' + esc(p.pos) + ':</b> ' + mates.slice(0, 5).map(function (q) { return esc(q.last) + ' (' + q.ovr + ', ' + q.age + ' J., bis ' + (st.season + (q.contract || 0)) + ')'; }).join(' · ') + '</p>' : '<p class="small muted" style="margin:6px 0 0">Kein weiterer Spieler auf dieser Position.</p>') + '</details>';
  };
  U.acts.mxPick = function (d) { MX.pick(U.st, +d.i); U.autosave(); U.mxShow(); };
  U.acts.mxAuto = function () { MX.autoRun(U.st); U.autosave(); U.mxShow(); };
  U.acts.mxClose = function () { var st = U.st; MX.close(st); U.closeModal(); U.autosave(); U.render(); if (st.manager && st.manager.unemployed) { U.go('karriere'); return; } if (U.mxPending(st)) setTimeout(U.mxShow, 250); else setTimeout(function () { if (U.afterWeekPopups) U.afterWeekPopups(); }, 250); };
  U.acts.mxResume = function () { U.mxShow(); };

  // ---------- Länderspielberichte ----------
  var STATEN = { gefeiert: 'gefeiert', enttäuscht: 'enttäuscht', erschöpft: 'erschöpft', verletzt: 'verletzt', frustriert: 'frustrierter Reservespieler', normal: 'ohne Auffälligkeiten' };
  function repHtml(st, rep, inline) {
    var h = '';
    if (rep.k === 'preview') {
      h += '<p class="small">' + esc(rep.label || 'Länderspielpause') + ': ' + rep.items.length + ' Spieler deines Kaders sind abgestellt.</p>';
      h += '<div class="mx-scroll"><table class="t small mx-tbl"><tr><th>Spieler</th><th>Team</th><th class="num">Fitness</th><th class="num mx-hide-s">Form</th><th class="num mx-hide-s">Einsätze</th><th class="mx-hide-s">Nationaltrainer</th></tr>' + rep.items.map(function (it) { return '<tr><td><b>' + esc(it.name) + '</b>' + (it.first ? ' <span class="mx-badge highlight">erstmals</span>' : '') + '</td><td>' + esc(flagName(it.code)) + (it.lvl !== 'A' ? ' ' + it.lvl : '') + '</td><td class="num">' + it.fit + '</td><td class="num mx-hide-s">' + (+it.form).toFixed(1) + '</td><td class="num mx-hide-s">' + it.caps + '</td><td class="mx-hide-s">' + esc(it.coach) + (it.style ? ' <span class="muted">(' + esc(it.style.n || '') + ')</span>' : '') + '</td></tr>'; }).join('') + '</table></div>';
      h += '<p class="muted small">Abgestellte Spieler fehlen im Vereinstraining und, wenn sich die Termine überschneiden, auch in Pflichtspielen. Nach der Rückkehr kannst du über Belastung und Einsatz entscheiden.</p>';
      return h;
    }
    if (rep.games.length) h += '<p class="small"><b>Spiele:</b> ' + rep.games.map(function (g) { return esc(flagName(g.code)) + ' ' + esc(g.label || '') + ' ' + esc(g.res || ''); }).join(' · ') + '</p>';
    rep.items.forEach(function (it) {
      var p = st.players[it.pid], done = rep.done[it.pid];
      h += '<div class="mx-it"><div class="row between"><b>' + esc(it.name) + '</b><span class="muted small">' + esc(flagName(it.code)) + (it.lvl !== 'A' ? ' ' + it.lvl : '') + '</span></div>' +
        '<div class="small" style="margin:4px 0">' + it.states.map(function (s) { return '<span class="mx-st ' + s + '">' + esc(STATEN[s] || s) + '</span>'; }).join('') + '</div>' +
        '<div class="small muted">' + it.apps + ' Einsätze (' + it.starts + ' von Beginn), ' + it.mins + ' Min., ' + it.goals + (HB ? ' Tore' : ' Tore') + ', ' + it.assists + ' Vorlagen' + (it.rts.length ? ', Ø-Note ' + (it.rts.reduce(function (a, b) { return a + b; }, 0) / it.rts.length).toFixed(1) : '') +
        ' · Fitness ' + it.fit0 + ' → ' + (p ? Math.round(p.fitness) : '–') + (it.inj ? ' · <span class="neg">' + esc(it.inj.type) + ' (' + it.inj.weeks + ' Wo.)</span>' : '') + (it.best ? ' · Turnier: ' + esc(it.best) : '') + '</div>';
      if (done) h += '<div class="small" style="margin-top:6px">✔ Entschieden: ' + esc((MN.ACTIONS[done] || {}).l || done) + '</div>';
      else if (p && p.clubId === (S.userClub(st) || {}).id) h += '<div class="acts">' + Object.keys(MN.ACTIONS).filter(function (k) { return !(k === 'youth' && p.age <= 21); }).map(function (k) { return '<button class="sm" data-act="mxRepAct" data-r="' + rep.id + '" data-p="' + it.pid + '" data-k="' + k + '" title="' + esc(MN.ACTIONS[k].d) + '">' + esc(MN.ACTIONS[k].l) + '</button>'; }).join('') + '</div>';
      h += '</div>';
    });
    if (!rep.items.length) h += '<p class="muted small">Keine Spieler deines Kaders waren im Einsatz.</p>';
    return h;
  }
  U.mxReport = function (rep) {
    var st = U.st; rep = rep || MN.unseen(st); if (!rep) return; rep.seen = true;
    var ttl = rep.k === 'preview' ? 'Abstellungsbericht' : rep.k === 'tour' ? 'Turnierbericht' : 'Rückkehrbericht';
    var img = rep.k === 'preview' ? 'nominierung' : rep.items.some(function (i) { return i.states.indexOf('verletzt') >= 0; }) ? 'ntverletzt' : rep.items.some(function (i) { return i.states.indexOf('gefeiert') >= 0; }) ? 'ntjubel' : 'rueckkehr';
    U._mxRep = rep.id;
    U.modal(lc('flag') + ' ' + ttl, U.mxImg(MX.img(img, rep.k === 'preview' ? 'a' : 'b'), 'lf-img', '<div class="cap"><div>' + esc(rep.label || ttl) + '</div><span>Saison ' + rep.s + ', Woche ' + rep.w + '</span></div>') + '<div style="margin-top:10px">' + repHtml(st, rep) + '</div>', '<button class="ghost" data-act="mxGoNati">Zur Übersicht</button><button class="primary" data-act="mxRepClose">Weiter</button>', true);
  };
  U.acts.mxRepAct = function (d) {
    var st = U.st, r = MN.act(st, d.r, d.p, d.k); U.autosave();
    var rep = st.mnt.reports.filter(function (x) { return x.id === d.r; })[0];
    if (d.k === 'talk' && U.mxPending(st)) { U.closeModal(); U.mxShow(); return; }
    if (U.screen === 'mxnati' && U._mxRep !== d.r) { U.render(); if (r && r.msg) U.toast(r.msg, 3500); return; }
    U.mxReport(rep); if (r && r.msg) { var b = document.querySelector('#modal .mx-it'); var n = document.createElement('div'); n.className = 'lf-react'; n.innerHTML = esc(r.msg) + chips(r.fx); var box = document.querySelector('#modal .dlg-b') || (b && b.parentNode); if (box) box.insertBefore(n, box.firstChild.nextSibling); }
  };
  U.acts.mxRepClose = function () { U.closeModal(); U._mxRep = null; U.render(); setTimeout(function () { if (U.afterWeekPopups) U.afterWeekPopups(); }, 200); };
  // Abstellungs-/Rückkehrberichte kein eigenes Fenster mehr: Entscheidungen im unteren Bereich des Menüs „Nationalspieler“
  U.mxNatiNotice = function (st) {
    var r, open = false, lbl = ''; while ((r = MN.unseen(st))) { r.seen = true; if (r.k !== 'preview' && r.items.some(function (it) { return !r.done[it.pid]; })) { open = true; lbl = r.label || ''; } }
    if (!open) return false;
    U.go('mxnati'); U.toast('Nationalspieler zurück' + (lbl ? ' (' + lbl + ')' : '') + ' – bitte unten unter „Berichte“ entscheiden.', 4000); return true;
  };
  U.acts.mxGoNati = function () { U.closeModal(); U.go('mxnati'); };

  // ---------- Ablauf: nach der Woche, Autoweiter, Nächster Spieltag ----------
  var baseAfter = U.afterWeekPopups;
  U.afterWeekPopups = function () {
    var st = U.st;
    if (on(st)) {
      if (U.showCelebration && st.celebrations && st.celebrations.length) return baseAfter && baseAfter.apply(this, arguments);
      if (st.pendingEvent || (S.planEventOpen && S.planEventOpen(st))) return baseAfter && baseAfter.apply(this, arguments);
      if (MN && MN.unseen(st) && U.mxNatiNotice(st)) return;
      if (U.mxPending(st)) { U.mxShow(); return; }
    }
    if (baseAfter) return baseAfter.apply(this, arguments);
  };
  function stopWorthy(st) { // Autoweiter: Normale Gespräche erledigt der Assistent, Wichtiges stoppt
    if (!on(st)) return false;
    var g = 0; while (MX.pending(st) && g++ < 10) { var d = MX.active(st); if (d.imp !== 'normal') return true; MX.autoRun(st); MX.close(st); }
    if (MN && st.mnt) { var r = MN.unseen(st); while (r) { var imp = r.k !== 'preview' && r.items.some(function (i) { return i.states.indexOf('verletzt') >= 0 || i.states.indexOf('gefeiert') >= 0; }); if (imp) return true; r.seen = true; r = MN.unseen(st); } }
    return false;
  }
  var baseFinish = U.finishWeek;
  U.finishWeek = function () {
    var r = baseFinish.apply(this, arguments), st = U.st;
    if (U.autoRun && st && stopWorthy(st)) { U.autoRun = false; setTimeout(function () { U.render(); if (U.afterWeekPopups) U.afterWeekPopups(); }, 50); }
    return r;
  };
  var baseNext = U.acts.next;
  U.acts.next = function () {
    var st = U.st;
    if (on(st) && !U.busy && !U.liveActive && U.screen !== 'bericht') {
      if (MN && MN.unseen(st) && U.mxNatiNotice(st)) return;
      var d = MX.active(st); if (d && !d.done && (d.imp === 'krise' || U._mxSeen !== key(st))) { U.mxShow(); return; }
    }
    return baseNext.apply(this, arguments);
  };

  // ---------- Navigation ----------
  var baseNav = U.navItems;
  U.navItems = function () {
    var list = baseNav(), st = U.st; if (!on(st)) return list; MX.ensure(st);
    function after(id, item) { var i = -1; list.forEach(function (it, k) { if (it[0] === id) i = k; }); if (i >= 0) list.splice(i + 1, 0, item); else list.push(item); }
    var ntN = MN && st.mnt ? st.mnt.reports.filter(function (r) { return r.k !== 'preview' && r.items.some(function (it) { return !r.done[it.pid]; }); }).length : 0;
    after('mannschaft', ['mxnati', 'flag', 'Nationalspieler', ntN]);
    after('mxnati', ['mxkabine', 'users', 'Kabine', MX.openPromises(st).length ? 0 : 0]);
    after('verein', ['mxumfeld', 'megaphone', 'Umfeld & Medien', MX.pending(st) ? 1 : 0]);
    after('geschichte', ['mxgedaechtnis', 'book-open', 'Vereinsgedächtnis']);
    after('mxumfeld', ['mxbez', 'handshake', 'Beziehungen']);
    var pv = [['mxleben', 'heart-pulse', 'Mein Leben', 0, 'Privat'], ['mxprivat', 'heart', 'Partnerschaft & Kontakte', MX.pending(st) && MX.active(st) && /^life_/.test(MX.active(st).id) ? 1 : 0], ['mxfamilie', 'house', 'Familie & Kinder']];
    if (R.mp && R.mp.finOn(st)) pv.push(['pfin', 'wallet', 'Meine Finanzen']);
    var ie = -1; list.forEach(function (it, k) { if (it[0] === 'editor') ie = k; }); if (ie < 0) ie = list.length;
    Array.prototype.splice.apply(list, [ie, 0].concat(pv));
    return list;
  };
  function resume(st) { var v = MX.pending(st) && MX.view(st); return v ? '<div class="help" style="margin-bottom:12px">' + lc('message-circle', 15) + ' Offenes Gespräch: <b>' + esc(v.title) + '</b>' + (IMPN[v.imp] ? '<span class="mx-badge ' + v.imp + '">' + IMPN[v.imp] + '</span>' : '') + ' <button class="sm primary" data-act="mxResume">Fortsetzen</button></div>' : ''; }
  function seg(scr, tab, list) { return '<div class="seg" style="margin:4px 0 14px;flex-wrap:wrap">' + list.map(function (x) { return '<button class="' + (tab === x[0] ? 'on' : '') + '" data-act="tab" data-s="' + scr + '" data-tab="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>'; }
  if (!U.acts.tab) U.acts.tab = function (d) { U.go(d.s, { tab: d.tab }); };

  // ---------- Nationalspieler ----------
  U.screens.mxnati = function () {
    var st = U.st, club = S.userClub(st), m = MN ? MN.ensure(st) : null, h = '<h1>' + lc('flag', 22) + ' Nationalspieler</h1>' + resume(st);
    if (!m) return h + '<p>Modul nicht verfügbar.</p>';
    var sq = W.squad(st, club.id), rows = sq.map(function (p) { var pr = m.pl[p.id], code = pr && pr.code || (MN.code(st, p)); return { p: p, pr: pr, code: code, call: MN.isCalled(st, p.id) }; }).filter(function (x) { return x.pr && (x.pr.caps || x.call || Object.keys(x.pr.y || {}).length); });
    var next = NT.CFG.windows.filter(function (w) { return w > st.week; })[0];
    h += '<div class="grid g2"><div class="panel"><h2>Kalender</h2><p class="small">' + (st.mnt.tour && !st.mnt.tour.done ? '<b>' + esc(st.mnt.tour.name) + '</b> läuft – Spieler mit Turniernominierung sind abwesend.<br>' : '') + (next ? 'Nächste Länderspielpause nach dem ' + next + '. Spieltag.' : 'Keine weitere Länderspielpause in dieser Saison.') + '</p><p class="muted small">Länderspiele werden mit der Spiel-Engine simuliert. Kurzfristig wirken sie auf Fitness, Form und Moral; langfristig auf Erfahrung, Marktwert und Bekanntheit.</p></div>';
    h += '<div class="panel"><h2>Überblick</h2><table class="t small"><tr><td>Nationalspieler (A)</td><td class="num">' + rows.filter(function (x) { return x.pr.caps; }).length + '</td></tr><tr><td>Aktuell nominiert</td><td class="num">' + rows.filter(function (x) { return x.call; }).length + '</td></tr><tr><td>Länderspieleinsätze diese Saison</td><td class="num">' + (m.seasonCaps || 0) + '</td></tr><tr><td>Titel mit Nationalteams</td><td class="num">' + st.mx.chron.filter(function (c) { return c.ti && /Titel mit der Nationalmannschaft|Turniersieg/.test(c.ti); }).length + '</td></tr></table></div></div>';
    h += '<div class="panel" style="margin-top:12px"><h2>Spieler</h2>' + (rows.length ? '<div class="mx-scroll"><table class="t small mx-tbl"><tr><th>Spieler</th><th>Land</th><th>Status</th><th class="num">Länderspiele</th><th class="num mx-hide-s">Tore</th><th class="num mx-hide-s">Ø</th><th class="mx-hide-s">Jugend</th></tr>' +
      rows.sort(function (a, b) { return b.pr.caps - a.pr.caps; }).map(function (x) { var pr = x.pr; return '<tr><td><b class="mx-pl" data-act="playerInfo" data-id="' + x.p.id + '">' + esc(x.p.first + ' ' + x.p.last) + '</b></td><td>' + flagHtml(x.code) + '</td><td>' + (x.p.ntAway ? '<span class="mx-st erschöpft">abwesend</span>' : x.call ? '<span class="mx-st gefeiert">nominiert ' + (x.call === 'A' ? '' : x.call) + '</span>' : '<span class="muted">–</span>') + '</td><td class="num">' + pr.caps + '</td><td class="num mx-hide-s">' + pr.goals + '</td><td class="num mx-hide-s">' + (pr.caps ? (pr.rsum / pr.caps).toFixed(1) : '–') + '</td><td class="mx-hide-s small">' + Object.keys(pr.y || {}).map(function (l) { return l + ' (' + pr.y[l].caps + ')'; }).join(', ') + '</td></tr>'; }).join('') + '</table></div>' : '<p class="muted small">Noch keine Nationalspieler im Kader.</p>') + '</div>';
    var reps = m.reports.slice(0, 6);
    if (reps.length) h += '<div class="panel" style="margin-top:12px"><h2>Berichte</h2>' + reps.map(function (r) { var open = r.k !== 'preview' && r.items.some(function (it) { return !r.done[it.pid]; }); return '<details' + (open ? ' open' : '') + '><summary><b>' + esc(r.k === 'preview' ? 'Abstellung' : r.k === 'tour' ? 'Turnier' : 'Rückkehr') + '</b> · ' + esc(r.label || '') + ' <span class="muted small">(' + r.s + ', Wo. ' + r.w + ')</span>' + (open ? ' <span class="mx-badge wichtig">Entscheidung offen</span>' : '') + '</summary>' + repHtml(st, r) + '</details>'; }).join('') + '</div>';
    // Nationaltrainer-Karriere
    var job = st.mx.ntJob;
    if (job) {
      var cand = MN.candidates(st, job.code).slice(0, 40), man = m.manual[job.code] || [];
      h += '<div class="panel" style="margin-top:12px"><h2>' + lc('award') + ' Nationaltrainer ' + flagHtml(job.code) + '</h2><p class="small">Seit ' + job.since + ' · Vertrauen des Verbands ' + Math.round(job.trust) + '/100. Wähle bis zu ' + (HB ? 16 : 23) + ' Spieler. Ohne Auswahl nominiert dein Trainerteam nach Leistung.</p><p><button class="sm" data-act="mxNtFed"' + (MX.cool(st, 'ntFed', 4) ? '' : ' disabled') + '>' + lc('landmark', 14) + ' Termin beim Verband</button></p>' +
        '<div class="mx-scroll"><table class="t small mx-tbl"><tr><th></th><th>Spieler</th><th>Pos.</th><th class="num">Stärke</th><th class="mx-hide-s">Verein</th></tr>' + cand.map(function (p) { var c = st.clubs[p.clubId]; return '<tr><td><input type="checkbox" data-act="mxNtPick" data-id="' + p.id + '"' + (man.indexOf(p.id) >= 0 ? ' checked' : '') + '></td><td>' + esc(p.first + ' ' + p.last) + '</td><td>' + p.pos + '</td><td class="num">' + p.ovr + '</td><td class="mx-hide-s">' + esc(c ? c.short || c.name : 'vereinslos') + '</td></tr>'; }).join('') + '</table></div><p><button class="sm ghost" data-act="mxNtClear">Auswahl zurücksetzen</button> <button class="sm ghost" data-act="mxNtQuit">Amt niederlegen</button></p></div>';
    }
    return h;
  };
  U.acts.mxNtPick = function (d) { var st = U.st, j = st.mx.ntJob; if (!j) return; var m = MN.ensure(st), l = m.manual[j.code] = m.manual[j.code] || [], i = l.indexOf(d.id); if (i >= 0) l.splice(i, 1); else if (l.length < (HB ? 16 : 23)) l.push(d.id); U.autosave(); U.render(); };
  U.acts.mxNtClear = function () { var st = U.st, j = st.mx.ntJob; if (j) MN.ensure(st).manual[j.code] = []; U.render(); };
  U.acts.mxNtQuit = function () { U.confirm('Amt niederlegen', 'Willst du das Amt als Nationaltrainer wirklich niederlegen?', function () { MN.quitJob(U.st); U.autosave(); U.render(); }); };

  // ---------- Kabine ----------
  U.screens.mxkabine = function () {
    var st = U.st, mx = MX.ensure(st), kb = MX.kabine(st), sq = MX.squad(st), h = '<h1>' + lc('users', 22) + ' Kabine</h1>' + resume(st);
    MX.computeRoles(st);
    h += '<div class="grid g2"><div class="panel"><h2>Stimmung</h2><table class="t small">' + row('Kabinenstimmung', kb.v) + '</table><ul class="small" style="margin-top:8px">' + kb.f.map(function (f) { return '<li class="' + (f[1] > 0 ? 'pos' : f[1] < 0 ? 'neg' : '') + '">' + (f[1] > 0 ? '+' : '') + Math.round(f[1]) + ' · ' + esc(f[0]) + '</li>'; }).join('') + '</ul></div>';
    var pr = MX.openPromises(st), cf = mx.mem.conf.filter(function (x) { return !x.done; });
    h += '<div class="panel"><h2>Zusagen & Konflikte</h2>' + (pr.length ? '<ul class="small">' + pr.map(function (x) { var wl = x.due - tick(st); return '<li><b>' + esc(x.name) + '</b>: ' + esc(x.txt) + ' <span class="muted">(' + (wl > 0 ? 'noch ' + wl + ' Wo.' : 'fällig') + (x.need ? ', ' + x.need + ' Einsätze' : '') + ')</span></li>'; }).join('') + '</ul>' : '<p class="muted small">Keine offenen Zusagen.</p>') +
      (cf.length ? '<h3 style="margin-top:10px;font-size:14px">Offene Konflikte</h3><ul class="small">' + cf.map(function (c) { return '<li class="neg">' + esc(c.txt) + '</li>'; }).join('') + '</ul>' : '') +
      '<p class="muted small">Gebrochene Zusagen schaden dem Vertrauen dauerhaft – illoyale Spieler äußern dann Wechselwünsche.</p></div></div>';
    h += '<div class="panel" style="margin-top:12px"><h2>Hierarchie & Persönlichkeiten</h2><div class="mx-scroll"><table class="t small mx-tbl"><tr><th>Spieler</th><th>Rolle</th><th class="num">Moral</th><th class="num">Vertrauen</th><th class="mx-hide-s">Bekannte Eigenschaften</th></tr>' +
      sq.slice().sort(function (a, b) { return (mx.roles[b.id] ? 1 : 0) - (mx.roles[a.id] ? 1 : 0) || b.ovr - a.ovr; }).map(function (p) { var r = mx.roles[p.id], q = MX.pers(p), rec = MX.pl(st, p); var tr = Object.keys(MX.TRAITS).filter(function (k) { return !MX.HIDDEN[k] || rec.known[k]; }).filter(function (k) { return q[k] >= 15 || q[k] <= 5; }).map(function (k) { return (q[k] >= 15 ? '↑ ' : '↓ ') + MX.TRAITS[k]; }); return '<tr><td><b class="mx-pl" data-act="playerInfo" data-id="' + p.id + '">' + esc(p.first + ' ' + p.last) + '</b></td><td>' + (r ? (MX.ROLE_IC[r] || '') + ' ' + esc(MX.ROLE_N[r]) : '<span class="muted">–</span>') + '</td><td class="num">' + Math.round(p.morale) + '</td><td class="num">' + Math.round(rec.rel) + '</td><td class="mx-hide-s muted">' + esc(tr.join(', ') || '–') + (MX.GOALS[q.goal] ? ' · Ziel: ' + esc(MX.GOALS[q.goal]) : '') + '</td></tr>'; }).join('') + '</table></div><p class="muted small">Loyalität, Disziplin, Führungsqualität, Konfliktbereitschaft und Belastbarkeit zeigen sich erst durch Ereignisse.</p></div>';
    return h;
  };

  // ---------- Umfeld & Medien ----------
  U.screens.mxumfeld = function () {
    var st = U.st, mx = MX.ensure(st), tab = (U.p && U.p.tab) || 'fans', club = S.userClub(st), ps = mx.people, id = MX.ident(st, club);
    var h = '<h1>' + lc('megaphone', 22) + ' Umfeld & Medien</h1>' + resume(st) + seg('mxumfeld', tab, [['fans', 'Fans'], ['medien', 'Medien & Feed'], ['vorstand', 'Vorstand'], ['sponsoren', 'Sponsoren'], ['stab', 'Trainerstab'], ['berater', 'Berater & Vereine'], ['opt', 'Einstellungen']]);
    if (tab === 'fans') {
      h += '<div class="grid g2"><div class="panel"><h2>Fangruppen</h2><table class="t small">' + row('Gesamtstimmung', MX.fanMood(st)) + Object.keys(MX.FANG).map(function (k) { return row(MX.FANG[k], mx.fans[k]); }).join('') + '</table>' + (MX.DON ? '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px">' + Object.keys(MX.DON).map(function (k) { var a = MX.DON[k], why = MX.donBlock(st, k); return '<button class="sm' + (why ? ' ghost' : '') + '" data-act="mxDonate" data-k="' + k + '"' + (why ? ' disabled' : '') + '>' + a.ic + ' ' + esc(a.n) + ' (' + money(MX.donCost(st, k)) + ')' + (why ? ' – ' + esc(why) : '') + '</button>'; }).join('') + '</div>' : '') + '</div>';
      h += '<div class="panel"><h2>Vereinsidentität: ' + esc(id.label) + '</h2><table class="t small">' + row('Tradition', id.trad) + row('Nachwuchs', id.youth) + row('Regionale Verwurzelung', id.region) + row('Erwartungen', id.expect) + row('Finanzkraft', id.money) + row('Ambition', id.ambition) + row('Toleranz bei Verkäufen', id.sell) + '</table>' +
        '<h3 style="margin-top:10px;font-size:14px">Ansprechpartner</h3><table class="t small">' + ['fanClubs', 'ultras', 'fanProj'].map(function (k) { return row(ps[k].name + ' (' + ps[k].role + ')', ps[k].v); }).join('') + '</table></div></div>';
    } else if (tab === 'medien') {
      h += '<div class="grid g2"><div class="panel"><h2>Journalisten</h2><table class="t small">' + row('Öffentliches Ansehen', mx.media) + ps.jrn.map(function (j) { return U.ptPortrait ? '<tr><td><div class="row" style="gap:8px;align-items:center"><span class="pt-por" title="' + esc(j.name) + '">' + U.ptPortrait(j.look || null, 34, j.name) + '</span><span><b>' + esc(j.name) + '</b><br><span class="muted">' + esc(j.outlet) + '</span></span></div></td><td style="width:40%">' + bar(j.v) + '</td><td class="num">' + Math.round(j.v) + '</td><td class="muted small">' + esc(j.type || '') + '</td></tr>' : row(j.name + ' – ' + j.outlet, j.v, j.type); }).join('') + '</table><p class="muted small">Reporter merken sich deine Aussagen und greifen sie später wieder auf.</p></div>';
      var said = mx.mem.said.filter(function (s) { return !/^prom_/.test(s.k); }).slice(0, 8);
      h += '<div class="panel"><h2>Deine Aussagen</h2>' + (said.length ? '<ul class="small">' + said.map(function (s) { return '<li>„' + esc(s.txt) + '“ <span class="muted">(' + s.s + ', Wo. ' + s.w + ')</span></li>'; }).join('') + '</ul>' : '<p class="muted small">Noch keine öffentlichen Aussagen.</p>') + '</div></div>';
      h += '<div class="panel" style="margin-top:12px"><h2>Social Media & Schlagzeilen</h2>' + (mx.feed.length ? '<ul class="mx-feed" style="list-style:none;padding:0;margin:0">' + mx.feed.slice(0, 30).map(function (f) { return '<li><b>' + esc(f.who) + '</b><span>' + esc(f.txt) + (f.react ? ' <span class="muted">(Reaktion: ' + esc({ statement: 'Stellungnahme', interview: 'Interview', dementi: 'Dementi', support: 'Unterstützung', accept: 'Kritik akzeptiert', silence: 'Schweigen' }[f.react] || f.react) + ')</span>' : '') + '</span><span class="muted small" style="margin-left:auto">' + f.s + '/' + f.w + '</span></li>'; }).join('') + '</ul>' : '<p class="muted small">Noch keine Beiträge.</p>') + '</div>';
      h += '<p><button class="sm" data-act="mxPress">Pressekonferenz einberufen</button></p>';
      h += '<div class="panel" style="margin-top:12px"><h2>' + lc('coffee', 17) + ' Hintergrundgespräch (off the record)</h2><div class="row" style="gap:6px;flex-wrap:wrap">' + ps.jrn.map(function (j) { var ok = MX.cool(st, 'pbg' + j.id, 3); return '<button class="sm' + (ok ? '' : ' ghost') + '" data-act="mxPressBg" data-id="' + esc(j.id) + '"' + (ok ? '' : ' disabled') + '>' + esc(j.name) + ' <span class="muted">· ' + esc(j.outlet) + '</span></button>'; }).join('') + '</div><p class="muted small">Ein Kaffee abseits der Kameras. Mancher Kontakt wird persönlicher – nicht jeder meint es ehrlich.</p></div>';
    } else if (tab === 'vorstand') {
      var keys = ['pres', 'ceo', 'sd', 'ar'].concat(ps.inv ? ['inv'] : []);
      h += '<div class="grid g2"><div class="panel"><h2>Vereinsführung</h2><table class="t small">' + row('Vertrauen des Vorstands', st.manager.trust || 50) + keys.map(function (k) { return row(ps[k].name + ' (' + ps[k].role + ')', ps[k].v, ps[k].style); }).join('') + '</table></div>';
      var ag = mx.mem.agree.slice(0, 8);
      h += '<div class="panel"><h2>Vereinbarungen</h2>' + (ag.length ? '<ul class="small">' + ag.map(function (a) { return '<li><b>' + a.s + ':</b> ' + esc(a.txt) + (a.done ? (a.hit || (a.got != null && a.got >= a.pts) ? ' <span class="pos">✔ erfüllt</span>' : ' <span class="neg">✘ verfehlt</span>') : ' <span class="muted">(läuft)</span>') + '</li>'; }).join('') + '</ul>' : '<p class="muted small">Noch keine Vereinbarungen.</p>') + '<p class="muted small">Saisonziele werden im Zielgespräch verhandelt und am Saisonende nach dieser Vereinbarung bewertet.</p></div></div>';
    } else if (tab === 'sponsoren') {
      var sp = MX.mainSponsor(st);
      h += '<div class="panel"><h2>Hauptsponsor: ' + esc(sp ? sp.name : '–') + '</h2><table class="t small">' + row('Zufriedenheit', mx.spons.v) + '</table>' + (mx.spons.goals.length ? '<h3 style="margin-top:10px;font-size:14px">Ziele dieser Saison</h3><ul class="small">' + mx.spons.goals.map(function (g) { var d = MX.SGOALS[g.k]; var ok = d.ok(st); return '<li><b>' + esc(d.n) + '</b>: ' + esc(d.d) + ' – Bonus ' + money(g.bonus) + ' <span class="' + (ok ? 'pos' : 'muted') + '">' + (g.done != null ? (g.done ? '✔ ausgezahlt' : '✘ verfehlt') : ok ? '✔ aktuell erreicht' : 'offen') + '</span></li>'; }).join('') + '</ul><p class="muted small">Boni werden am Saisonende genau einmal als „Sponsoring“ gebucht.</p>' : '<p class="muted small">Keine Zusatzziele vereinbart.</p>') + '</div>';
    } else if (tab === 'stab') {
      h += '<div class="panel"><h2>Trainerstab</h2><div class="mx-scroll"><table class="t small mx-tbl"><tr><th>Name</th><th>Funktion</th><th class="num">Kompetenz</th><th class="num">Zufriedenheit</th><th class="mx-hide-s">Philosophie</th><th class="mx-hide-s">Ehrgeiz</th></tr>' + MX.staffList(st).map(function (s) { return '<tr><td>' + esc(s.name) + '</td><td>' + esc(s.role) + '</td><td class="num">' + Math.round(s.comp) + '</td><td class="num">' + Math.round(s.v) + '</td><td class="mx-hide-s">' + esc(s.idea) + '</td><td class="mx-hide-s">' + (s.amb >= 14 ? 'hoch' : s.amb >= 9 ? 'mittel' : 'gering') + '</td></tr>'; }).join('') + '</table></div>' + (mx.hist.staff.length ? '<p class="small muted">Ehemalige: ' + mx.hist.staff.map(function (x) { return esc(x.n) + ' (' + esc(x.role) + ', ' + x.s + (x.to ? ' → ' + esc(x.to) : '') + ')'; }).join(', ') + '</p>' : '') + '</div>';
    } else if (tab === 'berater') {
      h += '<div class="grid g2"><div class="panel"><h2>Spielerberater</h2><table class="t small">' + mx.agents.map(function (a) { return row(a.name + ' (' + MX.ATYPES[a.type] + ')', a.v, a.deals + ' Abschlüsse'); }).join('') + '</table></div>';
      var rel = Object.keys(mx.rel).map(function (k) { return { c: st.clubs[k], v: mx.rel[k] }; }).filter(function (x) { return x.c; }).sort(function (a, b) { return Math.abs(b.v - 50) - Math.abs(a.v - 50); }).slice(0, 12);
      h += '<div class="panel"><h2>Beziehungen zu anderen Vereinen</h2>' + (rel.length ? '<table class="t small">' + rel.map(function (x) { return row(x.c.name, x.v); }).join('') + '</table>' : '<p class="muted small">Noch keine besonderen Beziehungen.</p>') + '<p class="muted small">Gute Beziehungen erleichtern Transfers und Leihen, schlechte verteuern sie.</p></div></div>';
    } else {
      h += '<div class="panel"><h2>Ereignisdichte</h2><p class="small">Wie oft sollen Geschichten rund um den Verein entstehen?</p><div class="seg">' + [['ruhig', 'Ruhig'], ['normal', 'Normal'], ['lebendig', 'Lebendig']].map(function (x) { return '<button class="' + (mx.opt.density === x[0] ? 'on' : '') + '" data-act="mxOpt" data-k="density" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div>' +
        '<p class="small" style="margin-top:12px"><label><input type="checkbox" data-act="mxOpt" data-k="autoMinor"' + (mx.opt.autoMinor ? ' checked' : '') + '> Gewöhnliche Gespräche automatisch vom Assistenten erledigen lassen</label></p><p class="muted small">Wichtige Entscheidungen, Krisen und Höhepunkte erscheinen immer. Beim Autoweiter beantwortet der Assistent gewöhnliche Gespräche mit der zurückhaltenden Standardoption.</p></div>';
    }
    return h;
  };
  U.acts.mxOpt = function (d) { var mx = MX.ensure(U.st); if (d.k === 'autoMinor') mx.opt.autoMinor = !mx.opt.autoMinor; else mx.opt[d.k] = d.v; U.autosave(); U.render(); };
  U.acts.mxPress = function () { var st = U.st; if (!MX.cool(st, 'manualPress', 3)) { U.toast('Die nächste Pressekonferenz ist erst in einigen Wochen sinnvoll.'); return; } MX.setCool(st, 'manualPress'); MX.start(st, 'press', MX.pressTopics(st, true, 'auf eigenen Wunsch'), { prio: 5, manual: 1 }); U.mxShow(); };

  // ---------- Beziehungen (wie im Spielermodus: Umfeld + Gespräche mit allen wichtigen Personen) ----------
  U.screens.mxbez = function () {
    var st = U.st, mx = MX.ensure(st), MP = R.mp, ps = mx.people || {}, h = '<h1>' + lc('handshake', 22) + ' Beziehungen</h1>' + resume(st);
    var kap = MP && MP.captain(st), rows = row('Vertrauen des Vorstands', st.manager.trust || 50);
    ['pres', 'ceo', 'sd', 'ar', 'inv'].forEach(function (k) { if (ps[k]) rows += row(ps[k].name + ' (' + ps[k].role + ')', ps[k].v); });
    if (MX.mainSponsor(st)) rows += row('Hauptsponsor ' + MX.mainSponsor(st).name, mx.spons.v);
    rows += row('Kabinenstimmung', MX.kabine(st).v) + (kap ? row('Kapitän ' + kap.first + ' ' + kap.last, MX.pl(st, kap).rel) : '') + row('Fans (gesamt)', MX.fanMood(st)) + row('Öffentliches Ansehen', mx.media);
    h += '<div class="grid g2"><div class="panel"><h2>Dein Umfeld</h2><table class="t small">' + rows + '</table></div>';
    var talk = '<div class="panel"><h2>' + lc('message-circle', 17) + ' Gespräche führen</h2><p class="muted small">Jedes Gespräch hat Folgen – dein Gegenüber merkt sich, was du sagst. Mit derselben Person höchstens alle ' + (MP ? MP.COOL : 3) + ' Wochen.</p>';
    (MP ? MP.groups(st) : []).forEach(function (g) {
      if (!g.ks.length) return;
      talk += '<p class="small" style="margin:10px 0 4px"><b>' + lc(g.ic, 14) + ' ' + esc(g.n) + '</b></p><div class="row" style="gap:6px;flex-wrap:wrap">' + g.ks.map(function (k) { var w = MP.who(st, k), okT = MP.canTalk(st, k); if (!w) return ''; return '<button class="sm' + (okT ? '' : ' ghost') + '" data-act="mxTalkTo" data-k="' + esc(k) + '"' + (okT ? '' : ' disabled title="Ihr habt gerade erst gesprochen"') + '>' + esc(w.ic || '') + ' ' + esc(w.n) + ' <span class="muted">· ' + esc(String(w.role).split(' · ')[0]) + '</span></button>'; }).join('') + '</div>';
    });
    talk += '<p class="small" style="margin:10px 0 4px"><b>' + lc('mic', 14) + ' Presse</b></p><div class="row" style="gap:6px;flex-wrap:wrap"><button class="sm" data-act="mxInterview"' + (MX.cool(st, 'interview', 2) ? '' : ' disabled') + '>🎤 Exklusivinterview geben</button><button class="sm" data-act="mxPress">Pressekonferenz einberufen</button>' + (ps.jrn || []).map(function (j) { var ok = MX.cool(st, 'pbg' + j.id, 3); return '<button class="sm' + (ok ? '' : ' ghost') + '" data-act="mxPressBg" data-id="' + esc(j.id) + '"' + (ok ? '' : ' disabled') + '>☕ ' + esc(j.name) + ' <span class="muted">· ' + esc(j.outlet) + '</span></button>'; }).join('') + '</div><p class="muted small">Im Interview zeigt jede Antwort, wie sie ankommt (diplomatisch, ehrlich, klare Kante, ausweichend).</p></div></div>';
    h += talk;
    var pr = MX.openPromises(st), cf = mx.mem.conf.filter(function (x) { return !x.done; }), said = mx.mem.said.filter(function (x) { return !/^(life_|prom_)/.test(x.k); }).slice(0, 8);
    var notes = [];
    if ((ps.pres && ps.pres.v < 35) || (st.manager.trust || 50) < 35) notes.push('Der Vorstand ist unzufrieden – ein offenes Gespräch könnte helfen.');
    if (mx.spons.v < 35) notes.push('Der Hauptsponsor ist verstimmt. Ein gemeinsamer Auftritt hebt die Stimmung.');
    if (ps.ultras && ps.ultras.v < 30) notes.push('Die aktive Szene fühlt sich übergangen.');
    if (mx.media < 30) notes.push('Die Medien berichten kritisch über dich.');
    if (MX.fanMood(st) > 75) notes.push('Die Fans stehen voll hinter dir.');
    h += '<div class="grid g2" style="margin-top:12px"><div class="panel"><h2>' + lc('bookmark', 17) + ' Was dein Umfeld nicht vergisst</h2>' + (notes.length ? '<ul class="small">' + notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' : '') +
      (pr.length ? '<p class="small"><b>Offene Zusagen:</b> ' + pr.map(function (x) { return esc(x.name + ': ' + x.txt); }).join(' · ') + '</p>' : '') + (cf.length ? '<p class="small neg"><b>Konflikte:</b> ' + cf.map(function (c) { return esc(c.txt); }).join(' · ') + '</p>' : '') + (!notes.length && !pr.length && !cf.length ? '<p class="muted small">Bisher keine nachwirkenden Konflikte.</p>' : '') + '</div>' +
      '<div class="panel"><h2>Deine Aussagen</h2>' + (said.length ? '<ul class="small">' + said.map(function (x) { return '<li>„' + esc(x.txt) + '“ <span class="muted">– ' + esc(x.who || '') + ' (' + x.s + ', Wo. ' + x.w + ')</span></li>'; }).join('') + '</ul>' : '<p class="muted small">Noch keine Aussagen.</p>') + '</div></div>';
    return h;
  };
  U.acts.mxTalkTo = function (d) { var st = U.st; if (!R.mp || !R.mp.canTalk(st, d.k)) { U.toast('Ihr habt gerade erst gesprochen.'); return; } if (!R.mp.talk(st, d.k)) { U.toast('Gerade nicht möglich.'); return; } U.mxShow(); };
  U.acts.mxInterview = function () { var st = U.st; if (!MX.cool(st, 'interview', 2)) return; MX.setCool(st, 'interview'); MX.start(st, 'press', MX.pressTopics(st, false, 'Exklusivinterview'), { prio: 5, manual: 1 }); U.mxShow(); };

  // ---------- Halle/Stadion: Baupreisindex und Neubau-Planer ----------
  // Der Bildschirm „Halle/Stadion & Ausbau“ hat einen Reiter „Neubau“ (data-tab="neubau"). Fehlt der Reiter (ältere
  // Fassung des Bildschirms), erscheint der Planer wie früher unter dem Hallen-/Stadionplan.
  if (U.screens.stadion && R.stadium && R.stadium.newBuildOptions) {
    var baseStad = U.screens.stadion;
    if (typeof document !== 'undefined' && !document.getElementById('nb-style')) {
      var nbCss = document.createElement('style'); nbCss.id = 'nb-style';
      nbCss.textContent = [
        '.nb-grid{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:14px;align-items:start}',
        '@media (max-width:980px){.nb-grid{grid-template-columns:1fr}}',
        '.nb-sec{padding:10px 0;border-top:1px solid var(--line)}.nb-sec:first-of-type{border-top:0;padding-top:2px}',
        '.nb-sec h3{margin:0 0 7px;font-size:13px;display:flex;align-items:center;gap:6px}.nb-sec h3 small{font-weight:500;color:var(--muted);margin-left:auto}',
        '.nb-row{display:flex;align-items:center;gap:10px;margin:6px 0;flex-wrap:wrap}.nb-row>label{min-width:120px;font-size:12.5px;color:var(--muted)}',
        '.nb-presets{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}@media (max-width:700px){.nb-presets{grid-template-columns:repeat(2,minmax(0,1fr))}}',
        '.nb-preset{display:flex;flex-direction:column;align-items:flex-start;justify-content:flex-start;gap:2px;height:auto;white-space:normal;text-align:left;padding:9px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg2);cursor:pointer;color:inherit}',
        '.nb-preset b{display:block;font-size:12.5px}.nb-preset span{font-size:11.5px;color:var(--muted)}.nb-preset.on{border-color:var(--green);box-shadow:0 0 0 1px var(--green) inset}',
        '.nb-range{flex:1;min-width:160px;accent-color:var(--green)}',
        '.nb-col{display:inline-flex;align-items:center;gap:6px;font-size:12px}.nb-col input[type=color]{width:34px;height:26px;border:1px solid var(--line);border-radius:6px;background:none;padding:0}',
        '.nb-looks{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.nb-look{display:flex;flex-direction:column;align-items:flex-start;gap:3px;height:auto;white-space:normal;text-align:left;padding:8px;border-radius:10px;border:1px solid var(--line);background:var(--bg2)}.nb-look svg{display:block;width:100%;height:auto;border-radius:7px;margin-bottom:3px;background:linear-gradient(180deg,#1c2b45,#2c4a3a)}\n.nb-look img.nb-look-img{display:block;width:100%;aspect-ratio:268/163;object-fit:cover;border-radius:7px;margin-bottom:3px;background:#1c2b45}.nb-price{font-weight:700;color:var(--text)!important;margin-top:2px}.nb-look b{font-size:12.5px}.nb-look span{font-size:11px;color:var(--muted);line-height:1.25}.nb-look.on{border-color:var(--accent);box-shadow:0 0 0 2px var(--accent) inset}.nb-look[disabled]{opacity:.55}.nb-look.on[disabled]{opacity:1}',
        '.nb-sw{display:inline-block;width:14px;height:14px;border-radius:4px;border:1px solid rgba(255,255,255,.35);vertical-align:-2px}',
        '.nb-name{flex:1;min-width:180px}',
        '.nb-sum{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin:10px 0}',
        '.nb-sum div{background:var(--bg2);border:1px solid var(--line);border-radius:10px;padding:8px 10px}.nb-sum span{display:block;font-size:11px;color:var(--muted)}.nb-sum b{font-size:15px}',
        '.nb-mix{display:flex;height:10px;border-radius:6px;overflow:hidden;margin:6px 0 4px}.nb-mix i{display:block;height:100%}',
        '.nb-prev .splan-wrap{margin-top:10px}',
        '.nb-steps{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin:0 0 12px}.nb-step{display:flex;align-items:center;gap:7px;justify-content:flex-start;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg2);font-size:12.5px;color:var(--muted);height:auto;white-space:normal;text-align:left}',
        '.nb-step i{font-style:normal;display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--line);color:var(--fg,#fff);font-size:12px;flex:none}.nb-step.on{border-color:var(--green);color:inherit;box-shadow:0 0 0 1px var(--green) inset}.nb-step.on i,.nb-step.done i{background:var(--green);color:#fff}',
        '.nb-hero{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr);gap:12px;align-items:center;margin:0 0 12px;background:var(--bg2);border:1px solid var(--line);border-radius:12px;padding:8px}.nb-hero img{width:100%;border-radius:9px;display:block;aspect-ratio:268/163;object-fit:cover}.nb-hero small{display:block;font-size:11px;color:var(--muted)}.nb-hero b{display:block;font-size:17px;margin:2px 0 4px}.nb-hero span{font-size:12.5px;color:var(--muted)}',
        '.nb-prep{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}@media (max-width:640px){.nb-prep{grid-template-columns:1fr}}',
        '.nb-nav{display:flex;justify-content:space-between;gap:8px;margin-top:14px}.nb-over{width:100%;border-collapse:collapse;font-size:12.5px}.nb-over th{text-align:left;font-weight:600;padding:5px 8px 5px 0;white-space:nowrap;vertical-align:top}.nb-over td{padding:5px 6px;border-top:1px solid var(--line)}.nb-over th{border-top:1px solid var(--line)}',
        '@media (max-width:640px){.nb-steps{grid-template-columns:repeat(2,minmax(0,1fr))}.nb-hero{grid-template-columns:1fr}}'
      ].join('');
      document.head.appendChild(nbCss);
    }
    function nbSeg(k, cur, opts) { return '<div class="seg">' + opts.map(function (o) { return '<button class="sm' + (String(cur) === String(o[0]) ? ' on' : '') + '" data-act="nbSet" data-k="' + k + '" data-v="' + o[0] + '"' + (o[2] ? ' title="' + esc(o[2]) + '"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div>'; }
    function nbPanel(st, c) {
      var E = R.econ, SPx = R.stadium, SM = R.stadiumModel, S3 = R.s3d, idx = SPx.priceIdx(st), b = c.newBuild, can = U.can ? U.can('business') : true;
      var head = '<p class="muted small" style="margin-top:0">Baupreise steigen jedes Jahr (aktuell ' + (idx > 1.0005 ? '+' + Math.round((idx - 1) * 100) + ' % seit Saison ' + st.priceBase : 'Basisjahr ' + st.priceBase) + '). Ein Neubau entsteht nebenan – gespielt wird bis zur Eröffnung ' + (HB ? 'in der alten Halle' : 'im alten Stadion') + '. Anzahlung 20 %, der Rest wird wöchentlich während der Bauzeit abgebucht.</p>';
      if (b) {
        var pm = SM ? SM.build(c, { plan: b.plan }) : null;
        return '<div class="panel"><h2>' + lc('hammer', 17) + ' Neubau im Bau</h2>' + head + '<div class="nb-grid"><div><div class="mx-it"><b>' + esc(b.n) + '</b> · ' + R.fmtNum(b.cap) + ' Plätze<div class="small" style="margin:6px 0">' + U.bar(b.total - b.weeks, b.total) + '</div><div class="small">Noch ' + b.weeks + ' von ' + b.total + ' Wochen · bezahlt ' + money(b.paid) + ' von ' + money(b.cost) + ' · ' + money(b.per) + ' pro Woche</div>' + (b.protest ? '<div class="small" style="margin-top:4px">🪧 Anwohnerprotest: ' + (!b.protest.done ? 'offen' : b.protest.done === 'karten' ? 'mit Freikarten beigelegt' : b.protest.done === 'geld' ? 'mit Entschädigung beigelegt' : b.protest.done === 'ultras' ? 'von den Ultras „befriedet“' + (b.protest.res && b.protest.res.scandal ? ' (Skandal)' : '') : b.protest.res && b.protest.res.win ? 'vor Gericht gewonnen' : 'vor Gericht verloren (Baustopp)') + '</div>' : '') + (b.prep && (b.prep.study || b.prep.fans) ? '<div class="small muted">' + [b.prep.study ? 'Machbarkeitsstudie' : '', b.prep.fans ? 'Fans beteiligt (' + b.prep.support + ' % Zustimmung)' : ''].filter(Boolean).join(' · ') + '</div>' : '') + '</div></div>' +
          (pm && S3 && S3.host ? '<div class="nb-prev">' + S3.host('nbprev', { kind: 'lite', model: pm, cam: 'aussen', interactive: true, ratio: '16/10', resetView: false, fallback: '<div class="splan-wrap">' + SM.planSVG(pm) + '</div>' }) + '</div>' : '') + '</div></div>';
      }
      var d = SPx.nbDraft(c), q = SPx.nbQuote(st, c, d), cap0 = E.capacity(c), afford = c.cash >= q.down, ar = HB ? 'Halle' : 'Stadion';
      var col = SPx.nbColors(c, d), clubC = [c.colors && c.colors[0] || '#1d4ed8', c.colors && c.colors[1] || '#ffffff'];
      var PR = [['heute', 'Wie heute', 'Ränge und Platzarten des jetzigen ' + (HB ? 'Baus' : 'Stadions')], ['kompakt', HB ? 'Kompakthalle' : 'Kompaktstadion', 'günstig, 1–2 Ränge'], ['modern', 'Mit Business-Bereich', 'bis 3 Ränge, Business-Seats'], ['arena', 'Multifunktions-Arena', 'bis 4 Ränge, Logen, Prestige']];
      var f = '', secPreset = '<div class="nb-sec"><h3>' + lc('sparkles', 15) + ' Vorlage <small>als Startpunkt, danach Rang für Rang anpassen</small></h3><div class="nb-presets">' + PR.map(function (x) { return '<button class="nb-preset' + (d.preset === x[0] ? ' on' : '') + '" data-act="nbPreset" data-k="' + x[0] + '"><b>' + x[1] + '</b><span>' + x[2] + '</span></button>'; }).join('') + '</div></div>';
      var TN = SPx.TIER_NAMES || [], mxR = SPx.nbMaxRanks(), TC0 = SM && SM.TYPE_COL ? SM.TYPE_COL : {};
      var secRanks = '<div class="nb-sec"><h3>' + lc('chart-column', 15) + ' Tribünen & Ränge <small>Rang 1 = unten · bis zu ' + mxR + ' Ränge</small></h3>' + SPx.NB_AREAS.map(function (a) {
        var list = d[a.k], sum = q.areas[a.k] || 0;
        var head = '<div class="nb-row" style="justify-content:space-between;margin-top:10px"><b style="font-size:13px">' + esc(a.n) + ' <span class="muted small" style="font-weight:500">' + (list.length ? list.length + ' ' + (list.length === 1 ? 'Rang' : 'Ränge') + ' · ' + R.fmtNum(sum) + ' Plätze' : 'keine Tribüne') + '</span></b><span class="row" style="gap:6px">' +
          '<button class="sm" data-act="nbRank" data-k="' + a.k + '" data-v="del"' + (list.length <= a.min ? ' disabled' : '') + '>− Rang</button><button class="sm" data-act="nbRank" data-k="' + a.k + '" data-v="add"' + (list.length >= mxR ? ' disabled' : '') + '>+ Rang</button></span></div>';
        var rows = list.map(function (ty, ti) { return '<div class="nb-row" style="margin:4px 0 4px 8px"><label>' + esc(TN[ti] || (ti + 1) + '. Rang') + '</label><div class="seg">' + a.types.map(function (t) { return '<button class="sm' + (t === ty ? ' on' : '') + '" data-act="nbType" data-k="' + a.k + '" data-i="' + ti + '" data-v="' + t + '" title="' + R.fmtNum(SPx.nbRankCap(a.k, ti, t)) + ' Plätze"><span class="nb-sw" style="background:' + (TC0[t] || SPx.TYPES[t].col) + '"></span> ' + esc(SPx.TYPES[t].n) + '</button>'; }).join('') + '</div><span class="muted small">' + R.fmtNum(SPx.nbRankCap(a.k, ti, ty)) + ' Plätze</span></div>'; }).join('');
        return head + rows;
      }).join('') + '<p class="muted small" style="margin:8px 0 0">Jeder Rang gilt für alle Blöcke der Tribüne und wird voll ausgebaut. Stehplätze bringen die meisten Plätze und Stimmung, Sitzplätze mehr Erlös pro Platz, Business und Logen das meiste Geld – brauchen aber viel Raum.</p></div>';
      var lookCard = function (x, on, act, extra, price) { return '<button class="nb-look' + (on ? ' on' : '') + '" data-act="' + act + '" data-k="' + x.k + '"' + (extra || '') + '>' + U.lookSvg(x.k, clubC[0], clubC[1]) + '<b>' + esc(x.n) + '</b><span>' + esc(x.d) + '</span>' + (price ? '<span class="nb-price">' + price + '</span>' : '') + '</button>'; };
      var secDesign = '<div class="nb-sec"><h3>' + lc('building-2', 15) + ' Design <small>zuerst wählen: Architektur ' + (HB ? 'der neuen Halle' : 'des neuen Stadions') + ', Innenausbau darunter</small></h3><div class="nb-looks">' + SPx.LOOKS.map(function (x) { return lookCard(x, d.look === x.k, 'nbLook'); }).join('') + '</div></div>';
      var secColors = '<div class="nb-sec"><h3>' + lc('sparkles', 15) + ' Farben <small>Sitze, Fassade, Lichtband</small></h3><div class="nb-row">' + nbSeg('col', d.col, [['verein', '<span class="nb-sw" style="background:' + clubC[0] + '"></span> Vereinsfarben'], ['tausch', '<span class="nb-sw" style="background:' + clubC[1] + '"></span> Zweitfarbe zuerst'], ['frei', 'Eigene Farben']]) + '</div>' +
        (d.col === 'frei' ? '<div class="nb-row"><span class="nb-col">Hauptfarbe <input type="color" value="' + d.c1 + '" data-chg="nbSet" data-k="c1"></span><span class="nb-col">Akzent <input type="color" value="' + d.c2 + '" data-chg="nbSet" data-k="c2"></span></div>' : '') + '</div>';
      var secName = '<div class="nb-sec"><h3>' + lc('pencil', 15) + ' Name</h3><div class="nb-row"><input class="nb-name" type="text" maxlength="40" placeholder="' + esc(c.stadiumName) + ' (bisheriger Name)" value="' + esc(d.name) + '" data-chg="nbSet" data-k="name" aria-label="Name ' + (HB ? 'der neuen Halle' : 'des neuen Stadions') + '"></div>' + (c.namingUntil ? '<p class="muted small" style="margin:4px 0 0">Das Namensrecht läuft noch bis ' + c.namingUntil + ' – der eigene Name gilt danach.</p>' : '') + '</div>';
      var secPace = '<div class="nb-sec"><h3>' + lc('timer', 15) + ' Bauweise</h3>' + nbSeg('pace', d.pace, [['normal', 'Normal'], ['express', 'Express', '25 % teurer, ein Viertel schneller fertig']]) + '</div>';
      // Assistent in vier Schritten: Design → Tribünen → Farben & Name → Übersicht (Vorschau rechts immer sichtbar)
      var step = Math.max(1, Math.min(4, +U.nbStep || 1)), ST = [[1, 'Design'], [2, 'Tribünen'], [3, 'Farben & Name'], [4, 'Übersicht']], LK = SPx.lookK(d.look) || {};
      var bar = '<div class="nb-steps">' + ST.map(function (x) { return '<button class="nb-step' + (x[0] === step ? ' on' : '') + (x[0] < step ? ' done' : '') + '" data-act="nbStep" data-k="' + x[0] + '"><i>' + (x[0] < step ? '✓' : x[0]) + '</i>' + x[1] + '</button>'; }).join('') + '</div>';
      var hero = '<div class="nb-hero"><img src="img/designs/' + esc(d.look) + '.jpg" alt="" onerror="this.style.display=\'none\'"><div><small>Gewähltes Design</small><b>' + esc(LK.n || '') + '</b><span>' + esc(LK.d || '') + '</span></div></div>';
      var TNn = function (t) { return (SPx.TYPES[t] || {}).n || t; };
      var over = '<div class="nb-sec"><h3>' + lc('circle-check', 15) + ' Übersicht</h3>' + hero + '<table class="nb-over"><tbody>' +
        SPx.NB_AREAS.map(function (a) { var l = d[a.k] || []; return '<tr><th>' + esc(a.n) + '</th><td>' + (l.length ? l.map(TNn).join(' · ') : '<span class="muted">keine Tribüne</span>') + '</td><td>' + R.fmtNum(q.areas[a.k] || 0) + '</td></tr>'; }).join('') +
        '<tr><th>Farben</th><td colspan="2"><span class="nb-sw" style="background:' + col[0] + '"></span> <span class="nb-sw" style="background:' + col[1] + '"></span></td></tr><tr><th>Name</th><td colspan="2">' + esc(q.n) + '</td></tr><tr><th>Bauweise</th><td colspan="2">' + (d.pace === 'express' ? 'Express' : 'Normal') + ' · ' + q.weeks + ' Wochen</td></tr></tbody></table></div>';
      // Vorbereitung vor dem Spatenstich: Machbarkeitsstudie und Fanforum (freiwillig)
      var pr = c.nbPrep || {}, sc = SPx.nbStudyCost(st, c), fcst = SPx.nbFansCost(st, c);
      var prep = '<div class="nb-sec"><h3>' + lc('circle-check', 15) + ' Vorbereitung <small>freiwillig, vor dem Spatenstich</small></h3><div class="nb-prep">' +
        '<div class="mx-it"><b>📐 Machbarkeitsstudie</b><div class="small muted">Gutachter prüfen Kosten, Verkehr und Lärm. Senkt das Risiko von Anwohnerprotesten und stärkt die Position vor Gericht.</div>' +
        (pr.study ? '<div class="small" style="margin-top:6px">Protestrisiko: <b class="' + (pr.study.risk >= 35 ? 'neg' : 'pos') + '">' + pr.study.risk + ' %</b> · ' + esc(pr.study.tip) + '</div>' : '<button class="sm" style="margin-top:6px" data-act="nbStudy"' + (c.cash < sc || !can ? ' disabled' : '') + '>Studie beauftragen · ' + money(sc) + '</button>') + '</div>' +
        '<div class="mx-it"><b>📣 Fans einbeziehen</b><div class="small muted">Fanforum mit Fanclubs und Kurve: Wünsche sammeln, Pläne vorstellen. Stärkt Fanvertrauen und Vorfreude.</div>' +
        (pr.fans ? '<div class="small" style="margin-top:6px">Zustimmung der Fans: <b class="' + (pr.fans.support >= 60 ? 'pos' : 'neg') + '">' + pr.fans.support + ' %</b>' + (pr.fans.support < 60 ? ' · Mehr Stehplätze hinter den Toren würden die Kurve überzeugen.' : '') + '</div>' : '<button class="sm" style="margin-top:6px" data-act="nbFans"' + (c.cash < fcst || !can ? ' disabled' : '') + '>Fanforum veranstalten · ' + money(fcst) + '</button>') + '</div></div></div>';
      f = step === 1 ? hero + secDesign : step === 2 ? secPreset + secRanks : step === 3 ? secColors + secName + secPace : over + prep;
      var nav = '<div class="nb-nav">' + (step > 1 ? '<button data-act="nbStep" data-k="' + (step - 1) + '">← Zurück</button>' : '<span></span>') + (step < 4 ? '<button class="primary" data-act="nbStep" data-k="' + (step + 1) + '">Weiter: ' + ST[step][1] + ' →</button>' : '') + '</div>';
      f = bar + f + nav;
      // Zusammenfassung und Vorschau
      var P = q.parts, tot = Math.max(1, P.steh + P.sitz + P.business + P.loge), TC = SM && SM.TYPE_COL ? SM.TYPE_COL : {};
      var mix = '<div class="nb-mix">' + ['steh', 'sitz', 'business', 'loge'].map(function (k) { return P[k] ? '<i style="width:' + (P[k] / tot * 100).toFixed(1) + '%;background:' + (TC[k] || '#888') + '" title="' + SPx.TYPES[k].n + '"></i>' : ''; }).join('') + '</div><div class="splan-legend small">' + ['steh', 'sitz', 'business', 'loge'].filter(function (k) { return P[k]; }).map(function (k) { return '<span><i style="background:' + (TC[k] || '#888') + '"></i>' + SPx.TYPES[k].n + ' ' + R.fmtNum(P[k]) + '</span>'; }).join('') + '</div>';
      var pm = SM ? SM.build(c, { plan: q.plan }) : null;
      var right = '<div class="nb-prev">' + (pm && S3 && S3.host ? S3.host(step === 2 ? 'nbprevIn' : 'nbprev', { kind: 'lite', model: pm, cam: step === 2 ? 'vorschau' : 'aussen', noRoof: step === 2, interactive: true, ratio: '16/10', resetView: false, fallback: '<div class="splan-wrap">' + SM.planSVG(pm) + '</div>' }) : '') +
        '<div class="nb-sum"><div><span>Kapazität</span><b>' + R.fmtNum(q.cap) + '</b> <small class="' + (q.cap >= cap0 ? 'pos' : 'neg') + '">' + (q.cap >= cap0 ? '+' : '') + R.fmtNum(q.cap - cap0) + '</small></div><div><span>Ränge (höchste Tribüne)</span><b>' + q.ranks + '</b></div><div><span>Gesamtkosten</span><b>' + money(q.cost) + '</b></div><div><span>Anzahlung jetzt</span><b class="' + (afford ? '' : 'neg') + '">' + money(q.down) + '</b></div><div><span>Bauzeit</span><b>' + q.weeks + ' Wochen</b></div><div><span>Rate pro Woche</span><b>' + money(Math.round((q.cost - q.down) / q.weeks)) + '</b></div></div>' + mix + (q.smaller ? '<p class="small warn" style="margin:6px 0 0">Kleiner als heute (' + R.fmtNum(cap0) + ' Plätze).</p>' : '') +
        (step === 2 ? '<p class="muted small" style="margin:6px 0 0">Innenraum ohne Dach – darunter die Blockaufteilung aller Tribünen.</p>' : '') + ((step === 2 || step === 4) && pm && SM.planSVG ? '<div class="splan-wrap">' + SM.planSVG(pm) + '</div>' : '') +
        (step < 4 ? '<p class="muted small" style="margin:8px 0 0">Beauftragen im letzten Schritt (Übersicht).</p></div>' : '<button class="primary big-build" style="margin-top:10px;width:100%" data-act="nbStart" data-k="custom"' + (afford && can ? '' : ' disabled title="' + (can ? 'Nicht genug Geld für die Anzahlung' : 'Keine Befugnis') + '"') + '>🏗️ ' + esc(q.n) + ' beauftragen · ' + money(q.cost) + '</button>' + (afford ? '' : '<p class="small neg" style="margin:6px 0 0">Für die Anzahlung fehlen ' + money(q.down - c.cash) + '.</p>') + '</div>');
      return '<div class="panel"><h2>' + lc('hammer', 17) + ' Neubau planen</h2>' + head + '<div class="nb-grid"><div>' + f + '</div>' + right + '</div></div>';
    }
    // Reiter „Bauform“: Umbau der jetzigen Spielstätte ohne Neubau
    function facadePanel(st, c) {
      var SPx = R.stadium, can = U.can ? U.can('business') : true, clubC = [c.colors && c.colors[0] || '#1d4ed8', c.colors && c.colors[1] || '#ffffff'], curLook = SPx.lookOf(c);
      var card = function (x) { var on = x.k === curLook, fc = SPx.facadeCost(st, c, x.k), dis = on || !can || c.cash < fc || c.newBuild; return '<button class="nb-look' + (on ? ' on' : '') + '" data-act="facadeSet" data-k="' + x.k + '"' + (dis ? ' disabled' : '') + '>' + U.lookSvg(x.k, clubC[0], clubC[1]) + '<b>' + esc(x.n) + '</b><span>' + esc(x.d) + '</span><span class="nb-price">' + (on ? 'aktuell' : (SPx.facadeKind(c, x.k) === 'fassade' ? 'Fassadenmodernisierung · ' : 'Komplettumbau · ') + money(fc)) + '</span></button>'; };
      return '<div class="panel"><h2>' + lc('building-2', 17) + ' Bauform ' + (HB ? 'der Halle' : 'des Stadions') + ' umbauen</h2><p class="muted small" style="margin-top:0">Neues Design für Fassade, Dach und Tragwerk – Ränge, Plätze und Ausbau bleiben, wie sie sind. Gleiche Grundform: <b>Fassadenmodernisierung</b> (günstiger), andere Grundform: <b>Komplettumbau</b> der Hülle. Aktuell: <b>' + esc((SPx.lookK(curLook) || {}).n || '') + '</b>' + (c.newBuild ? ' · Während eines Neubaus nicht möglich.' : '') + '</p><div class="nb-looks">' + SPx.LOOKS.map(card).join('') + '</div></div>';
    }
    if (U.STADIUM_TABS && U.stadiumTabBody) { // Reiter-Schnittstelle des Bildschirms (ANPFIFF)
      if (!U.STADIUM_TABS.some(function (x) { return x[0] === 'neubau'; })) U.STADIUM_TABS.push(['neubau', 'Neubau']);
      U.stadiumTabBody.neubau = function (st, c) { return nbPanel(st, c); };
      if (!U.STADIUM_TABS.some(function (x) { return x[0] === 'bauform'; })) U.STADIUM_TABS.splice(U.STADIUM_TABS.length - 1, 0, ['bauform', 'Bauform']);
      U.stadiumTabBody.bauform = function (st, c) { return facadePanel(st, c); };
    } else U.screens.stadion = function () { // ANWURF: Reiter steht im Bildschirm selbst (data-tab="neubau"); ältere Fassung: unter dem Plan
      var h = baseStad.apply(this, arguments), st = U.st, c = U.club(), tab = (U.p && U.p.tab) || 'plan'; if (!c) return h;
      var hasTab = h.indexOf('data-tab="neubau"') >= 0;
      if (hasTab ? tab === 'neubau' : tab === 'plan') return h + '<div style="margin-top:' + (hasTab ? 0 : 14) + 'px">' + nbPanel(st, c) + '</div>';
      if (hasTab && tab === 'bauform') return h + facadePanel(st, c);
      return h;
    };
  // Vorschaubilder der Architekturdesigns (Seitenansicht, 120×46)
  U.lookSvg = function (k, c0, c1) {
    if (/^[SH]\d\d$/.test(k) && !U.lookSvg.noImg) return '<img class="nb-look-img" src="img/designs/' + k + '.jpg" alt="" loading="lazy" onerror="this.outerHTML=RFM.ui.lookSvgRaw(\'' + k + '\',\'' + c0 + '\',\'' + c1 + '\')">'; // Vorlagenbild des Designs
    return U.lookSvgRaw(k, c0, c1);
  };
  U.lookSvgRaw = function (k, c0, c1) {
    var W = '<svg viewBox="0 0 120 46" xmlns="http://www.w3.org/2000/svg">', s = '', G = '#475569', GL = '#3b6a96', WH = '#eef1f4', MT = '#b3bcc7';
    var rect = function (x, y, w, h, f, o) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (o ? ' opacity="' + o + '"' : '') + '/>'; };
    var line = function (d, c, w) { return '<path d="' + d + '" fill="none" stroke="' + c + '" stroke-width="' + (w || 1) + '"/>'; };
    var vlines = function (x0, x1, y0, y1, st, c) { var r = ''; for (var x = x0; x <= x1; x += st) r += rect(x, y0, 0.8, y1 - y0, c || '#cbd5e1'); return r; };
    var D = {
      S01: rect(16, 22, 88, 18, '#1f2d44') + rect(16, 29, 88, 1.6, c0) + rect(12, 19, 96, 4, WH) + [10, 110].map(function (x) { return rect(x - 1.5, 3, 3, 37, WH) + line('M' + x + ' 6 L' + (x < 60 ? 40 : 80) + ' 20 M' + x + ' 9 L' + (x < 60 ? 26 : 94) + ' 20', '#cbd5e1', 0.7); }).join(''),
      S02: '<path d="M10 40 Q8 26 20 18 Q60 8 100 18 Q112 26 110 40Z" fill="' + c0 + '" opacity=".85"/>' + [20, 32, 44, 56, 68, 80, 92].map(function (x) { return line('M' + x + ' 18 L' + (x + 8) + ' 40 M' + (x + 8) + ' 18 L' + x + ' 40', '#fff', 0.5); }).join(''),
      S03: rect(16, 20, 88, 20, '#2b2f36') + vlines(18, 102, 20, 40, 8, c0) + rect(14, 18, 92, 3, '#3a414d') + [14, 60, 106].map(function (x) { return rect(x - 1.8, 2, 3.6, 38, c0) + line('M' + x + ' 5 L' + (x + 14) + ' 19 M' + x + ' 5 L' + (x - 14) + ' 19', '#e2e8f0', 0.6); }).join(''),
      S04: '<path d="M10 40 L12 22 Q60 14 108 22 L110 40Z" fill="' + GL + '"/>' + '<path d="M8 22 Q60 12 112 22 L112 25 Q60 16 8 25Z" fill="' + WH + '"/>' + [14, 34, 54, 74, 94, 106].map(function (x) { return line('M' + x + ' 40 L' + (x + 2) + ' 6', WH, 1.4) + line('M' + (x + 2) + ' 6 L' + (x + 12) + ' 20', '#94a3b8', 0.5); }).join(''),
      S05: rect(16, 22, 88, 18, WH) + [20, 36, 52, 68, 84].map(function (x) { return rect(x, 25, 10, 13, c0); }).join('') + rect(14, 19, 92, 4, '#dfe5ec') + [10, 110].map(function (x) { return '<path d="M' + (x - 3) + ' 40 L' + (x - 2) + ' 6 L' + (x + 2) + ' 6 L' + (x + 3) + ' 40Z" fill="' + WH + '"/>' + rect(x - 2, 3, 4, 3, '#fde68a'); }).join('') + [30, 50, 70, 90].map(function (x) { return rect(x, 10, 0.6, 9, '#94a3b8') + rect(x + 0.6, 10, 5, 3, c0); }).join(''),
      S06: rect(12, 18, 96, 22, '#dcd3c3') + vlines(14, 106, 18, 40, 6, '#bfb5a4') + rect(10, 16, 100, 3, '#9aa3ad') + rect(8, 14, 104, 2, '#cfd6de'),
      S07: rect(14, 22, 92, 18, '#1f2d44') + rect(14, 30, 92, 2, c0) + '<path d="M12 22 Q60 2 108 22Z" fill="' + MT + '"/>' + [30, 45, 60, 75, 90].map(function (x) { return line('M' + x + ' ' + (22 - 14 * Math.sin(Math.PI * (x - 12) / 96)) + ' L' + x + ' 22', '#8b95a1', 0.6); }).join(''),
      S08: '<path d="M10 40 L12 20 Q60 12 108 20 L110 40Z" fill="#394150"/>' + [16, 26, 36, 46, 56, 66, 76, 86, 96].map(function (x) { return line('M' + x + ' 20 L' + (x + 10) + ' 32 M' + (x + 10) + ' 20 L' + x + ' 32', '#d3dae3', 0.6); }).join('') + rect(11, 32, 98, 2, c0) + rect(12, 34, 96, 6, GL),
      S09: rect(16, 20, 88, 20, '#9a5a40') + [22, 38, 54, 70, 86].map(function (x) { return '<path d="M' + x + ' 40 L' + x + ' 28 A5 5 0 0 1 ' + (x + 10) + ' 28 L' + (x + 10) + ' 40Z" fill="#2c3440" stroke="#ece6da" stroke-width="1"/>'; }).join('') + rect(14, 18, 92, 3, '#a8a29e') + [12, 108].map(function (x) { return rect(x, 4, 0.8, 36, '#94a3b8') + rect(x + 0.8, 4, 7, 4, c0); }).join(''),
      S10: rect(14, 24, 92, 16, GL) + vlines(16, 104, 24, 40, 6) + '<path d="M8 24 Q30 10 60 20 T112 16 L112 20 Q86 22 60 24 T8 28Z" fill="' + WH + '"/>' + line('M8 28 Q30 22 60 24 T112 20', c0, 1.4),
      H01: rect(14, 18, 92, 22, MT) + vlines(16, 104, 18, 40, 3, '#9ea7b1') + rect(14, 30, 92, 6, '#9a6b3d') + rect(12, 16, 96, 3, '#3a414d') + [30, 50, 70, 90].map(function (x) { return rect(x - 5, 14, 10, 2, GL); }).join(''),
      H02: rect(14, 18, 92, 22, MT) + rect(30, 20, 60, 20, GL) + vlines(30, 90, 20, 40, 6) + rect(12, 16, 96, 3, MT) + [40, 60, 80].map(function (x) { return rect(x - 6, 13, 12, 3, '#9fc0dd'); }).join('') + rect(40, 30, 40, 1.4, '#334155'),
      H03: '<path d="M12 40 L12 26 Q12 22 18 22 L102 22 Q108 22 108 26 L108 40Z" fill="#1f2d44"/>' + rect(12, 30, 96, 1.6, c0) + rect(12, 32, 96, 8, GL) + '<path d="M10 23 Q60 6 110 23Z" fill="' + MT + '"/>' + [25, 40, 55, 70, 85, 100].map(function (x) { return line('M60 9 L' + x + ' 22', '#8b95a1', 0.5); }).join(''),
      H04: rect(14, 24, 92, 16, GL) + rect(14, 30, 92, 1.4, c0) + '<path d="M12 24 Q60 12 108 24Z" fill="' + WH + '"/>' + line('M4 40 Q60 -28 116 40', WH, 3) + [30, 45, 60, 75, 90].map(function (x) { return line('M' + x + ' ' + (x === 60 ? 6 : x === 45 || x === 75 ? 8 : 13) + ' L' + x + ' 18', '#94a3b8', 0.5); }).join(''),
      H05: '<path d="M10 40 L12 22 Q60 14 108 22 L110 40Z" fill="#394150"/>' + [14, 24, 34, 44, 54, 64, 74, 84, 94].map(function (x) { return line('M' + x + ' 22 L' + (x + 12) + ' 38 M' + (x + 12) + ' 22 L' + x + ' 38', c0, 0.8); }).join('') + '<path d="M10 22 Q60 10 110 22Z" fill="' + WH + '"/>',
      H06: rect(10, 28, 100, 12, '#2c3440') + vlines(12, 108, 28, 40, 6, c0) + rect(10, 27, 100, 2, c0) + '<path d="M10 28 Q60 -6 110 28Z" fill="' + MT + '"/>' + [25, 40, 60, 80, 95].map(function (x) { return line('M60 6 Q' + (60 + (x - 60) * 0.8) + ' 10 ' + x + ' 27', '#7c8796', 0.5); }).join('') + rect(56, 4, 8, 3, '#9fc0dd'),
      H07: rect(14, 14, 92, 26, '#e5e9ee') + [0, 1, 2, 3, 4, 5, 6, 7].map(function (i) { var x = 14 + i * 11.5; return '<path d="M' + x + ' 14 L' + (x + 11.5) + ' 14 L' + (x + (i % 2 ? 0 : 11.5)) + ' 40Z" fill="' + (i % 3 ? '#5f7fa3' : c0) + '"/>'; }).join('') + rect(12, 12, 96, 2.5, '#3a414d'),
      H08: rect(14, 22, 92, 18, GL) + vlines(16, 104, 22, 40, 6) + '<path d="M12 22 Q60 4 108 22Z" fill="' + MT + '"/>' + [24, 36, 48, 60, 72, 84, 96].map(function (x) { return line('M' + x + ' ' + (22 - 18 * Math.sin(Math.PI * (x - 12) / 96)) + ' L' + x + ' 22', '#8b95a1', 0.5); }).join(''),
      H09: '<path d="M10 40 L10 24 Q60 14 110 24 L110 40Z" fill="#2b4466"/>' + [28, 32, 36].map(function (y) { return line('M10 ' + y + ' L110 ' + y, c0, 1); }).join('') + '<path d="M8 24 Q60 6 112 24Z" fill="#3a414d"/>',
      H10: '<path d="M10 40 L10 24 Q30 14 60 22 T110 18 L110 40Z" fill="' + GL + '"/>' + [27, 32, 37].map(function (y) { return line('M10 ' + y + ' Q30 ' + (y - 8) + ' 60 ' + (y - 1) + ' T110 ' + (y - 5), c0, 1); }).join('') + '<path d="M8 24 Q30 10 60 18 T112 14 L112 17 Q86 12 60 21 T8 26Z" fill="' + WH + '"/>'
    };
    s = D[k] || rect(16, 22, 88, 18, G);
    return W + s + rect(0, 40, 120, 6, '#2f5d3a') + '</svg>';
  };
    U.acts.nbStudy = function () { var r = R.stadium.nbStudy(U.st, U.club()); if (!r.ok) U.toast(r.why); else U.toast('Studie liegt vor: Protestrisiko ' + r.study.risk + ' %'); U.render(); };
    U.acts.nbFans = function () { var r = R.stadium.nbFans(U.st, U.club()); if (!r.ok) U.toast(r.why); else U.toast('Fanforum: ' + r.fans.support + ' % Zustimmung'); U.render(); };
    U.acts.nbStep = function (d) { U.nbStep = Math.max(1, Math.min(4, +d.k || 1)); U.render(); };
    U.acts.s3dNight = function () { if (R.s3d && R.s3d.setNight) { R.s3d.setNight(!R.s3d.night()); U.render(); } };
    U.acts.nbPreset = function (d) { R.stadium.nbApplyPreset(U.club(), d.k); U.render(); };
    U.acts.nbRank = function (d) { var c = U.club(); if (d.v === 'add') R.stadium.nbRankAdd(c, d.k); else R.stadium.nbRankDel(c, d.k); U.render(); };
    U.acts.nbLook = function (d) { var dr = R.stadium.nbDraft(U.club()); if (R.stadium.lookK(d.k)) dr.look = d.k; U.render(); };
    U.acts.facadeSet = function (d) { var c = U.club(), r = R.stadium.setFacade(U.st, c, d.k); if (U.toast) U.toast(r.ok ? (r.kind === 'fassade' ? 'Fassade modernisiert: ' : 'Komplettumbau: ') + R.stadium.lookK(d.k).n + ' (' + R.fmtMoney(r.cost) + ')' : r.why); U.render(); };
    U.acts.nbType = function (d) { R.stadium.nbRankType(U.club(), d.k, +d.i, d.v); U.render(); };
    U.acts.nbSet = function (d, el) {
      var c = U.club(), dr = R.stadium.nbDraft(c), k = d.k, v = el && (el.tagName === 'INPUT' || el.tagName === 'SELECT') ? el.value : d.v;
      if (k === 'name') dr.name = String(v || '').trim().slice(0, 40);
      else if (k === 'col' || k === 'c1' || k === 'c2' || k === 'pace') dr[k] = v;
      R.stadium.nbDraft(c); U.render();
    };
    U.acts.nbStart = function (d) {
      var st = U.st, c = U.club(), o = d.k === 'custom' ? R.stadium.nbQuote(st, c) : R.stadium.newBuildOptions(st, c).filter(function (x) { return x.k === d.k; })[0]; if (!o) return;
      U.confirm('Neubau beauftragen', esc(o.n) + ': ' + R.fmtNum(o.cap) + ' Plätze für ' + money(o.cost) + '. Anzahlung jetzt ' + money(o.down) + ', danach ' + o.weeks + ' Wochen lang wöchentliche Raten. Fortfahren?', function () { var r = R.stadium.startNewBuild(st, c, d.k); if (!r.ok) { U.toast(r.why); return; } U.autosave(); U.render(); U.toast('Spatenstich! Der Neubau hat begonnen.'); });
    };
  }

  // ---------- Vereinsgedächtnis ----------
  U.screens.mxgedaechtnis = function () {
    var st = U.st, mx = MX.ensure(st), f = (U.p && U.p.tab) || 'alle', h = '<h1>' + lc('book-open', 22) + ' Vereinsgedächtnis</h1>';
    var seas = mx.hist.seasons.slice().reverse();
    h += '<div class="grid g2"><div class="panel"><h2>Saisons unter deiner Leitung</h2>' + (seas.length ? '<div class="mx-scroll"><table class="t small mx-tbl"><tr><th>Saison</th><th>Verein</th><th class="num">Platz</th><th class="mx-hide-s">Bester Spieler</th></tr>' + seas.map(function (s) { return '<tr><td>' + s.s + '</td><td>' + esc(s.club || '') + '</td><td class="num">' + (s.pos || '–') + '</td><td class="mx-hide-s">' + esc(s.top ? s.top.n + ' (' + s.top.g + (HB ? ' Tore' : ' Tore') + ')' : '') + '</td></tr>'; }).join('') + '</table></div>' : '<p class="muted small">Die erste Saison läuft.</p>') + '</div>';
    var leg = MX.legends(st);
    h += '<div class="panel"><h2>Legenden & Rekorde</h2>' + (leg.length ? '<ul class="small">' + leg.slice(0, 10).map(function (l) { return '<li><b>' + esc(l.n) + '</b> – ' + l.seasons + ' Saisons, ' + l.apps + ' Spiele, ' + l.goals + ' Tore' + (l.hg ? ', Eigengewächs' : '') + (l.nt ? ', ' + l.nt + ' Länderspiele' : '') + '</li>'; }).join('') + '</ul>' : '<p class="muted small">Noch keine Vereinslegenden.</p>') +
      (mx.hist.records.unbeaten ? '<p class="small">Längste Serie ohne Niederlage: ' + mx.hist.records.unbeaten.v + ' Spiele (' + mx.hist.records.unbeaten.s + ')</p>' : '') +
      (mx.hist.titles.length ? '<p class="small"><b>Titel & Meilensteine:</b> ' + mx.hist.titles.map(function (t) { return esc(t.t) + ' (' + t.s + ')'; }).join(', ') + '</p>' : '') +
      (mx.hist.youthSales.length ? '<p class="small"><b>Verkaufte Eigengewächse:</b> ' + mx.hist.youthSales.slice(-8).map(function (y) { return esc(y.name) + ' (' + money(y.fee) + ')'; }).join(', ') + '</p>' : '') +
      (mx.hist.builds.length ? '<p class="small"><b>Bauprojekte:</b> ' + mx.hist.builds.map(function (b) { return esc(b.n) + ' (' + b.s + ')'; }).join(', ') + '</p>' : '') +
      (mx.hist.moves.length ? '<p class="small"><b>Stationen:</b> ' + mx.hist.moves.map(function (x) { return esc(x.fromName) + ' → ' + esc(x.toName) + ' (' + x.s + ')'; }).join(', ') + '</p>' : '') + '</div></div>';
    h += '<div class="panel" style="margin-top:12px"><h2>Chronik</h2>' + seg('mxgedaechtnis', f, [['alle', 'Alle'], ['wichtig', 'Nur Wichtiges']]) + '<ul class="mx-chron" style="list-style:none;padding:0;margin:0">' + mx.chron.filter(function (c) { return f !== 'wichtig' || c.imp >= 2; }).slice(0, 80).map(function (c) { return '<li><span class="ic">' + esc(c.ic) + '</span><div><b>' + esc(c.ti) + '</b> <span class="muted small">' + c.s + ', Woche ' + c.w + '</span><div class="small">' + esc(c.x) + '</div></div></li>'; }).join('') + '</ul></div>';
    return h;
  };

  // ---------- Privatleben ----------
  function kidSport(st, k, a) {
    var p = MX.kidPlayer ? MX.kidPlayer(st, k) : null, sp = HB ? 'Handball' : 'Fußball';
    if (p) { var oc = st.clubs[p.clubId], own = !st.manager.unemployed && p.clubId === st.manager.clubId; return '<div class="small" style="margin-top:3px">' + (p.youth ? '🎽 Nachwuchs' : '⭐ Profi') + (oc ? ' · ' + esc(oc.name) : '') + ' · ' + esc(p.pos) + ' · Stärke <b>' + p.ovr + '</b> / Potenzial ' + p.pot + (own ? ' · <a href="#" data-act="playerInfo" data-id="' + esc(p.id) + '">Profil</a>' : '') + (own && p.youth && p.ovr >= 55 ? ' · <span class="pos">bereit für einen Blick nach oben</span>' : '') + '</div>'; }
    if (k.g !== 'a' && a >= 5 && MX.kidFoot && MX.kidFoot(k) >= 40) return '<div class="muted small" style="margin-top:3px">👟 spielt ' + sp + (k.elsewhere ? ' bei einem anderen Verein' : ' im Heimatverein') + (a >= 13 && MX.kidFoot(k) >= 55 && !k.yAsk ? ' · Scouts sind aufmerksam geworden' : '') + '</div>';
    return '';
  }
  U.screens.mxprivat = function () {
    var st = U.st, lf = MX.ensure(st).life, pt = lf.partner, part = U._mxPart || 'beziehung', sec = {}, h = '<h1>' + lc({ leben: 'heart-pulse', beziehung: 'heart', familie: 'house' }[part] || 'heart', 22) + ' ' + ({ leben: 'Mein Leben', beziehung: 'Partnerschaft & Kontakte', familie: 'Familie & Kinder' }[part] || 'Privatleben') + '</h1>' + resume(st); U._mxPart = null;
    sec.bef = '<div class="panel"><h2>Befinden</h2><table class="t small">' + row('Stress', lf.stress, null, true) + (R.mp ? row('Fitness', R.mp.fit(st)) : '') + (pt ? row('Beziehung zu ' + pt.name.split(' ')[0], pt.v) : '') + '</table><p class="muted small">Hoher Stress wirkt auf deine Ausstrahlung in der Kabine. Zeit für Privates senkt ihn – kostet aber Präsenz im Verein.</p></div>';
    sec.bez = '<div class="panel"><h2>Partnerschaft</h2>';
    if (pt) sec.bez += '<div class="lf-card">' + (U.ptBanner ? U.ptBanner(st, pt) : '') + '<div class="pt-head">' + (U.ptPortrait ? '<div class="pt-por" title="' + esc(pt.name) + '">' + U.ptPortrait(pt.look, 64, pt.name) + '</div>' : '') + '<div><h3>' + esc(pt.name) + '</h3><div class="muted small">' + esc(pt.job) + (lf.open ? ' · <b>🔓 Offene Beziehung</b>' : '') + '</div></div></div><div class="lf-stage">' + MX.LSTAGE.slice(1).map(function (s, i) { return '<span class="' + (i + 1 === pt.stage ? 'on' : i + 1 < pt.stage ? 'done' : '') + '">' + esc(s) + '</span>'; }).join('') + '</div></div>';
    else sec.bez += '<p class="muted small">Single. Begegnungen ergeben sich im Alltag, auf Auswärtsfahrten, bei Galas – oder per Nachricht über Instagram und Dating-Apps.</p>';
    var free = tick(st) - lf.lastDate >= 2;
    sec.bez += (pt ? '<p><button class="sm primary" data-act="mxDate" data-cid="' + esc(pt.id || '') + '"' + (free ? '' : ' disabled') + '>Gemeinsamen Abend planen</button> <button class="sm" data-act="mxTalk">' + lc('heart', 14) + ' Reden</button>' + (lf.open ? ' <button class="sm" data-act="mxOpenEnd">🔒 Offene Beziehung beenden</button>' : '') + ' <button class="sm ghost" data-act="mxBreakup">Beziehung beenden</button></p>' : '') + (!free ? '<p class="muted small">Der nächste freie Abend ist in einigen Tagen.</p>' : '') + '</div>';
    if (pt) { var pw = MX.pactState(st); sec.act = '<div class="panel" style="margin-top:12px"><h2>' + lc('calendar', 17) + ' Gemeinsame Unternehmungen <span class="muted small">(' + (MX.PACT_MAX - pw.n) + ' von ' + MX.PACT_MAX + ' diese Woche frei)</span></h2><div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(MX.PACTS).map(function (k) { var a = MX.PACTS[k], why = MX.pactBlock(st, k), lk = a.intr && (pt.intr || []).indexOf(a.intr) >= 0; return '<button class="sm' + (lk ? ' primary' : '') + '" data-act="mxPact" data-k="' + k + '"' + (why ? ' disabled title="' + esc(why) + '"' : (lk ? ' title="' + esc(pt.name.split(' ')[0]) + ' mag das"' : '')) + '>' + a.ic + ' ' + esc(a.n) + '</button>'; }).join('') + '</div><p class="muted small">Hervorgehoben: Dinge, die ' + esc(pt.name.split(' ')[0]) + ' besonders mag. Wiederholungen wirken schwächer; Reisen und Urlaub senken den Stress deutlich.</p></div>'; }
    var cs = (lf.cands || []).slice().sort(function (a, b) { return (b.aff ? 1 : 0) - (a.aff ? 1 : 0) || (b.stage || 0) - (a.stage || 0); });
    sec.kon = '<div class="panel" style="margin-top:12px"><div class="row between" style="align-items:center;flex-wrap:wrap;gap:8px"><h2 style="margin:0">Kontakte</h2><div class="row" style="gap:6px"><button class="sm" data-act="mxOut"' + (MX.outFree(st) ? '' : ' disabled') + '>' + lc('sparkles', 14) + ' Ausgehen</button><button class="sm" data-act="mxApp"' + (MX.appFree(st) ? '' : ' disabled') + '>' + lc('heart', 14) + ' Dating-App' + (pt ? ' (heimlich)' : '') + '</button></div></div>' + (!MX.outFree(st) || !MX.appFree(st) ? '<p class="muted small" style="margin:4px 0 0">Ausgehen und die Dating-App gehen je einmal pro Woche.</p>' : '') + '<div style="margin-top:10px"></div>' + (cs.length ? cs.map(function (x) {
      var tag = x.aff ? '🤫 heimliche Beziehung' : x.open ? '🔓 offene Beziehung · ' + (x.dates || 0) + ' Treffen' : x.casual ? '🤝 lockere Affäre (abgesprochen)' : (x.stage || 0) >= 1 ? 'Dating · ' + (x.dates || 0) + ' Treffen' : 'Nummer getauscht';
      return '<div class="cx-row" style="margin-bottom:8px;align-items:center;gap:10px">' + (U.ptPortrait ? '<div class="pt-por" title="' + esc(x.name) + '">' + U.ptPortrait(x.look || null, 40, x.name) + '</div>' : '') + '<div style="flex:1"><b>' + esc(x.name) + '</b> <span class="muted small">' + tag + ' · ' + esc(x.job) + (MX.CSRC[x.src || x.where] ? ' · ' + MX.CSRC[x.src || x.where] : '') + (x.intr ? ' · mag ' + esc(x.intr.join(', ')) : '') + '</span>' + U.bar(x.v, 100) + '</div>' +
        '<button class="sm" data-act="mxChat" data-cid="' + esc(x.id || '') + '">' + lc('mail', 14) + ' Schreiben</button>' +
        '<button class="sm" data-act="mxDate" data-cid="' + esc(x.id || '') + '"' + (free ? '' : ' disabled') + '>' + ((x.stage || 0) >= 1 ? 'Date' : 'Einladen') + '</button>' + (x.aff ? '<button class="sm" data-act="mxAffOff" data-cid="' + esc(x.id) + '" title="Die Beziehung mit ' + esc(pt ? pt.name : '') + ' endet">Offiziell machen</button>' : '') + '<button class="sm ghost" data-act="mxCandEnd" data-cid="' + esc(x.id || '') + '">Beenden</button></div>';
    }).join('') : '<p class="muted small">Gerade niemand in Sicht.</p>') + (!pt && MX.appOn && MX.appOn(st) ? '<p class="small muted">💘 Dein Dating-Profil ist online. <button class="sm ghost" data-act="mxAppDel">Profil löschen</button></p>' : '') + (pt && MX.appOn && MX.appOn(st) ? '<p class="small ' + (MX.appRisk(st) >= 0.06 ? 'neg' : 'muted') + '">💘 Dein Dating-Profil ist noch online' + (MX.appOn(st).single && !MX.appOn(st).pt ? ' (alter Account aus der Single-Zeit)' : ' (unter anderem Namen)') + ' · Entdeckungsrisiko: <b>' + (MX.appRisk(st) >= 0.12 ? 'hoch' : MX.appRisk(st) >= 0.06 ? 'mittel' : 'gering') + '</b> <button class="sm ghost" data-act="mxAppDel">Profil löschen</button></p>' : '') + (MX.affs(st).length && pt ? '<p class="small ' + (MX.affRisk(st) >= 0.06 ? 'neg' : 'muted') + '">Entdeckungsrisiko: <b>' + (MX.affRisk(st) >= 0.12 ? 'hoch' : MX.affRisk(st) >= 0.06 ? 'mittel' : 'gering') + '</b> · Heimlichkeit kostet Nerven. Fliegt es auf, drohen Trennung und Schlagzeilen – mit Folgen für dein Ansehen.</p>' : '') + '</div>';
    var kd = lf.kids || [], nwv = st.pc && st.pc.retired && st.pc.fin ? (st.pc.finalNw != null && !(R.mp && R.mp.finOn(st)) ? st.pc.finalNw : (R.pf && R.pf.netWorth ? Math.round(R.pf.netWorth(st)) : 0)) : null;
    sec.fam = (kd.length || lf.preg ? '<div class="panel"><h2>' + lc('house', 17) + ' Familie</h2>' + kd.map(function (k) { var a = Math.max(0, st.season - k.born); return '<div class="cx-row" style="margin-bottom:6px"><span class="cx-tile" style="--c:#14b8a6">' + (a < 3 ? '👶' : a < 12 ? '🧒' : '🧑') + '</span><div style="flex:1"><b>' + esc(k.name) + '</b><div class="muted small">' + (a ? a + (a === 1 ? ' Jahr' : ' Jahre') : 'unter 1 Jahr') + (k.pro ? '' : a >= 6 && a < 18 ? ' · Schulkind' : a >= 1 && a < 6 ? ' · Kita' : '') + '</div>' + kidSport(st, k, a) + (R.mp ? '<div class="row" style="gap:8px;align-items:center;margin-top:4px"><span class="muted small">Bindung</span><div style="flex:1">' + U.bar(R.mp.kidBond(k), 100) + '</div><button class="sm" data-act="mxKidTime" data-kid="' + esc(k.id) + '"' + (R.mp.kidFree(st, k) ? '' : ' disabled title="Gerade erst Zeit miteinander verbracht"') + '>' + lc('heart-pulse', 14) + ' Zeit verbringen</button></div>' : '') + (k.renamed ? '' : '<details class="small" style="margin-top:4px"><summary class="muted" style="cursor:pointer">Namen ändern (nur einmal möglich)</summary><div class="row" style="gap:6px;margin-top:6px"><input id="mkn_' + esc(k.id) + '" maxlength="24" placeholder="Neuer Vorname" style="flex:1;min-width:0"><button class="sm" data-act="mxKidName" data-kid="' + esc(k.id) + '">Übernehmen</button></div></details>') + '</div></div>'; }).join('') + (lf.preg ? '<p class="small">🤰 Ihr erwartet ' + (lf.preg.g ? (lf.preg.g === 'a' ? 'ein Mädchen' : 'einen Jungen') : 'ein Kind') + (lf.preg.name ? ' – Name: <b>' + esc(lf.preg.name) + '</b>' : '') + '. Noch etwa ' + Math.max(1, lf.preg.due - (st.tick || 0)) + ' Wochen.' + (lf.preg.name ? '' : ' <button class="sm" data-act="mxKidPick">Namen aussuchen</button>') + '</p>' : '') + '</div>' : '');
    sec.nw = (nwv != null ? '<div class="panel"><h2>' + lc('wallet', 17) + ' Privatvermögen</h2><p style="font-size:20px;margin:4px 0"><b>' + money(nwv) + '</b></p><p class="muted small">Aus deiner Spielerkarriere – Konten, Depot und Immobilien bleiben dir erhalten. ' + (R.mp && R.mp.finOn(st) ? 'Dein Managergehalt fließt hier ein – Details unter <a href="#" data-act="nav" data-s="pfin">Meine Finanzen</a>.' : '') + '</p></div>' : '');
    sec.ex = '';
    if (lf.exes.length) sec.ex = '<div class="panel" style="margin-top:12px"><h2>Frühere Beziehungen</h2><ul class="small">' + lf.exes.map(function (x) { return '<li>' + esc(x.name) + ' (' + x.s + ') – ' + esc(x.why || '') + '</li>'; }).join('') + '</ul></div>';
    var said = st.mx.mem.said.filter(function (x) { return /^(life_|talk_|prom_)/.test(x.k); }).slice(0, 8);
    sec.mem = '<div class="panel" style="margin-top:12px"><h2>' + lc('bookmark', 17) + ' Was du gesagt und versprochen hast</h2>' + (said.length ? '<ul class="small">' + said.map(function (x) { return '<li><b>' + esc(x.txt) + '</b> <span class="muted">– ' + esc(x.who || '') + ', Saison ' + x.s + ', Woche ' + x.w + '</span></li>'; }).join('') + '</ul>' : '<p class="muted small">Noch nichts, woran man dich erinnern könnte.</p>') + '</div>';
    var MPx = R.mp;
    sec.par = MPx ? '<div class="panel" style="margin-top:12px"><h2>' + lc('users', 17) + ' Eltern & Geschwister</h2>' + MPx.fam(st).map(function (f, i) { var fr = MPx.famFree(st, f.id); return '<div class="cx-row" style="margin-bottom:8px;align-items:center;gap:10px"><span class="cx-tile" style="--c:#14b8a6">🏡</span><div style="flex:1"><b>' + esc(f.name) + '</b> <span class="muted small">' + esc(f.rel) + (tick(st) - (f.last || 0) > 8 ? ' · lange nichts gehört' : '') + '</span>' + U.bar(f.v, 100) + '</div><button class="sm" data-act="mxFam" data-i="' + i + '"' + (fr ? '' : ' disabled title="Ihr habt gerade erst gesprochen"') + '>' + lc('mail', 14) + ' Melden</button></div>'; }).join('') + '<p class="muted small">Wer sich lange nicht meldet, entfremdet sich. Eltern und Geschwister sind ein guter Ausgleich, wenn der Job drückt.</p></div>' : '';
    if (MPx) { var lw = MPx.leisState(st);
      sec.leis = '<div class="panel" style="margin-top:12px"><h2>' + lc('sparkles', 17) + ' Freizeit & Ausgleich <span class="muted small">(' + (MPx.LEIS_MAX - lw.n) + ' von ' + MPx.LEIS_MAX + ' diese Woche frei)</span></h2><div class="row" style="gap:6px;flex-wrap:wrap">' + Object.keys(MPx.LEIS).map(function (k) { var a = MPx.LEIS[k], why = MPx.leisBlock(st, k); return '<button class="sm" data-act="mxLeis" data-k="' + k + '"' + (why ? ' disabled title="' + esc(why) + '"' : '') + '>' + a.ic + ' ' + esc(a.n) + (a.cost && MPx.finOn(st) ? ' <span class="muted">(' + money(a.cost) + ')</span>' : '') + '</button>'; }).join('') + '</div><p class="muted small">Sport hält dich fit – gute Fitness baut Stress von selbst ab. Fortbildung und Ehrenamt stärken deinen Ruf.</p></div>';
      sec.fr = '<div class="panel" style="margin-top:12px"><h2>' + lc('users', 17) + ' Freunde</h2>' + MPx.friends(st).map(function (f) { var fr = MX.cool(st, 'fr_' + f.id, 2); return '<div class="cx-row" style="margin-bottom:8px;align-items:center;gap:10px"><span class="cx-tile" style="--c:#a855f7">🫂</span><div style="flex:1"><b>' + esc(f.name) + '</b> <span class="muted small">' + esc(f.kind) + '</span>' + U.bar(f.v, 100) + '<div class="muted small">' + esc(f.note) + (f.v < 30 ? ' Ihr habt euch auseinandergelebt.' : '') + '</div></div><button class="sm" data-act="mxFriend" data-id="' + esc(f.id) + '"' + (fr ? '' : ' disabled title="Ihr habt euch gerade erst gesehen"') + '>Treffen</button></div>'; }).join('') + '</div>'; }
    if (part === 'leben') h += '<div class="grid g2">' + sec.bef + (sec.nw || '<div class="panel"><h2>' + lc('wallet', 17) + ' Finanzen</h2><p class="muted small">Ein Privatvermögen gibt es nur nach einer Spielerkarriere.</p></div>') + '</div>' + (sec.leis || '') + (sec.fr || '') + (sec.act || '') + sec.mem + sec.ex;
    else if (part === 'familie') h += (sec.fam || '<div class="panel"><p class="muted small">Noch keine Kinder.' + (pt ? ' Vielleicht ist das ja ein Thema für ein Gespräch mit ' + esc(pt.name.split(' ')[0]) + '.' : '') + '</p></div>') + (sec.par || '') + '<div style="margin-top:12px">' + sec.bez + '</div>';
    else h += '<div class="grid g2">' + sec.bez + sec.bef + '</div>' + (sec.act || '') + sec.kon + sec.ex;
    return h;
  };
  U.screens.mxleben = function () { U._mxPart = 'leben'; return U.screens.mxprivat(); };
  U.screens.mxfamilie = function () { U._mxPart = 'familie'; return U.screens.mxprivat(); };
  U.acts.mxKidName = function (d) { var st = U.st, el = document.getElementById('mkn_' + d.kid), v = el ? el.value : ''; if (!v.trim()) { U.toast('Bitte einen Vornamen eingeben.'); return; } if (!MX.setKidName(st, d.kid, v)) { U.toast('Der Name wurde schon einmal geändert.'); return; } U.toast('Neuer Name eingetragen.'); U.autosave(); U.render(); };
  U.acts.mxKidPick = function () { var st = U.st; if (!st.mx.life.preg) return; MX.start(st, 'life_kidname', {}, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxPressBg = function (d) { var st = U.st; if (!MX.cool(st, 'pbg' + d.id, 3)) return; MX.setCool(st, 'pbg' + d.id); MX.start(st, 'mx_pressbg', { jid: d.id }, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxNtFed = function () { var st = U.st; if (!MX.cool(st, 'ntFed', 4)) return; MX.setCool(st, 'ntFed'); MX.start(st, 'mx_ntfed', {}, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxDonate = function (d) { var st = U.st, r = MX.donate(st, d.k); if (!r.ok) { U.toast(r.why); return; } U.autosave(); U.render(); U.modal('Spende an die Fans', '<p>' + esc(r.txt) + '</p><p class="small">' + r.fx.map(function (c) { return '<span class="' + (c.pos ? 'pos' : c.neg ? 'neg' : '') + '">' + esc(c.t) + '</span>'; }).join(' · ') + '</p>', '<button class="primary" data-act="closeModal">OK</button>'); };
  U.acts.mxPact = function (d) { var st = U.st, r = MX.doPact(st, d.k); if (!r.ok) { U.toast(r.why); return; } U.autosave(); U.render(); U.modal(r.name, '<p>' + esc(r.txt) + '</p><p class="small">' + r.fx.map(function (c) { return '<span class="' + (c.pos ? 'pos' : c.neg ? 'neg' : '') + '">' + esc(c.t) + '</span>'; }).join(' · ') + '</p>', '<button class="primary" data-act="closeModal">OK</button>'); };
  U.acts.mxFam = function (d) { var st = U.st; if (!R.mp.famTalk(st, +d.i)) { U.toast('Ihr habt gerade erst gesprochen.'); return; } U.mxShow(); };
  U.acts.mxKidTime = function (d) { var st = U.st; if (!R.mp.kidTalk(st, d.kid)) { U.toast('Ihr habt gerade erst Zeit miteinander verbracht.'); return; } U.mxShow(); };
  U.acts.mxFriend = function (d) { var st = U.st; if (!R.mp.friendTalk(st, d.id)) { U.toast('Ihr habt euch gerade erst gesehen.'); return; } U.mxShow(); };
  U.acts.mxLeis = function (d) { var st = U.st, r = R.mp.doLeis(st, d.k); if (!r.ok) { U.toast(r.why); return; } U.autosave(); U.render(); U.modal(r.name, '<p>' + esc(r.txt) + '</p><p class="small">' + r.fx.map(function (c) { return '<span class="' + (c.pos ? 'pos' : c.neg ? 'neg' : '') + '">' + esc(c.t) + '</span>'; }).join(' · ') + '</p>', '<button class="primary" data-act="closeModal">OK</button>'); };
  U.acts.mxOpenEnd = function () { var st = U.st; if (!st.mx.life.partner || !st.mx.life.open) return; MX.start(st, 'life_open_end_me', {}, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxBreakup = function () { var st = U.st; if (!st.mx.life.partner) return; MX.start(st, 'life_breakup', {}, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxChat = function (d) { var st = U.st; if (!MX.cand(st, d.cid)) return; MX.start(st, 'mx_chat', { cid: d.cid }, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxDate = function (d) { var st = U.st; MX.start(st, 'life_date', d && d.cid ? { cid: d.cid } : {}, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxOut = function () { var st = U.st; if (!MX.outFree(st)) return; MX.start(st, 'life_out', {}, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxApp = function () { var st = U.st; if (!MX.appFree(st)) return; var cs = [1, 2, 3].map(function (i) { var c = MX.newCand(st, 'app' + i); c.where = 'app'; c.src = 'app'; return c; }); MX.start(st, 'life_app', { cands: cs }, { prio: 6, manual: 1 }); U.mxShow(); };
  U.acts.mxAppDel = function () { var st = U.st, lf = st.mx.life; if (lf.app) lf.app.on = false; U.toast('Dating-Profil gelöscht.'); U.autosave(); U.render(); };
  U.acts.mxCandEnd = function (d) { var st = U.st, x = MX.cand(st, d.cid); if (!x) return; U.confirm('Kontakt beenden', 'Den Kontakt zu ' + esc(x.name) + ' beenden?', function () { MX.candEnd(st, d.cid); U.autosave(); U.render(); }); };
  U.acts.mxAffOff = function (d) { var st = U.st, x = MX.cand(st, d.cid), pt = st.mx.life.partner; if (!x) return; U.confirm('Offiziell machen', 'Dich für ' + esc(x.name) + ' entscheiden? Die Beziehung mit ' + esc(pt ? pt.name : '') + ' endet.', function () { MX.affOfficial(st, d.cid); U.autosave(); U.render(); }); };
  U.acts.mxTalk = function () { var st = U.st; if (!MX.cool(st, 'lifeTalk', 2)) { U.toast('Ihr habt gerade erst lange geredet – gib dem Ganzen ein paar Tage.'); return; } MX.setCool(st, 'lifeTalk'); MX.start(st, 'life_partner_talk', st.mx.life.partner && st.mx.life.partner.crisis ? { topic: 'crisis' } : {}, { prio: 6, manual: 1 }); U.mxShow(); };
  // ---------- Trainingsansicht: Entwicklung der Mannschaft (Grafiken, Gewinner, Talente, Einflussfaktoren) ----------
  U.trainDevPanel = function (st, c) {
    if (!c) return '';
    var E = R.econ;
    var sq = W.squad(st, c.id); if (!sq.length) return '';
    var dv = c.devH || { h: [], p0: {} }, p0 = dv.s === st.season ? dv.p0 || {} : {};
    var f1 = function (v) { return (Math.round(v * 10) / 10).toFixed(1).replace('.', ','); }, sg = function (v) { return (v > 0.05 ? '+' : v < -0.05 ? '−' : '±') + f1(Math.abs(v)); };
    var cl = function (v) { return v > 0.05 ? 'pos' : v < -0.05 ? 'neg' : 'muted'; };
    var rows = sq.map(function (p) { var o = W.overallFor(p, p.pos); return { p: p, o: o, d: p0[p.id] != null ? o - p0[p.id] : 0, gap: Math.max(0, p.pot - o) }; });
    var byO = rows.slice().sort(function (a, b) { return b.o - a.o; }), half = byO.slice(0, Math.max(1, Math.ceil(byO.length / 2)));
    var avgO = R.avg(half, function (r) { return r.o; }), avgP = R.avg(half, function (r) { return Math.max(r.o, r.p.pot); });
    var sH = dv.h || [], base = dv.s === st.season && dv.h0 != null ? dv.h0 : (sH.length ? sH[0][1] : avgO), dAvg = avgO - base;
    var up = rows.filter(function (r) { return r.d >= 0.5; }).length, down = rows.filter(function (r) { return r.d <= -0.5; }).length;
    var lvl = E.level(c, 'training'), coachQ = c.coach ? c.coach.quality : 50;
    var trainQ = 0.8 + lvl.q * 0.08 + [-0.1, 0, 0.1][c.budgets.trainorg] + (coachQ - 50) * 0.003 + E.staffLvl(c, 'co') * 0.03, clim = Math.round(R.clamp((trainQ - 0.6) / 0.9 * 100, 0, 100));
    var kp = function (l, v, sub, cls) { return '<div class="panel tr-kpi"><span>' + l + '</span><b' + (cls ? ' class="' + cls + '"' : '') + '>' + v + '</b><em>' + sub + '</em></div>'; };
    var h = '<div class="sec-h">' + lc('trending-up', 16) + ' Entwicklung der Mannschaft <span style="margin-left:auto">Saison ' + st.season + '/' + String((st.season + 1) % 100).padStart(2, '0') + '</span></div>';
    h += '<div class="grid g4" style="margin-bottom:12px">' + kp('Stärke Stammkräfte', f1(avgO), '<span class="' + cl(dAvg) + '">' + sg(dAvg) + '</span> seit Saisonstart · bessere Hälfte des Kaders') + kp('Potenzial Stammkräfte', f1(avgP), 'Spielraum ' + f1(Math.max(0, avgP - avgO)) + ' Punkte') +
      kp('Verbessert · Abgebaut', up + ' · ' + down, 'Spieler mit mindestens 0,5 Punkten Veränderung') + kp('Entwicklungsklima', clim + ' <small>/ 100</small>', U.bar(clim, 100, clim >= 66 ? 'var(--ok)' : clim >= 40 ? 'var(--warn)' : 'var(--bad)')) + '</div>';
    // Grafiken: Wochenverlauf + Saisonvergleich
    var hv = (dv.h || []).slice(-80).map(function (x) { return x[1]; });
    var past = (dv.past || []).slice(-7).concat([{ s: st.season, v: Math.round(avgO * 10) / 10 }]);
    var bw = 360, bh = 120, n = past.length, mx = Math.max.apply(null, past.map(function (x) { return x.v; })) + 2, mn = Math.max(0, Math.min.apply(null, past.map(function (x) { return x.v; })) - 6), slot = bw / n, wdt = Math.min(56, slot * 0.62);
    var bars = '<svg viewBox="0 0 ' + bw + ' ' + (bh + 34) + '" style="width:100%;height:auto;display:block">' + past.map(function (x, i) { var hh = Math.max(4, (x.v - mn) / (mx - mn) * bh), xx = i * slot + (slot - wdt) / 2, cur = i === n - 1; return '<rect x="' + xx.toFixed(1) + '" y="' + (bh - hh + 14).toFixed(1) + '" width="' + wdt.toFixed(1) + '" height="' + hh.toFixed(1) + '" rx="4" fill="' + (cur ? '#22c55e' : '#3b82f6') + '" opacity="' + (cur ? 1 : 0.75) + '"/><text x="' + (xx + wdt / 2).toFixed(1) + '" y="' + (bh - hh + 9).toFixed(1) + '" text-anchor="middle" font-size="12" fill="currentColor">' + f1(x.v) + '</text><text x="' + (xx + wdt / 2).toFixed(1) + '" y="' + (bh + 30) + '" text-anchor="middle" font-size="12" fill="currentColor" opacity=".7">' + esc(String(x.s)) + '</text>'; }).join('') + '</svg>';
    h += '<div class="grid g2" style="margin-bottom:12px"><div class="panel"><h3>' + lc('activity', 16) + ' Stärke Woche für Woche</h3>' + U.lineChart(hv, { h: 110, color: '#22c55e', fmt: f1, empty: 'Der Verlauf füllt sich mit jeder Trainingswoche.' }) + '</div><div class="panel"><h3>' + lc('chart-column', 16) + ' Saisonvergleich</h3>' + (n > 1 ? bars : '<div class="chart-empty muted small">Der Vergleich erscheint ab der nächsten Saison. Aktuell: <b>' + f1(avgO) + '</b></div>') + '</div></div>';
    // Altersgruppen
    var AG = [['bis 21', 0, 21], ['22–25', 22, 25], ['26–29', 26, 29], ['ab 30', 30, 99]].map(function (g) { var rs = rows.filter(function (r) { return r.p.age >= g[1] && r.p.age <= g[2]; }); return { n: g[0], k: rs.length, d: rs.length ? R.avg(rs, function (r) { return r.d; }) : 0 }; });
    var am = Math.max(0.5, Math.max.apply(null, AG.map(function (g) { return Math.abs(g.d); })));
    var ageH = '<table class="t small">' + AG.map(function (g) { var w = Math.round(Math.abs(g.d) / am * 50); return '<tr><td style="width:64px">' + g.n + '</td><td><div style="position:relative;height:12px;background:var(--line);border-radius:6px"><div style="position:absolute;left:50%;top:-2px;bottom:-2px;width:1px;background:currentColor;opacity:.4"></div><div style="position:absolute;top:0;bottom:0;border-radius:6px;' + (g.d >= 0 ? 'left:50%;background:var(--ok)' : 'right:50%;background:var(--bad)') + ';width:' + w + '%"></div></div></td><td class="num ' + cl(g.d) + '" style="width:54px">' + (g.k ? sg(g.d) : '–') + '</td><td class="muted" style="width:70px">' + g.k + ' Spieler</td></tr>'; }).join('') + '</table>';
    var fac = [['Trainingszentrum', lvl.n], ['Trainingsorganisation', D.budgetLevels[c.budgets.trainorg]], ['Trainerqualität', Math.round(coachQ) + ' / 100'], ['Co-Trainer', E.staffLvl(c, 'co') ? E.staffLvl(c, 'co') + ' von 3' : 'keiner'], ['Wochenfokus', (D.training[c.training] || {}).n || '–']];
    h += '<div class="grid g2" style="margin-bottom:12px"><div class="panel"><h3>' + lc('users', 16) + ' Veränderung nach Alter</h3>' + ageH + '<p class="muted small">Junge Spieler wachsen am schnellsten, besonders mit Einsatzzeit. Ab 30 bauen Tempo und Kondition langsam ab.</p></div>' +
      '<div class="panel"><h3>' + lc('sliders-horizontal', 16) + ' Was die Entwicklung beeinflusst</h3><table class="t small">' + fac.map(function (x) { return '<tr><td>' + x[0] + '</td><td class="num"><b>' + esc(String(x[1])) + '</b></td></tr>'; }).join('') + '</table><p class="muted small">Dazu zählen Spielpraxis und der Abstand zum Potenzial. Mit dem Fokus Regeneration wächst kaum jemand.</p></div></div>';
    // Gewinner / Talente
    var sc = function (v) { return Math.round(R.clamp((v - 40) / 59 * 100, 2, 100)); }, tb = '<table class="t small" style="table-layout:fixed;width:100%"><colgroup><col style="width:50%"><col style="width:24%"><col style="width:15%"><col style="width:11%"></colgroup>';
    var pl = function (r, extra) { var p = r.p, pot = Math.max(r.o, p.pot); return '<tr><td style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap"><a href="#" data-act="playerInfo" data-id="' + esc(p.id) + '" style="color:inherit;text-decoration:none;font-weight:600">' + esc(W.playerName(p)) + '</a> <span class="muted">' + esc(p.pos) + ' · ' + p.age + '</span></td><td><div style="position:relative;height:10px;background:var(--line);border-radius:5px"><div style="position:absolute;left:0;top:0;bottom:0;width:' + sc(r.o) + '%;background:var(--act);border-radius:5px"></div><div title="Potenzial" style="position:absolute;top:-3px;bottom:-3px;width:2px;background:#f5b301;left:' + Math.min(99, sc(pot)) + '%"></div></div></td><td class="num">' + Math.round(r.o) + '<span class="muted">/' + Math.round(pot) + '</span></td><td class="num ' + extra[1] + '">' + extra[0] + '</td></tr>'; };
    var win = rows.filter(function (r) { return Math.abs(r.d) >= 0.1; }).sort(function (a, b) { return b.d - a.d; }), top = win.filter(function (r) { return r.d > 0.1; }).slice(0, 6), low = win.filter(function (r) { return r.d < -0.1; }).slice(-3).reverse();
    var tal = rows.filter(function (r) { return r.p.age <= 23 && r.gap >= 3; }).sort(function (a, b) { return b.gap - a.gap; }).slice(0, 6);
    h += '<div class="grid g2"><div class="panel"><h3>' + lc('rocket', 16) + ' Größte Fortschritte</h3>' + (top.length || low.length ? tb + top.map(function (r) { return pl(r, [sg(r.d), cl(r.d)]); }).join('') + (low.length ? '<tr><td colspan="4" class="muted" style="padding-top:8px">Leichter Abbau</td></tr>' + low.map(function (r) { return pl(r, [sg(r.d), cl(r.d)]); }).join('') : '') + '</table>' : '<p class="muted small">Noch keine messbaren Veränderungen in dieser Saison.</p>') + '</div>' +
      '<div class="panel"><h3>' + lc('graduation-cap', 16) + ' Talente mit Luft nach oben</h3>' + (tal.length ? tb + tal.map(function (r) { return pl(r, ['+' + Math.round(r.gap), 'pos']); }).join('') + '</table><p class="muted small">Gelber Strich: Potenzial. Rechts: Spielraum bis dahin.</p>' : '<p class="muted small">Kein junger Spieler mit nennenswertem Spielraum im Kader.</p>') + '</div></div>';
    return h;
  };
})(RFM);

// ---------- Kachel-Menü (12.12.2026): Bereiche als Kacheln mit Icons, Klick öffnet die Unterpunkte als Kacheln ----------
(function (R) {
  var U = R.ui; if (!U || !U.renderNav) return;
  var esc = U.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var baseRender = U.renderNav;
  var GI = { Team: 'shirt', Verein: 'briefcase', Wettbewerb: 'trophy', Privat: 'heart-pulse', System: 'settings', Karriere: 'user-round', Umfeld: 'megaphone', Start: 'house', Nationalteam: 'flag', 'Menü': 'layout-dashboard' };
  var MAP = { bericht: 'spieltag', match: 'spieltag', saisonende: 'liga', spieler: 'mannschaft', stadionpreise: 'stadion', stadionzuschauer: 'stadion' };
  var SUB = { stadion: [['stadionpreise', 'ticket', 'Preise'], ['stadionzuschauer', 'users', 'Zuschauer']] };
  U.navTiles = function () { try { return localStorage.getItem('rfmNavStyle') !== 'liste'; } catch (e) { return true; } };
  U.navGroups = function () {
    var groups = [], g = null;
    U.navItems().forEach(function (i) { if (i[4] || !g) { g = { n: i[4] || 'Menü', items: [], badge: 0 }; groups.push(g); } g.items.push(i); g.badge += +i[3] || 0; });
    return groups;
  };
  U.renderNav = function () {
    var nav = document.getElementById('nav'); if (!nav) return;
    if (!U.navTiles()) {
      nav.classList.remove('nav-tiles'); baseRender.apply(this, arguments);
      nav.insertAdjacentHTML('beforeend', '<div class="nav-item" data-act="navStyle" data-v="kacheln" tabindex="0" role="button" title="Menü als Kacheln anzeigen"><span class="ic">' + U.lc('layout-dashboard', 18) + '</span>Kachelmenü</div>');
      return;
    }
    nav.classList.add('nav-tiles');
    var groups = U.navGroups(), cur = MAP[U.screen] || U.screen;
    var curG = groups.filter(function (x) { return x.items.some(function (i) { return i[0] === cur; }); })[0];
    if (U._navScr !== U.screen) { U._navScr = U.screen; if (curG) U.navGroup = curG.n; }
    var openG = groups.filter(function (x) { return x.n === U.navGroup; })[0] || curG || groups[0];
    var h = '<div class="nt-grid">' + groups.map(function (x) {
      return '<div class="nt-tile' + (x === openG ? ' open' : '') + (x === curG ? ' cur' : '') + '" data-act="navGroup" data-g="' + esc(x.n) + '" tabindex="0" role="button" aria-expanded="' + (x === openG) + '"><span class="nt-ic">' + U.lc(GI[x.n] || x.items[0][1], 22) + '</span><span class="nt-l">' + esc(x.n) + '</span>' + (x.badge ? '<span class="badge">' + x.badge + '</span>' : '') + '</div>';
    }).join('') + '</div>';
    var it = function (i, sub) { return '<div class="nt-item' + (sub ? ' nt-subitem' : '') + (U.screen === i[0] || (!sub && cur === i[0] && !SUB[i[0]]) || (!sub && SUB[i[0]] && U.screen === i[0]) ? ' active' : '') + '" data-act="nav" data-s="' + i[0] + '" tabindex="0" role="link"><span class="nt-ic">' + U.lc(i[1], sub ? 16 : 19) + '</span><span class="nt-l">' + esc(i[2]) + '</span>' + (i[3] ? '<span class="badge">' + i[3] + '</span>' : '') + '</div>'; };
    h += '<div class="nt-sub"><div class="nt-sub-h">' + U.lc(GI[openG.n] || openG.items[0][1], 13) + ' ' + esc(openG.n) + '</div><div class="nt-sub-grid">' + openG.items.map(function (i) { return it(i) + (SUB[i[0]] ? SUB[i[0]].map(function (s) { return it(s, true); }).join('') : ''); }).join('') + '</div></div>';
    h += '<div class="nt-foot"><div class="nt-mini" data-act="saveQuick" tabindex="0" role="button" title="Speichern">' + U.lc('save', 16) + '<span>Speichern</span></div>' +
      (R.webapp && R.webapp.dirty && R.webapp.dirty() ? '<div class="nt-mini nav-cloud" data-act="cloudSync" tabindex="0" role="button" title="Spielstand in iCloud sichern">☁︎<span>iCloud</span></div>' : '') +
      '<div class="nt-mini" data-act="toTitle" tabindex="0" role="button" title="Hauptmenü">' + U.lc('log-out', 16) + '<span>Hauptmenü</span></div>' +
      '<div class="nt-mini" data-act="navStyle" data-v="liste" tabindex="0" role="button" title="Menü als Liste anzeigen">' + U.lc('sliders-horizontal', 16) + '<span>Liste</span></div></div>';
    nav.innerHTML = h;
  };
  U.acts.navGroup = function (d) { U.navGroup = d.g; U.renderNav(); };
  U.acts.navStyle = function (d) { try { localStorage.setItem('rfmNavStyle', d.v); } catch (e) {} U.renderNav(); };
  var css = '#nav.nav-tiles{padding:10px 8px}' +
    '.nt-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}' +
    '.nt-tile{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:5px;min-height:66px;padding:8px 4px;border-radius:12px;background:rgba(141,162,192,.08);border:1px solid rgba(141,162,192,.14);color:#c9d4ea;cursor:pointer;text-align:center;font-size:12px;font-weight:600;transition:background .15s,border-color .15s}' +
    '.nt-tile:hover{background:rgba(60,149,229,.14)}.nt-tile .nt-ic{color:#8DA2C0;display:inline-flex}' +
    '.nt-tile.cur{border-color:rgba(60,149,229,.5)}.nt-tile.open{background:linear-gradient(160deg,rgba(60,149,229,.35),rgba(60,149,229,.12));border-color:var(--act,#3c95e5);color:#fff}.nt-tile.open .nt-ic{color:#fff}' +
    '.nt-tile .badge,.nt-item .badge{position:absolute;top:5px;right:6px;background:var(--bad,#e5484d);color:#fff;border-radius:9px;min-width:17px;height:17px;padding:0 5px;font-size:10.5px;font-weight:700;display:inline-flex;align-items:center;justify-content:center}' +
    '.nt-sub{margin-top:10px;padding:8px 6px;border-radius:12px;background:rgba(0,0,0,.16);border:1px solid rgba(141,162,192,.12)}' +
    '.nt-sub-h{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--dim,#7d8fab);padding:0 4px 6px;display:flex;align-items:center;gap:5px}' +
    '.nt-sub-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px}' +
    '.nt-item{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;min-height:58px;padding:7px 4px;border-radius:10px;background:rgba(141,162,192,.07);color:#b9c8dd;cursor:pointer;text-align:center;font-size:11.5px;line-height:1.2}' +
    '.nt-item:hover{background:rgba(60,149,229,.14);color:#fff}.nt-item .nt-ic{color:#8DA2C0;display:inline-flex}' +
    '.nt-item.active{background:rgba(60,149,229,.28);color:#fff;font-weight:650;box-shadow:inset 0 0 0 1px rgba(60,149,229,.6)}.nt-item.active .nt-ic{color:#8cc4f5}' +
    '.nt-item.nt-subitem{min-height:44px;font-size:11px;background:rgba(141,162,192,.04);border:1px dashed rgba(141,162,192,.22)}' +
    '.nt-foot{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:10px}.nt-foot .nt-mini:nth-child(4){grid-column:span 3}' +
    '.nt-mini{display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 2px;border-radius:9px;color:#9fb0c9;cursor:pointer;font-size:10.5px;background:rgba(141,162,192,.05)}.nt-mini:hover{background:rgba(60,149,229,.12);color:#fff}' +
    '.nt-mini.nav-cloud{color:#f2c464}' +
    '@media (max-width:760px){#nav.nav-tiles{display:block;padding:6px;overflow:visible}.nt-grid{display:flex;overflow-x:auto;gap:6px;scrollbar-width:none}.nt-tile{flex:0 0 76px;min-height:58px;font-size:11px}.nt-sub{margin-top:6px;padding:6px}.nt-sub-h{display:none}.nt-sub-grid{display:flex;overflow-x:auto;gap:5px;scrollbar-width:none}.nt-item{flex:0 0 84px;min-height:54px;font-size:10.5px}.nt-foot{display:flex;overflow-x:auto;margin-top:6px}.nt-foot .nt-mini{flex:0 0 72px}.nt-foot .nt-mini:nth-child(4){grid-column:auto}}';
  if (typeof document !== 'undefined' && document.head && !document.getElementById('nt-css')) { var st = document.createElement('style'); st.id = 'nt-css'; st.textContent = css; document.head.appendChild(st); }
})(RFM);
