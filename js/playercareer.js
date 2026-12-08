// Spielerkarriere: Du bist ein Spieler und bestimmst sein Leben (Training, Lebensstil, Entscheidungen, Verträge,
// Wechsel, Karriereende). Die Spiele selbst steuert die KI – Einsätze hängen von Stärke, Form und dem Vertrauen
// des Trainers ab. Nach dem Karriereende geht es auf Wunsch als Manager weiter. In beiden Spielen gleich (CFG je Sportart).
(function (R) {
  var D = R.data, W = R.world, E = R.econ, S = R.season, T = R.transfers;
  var C = R.pc = {};
  var CFG = C.CFG = { sport: 'Handball', goalWord: 'Tore', natOvr: 76, nat: 'Nationalmannschaft', goalsBig: [50, 250, 500], rBase: 7.3, rGood: 8.1, rScale: 2, fameGoal: 0.03, preYears: 2 }; // preYears: Vorvertrag höchstens 2 Saisons im Voraus (Restlaufzeit ≤ 2)
  var K = D.MONEY || 1;
  function news(st, t, x) { if (S.news) S.news(st, t, x, 'karriere'); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  C.active = function (st) { return !!(st && st.pc && !st.pc.retired); };
  C.player = function (st) { return st && st.pc ? st.players[st.pc.pid] || null : null; };
  C.club = function (st) { var p = C.player(st); return p && p.clubId ? st.clubs[p.clubId] : null; };
  C.isPc = function (st, p) { return !!(st && st.pc && p && p.id === st.pc.pid); };

  C.TALENT = { normal: { n: 'Talent', pot: 74 }, gross: { n: 'Großes Talent', pot: 84 }, wunder: { n: 'Wunderkind', pot: 92 } };
  C.FOCUS = {
    normal: { n: 'Normales Training', d: 'Ausgewogen, kein Risiko.', dev: 0 },
    extra: { n: 'Extraschichten', d: 'Schnellere Entwicklung, kostet Frische, kleines Verletzungsrisiko. Der Trainer sieht den Einsatz.', dev: 0.35, fit: -7, trust: 0.8, inj: 0.025 },
    video: { n: 'Videoanalyse & Taktik', d: 'Etwas bessere Entwicklung, der Trainer vertraut dir mehr.', dev: 0.08, trust: 1.5 },
    erholung: { n: 'Erholung', d: 'Volle Frische, langsamere Entwicklung.', dev: -0.15, fit: 10 },
    medien: { n: 'Medien & Social Media', d: 'Mehr Bekanntheit und Werbeeinnahmen, der Trainer sieht das kritisch.', dev: -0.05, fame: 1.5, trust: -0.6, cash: 0.25 },
    freizeit: { n: 'Freizeit & Freunde', d: 'Bessere Laune, etwas langsamere Entwicklung.', dev: -0.1, mor: 8, trust: -0.3 }
  };

  // ---------- Start ----------
  C.start = function (st, o) {
    var club = st.clubs[o.clubId]; if (!club) return null;
    Object.keys(st.clubs).forEach(function (k) { st.clubs[k].userControlled = false; });
    var pos = o.pos && D.posWeights[o.pos] ? o.pos : Object.keys(D.posWeights)[1];
    var youth = o.youth !== false, tal = C.TALENT[o.talent] || C.TALENT.normal;
    var base = W.fromMoneyScale ? W.fromMoneyScale(st, youth ? 42 : 50) : (youth ? 42 : 50);
    var p = W.genPlayer(st, pos, clamp(Math.round(base + (club.league === 1 ? 3 : club.league === 2 ? 1 : 0)), 30, 70), youth ? 16 : 18, club.id);
    p.first = String(o.first || 'Max').slice(0, 30); p.last = String(o.last || 'Mustermann').slice(0, 30);
    p.pot = clamp(Math.round(W.fromMoneyScale ? W.fromMoneyScale(st, tal.pot) : tal.pot) + R.randInt(-2, 2), p.ovr + 8, 99);
    p.youth = youth; p.homegrown = true; p.homeClub = club.id; p.contract = youth ? 3 : 2; p.custom = true; p.morale = 70;
    p.wage = Math.max((youth ? 8000 : 15000) * K, Math.round(W.fairWage(p) * (youth ? 0.5 : 0.8) / 1000) * 1000);
    W.recalc(p);
    var mg = st.manager; mg.clubId = null; mg.role = 'player'; mg.name = W.playerName(p); mg.unemployed = false; mg.offers = [];
    st.pc = { pid: p.id, start: st.season, talent: o.talent || 'normal', trust: 50, fame: 3, cash: 0, focus: 'normal', offers: [], offerSeason: null, log: [], ms: {}, last: { a: 0, r: 0, g: 0 }, club: club.id, seasons: [], agent: false, retired: false, nat: 0 };
    fire('start', st, o);
    news(st, 'Die Karriere beginnt', W.playerName(p) + ' (' + p.age + ', ' + (D.posNames[pos] || pos) + ') startet ' + (youth ? 'in der Jugend' : 'im Profikader') + ' von ' + club.name + '.');
    return p;
  };

  // ---------- Entwicklung und Einsatz ----------
  // Andockpunkte für die Karriere-Engine (career_*.js): Wochenwirkung, Einnahmen, Ereignisse, Hooks
  C.on = { weekly: [], seasonEnd: [], newSeason: [], start: [], retire: [], offers: [] };
  function fire(k, st, a) { (C.on[k] || []).forEach(function (fn) { try { fn(st, a); } catch (e) { if (typeof console !== 'undefined') console.error(e); } }); }
  C.fire = fire;
  C.focusFx = function (st) { return C.FOCUS[st.pc.focus] || C.FOCUS.normal; };
  C.pay = function (st, amt, cat) { st.pc.cash += amt; };
  C.agentFee = function (st, p) { if (st.pc.agent) st.pc.cash -= Math.round(p.wage / E.WEEKS * 0.1); };
  C.director = function (st) { if (!st.pendingEvent && st.phase === 'season' && R.chance(0.13)) { var ev = C.randomEvent(st); if (ev) st.pendingEvent = ev; } };
  C.devF = function (st, p) { var f = C.focusFx(st); return Math.max(0.4, 1 + (f.dev || 0) + ((p.morale || 60) - 60) / 400); };
  C.lineupBias = function (st, p) { var t = st.pc.trust, form = p.form || 6; return clamp(1 + (t - 50) / 220 + (form - 6) / 60, 0.75, 1.3); };
  C.avgRating = function (p) { return p.stats.apps ? Math.round(p.stats.rsum / p.stats.apps * 10) / 10 : 0; };
  C.squadRank = function (st, p) { if (!p.clubId) return 0; var same = W.squad(st, p.clubId).filter(function (x) { return x.pos === p.pos && !x.youth; }).sort(function (a, b) { return b.ovr - a.ovr; }); return same.indexOf(p) + 1 || same.filter(function (x) { return x.ovr > p.ovr; }).length + 1; };
  C.addFame = function (st, x) { var pc = st.pc; pc.fame = clamp(pc.fame + (x > 0 ? x * (1 - pc.fame / 115) : x), 0, 100); };
  C.setFocus = function (st, k) { if (C.FOCUS[k]) st.pc.focus = k; };
  C.milestone = function (st, k, t, x) { var pc = st.pc; if (pc.ms[k]) return; pc.ms[k] = { s: st.season, w: st.week, t: t }; news(st, '⭐ ' + t, x || ''); C.addFame(st, 2); };

  // Wechsel vereinbart: weitere Angebote sind hinfällig – auch in Vorbereitung und Winterpause (dort läuft C.weekly nicht)
  function dropMovedOffers(st) { var pc = st && st.pc; if (pc && pc.moving && pc.offers && pc.offers.length) pc.offers = []; }
  if (R.season && R.season.completeWeek) { var baseCWpc = R.season.completeWeek; R.season.completeWeek = function (st) { var wasW = st && st.phase === 'winter', r = baseCWpc.apply(this, arguments); if (wasW && st.pc && !st.pc.retired) { try { C.winterDealTick(st); } catch (e) { console.error(e); } } /* Winterpause: C.weekly läuft dort nicht */ try { dropMovedOffers(st); } catch (e) {} return r; }; }
  C.weekly = function (st) {
    var pc = st.pc; if (!pc || pc.retired) return;
    var p = C.player(st); if (!p) { pc.retired = true; return; }
    var f = C.focusFx(st);
    // Vereinswechsel bemerken
    C.checkClub(st, p);
    if (pc.moving && pc.offers.length) pc.offers = []; // Wechsel vereinbart: weitere Angebote sind hinfällig (auch aus Berater-Netzwerk und Gesprächen)
    // Gehalt und Nebeneinnahmen
    C.pay(st, Math.round(p.wage / E.WEEKS), 'Gehalt');
    if (f.cash) C.pay(st, Math.round(p.wage / E.WEEKS * f.cash * (0.5 + pc.fame / 50)), 'Medien');
    C.agentFee(st, p);
    // Wochenfokus
    if (f.fit) p.fitness = clamp((p.fitness || 80) + f.fit, 20, 100);
    if (f.mor) p.morale = clamp((p.morale || 60) + f.mor * 0.5, 0, 100);
    if (f.trust) pc.trust = clamp(pc.trust + f.trust, 0, 100);
    if (f.fame) C.addFame(st, f.fame * 0.5);
    if (f.inj && !p.inj && R.chance(f.inj)) { var wks = R.randInt(1, 3); p.inj = { type: 'Muskelverhärtung (Extraschicht)', weeks: wks, total: wks }; news(st, 'Verletzt im Training', 'Zu viel gewollt: ' + wks + ' Woche(n) Pause.'); }
    // Spiel der Woche auswerten
    var da = p.stats.apps - pc.last.a, dg = p.stats.goals - pc.last.g, dr = p.stats.rsum - pc.last.r;
    if (da < 0) { da = p.stats.apps; dg = p.stats.goals; dr = p.stats.rsum; }
    if (da > 0) {
      var rt = dr / da;
      pc.trust = clamp(pc.trust + (rt - CFG.rBase) * CFG.rScale, 0, 100);
      C.addFame(st, dg * CFG.fameGoal + (rt >= CFG.rGood ? 0.6 : 0) + (p.clubId && st.clubs[p.clubId].league === 1 ? 0.12 : 0.04));
      pc.log.unshift({ s: st.season, w: st.week, c: p.clubId ? st.clubs[p.clubId].short : '–', r: Math.round(rt * 10) / 10, g: dg, a: da });
      pc.log = pc.log.slice(0, 40);
      if (!p.youth) C.milestone(st, 'debut', 'Profidebüt!', W.playerName(p) + ' feiert sein erstes Pflichtspiel für ' + st.clubs[p.clubId].short + '.');
      if (dg > 0) C.milestone(st, 'goal1', 'Das erste Profitor!', 'Ein Moment für die Ewigkeit.');
      if (p.clubId && st.clubs[p.clubId].league === 1) C.milestone(st, 'top', 'Debüt in der höchsten Liga', 'Angekommen in der ' + D.leagueNames[1] + '.');
    } else if (st.phase === 'season' && !p.inj && !p.youth) pc.trust = clamp(pc.trust + (50 - pc.trust) * 0.03, 0, 100);
    pc.last = { a: p.stats.apps, g: p.stats.goals, r: p.stats.rsum };
    var car = p.career ? p.career.goals : 0;
    CFG.goalsBig.forEach(function (n) { if (car >= n) C.milestone(st, 'g' + n, n + ' Karriere-' + CFG.goalWord + '!', ''); });
    // Jugend: Profivertrag?
    if (p.youth && p.clubId && st.phase === 'season' && st.week % 6 === 0) {
      var sq = W.squad(st, p.clubId).filter(function (x) { return !x.youth && x.pos === p.pos; }), avg = sq.length ? R.avg(sq, function (x) { return x.ovr; }) : 50;
      if (p.ovr >= avg - (p.age >= 18 ? 4 : p.age >= 17 ? 2 : 0) || (p.age >= 17 && p.ovr >= avg - 6 && pc.trust >= 65)) C.promote(st, 'Der Trainer holt dich zu den Profis!');
    }
    // Nationalmannschaft
    if (!R.nt && !p.youth && p.ovr >= W.fromMoneyScale(st, CFG.natOvr) && st.phase === 'season' && st.week % 8 === 4) {
      pc.nat++; pc.fame = clamp(pc.fame + 2, 0, 100);
      C.milestone(st, 'nat', 'Berufung in die ' + CFG.nat + '!', 'Der Bundestrainer setzt auf ' + W.playerName(p) + '.');
    }
    // Angebote ab der Rückrunde
    C.offerTick(st);
    // Ereignisse
    C.director(st);
    fire('weekly', st);
  };
  C.checkClub = function (st, p) { var pc = st.pc; if (p.clubId && p.clubId !== pc.club) { var nc = st.clubs[p.clubId]; news(st, 'Neuer Verein: ' + nc.name, W.playerName(p) + ' spielt ab sofort für ' + nc.short + '.'); pc.club = p.clubId; pc.trust = 45;
    var so = pc.signOnDue; if (so && so.to === p.clubId && so.amt > 0) { C.pay(st, so.amt, 'Handgeld'); news(st, 'Handgeld erhalten', nc.short + ' zahlt ' + W.playerName(p) + ' zur Unterschrift ' + R.fmtMoney(so.amt) + '.'); }
    pc.signOnDue = null; } };
  C.promote = function (st, why) {
    var p = C.player(st); if (!p || !p.youth) return false;
    p.youth = false; p.trial = null; p.contract = Math.max(p.contract, 3); p.wage = Math.max(p.wage, Math.round(W.fairWage(p) * 0.7 / 1000) * 1000);
    news(st, 'Profivertrag!', (why || '') + ' ' + W.playerName(p) + ' unterschreibt bis ' + (st.season + p.contract) + '.');
    C.milestone(st, 'pro', 'Profivertrag unterschrieben', '');
    return true;
  };
  C.askPromotion = function (st) {
    var p = C.player(st); if (!p || !p.youth) return { ok: false, why: 'Du bist schon Profi.' };
    var pc = st.pc; if (pc.askedPro === st.season + ':' + Math.floor(st.week / 8)) return { ok: false, why: 'Du hast erst kürzlich gefragt.' };
    pc.askedPro = st.season + ':' + Math.floor(st.week / 8);
    var sq = W.squad(st, p.clubId).filter(function (x) { return !x.youth && x.pos === p.pos; }), avg = sq.length ? R.avg(sq, function (x) { return x.ovr; }) : 50;
    if (p.ovr >= avg - 9 + (pc.trust - 50) / 10 || p.age >= 19) { C.promote(st, 'Der Verein glaubt an dich.'); return { ok: true }; }
    pc.trust = clamp(pc.trust - 2, 0, 100);
    return { ok: false, why: 'Noch zu früh, sagt der Trainer. Du brauchst noch etwa ' + Math.ceil(avg - 9 - p.ovr) + ' Stärkepunkte.' };
  };

  // ---------- Angebote ----------
  // Attraktive Vereine für den eigenen Spieler: er muss dort mithalten können, starke Spieler steigen nicht ab,
  // Ansehen und Liga zählen – Spitzenspieler bekommen Angebote von Spitzenvereinen statt von Drittligisten.
  C.pickClubs = function (st, n, opt) {
    opt = opt || {}; var pc = st.pc, p = C.player(st); if (!p || n <= 0) return [];
    var own = C.club(st), free = !p.clubId, want = p.ovr + (pc.agent ? 2 : 0) + pc.fame / 25, taken = {};
    (pc.offers || []).forEach(function (o) { taken[o.clubId] = 1; }); (pc.leads || []).forEach(function (l) { taken[l.c] = 1; });
    var all = Object.keys(st.clubs).map(function (k) { return st.clubs[k]; }).filter(function (c) { return !c.foreign && c.league && c.id !== p.clubId && !taken[c.id] && (!opt.maxLeague || c.league <= opt.maxLeague); }).map(function (c) {
      var sq = W.squad(st, c.id).filter(function (x) { return x.pos === p.pos && x.id !== p.id; }).sort(function (a, b) { return b.ovr - a.ovr; }), top = sq.slice(0, Math.max(1, Math.ceil(sq.length / 2)));
      return { c: c, gap: want - (top.length ? R.avg(top, function (x) { return x.ovr; }) : 50) };
    });
    var sg = pc.stigma && st.season <= pc.stigma.until ? pc.stigma.minL : 0; // nach Sperre (Wettskandal/Doping): Neustart in tieferer Liga
    if (sg) all = all.filter(function (x) { return x.c.league >= sg; });
    var fit = all.filter(function (x) { return x.gap > (free ? -9 : -6); });
    if (pc.wish === 'top' && !sg) { var reps = Object.keys(st.clubs).map(function (k) { return st.clubs[k]; }).filter(function (c) { return !c.foreign && c.league === 1; }).map(function (c) { return c.reputation || 0; }).sort(function (a, b) { return b - a; }), thr = reps[Math.min(5, reps.length - 1)] || 0, tf = fit.filter(function (x) { return x.c.league === 1 && (x.c.reputation || 0) >= thr; }); if (tf.length) fit = tf; else if (!opt.fallback) return []; }
    if (pc.wish === 'play') { var pf = fit.filter(function (x) { return x.gap > 3; }); if (pf.length) fit = pf; }
    if (own && !p.youth) { var up = fit.filter(function (x) { return x.c.league <= own.league; }); if (up.length >= Math.min(3, n)) fit = up; } // kein Abstieg in tiefere Ligen
    if (!fit.length) { if (!opt.fallback) return []; fit = all.sort(function (a, b) { return b.gap - a.gap; }).slice(0, n * 2); }
    fit.forEach(function (x) { x.sc = (x.c.reputation || 50) + (3 - x.c.league) * 10 - Math.max(0, x.gap - 12) * 1.5 + R.rand() * 14; });
    return fit.sort(function (a, b) { return b.sc - a.sc; }).slice(0, Math.max(4, n * 2 + 1)).sort(function () { return R.rand() - 0.5; }).slice(0, n);
  };
  C.starLevel = function (st) { // 0–2: wie viele der sechs angesehensten Erstligisten hätten Platz für dich
    var p = C.player(st); if (!p || p.youth) return 0;
    var top = Object.keys(st.clubs).map(function (k) { return st.clubs[k]; }).filter(function (c) { return !c.foreign && c.league === 1 && c.id !== p.clubId; }).sort(function (a, b) { return (b.reputation || 0) - (a.reputation || 0); }).slice(0, 6);
    var cnt = top.filter(function (c) { var sq = W.squad(st, c.id).filter(function (x) { return x.pos === p.pos; }).sort(function (a, b) { return b.ovr - a.ovr; }).slice(0, 2); return !sq.length || p.ovr >= R.avg(sq, function (x) { return x.ovr; }) - 2; }).length;
    return cnt >= 4 ? 2 : cnt >= 2 ? 1 : 0;
  };
  // Vertragsbedingungen eines Angebots: im letzten Vertragsjahr ablösefrei; läuft der Vertrag in höchstens CFG.preYears Saisons aus,
  // bieten viele Vereine einen Vorvertrag für die Zeit danach an (Handball üblich, auch 1–2 Jahre im Voraus).
  C.offerTerms = function (st, o) {
    var p = C.player(st); if (!p || !o || o.renew || o.now || o.loan || o.terms) return o;
    o.terms = 1; var c = st.clubs[o.clubId]; if (!c) return o;
    C.signOn(st, o, c, p);
    if (!p.clubId) return o;
    if (p.contract <= 1) { o.fee = 0; o.at = st.season; C.signOn(st, o, c, p, true); return o; }
    var fee = o.fee || Math.round(p.value / 50000) * 50000, cap = T.feeCap ? T.feeCap(c) : Infinity;
    if (p.contract <= (CFG.preYears || 1) && (fee > cap || R.chance(0.6))) { o.fee = 0; o.pre = true; o.at = T.freeSeason(st, p); C.signOn(st, o, c, p, true); return o; }
    if (p.contract > (CFG.preYears || 1) && fee > cap) fee = Math.round(cap / 50000) * 50000;
    o.fee = fee; o.at = st.season; return o;
  };
  // Handgeld (Unterschriftsprämie) beim Wechsel: die meisten Vereine zahlen eines, bei ablösefreien Wechseln deutlich mehr,
  // weil keine Ablöse fällig wird. Ausgezahlt wird es, sobald der Spieler beim neuen Verein ankommt.
  C.signOn = function (st, o, c, p, free) {
    if (o.signOn == null) o.signOn = R.chance(0.2 + (o.viaAgent || st.pc.agent ? 0 : 0.1)) ? 0 : Math.round(o.wage * R.randRange(0.04, 0.12) * (c.league === 1 ? 1.15 : 1) / 1000) * 1000;
    if (free && !o.signFree) { o.signFree = 1; o.signOn = Math.round(Math.min(o.wage * 0.3, Math.max(o.signOn, o.wage * 0.06) * R.randRange(1.3, 1.8)) / 1000) * 1000; }
    return o;
  };
  // Derby in den nächsten n Spielwochen? → Rivale (sonst null). Nur Ligaspiele der laufenden Saison.
  C.derbySoon = function (st, club, n) {
    if (!club || !club.rivals || !club.rivals.length || st.phase !== 'season' || !club.league || !W.lk) return null;
    var l = W.lk(club), lg = st.leagues && st.leagues[l]; if (!lg) return null;
    for (var w = st.week + 1; w <= st.week + (n || 2); w++) {
      var rs = S.roundsOf(st, l, w);
      for (var i = 0; i < rs.length; i++) { var f = (lg.fixtures[rs[i]] || []).filter(function (x) { return (x.h === club.id && club.rivals.indexOf(x.a) >= 0) || (x.a === club.id && club.rivals.indexOf(x.h) >= 0); })[0]; if (f) return st.clubs[f.h === club.id ? f.a : f.h] || null; }
    }
    return null;
  };
  C.hasPartner = function (st) { var lf = R.life && R.life.life ? R.life.life(st) : null; return !!(lf && lf.partner && (lf.partner.stage || 0) >= 3); };
  C.windowLeft = function (st) { // verbleibende Wochen im Wintertransferfenster (inkl. der laufenden)
    if (st.phase === 'winter') return S.WINTER_WEEKS - (st.winter || 1) + 1;
    if (st.phase === 'season' && st.week > S.WINTER_AFTER) return 0;
    if (st.phase === 'season' && st.week >= S.WINTER_AFTER - 2) return S.WINTER_WEEKS + 1 + (S.WINTER_AFTER - st.week);
    return 99;
  };
  C.doWinterMove = function (st) { // vereinbarten Winterwechsel jetzt vollziehen
    var pc = st.pc, p = C.player(st), w = pc.winterDeal, c = w && st.clubs[w.to]; pc.winterDeal = null; if (pc.moving && pc.moving.winter) pc.moving = null;
    if (!p || !c || p.clubId === c.id) return { ok: false, why: 'Der Wechsel ist geplatzt.' };
    pc.signOnDue = w.signOn ? { to: c.id, amt: w.signOn } : null;
    T.executeTransfer(st, p, c, w.fee, w.wage, w.years, { signOn: w.signOn }); C.checkClub(st, p); pc.leads = [];
    var lf = R.life && R.life.life ? R.life.life(st) : null, pt = lf && lf.partner; // Partnerin: wie geht es nach dem schnellen Wechsel weiter?
    if (pt && (pt.stage || 0) >= 3 && !pt.moveTo && !pt.ld && R.life.start) { if (R.life.active(st)) lf.quickMove = { c: c.id, s: !!w.sched }; else R.life.start(st, 'partner_talk', { topic: 'quickmove', club: c.id, sched: w.sched ? 1 : 0 }); }
    news(st, 'Winterwechsel: ' + W.playerName(p) + ' zu ' + c.short, W.playerName(p) + ' wechselt ab sofort zu ' + c.name + (w.fee ? ' (Ablöse ' + R.fmtMoney(w.fee) + ')' : '') + ' und unterschreibt bis ' + (st.season + w.years) + '.');
    return { ok: true, msg: 'Winterwechsel perfekt: Du spielst ab sofort für ' + c.short + '.' + (w.signOn ? ' Handgeld ' + R.fmtMoney(w.signOn) + '.' : '') };
  };
  // Sperre nach Wettskandal oder Doping: Spielsperre, fristlose Kündigung, Bekanntheit sinkt, Neustart nur in einer tieferen Liga
  C.ban = function (st, kind, matches) {
    var pc = st.pc, p = C.player(st); if (!p) return '';
    var c = C.club(st), lg = c ? c.league : 1, maxL = Math.max.apply(null, Object.keys(st.clubs).map(function (k) { var x = st.clubs[k]; return !x.foreign && x.league ? x.league : 1; }));
    var what = kind === 'doping' ? 'Dopingvergehens' : 'Spielmanipulation';
    p.susp = Math.max(p.susp || 0, matches); pc.fame = clamp(pc.fame - 12, 0, 100); pc.trust = 30;
    pc.stigma = { minL: Math.min(maxL, lg + 1), until: st.season + 1, kind: kind };
    if (pc.dopeBoost && kind === 'doping') { Object.keys(pc.dopeBoost).forEach(function (k) { if (p.attr[k] != null) p.attr[k] = Math.max(10, p.attr[k] - pc.dopeBoost[k]); }); W.recalc(p); }
    pc.dopeBoost = null;
    if (c) { if (T.cancelPending) T.cancelPending(st, p.id); pc.moving = null; pc.winterDeal = null; pc.offers = []; pc.leads = []; T.release(st, p); }
    if (R.cx && R.cx.eff && pc.cx) R.cx.eff(st, { press: -15, fans: -18, board: -20 });
    news(st, 'Gesperrt: ' + W.playerName(p), W.playerName(p) + ' wird wegen ' + what + ' für ' + matches + ' Pflichtspiele gesperrt.' + (c ? ' ' + c.name + ' löst den Vertrag fristlos auf.' : ''));
    if (R.cx && R.cx.chron && pc.cx) R.cx.chron(st, 'krise', '⛔', 'Gesperrt wegen ' + what, matches + ' Spiele Sperre.' + (c ? ' ' + c.short + ' kündigt dir fristlos.' : '') + ' Ein Neustart ist vorerst nur in einer tieferen Liga möglich.', 3);
    return 'Gesperrt für ' + matches + ' Spiele' + (c ? ', der Vertrag bei ' + c.short + ' ist aufgelöst' : '') + '. Neustart nur in einer tieferen Liga.';
  };
  C.moveText = function (st, at, winter) { if (winter || (st.pc && st.pc.moving && st.pc.moving.winter && at === st.season)) return 'in der Winterpause'; return at != null && at > st.season ? 'zur Saison ' + T.joinLabel(at) + ' (Vorvertrag, ablösefrei)' : 'zur neuen Saison'; };
  // ---------- Wechselanbahnung ----------
  // Angebote fallen nicht vom Himmel: Ein Verein fragt zuerst beim Berater (oder im Umfeld) an, dann meldet sich der Trainer
  // und fühlt vor, danach folgt ein Gespräch über Rolle und Ambitionen – erst dann liegt ein Vertragsangebot auf dem Tisch.
  // Jede Anbahnung läuft für sich über einige Wochen; manche verlaufen im Sand. Wie oft Vereine anklopfen, hängt von Stärke,
  // Bekanntheit, Berater und Restlaufzeit ab (Vorvertrag möglich → deutlich mehr Interesse).
  function chron(st, ic, ti, x, imp) { if (R.cx && R.cx.chron && st.pc.cx) R.cx.chron(st, 'transfer', ic, ti, x, imp || 1); }
  function agName(st) { var a = R.ag && R.ag.current ? R.ag.current(st) : null; return a ? a.n : null; }
  C.offerFair = function (st) { var pc = st.pc, p = C.player(st); return W.fairWage(p) * (1 + pc.fame / 250) * (pc.agent ? 1.12 : 1); };
  C.leadRate = function (st) {
    var pc = st.pc, p = C.player(st); if (!p || p.youth || p.loan || pc.moving) return 0;
    var pre = p.contract >= 1 && p.contract <= (CFG.preYears || 1);
    var r = 0.035 + C.starLevel(st) * 0.07 + (pc.agent ? 0.04 : 0) + pc.fame / 1500 + (pre ? 0.06 : 0) + (p.contract <= 1 ? 0.04 : 0);
    if (!pre && p.contract > 1) r *= 0.55; // langer Vertrag: nur mit Ablöse, entsprechend seltener
    if (pc.wish === 'top' && C.starLevel(st) === 0) r *= 0.4; // Berater soll nur Topclubs ansprechen – die melden sich selten
    return Math.min(0.4, r);
  };
  C.ownRenew = function (st) {
    var pc = st.pc, p = C.player(st), own = C.club(st), lc = R.life && R.life.cstat ? R.life.cstat(st) : {};
    if (!own || p.youth || p.contract > 2 || pc.trust < 30 || lc.dec === 'no' || pc.moving || pc.offers.some(function (o) { return o.renew; })) return;
    pc.offers.push({ id: 'own', clubId: own.id, renew: true, wage: Math.round(C.offerFair(st) * (0.9 + pc.trust / 500) / 1000) * 1000, years: p.age >= 31 ? 1 : R.randInt(2, 4) });
    pc.offerSeason = st.season + ':own'; fire('offers', st);
    news(st, 'Verlängerungsangebot', own.name + ' möchte mit dir verlängern – siehe ' + (R.cx ? '„Berater & Verträge“' : '„Mein Spieler“') + '.');
  };
  C.winterDealTick = function (st) { // vereinbarten Winterwechsel vollziehen – auch in den Wochen der Winterpause
    var pc = st.pc, w = pc && pc.winterDeal; if (!w || !T.windowOpen(st)) return;
    if (st.phase === 'season' && st.week < S.WINTER_AFTER && !w.sched) return; // vor der Pause vereinbart: Wechsel in der Winterpause
    if ((w.wait || 0) > 0 && C.windowLeft(st) > 1) w.wait--; else C.doWinterMove(st);
  };
  C.offerTick = function (st) {
    var pc = st.pc, p = C.player(st); if (!p || (st.phase !== 'season' && st.phase !== 'winter')) return;
    pc.offers = pc.offers || [];
    C.winterDealTick(st);
    if (!T.windowOpen(st) && st.phase === 'season' && st.week > S.WINTER_AFTER) pc.offers = pc.offers.filter(function (o) { return !o.winter; }); // Fenster zu: Winterangebote verfallen
    if (st.week >= S.WINTER_AFTER + 3 && pc.renewSeason !== st.season && pc.offerSeason !== st.season) { pc.renewSeason = st.season; C.ownRenew(st); }
    if (pc.moving || p.youth || p.loan) { pc.leads = []; return; }
    pc.leads = (pc.leads || []).filter(function (l) { return st.clubs[l.c] && l.c !== p.clubId; });
    var wt = C.winterTime(st); pc.leads.slice().forEach(function (l) { if ((st.week >= l.next || (wt && st.week >= l.next - 1) || st.phase === 'winter') && !pc.moving) C.leadStep(st, l); }); // rund um die Winterpause geht es schneller
    var open = pc.offers.filter(function (o) { return !o.renew; }).length;
    if (pc.leads.length < 3 && open < 5 && R.chance(Math.min(0.5, C.leadRate(st) * (wt ? 2.2 : 1)))) C.newLead(st, wt);
  };
  C.newLead = function (st, fast) {
    var pc = st.pc, x = C.pickClubs(st, 1)[0]; if (!x) return null;
    var l = { c: x.c.id, s: 0, gap: Math.round(x.gap * 10) / 10, next: st.week + (fast ? 1 : R.randInt(1, 3)), w0: st.week };
    pc.leads = pc.leads || []; pc.leads.push(l);
    var c = x.c, lg = D.leagueNames ? ' (' + D.leagueNames[c.league] + ')' : '', an = agName(st);
    if (an) chron(st, '📞', 'Anfrage bei ' + (R.ag && R.ag.fem && R.ag.fem(R.ag.current(st)) ? 'deiner Beraterin' : 'deinem Berater'), an + ' berichtet: ' + c.name + lg + ' hat sich nach dir erkundigt – nach Vertragssituation, Gehalt und ob du offen für einen Wechsel wärst.', 1);
    else chron(st, '👀', 'Ein Verein erkundigt sich', 'Über Umwege hörst du: ' + c.name + lg + ' beobachtet dich und hat sich nach deiner Vertragssituation erkundigt.', 1);
    return l;
  };
  function ambition(c) { var r = c.reputation || 50; return c.league >= 2 ? (r >= 60 ? 'den Aufstieg' : 'einen Platz im oberen Drittel') : r >= 88 ? 'die Meisterschaft und die Champions League' : r >= 76 ? 'den Europapokal' : r >= 62 ? 'die obere Tabellenhälfte' : 'einen sicheren Mittelfeldplatz'; }
  function roleOf(gap) { return gap > 3 ? 'Stammspieler' : gap > -1 ? 'Rotation' : 'Herausforderer'; }
  C.leadStep = function (st, l) {
    var pc = st.pc, c = st.clubs[l.c], drop = function () { pc.leads = pc.leads.filter(function (x) { return x !== l; }); };
    if (!c) { drop(); return; }
    if (l.s === 0) { // Trainer fühlt vor – oder der Verein entscheidet sich anders
      if (R.chance(0.18)) { drop(); var an = agName(st); if (an) chron(st, '🤷', 'Interesse abgekühlt', an + ': „' + c.short + ' hat sich für einen anderen Spieler entschieden. Kommt vor.“', 1); return; }
      l.s = 1; l.next = st.week + R.randInt(1, 2);
      chron(st, '☎️', 'Anruf vom Trainer von ' + c.short, 'Der Trainer von ' + c.name + ' meldet sich persönlich, fragt, wie zufrieden du bist, und fühlt vor, ob du dir einen Wechsel grundsätzlich vorstellen kannst.', 2);
      return;
    }
    if (l.s === 1) { // Gespräch über Rolle und Ambitionen
      l.s = 2; l.next = st.week + R.randInt(1, 3);
      var txt = 'Gespräch mit ' + c.name + ': Man sieht dich als ' + roleOf(l.gap) + ' und plant mit dir für ' + ambition(c) + '. Wie reagierst du?';
      if (!st.pendingEvent) st.pendingEvent = { custom: { t: txt, ic: '🤝', o: [opt('Interesse zeigen', { k: 'pc', e: 'leadYes', v: l.c }, 'Angebot kommt bald, etwas besser'), opt('Erst einmal abwarten', { k: 'pc', e: 'leadWait', v: l.c }, 'Angebot später'), opt('Kein Interesse', { k: 'pc', e: 'leadNo', v: l.c }, 'Gespräche beendet')] } };
      else chron(st, '🤝', 'Gespräch mit ' + c.short, 'Rolle: ' + roleOf(l.gap) + '. Ziel des Vereins: ' + ambition(c) + '. Ein Angebot soll folgen.', 2);
      return;
    }
    drop(); var o = C.offerFrom(st, c, l.gap, l.keen ? 1.05 : 1);
    chron(st, '📄', 'Vertragsangebot von ' + c.short, c.name + ' legt ein konkretes Angebot vor: ' + R.fmtMoney(o.wage) + '/Jahr, ' + o.years + ' Jahre' + (o.pre ? ', Vorvertrag zur Saison ' + T.joinLabel(o.at) : o.fee ? ', Ablöse ' + R.fmtMoney(o.fee) : ', ablösefrei') + (o.signOn ? ', Handgeld ' + R.fmtMoney(o.signOn) : '') + '.', 3);
    news(st, 'Vertragsangebot von ' + c.short, c.name + ' bietet dir einen Vertrag an – siehe ' + (R.cx ? '„Berater & Verträge“' : '„Mein Spieler“') + '.');
  };
  C.leadAnswer = function (st, e, cid) {
    var pc = st.pc, l = (pc.leads || []).filter(function (x) { return x.c === cid; })[0], c = st.clubs[cid]; if (!l || !c) return 'Okay.';
    if (e === 'leadNo') { pc.leads = pc.leads.filter(function (x) { return x !== l; }); return 'Du sagst ' + c.short + ' ab.'; }
    if (e === 'leadYes') { l.keen = true; l.next = st.week + 1; return c.short + ' freut sich – ein Angebot kommt in Kürze.'; }
    l.next = st.week + R.randInt(2, 4); return c.short + ' lässt dir Zeit und meldet sich wieder.';
  };
  C.winterTime = function (st) { return !!st.pc && (st.phase === 'winter' || (st.phase === 'season' && st.week >= S.WINTER_AFTER - 4 && st.week <= S.WINTER_AFTER + 1)); };
  C.offerFrom = function (st, c, gap, f) {
    var pc = st.pc, p = C.player(st);
    var o = { id: 'o' + st.season + '_' + st.week + '_' + c.id, clubId: c.id, wage: Math.round(C.offerFair(st) * R.randRange(1.0, 1.2) * (f || 1) * (c.league === 1 ? 1.05 : 1) / 1000) * 1000, years: R.randInt(2, 4), fee: p.contract > 1 ? Math.round(p.value / 50000) * 50000 : 0, role: roleOf(gap) };
    if (p.clubId && C.winterTime(st) && R.chance(0.75)) { // Winterwechsel: sofort im Transferfenster der Winterpause
      var cap = T.feeCap ? T.feeCap(c) : Infinity, fee = Math.round(p.value * (p.contract <= 1 ? 0.25 : 1) / 50000) * 50000;
      o.winter = true; o.terms = 1; o.at = st.season; o.fee = Math.min(fee, Math.round(cap / 50000) * 50000); o.role = roleOf(gap); C.signOn(st, o, c, p);
    }
    pc.offers.push(C.offerTerms(st, o)); pc.offerSeason = st.season + ':' + o.id; fire('offers', st);
    return o;
  };
  C.makeOffers = function (st) { // Sofortreaktion (z. B. öffentlicher Wechselwunsch): eigenes Angebot und mehrere schnelle Anbahnungen
    var pc = st.pc, p = C.player(st); if (!p) return; pc.offers = pc.offers || [];
    C.ownRenew(st); if (pc.moving || p.youth) return;
    var n = 1 + (pc.agent ? 1 : 0) + C.starLevel(st); for (var i = 0; i < n && (pc.leads || []).length < 4; i++) { var l = C.newLead(st, true); if (l) { l.s = 1; } }
  };
  C.acceptOffer = function (st, id) {
    var pc = st.pc, p = C.player(st), o = pc.offers.filter(function (x) { return x.id === id; })[0]; if (!o || !p) return { ok: false, why: 'Angebot nicht mehr gültig.' };
    var c = st.clubs[o.clubId];
    if (o.renew) { // Verlängerung: die angebotenen Jahre kommen zur Restlaufzeit hinzu (p.contract = verbleibende Saisons inkl. der laufenden)
      p.contract = Math.min(6, Math.max(0, p.contract || 0) + o.years); p.wage = o.wage; pc.trust = clamp(pc.trust + 5, 0, 100); pc.offers = [];
      news(st, 'Vertrag verlängert', W.playerName(p) + ' bleibt bis ' + (st.season + p.contract) + ' bei ' + c.short + '.'); return { ok: true, msg: 'Verlängert um ' + o.years + (o.years === 1 ? ' Jahr' : ' Jahre') + ' – neuer Vertrag bis Sommer ' + (st.season + p.contract) + '.' }; }
    if (T.isPending && T.isPending(st, p)) return { ok: false, why: 'Ein Wechsel ist bereits vereinbart.' };
    if (o.winter) {
      if (!T.windowOpen(st) && !C.winterTime(st)) { pc.offers = pc.offers.filter(function (x) { return x !== o; }); return { ok: false, why: 'Das Transferfenster ist geschlossen – das Winterangebot ist verfallen.' }; }
      pc.winterDeal = { to: c.id, fee: o.fee || 0, wage: o.wage, years: o.years, signOn: o.signOn || 0 }; pc.offers = [];
      if (T.windowOpen(st)) {
        if (C.windowLeft(st) >= 3 && C.hasPartner(st)) { // noch Zeit im Fenster: erst in zwei Wochen wechseln, vorher mit der Partnerin klären
          pc.winterDeal.wait = 2; pc.winterDeal.sched = true; pc.moving = { to: c.id, season: st.season, winter: true };
          news(st, 'Winterwechsel vereinbart', W.playerName(p) + ' wechselt in zwei Wochen zu ' + c.name + (o.fee ? ' (Ablöse ' + R.fmtMoney(o.fee) + ')' : '') + '.');
          return { ok: true, msg: 'Wechsel zu ' + c.short + ' in zwei Wochen vereinbart – Zeit, alles Private zu klären.' + (o.signOn ? ' Handgeld ' + R.fmtMoney(o.signOn) + ' bei Ankunft.' : '') };
        }
        return C.doWinterMove(st);
      }
      pc.moving = { to: c.id, season: st.season, winter: true };
      news(st, 'Winterwechsel vereinbart', W.playerName(p) + ' wechselt in der Winterpause zu ' + c.name + (o.fee ? ' (Ablöse ' + R.fmtMoney(o.fee) + ')' : '') + '.');
      return { ok: true, msg: 'Wechsel zu ' + c.short + ' in der Winterpause vereinbart.' + (o.signOn ? ' Handgeld ' + R.fmtMoney(o.signOn) + ' bei Ankunft.' : '') };
    }
    C.offerTerms(st, o);
    T.addPending(st, p, c, { fee: o.fee, wage: o.wage, years: o.years, free: !o.fee, signOn: o.signOn || 0 });
    pc.signOnDue = o.signOn ? { to: c.id, amt: o.signOn } : null;
    var pend = (st.pendingTransfers || []).filter(function (x) { return x.pid === p.id; })[0], at = pend && pend.at != null ? pend.at : st.season;
    pc.offers = []; pc.moving = { to: c.id, season: at };
    var when = C.moveText(st, at);
    news(st, at > st.season ? 'Vorvertrag unterschrieben' : 'Wechsel zur neuen Saison', W.playerName(p) + ' wechselt ' + when + ' zu ' + c.name + (o.fee ? ' (Ablöse ' + R.fmtMoney(o.fee) + ')' : ' (ablösefrei)') + '.');
    return { ok: true, msg: 'Wechsel zu ' + c.short + ' ' + when + ' vereinbart.' + (o.signOn ? ' Handgeld ' + R.fmtMoney(o.signOn) + ' bei Ankunft.' : '') };
  };
  C.declineOffer = function (st, id) { st.pc.offers = st.pc.offers.filter(function (x) { return x.id !== id; }); };

  // ---------- Ereignisse ----------
  function opt(l, a, hint) { return { l: l, plusAct: a, hint: hint }; }
  C.EVENTS = [
    { k: 'interview', ok: function (st, p) { return st.pc.fame >= 10; }, t: function (st, p) { return 'Ein Sportmagazin will ein großes Interview mit dir. Was sagst du zur Lage im Verein?'; },
      o: [opt('Diplomatisch bleiben', { k: 'pc', e: 'fame', v: 1 }, 'Bekanntheit +'), opt('Mehr Spielzeit fordern', { k: 'pc', e: 'push' }, 'Bekanntheit ++, Trainer verärgert'), opt('Absagen', { k: 'pc', e: 'none' })] },
    { k: 'party', ok: function () { return true; }, t: function () { return 'Ein paar Teamkollegen feiern heute Abend in der Stadt. Kommst du mit?'; },
      o: [opt('Mitfeiern', { k: 'pc', e: 'party' }, 'Laune +, Frische −, Risiko'), opt('Kurz vorbeischauen', { k: 'pc', e: 'mor', v: 4 }, 'Laune +'), opt('Zu Hause bleiben', { k: 'pc', e: 'trust', v: 1 }, 'Trainer +')] },
    { k: 'agent', ok: function (st) { return !st.pc.agent && st.pc.fame >= 8; }, t: function () { return 'Ein bekannter Spielerberater bietet dir seine Dienste an. Er nimmt 10 % deines Gehalts, holt dafür bessere Verträge und mehr Angebote.'; },
      o: [opt('Berater engagieren', { k: 'pc', e: 'agent' }, 'mehr Angebote, besseres Gehalt'), opt('Lieber allein verhandeln', { k: 'pc', e: 'none' })] },
    { k: 'ad', ok: function (st) { return st.pc.fame >= 20; }, t: function () { return 'Ein Sportartikelhersteller möchte dich für eine Werbekampagne.'; },
      o: [opt('Zusagen', { k: 'pc', e: 'ad' }, 'Geld +, Bekanntheit +'), opt('Ablehnen, Fokus auf Sport', { k: 'pc', e: 'trust', v: 2 }, 'Trainer +')] },
    { k: 'critic', ok: function (st, p) { return !p.youth && st.pc.trust < 55; }, t: function () { return 'Der Trainer kritisiert dich vor der Mannschaft: zu wenig Einsatz im Training.'; },
      o: [opt('Kritik annehmen und Gas geben', { k: 'pc', e: 'accept' }, 'Trainer +, Extraschichten'), opt('Widersprechen', { k: 'pc', e: 'argue' }, 'Risiko'), opt('Wechselwunsch äußern', { k: 'pc', e: 'away' }, 'Angebote, Trainer −−')] },
    { k: 'mentor', ok: function (st, p) { return p.age <= 21; }, t: function (st, p) { return 'Ein erfahrener Mitspieler bietet dir an, nach dem Training mit dir an deinen Schwächen zu arbeiten.'; },
      o: [opt('Gerne!', { k: 'pc', e: 'mentor' }, 'Stärke +'), opt('Danke, ich komme klar', { k: 'pc', e: 'none' })] },
    { k: 'charity', ok: function () { return true; }, t: function () { return 'Eine Kinderklinik fragt, ob du die jungen Patienten besuchst.'; },
      o: [opt('Natürlich', { k: 'pc', e: 'charity' }, 'Bekanntheit +, Laune +'), opt('Keine Zeit', { k: 'pc', e: 'none' })] },
    { k: 'fans', ok: function (st, p) { return !p.youth && p.form && p.form < 5.5; }, t: function () { return 'Nach schwachen Leistungen pfeifen dich einige Fans aus. Wie reagierst du?'; },
      o: [opt('Ruhig bleiben, auf dem Platz antworten', { k: 'pc', e: 'trust', v: 2 }, 'Trainer +'), opt('In den sozialen Medien zurückschießen', { k: 'pc', e: 'shitstorm' }, 'Ärger')] }
  ];
  C.randomEvent = function (st) {
    var p = C.player(st); if (!p) return null;
    var pool = C.EVENTS.filter(function (e) { return e.ok(st, p) && st.pc.lastEv !== e.k; }); if (!pool.length) return null;
    var e = R.pick(pool); st.pc.lastEv = e.k;
    return { custom: { t: e.t(st, p), ic: '🤾', o: e.o } };
  };
  C.act = function (st, a) {
    var pc = st.pc, p = C.player(st); if (!pc || !p) return null;
    var e = a.e, v = a.v || 0;
    if (e === 'none') return 'Okay.';
    if (e === 'fame') { pc.fame = clamp(pc.fame + 2 + v, 0, 100); return 'Gutes Interview – du wirst bekannter.'; }
    if (e === 'push') { pc.fame = clamp(pc.fame + 4, 0, 100); pc.trust = clamp(pc.trust - 8, 0, 100); return 'Das Interview schlägt Wellen. Der Trainer ist nicht begeistert.'; }
    if (e === 'party') { p.morale = clamp(p.morale + 10, 0, 100); p.fitness = clamp(p.fitness - 15, 20, 100); if (R.chance(0.25)) { pc.trust = clamp(pc.trust - 10, 0, 100); return 'Fotos von der Party landen in der Zeitung. Der Trainer tobt.'; } return 'Ein lustiger Abend – die Stimmung im Team ist super.'; }
    if (e === 'mor') { p.morale = clamp(p.morale + v, 0, 100); return 'Nett war’s.'; }
    if (e === 'trust') { pc.trust = clamp(pc.trust + v * 2, 0, 100); return 'Der Trainer registriert deine Professionalität.'; }
    if (e === 'agent') { pc.agent = true; return 'Du hast jetzt einen Berater. Er kümmert sich um Angebote.'; }
    if (e === 'cx' && R.cx) return R.cx.resolve(st, a.uid, a.i);
    if (e === 'ad') { var m = Math.max(5000 * K, Math.round(p.wage * 0.15 * (1 + pc.fame / 25) / 1000) * 1000); C.pay(st, m, 'Werbung'); pc.fame = clamp(pc.fame + 3, 0, 100); return 'Kampagne läuft: ' + R.fmtMoney(m) + ' für dich.'; }
    if (e === 'accept') { pc.trust = clamp(pc.trust + 6, 0, 100); pc.focus = 'extra'; return 'Du gibst Gas – Fokus auf Extraschichten.'; }
    if (e === 'argue') { if (R.chance(0.4)) { pc.trust = clamp(pc.trust + 4, 0, 100); return 'Der Trainer respektiert deine Meinung.'; } pc.trust = clamp(pc.trust - 10, 0, 100); return 'Das kam gar nicht gut an.'; }
    if (e === 'away') { pc.trust = clamp(pc.trust - 15, 0, 100); C.makeOffers(st); return 'Dein Wechselwunsch ist öffentlich. Andere Vereine melden sich.'; }
    if (e === 'mentor') { ['tec', 'pas', 'sho', 'def'].forEach(function (k) { if (p.attr[k] != null && p.pos !== 'TW') p.attr[k] = Math.min(99, p.attr[k] + 0.8); }); if (p.pos === 'TW') p.attr.gk = Math.min(99, p.attr.gk + 1.5); W.recalc(p); return 'Die Extraeinheiten zahlen sich aus.'; }
    if (e === 'charity') { pc.fame = clamp(pc.fame + 2, 0, 100); p.morale = clamp(p.morale + 6, 0, 100); return 'Ein bewegender Tag.'; }
    if (e === 'shitstorm') { pc.fame = clamp(pc.fame + 1, 0, 100); pc.trust = clamp(pc.trust - 6, 0, 100); p.morale = clamp(p.morale - 6, 0, 100); return 'Shitstorm – der Verein bittet um Zurückhaltung.'; }
    if (e === 'retire') { C.retire(st); return 'Du beendest deine Karriere.'; }
    if (e === 'leadYes' || e === 'leadNo' || e === 'leadWait') return C.leadAnswer(st, e, a.v);
    if (e === 'goon') { pc.retireAsked = st.season; return 'Noch eine Saison!'; }
    return null;
  };

  // ---------- Saisonwechsel ----------
  C.seasonEnd = function (st) { // vor dem Altern
    var pc = st.pc, p = C.player(st); if (!pc || pc.retired || !p) return;
    var c = p.clubId && st.clubs[p.clubId], pos = 0, lg = c ? c.league : 0;
    if (c && st.finalTables) Object.keys(st.finalTables).forEach(function (k) { var i = (st.finalTables[k] || []).indexOf(c.id); if (i >= 0) { pos = i + 1; lg = +k || lg; } });
    pc.seasons.push({ season: st.season, club: c ? c.short : 'vereinslos', clubId: c ? c.id : null, league: lg, youth: !!p.youth, apps: p.stats.apps, goals: p.stats.goals, r: C.avgRating(p), ovr: p.ovr, pos: pos });
    if (c && pos === 1 && lg === 1 && !p.youth && p.stats.apps >= 5) { pc.titles = (pc.titles || []).concat(['Meister ' + st.season]); C.milestone(st, 'title' + st.season, 'Meister!', 'Der Titel mit ' + c.short + '!'); }
    var hs = st.history && st.history[st.history.length - 1]; if (hs && hs.season === st.season && c && hs.cup === c.id && !p.youth) pc.titles = (pc.titles || []).concat(['Pokalsieger ' + st.season]);
    pc.last = { a: 0, g: 0, r: 0 };
    fire('seasonEnd', st);
  };
  C.newSeason = function (st) { // nach st.season++
    var pc = st.pc, p = C.player(st); if (!pc || pc.retired) return;
    if (!p) { pc.retired = true; return; }
    pc.offers = []; pc.leads = []; pc.winterDeal = null; if (!(pc.moving && pc.moving.season >= st.season && T.isPending(st, p))) pc.moving = null; C.checkClub(st, p); // Vorvertrag für eine spätere Saison bleibt bestehen
    if (!p.clubId && !(R.life && R.life.onClubless)) { // vereinslos ohne Lebenssimulation: nimmt das beste Angebot an (sonst kommen laufend Angebote)
      var cands = Object.keys(st.clubs).map(function (k) { return st.clubs[k]; }).filter(function (c) { return !c.foreign && c.league && W.squad(st, c.id).length < 27; })
        .sort(function (a, b) { return Math.abs(M_avg(st, a, p) - p.ovr) - Math.abs(M_avg(st, b, p) - p.ovr); });
      var c = cands[0];
      if (c) { T.executeTransfer(st, p, c, 0, Math.round(W.fairWage(p) / 1000) * 1000, 2); pc.club = c.id; pc.trust = 45; news(st, 'Neuer Verein: ' + c.name, 'Nach dem Vertragsende unterschreibt ' + W.playerName(p) + ' für zwei Jahre bei ' + c.short + '.'); }
    }
    fire('newSeason', st);
    if (p.age >= 38) { C.retire(st); return; }
    if (p.age >= 33 && pc.retireAsked !== st.season && !st.pendingEvent) {
      st.pendingEvent = { custom: { t: 'Mit ' + p.age + ' Jahren stellt sich die Frage: Noch eine Saison – oder ist jetzt der richtige Moment für das Karriereende? Danach kannst du als Manager weitermachen.', ic: '👋', o: [opt('Weiterspielen', { k: 'pc', e: 'goon' }), opt('Karriere beenden', { k: 'pc', e: 'retire' }, 'als Manager weitermachen')] } };
    }
  };
  function M_avg(st, c, p) { var sq = W.squad(st, c.id).filter(function (x) { return x.pos === p.pos; }); return sq.length ? R.avg(sq, function (x) { return x.ovr; }) : 50; }

  // ---------- Karriereende → Manager ----------
  C.retire = function (st) {
    var pc = st.pc, p = C.player(st); if (!pc || pc.retired) return;
    pc.retired = true; pc.retiredSeason = st.season;
    if (p) { pc.final = { name: W.playerName(p), apps: p.career ? p.career.apps : 0, goals: p.career ? p.career.goals : 0, ovr: p.ovr, age: p.age, wage: p.wage }; var c = p.clubId && st.clubs[p.clubId]; if (c && c.legends && pc.final.apps > 200) c.legends.push({ name: pc.final.name, apps: pc.final.apps, goals: pc.final.goals, season: st.season }); T.release(st, p); delete st.players[p.id]; }
    fire('retire', st);
    var mg = st.manager; mg.unemployed = true; mg.clubId = null; mg.role = 'manager'; mg.offers = []; mg.jobWeeks = 0; mg.reputation = clamp(Math.round(15 + pc.fame * 0.5), 10, 70); mg.history = mg.history || [];
    news(st, 'Karriereende', (pc.final ? pc.final.name + ' hängt die Schuhe an den Nagel: ' + pc.final.apps + ' Spiele, ' + pc.final.goals + ' ' + CFG.goalWord + '.' : '') + ' Als Manager-Neuling wartest du jetzt auf erste Jobangebote.');
  };
})(RFM);
