// ANWURF! – Saisonablauf: Spielplan, Spieltage, DHB-Pokal, Aufstiegsrunde, Saisonwechsel, Karriere
(function (R) {
  var D = R.data, W = R.world, E = R.econ, M = R.match, T = R.transfers;
  var S = R.season = {};

  // Pokalrunden: Qualifikation (Vorbereitung Woche 3) und 1. Runde (Woche 4), danach Spielwochen der Liga.
  // -1 = Vorbereitung Woche 3, 0 = Vorbereitung Woche 4, sonst Spielwoche
  S.CUP_WEEKS = [-1, 0, 7, 12, 20, 31, 31]; // Halbfinale und Finale: Final 4 an einem Wochenende (Woche 31, Finale am Finaltag danach)
  S.CUP_FINAL = 6;
  S.PREP_WEEKS = 4;      // Saisonvorbereitung
  S.WINTER_AFTER = 17;   // Winterpause (EM/WM-Pause) nach dem 17. Spieltag …
  S.WINTER_WEEKS = 6;    // … für 6 Wochen
  // Pokalrunde dieser Woche (Index) oder -1
  S.cupRoundNow = function (st) {
    if (st.phase === 'preseason') { var pw = st.prep || 1; return pw === S.PREP_WEEKS - 1 ? 0 : pw === S.PREP_WEEKS ? 1 : -1; }
    // offene Runden aus der Vorbereitung im nächsten Ligaspiel nachholen
    if (st.phase === 'season' && st.cup && st.cup.rounds.length <= 2 && !st.cup.rounds[st.cup.rounds.length - 1].ties.every(function (t) { return t.winner; })) return st.cup.rounds.length - 1;
    if (st.phase === 'season') { var w = st.week + 1, i = S.CUP_WEEKS.indexOf(w), rd = st.cup && st.cup.rounds[i]; return w >= 1 && i > 1 && !(rd && rd.ties.every(function (t) { return t.winner; })) ? i : -1; }
    return -1;
  };
  // Kalendertext: „Vorbereitung 2/4“, „7. Spieltag“, „Winterpause 3/6“
  S.calText = function (st, short) {
    if (st.phase === 'preseason') return (short ? 'Vorb. ' : 'Vorbereitung ') + (st.prep || 1) + '/' + S.PREP_WEEKS;
    if (st.phase === 'winter') return (short ? 'Winter ' : 'Winterpause ') + (st.winter || 1) + '/' + S.WINTER_WEEKS;
    if (st.phase === 'season' && S.finalDay && S.finalDay(st)) return short ? 'Final 4' : 'Final 4 – Finaltag';
    if (st.phase === 'season') return short ? st.week + '/34' : st.week + '. Spieltag';
    return st.phase === 'releg' ? 'Aufstiegsrunde' : 'Saisonende';
  };
  S.fxLabel = function (st, fx) {
    if (fx.comp === 'league') return (st.week + 1) + '. Spieltag';
    if (fx.comp === 'friendly') return 'Testspiel (' + S.calText(st) + ')';
    if (fx.comp === 'releg') return 'Aufstiegsrunde';
    if (fx.comp === 'euro') return R.euro.label(st, fx);
    var ci = fx.key && fx.key.charAt(0) === 'C' ? +fx.key.split('-')[1] : S.cupRoundNow(st); return 'DHB-Pokal – ' + (ci >= S.CUP_FINAL - 1 ? 'Final 4, ' : '') + (st.cup.rounds[ci] ? st.cup.rounds[ci].name : '');
  };
  S.isBreak = function (st) { return st.phase === 'preseason' || st.phase === 'winter'; };
  // Wochen-Schlüssel für die Planung der Vorbereitung/Winterpause
  S.breakKey = function (st) { return st.phase === 'winter' ? 'w' + (st.winter || 1) : 'p' + (st.prep || 1); };
  S.CUP_NAMES = ['Qualifikation', '1. Runde', '2. Runde', 'Achtelfinale', 'Viertelfinale', 'Halbfinale', 'Finale'];
  S.CUP_PRIZE = [5000, 10000, 20000, 40000, 80000, 150000, 300000];
  // Ligaprämien je Spielklasse (1. bis letzter Platz)
  S.LEAGUE_PRIZE = { 1: [1200000, 300000], 2: [300000, 80000], 3: [60000, 15000], 4: [12000, 2000] };
  S.prizeFor = function (key) { return S.LEAGUE_PRIZE[D.leagueTier[key]]; };

  // Einnahmen des eigenen Vereins im Pokal/Europapokal dieser Saison: { cup: {prize, gate}, euro: {gate} }
  S.compEarn = function (st, k) {
    if (!st.compEarn || st.compEarn.season !== st.season) st.compEarn = { season: st.season, cup: { prize: 0, gate: 0 }, euro: { prize: 0, gate: 0 } };
    return st.compEarn[k];
  };
  S.compKey = function (fx) { return fx.comp === 'euro' ? 'euro' : fx.comp === 'cup' || fx.comp === 'final' ? 'cup' : null; };
  // Zuschauereinnahmen des eigenen Vereins in einem Pokal-/Europapokalspiel mitschreiben
  S.trackGate = function (st, fx, cash0) {
    var uc = S.userClub(st), k = S.compKey(fx); if (!uc || !k || (fx.h !== uc.id && fx.a !== uc.id)) return;
    var d = uc.cash - cash0; if (d > 0) S.compEarn(st, k).gate += d;
  };
  S.earnText = function (prize, gate) {
    if (prize + gate <= 0) return 'Einnahmen gab es diesmal leider keine.';
    return 'Insgesamt haben wir ' + R.fmtMoney(prize + gate) + ' eingenommen' + (gate > 0 ? ' (Prämien ' + R.fmtMoney(prize) + ', Zuschauereinnahmen ' + R.fmtMoney(gate) + ')' : '') + '.';
  };
  // Verein für Titel-Screens: eigener Verein im Manager-Modus, in der Spielerkarriere der Verein des eigenen Spielers
  S.celebClub = function (st) { var uc = S.userClub(st); if (uc) return uc; var p = R.pc && R.pc.player ? R.pc.player(st) : null; return p && p.clubId && !p.youth && st.pc && !st.pc.retired ? st.clubs[p.clubId] : null; };
  // Große Momente (Meisterschaft, Pokal- und Europapokalfinale): eigener Bildschirm (js/ui_celebrate.js)
  S.celebrate = function (st, o) {
    o.season = st.season; o.week = st.week;
    (st.celebrations || (st.celebrations = [])).push(o);
    var log = st.celebrationLog || (st.celebrationLog = []); log.push(JSON.parse(JSON.stringify(o))); if (log.length > 60) log.shift();
  };
  // Ergebnis aus Sicht des eigenen Vereins, z. B. „31:28“ oder „30:30 (n. 7m 4:3)“
  S.resFor = function (r, home) {
    if (!r) return '';
    return (home ? r.hg + ':' + r.ag : r.ag + ':' + r.hg) + (r.pens ? ' (n. 7m ' + (home ? r.pens[0] + ':' + r.pens[1] : r.pens[1] + ':' + r.pens[0]) + ')' : '');
  };
  S.inRound = function (n) { return (/Runde|Qualifikation|Gruppenphase/.test(n) ? 'in der ' : 'im ') + n; };

  S.news = function (st, title, text, type) {
    st.news.unshift({ season: st.season, week: st.week, title: title, text: text || '', type: type || 'info' });
    if (st.news.length > 120) st.news.length = 120;
  };
  S.achieve = function (st, key) {
    if (st.achievements[key]) return false;
    st.achievements[key] = { season: st.season, week: st.week, cheat: !!st.cheatUsed };
    S.news(st, 'Erfolg freigeschaltet: ' + D.achievements[key][0], D.achievements[key][1], 'achievement');
    st.toast = { text: '🏆 ' + D.achievements[key][0] };
    return true;
  };
  S.userClub = function (st) { return st.manager.unemployed ? null : st.clubs[st.manager.clubId]; };

  // Spielwochen je Saison (34). Die Staffeln der 3. Liga (16 Vereine = 30 Spieltage) haben spielfreie Wochen.
  S.SEASON_WEEKS = 34;
  S.weekPlan = function (nRounds) {
    var W_ = S.SEASON_WEEKS, diff = nRounds - W_, special = {};
    if (diff !== 0) {
      // Sonderwochen gleichmäßig verteilen, möglichst nicht in Pokalwochen und nicht in der Winterpause (16–18)
      var cand = [];
      for (var w = 3; w <= W_ - 1; w++) if (S.CUP_WEEKS.indexOf(w) < 0 && (w < 16 || w > 18)) cand.push(w);
      var k = Math.min(Math.abs(diff), cand.length);
      for (var i = 0; i < k; i++) special[cand[Math.floor((i + 0.5) * cand.length / k)]] = true;
    }
    var plan = [], r = 0;
    for (var wk = 1; wk <= W_; wk++) {
      var n = special[wk] ? (diff > 0 ? 2 : 0) : 1, md = [];
      for (var j = 0; j < n && r < nRounds; j++) md.push(r++);
      plan.push(md);
    }
    while (r < nRounds) plan[W_ - 1].push(r++); // Sicherheitsnetz
    return plan;
  };
  // Spieltage (Indizes in lg.fixtures), die in Spielwoche „week“ (1-basiert) stattfinden
  S.roundsOf = function (st, l, week) {
    var lg = st.leagues[l];
    if (!lg.weeks) return week >= 1 && week <= lg.fixtures.length ? [week - 1] : [];
    return lg.weeks[week - 1] || [];
  };
  // Anzahl der Spieltage bis einschließlich Spielwoche „week“
  S.roundsUpTo = function (st, l, week) {
    var n = 0; for (var w = 1; w <= week; w++) n += S.roundsOf(st, l, w).length; return n;
  };
  S.leagueSize = function (st, l) { return st.leagues[l] ? st.leagues[l].clubIds.length : 18; };

  // Doppelrunde (Kreismethode): jede Mannschaft hat gleich viele Heim- und Auswärtsspiele
  S.makeSchedule = function (ids) {
    var teams = R.shuffle(ids.slice()), rounds = [];
    if (teams.length % 2) teams.push(null); // ungerade Anzahl (eigene Liga): ein Team ist je Spieltag spielfrei
    var n = teams.length;
    var fixed = teams[0], rot = teams.slice(1);
    for (var r = 0; r < n - 1; r++) {
      var md = [], cur = [fixed].concat(rot);
      for (var i = 0; i < n / 2; i++) {
        var a = cur[i], b = cur[n - 1 - i];
        var home = (i === 0) ? (r % 2 === 0 ? a : b) : (i % 2 === 0 ? a : b); // Heim/Auswärts wechseln sich ab
        if (a && b) md.push({ h: home, a: home === a ? b : a, r: null });
      }
      rounds.push(md);
      rot.unshift(rot.pop());
    }
    var second = rounds.map(function (md) { return md.map(function (f) { return { h: f.a, a: f.h, r: null }; }); });
    return rounds.concat(second);
  };

  S.table = function (st, lvl, mode, uptoWeek) {
    var lg = st.leagues[lvl], rows = {};
    lg.clubIds.forEach(function (id) { rows[id] = { id: id, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] }; });
    var lim = uptoWeek || lg.fixtures.length;
    for (var w = 0; w < lim && w < lg.fixtures.length; w++) {
      lg.fixtures[w].forEach(function (f) {
        if (!f.r) return;
        var h = rows[f.h], a = rows[f.a]; if (!h || !a) return;
        var hg = f.r.hg, ag = f.r.ag;
        // Handball: 2 Punkte für einen Sieg, 1 für ein Unentschieden
        if (mode !== 'away') { h.p++; h.gf += hg; h.ga += ag; if (hg > ag) { h.w++; h.pts += 2; h.form.push('S'); } else if (hg === ag) { h.d++; h.pts++; h.form.push('U'); } else { h.l++; h.form.push('N'); } }
        if (mode !== 'home') { a.p++; a.gf += ag; a.ga += hg; if (ag > hg) { a.w++; a.pts += 2; a.form.push('S'); } else if (hg === ag) { a.d++; a.pts++; a.form.push('U'); } else { a.l++; a.form.push('N'); } }
        if (mode === 'home') { a.form.push(ag > hg ? 'S' : ag === hg ? 'U' : 'N'); }
        if (mode === 'away') { h.form.push(hg > ag ? 'S' : hg === ag ? 'U' : 'N'); }
      });
    }
    var arr = Object.keys(rows).map(function (k) { var r = rows[k]; var c = st.clubs[k]; if (!mode && c && c.pointsPenalty) r.pts -= c.pointsPenalty; r.pen = (!mode && c) ? c.pointsPenalty || 0 : 0; return r; });
    if (mode === 'form') {
      arr.forEach(function (r) { var f = r.form.slice(-5); r.pts = R.sum(f, function (x) { return x === 'S' ? 2 : x === 'U' ? 1 : 0; }); r.p = f.length; });
    }
    arr.sort(function (a, b) { return b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf || (st.clubs[a.id].name < st.clubs[b.id].name ? -1 : 1); });
    return arr;
  };

  S.startSeason = function (st, first) {
    D.leagueKeys.forEach(function (l) {
      if (!st.leagues[l]) st.leagues[l] = { level: D.leagueTier[l], key: l, name: D.leagueNames[l], clubIds: [], fixtures: [] };
      st.leagues[l].clubIds = W.clubsInLeague(st, l).map(function (c) { return c.id; });
      st.leagues[l].fixtures = S.makeSchedule(st.leagues[l].clubIds);
      st.leagues[l].weeks = S.weekPlan(st.leagues[l].fixtures.length);
    });
    S.drawCup(st, 0);
    st.releg = null; st.week = 0; st.phase = 'preseason'; st.prep = 1; st.winter = 0; st.campDone = false; st.winterCampDone = false;
    // Abstiegs-/Ligaklausel: Gehälter über der Obergrenze der neuen Liga werden gekappt
    if (W.capWage && !first) Object.keys(st.players).forEach(function (id) {
      var p = st.players[id], c = p && p.clubId ? st.clubs[p.clubId] : null; if (!c || !p.wage) return;
      if (R.pc && R.pc.isPc && R.pc.isPc(st, p) && c.league === 1) return; // Karrierespieler: ausgehandeltes Gehalt gilt (Ligaklausel nur bei Abstieg)
      var cap = W.wageCap(c); if (p.wage <= cap) return;
      if (c.userControlled) S.news(st, 'Ligaklausel: Gehalt von ' + W.playerName(p) + ' angepasst', 'Wegen der Ligazugehörigkeit sinkt sein Jahresgehalt von ' + R.fmtMoney(p.wage) + ' auf ' + R.fmtMoney(cap) + '.', 'finanz');
      p.wage = cap;
    });
    S.setPlanEvent(st, 'preseason');
    var keep = {}; Object.keys(st.plan || {}).forEach(function (k) { if (k.charAt(0) === 'p' && !st.plan[k].done) keep[k] = st.plan[k]; }); st.plan = keep;
    // Saisonziele / Vorstandserwartung
    D.leagueKeys.forEach(function (l) {
      var cl = W.clubsInLeague(st, l).map(function (c) { M.autoBest(st, c); return { c: c, s: M.squadStrength(st, c) }; }).sort(function (a, b) { return b.s - a.s; });
      cl.forEach(function (x, i) { x.c.expectedPos = i + 1; x.c.leagueSize = cl.length; });
    });
    var uc = S.userClub(st);
    if (uc) {
      st.manager.boardTarget = S.targetFor(uc);
      st.manager.transferBudget = Math.max(0, Math.round(uc.cash * 0.45 / 5000) * 5000);
      S.ensureSponsors(st, uc);
    }
    Object.keys(st.clubs).forEach(function (k) { var c = st.clubs[k]; c.fin.season = {}; c.attendanceHist = []; if (!c.userControlled) S.aiSponsors(st, c); });
    if (R.euro && R.euro.startSeason) R.euro.startSeason(st); // Meister-Liga und Top-Liga auslosen
  };

  S.targetFor = function (club) {
    var e = club.expectedPos || 9, n = club.leagueSize || 18;
    if (club.league === 4) { // eigene Liga: Meister steigt auf
      if (e <= 2) return { pos: 1, text: 'Meisterschaft (Aufstieg)' };
      if (e <= Math.ceil(n / 3)) return { pos: Math.ceil(n / 3), text: 'Spitzengruppe' };
      return { pos: n, text: 'Spaß am Handball' };
    }
    if (club.league === 3) { // 3. Liga: Nur der Staffelsieger erreicht die Aufstiegsrunde, abgestiegen wird nicht
      if (e <= 2) return { pos: 1, text: 'Staffelsieg (Aufstiegsrunde)' };
      if (e <= 5) return { pos: 5, text: 'Spitzengruppe' };
      if (e <= 10) return { pos: 10, text: 'Gesichertes Mittelfeld' };
      return { pos: n, text: 'Ruhige Saison' };
    }
    if (e <= 2) return { pos: 2, text: club.league === 1 ? 'Meisterschaft' : 'Aufstieg' };
    if (e <= 6) return { pos: 6, text: club.league === 1 ? 'Oberes Tabellendrittel' : 'Aufstiegskampf' };
    if (e <= 12) return { pos: 12, text: 'Gesichertes Mittelfeld' };
    return { pos: club.league === 3 ? n : n - 3, text: club.league === 3 ? 'Ruhige Saison' : 'Klassenerhalt' };
  };

  // ---------- Pokal ----------
  // Nach einer gespielten Pokalrunde: nächste Runde auslosen bzw. Pokalsieger ehren
  S.advanceCup = function (st) {
    if (!st.cup || !st.cup.rounds.length || st.cup.winner) return;
    var n = st.cup.rounds.length, last = st.cup.rounds[n - 1];
    if (!last.ties.every(function (t) { return t.winner; })) return;
    S.cupUserNews(st, n - 1);
    if (n < S.CUP_NAMES.length) S.drawCup(st, n); else S.cupFinished(st);
  };
  // Meldung für den eigenen Verein nach einer Pokalrunde: Weiterkommen mit Prämie oder Ausscheiden mit Gesamteinnahmen
  S.cupUserNews = function (st, ci) {
    var uc = S.userClub(st), rd = st.cup.rounds[ci]; if (!rd) return;
    if (!uc) { var cc = S.celebClub(st), tc = cc && rd.ties.filter(function (x) { return x.h === cc.id || x.a === cc.id; })[0]; if (tc && ci === S.CUP_FINAL) S.celebrate(st, { kind: 'cup', win: tc.winner === cc.id, club: cc.id, opp: tc.h === cc.id ? tc.a : tc.h, oppName: st.clubs[tc.h === cc.id ? tc.a : tc.h].name, res: S.resFor(tc.r, tc.h === cc.id), prize: 0, earn: 0, career: true }); return; }
    var t = rd.ties.filter(function (x) { return x.h === uc.id || x.a === uc.id; })[0]; if (!t) return;
    var opp = st.clubs[t.h === uc.id ? t.a : t.h], e = S.compEarn(st, 'cup'), prize = S.CUP_PRIZE[ci];
    if (ci === S.CUP_FINAL) S.celebrate(st, { kind: 'cup', win: t.winner === uc.id, club: uc.id, opp: opp.id, oppName: opp.name, res: S.resFor(t.r, t.h === uc.id), prize: t.winner === uc.id ? prize : 0, earn: e.prize + e.gate });
    if (t.winner === uc.id && ci === S.CUP_FINAL) {
      S.news(st, 'DHB-Pokal: Titelprämie überwiesen', 'Für den Pokalsieg gegen ' + opp.name + ' wurden ' + R.fmtMoney(prize) + ' überwiesen. ' + S.earnText(e.prize, e.gate), 'liga');
    } else if (t.winner === uc.id) {
      var nx = S.CUP_NAMES[ci + 1];
      S.news(st, 'DHB-Pokal: Wir stehen ' + S.inRound(nx) + '!', 'Nach dem Sieg gegen ' + opp.name + ' haben wir ' + (/Runde/.test(nx) ? 'die ' : 'das ') + nx + ' erreicht. Die Prämie von ' + R.fmtMoney(prize) + ' wurde überwiesen.', 'liga');
    } else {
      S.news(st, 'DHB-Pokal: Unsere Reise endet ' + S.inRound(rd.name), 'Gegen ' + opp.name + ' ist ' + S.inRound(rd.name) + ' Schluss. ' + S.earnText(e.prize, e.gate), 'liga');
    }
  };
  S.drawCup = function (st, round) {
    if (round === 0) {
      var all = Object.keys(st.clubs);
      // Freilose für die Qualifikation: alle Bundesligisten, dann Zweitligisten, damit die 1. Runde genau 64 Teams hat (100 Teams → 28 Freilose)
      var nBye = R.clamp(128 - all.length, 0, all.length);
      var l1 = R.shuffle(all.filter(function (id) { return st.clubs[id].league === 1; }));
      var l2 = R.shuffle(all.filter(function (id) { return st.clubs[id].league === 2; }));
      var byes = l1.concat(l2).slice(0, nBye);
      var rest = R.shuffle(all.filter(function (id) { return byes.indexOf(id) < 0; }));
      st.cup = { rounds: [], byes: byes, winner: null, alive: all.slice() };
      st.cup.rounds.push({ name: S.CUP_NAMES[0], week: S.CUP_WEEKS[0], ties: S.pairCup(st, rest) });
      return;
    }
    var prev = st.cup.rounds[round - 1];
    var adv = prev.ties.map(function (t) { return t.winner; });
    if (round === 1) adv = adv.concat(st.cup.byes);
    st.cup.rounds.push({ name: S.CUP_NAMES[round], week: S.CUP_WEEKS[round], ties: S.pairCup(st, R.shuffle(adv), round >= S.CUP_FINAL - 1) });
  };
  S.pairCup = function (st, ids, final) {
    var ties = [];
    for (var i = 0; i + 1 < ids.length; i += 2) {
      var a = ids[i], b = ids[i + 1];
      if (!final && st.clubs[a].league < st.clubs[b].league) { var t = a; a = b; b = t; } // Unterklassige haben Heimrecht
      ties.push({ h: a, a: b, r: null, winner: null, neutral: !!final });
    }
    return ties;
  };

  // ---------- Spieltag vorbereiten ----------
  // Liefert alle Partien der Woche; Partien mit Beteiligung des Nutzers werden markiert.
  S.prepareWeek = function (st) {
    var list = [], uc = st.manager.unemployed ? null : st.manager.clubId;
    var pcp = !uc && R.pc && R.pc.player && st.pc && !st.pc.retired ? R.pc.player(st) : null, ec = uc || (pcp && !pcp.youth ? pcp.clubId : null); // Europapokal auch für den Verein des Karrierespielers
    if (R.euro && R.euro.ensure) R.euro.ensure(st);
    if (S.finalDay(st)) {
      // Finaltag des Final 4: nur die Endspiele (Pokal und Europapokal)
      var cfi = S.CUP_FINAL, cfr = st.cup && st.cup.rounds[cfi];
      if (cfr && !st.cup.winner) cfr.ties.forEach(function (t, i) { if (!t.winner) list.push({ key: 'C-' + cfi + '-' + i, comp: 'final', h: t.h, a: t.a, neutral: true, venue: S.cupVenue(), extraTime: true }); });
      R.euro.weekFixtures(st, true).forEach(function (x) { if (ec && (x.h === ec || x.a === ec)) list.push(x); });
      list.forEach(function (x) { x.user = (x.h === uc || x.a === uc); });
      return { list: list, finalDay: true };
    }
    if (st.phase === 'preseason' || st.phase === 'season' || st.phase === 'winter') {
      var week = st.week + 1;
      if (st.phase === 'season' && week > S.SEASON_WEEKS) return { list: [], week: week };
      var ci = S.cupRoundNow(st);
      if (ci >= 0 && st.cup.rounds[ci]) st.cup.rounds[ci].ties.forEach(function (t, i) {
        list.push({ key: 'C-' + ci + '-' + i, comp: ci === S.CUP_FINAL ? 'final' : 'cup', h: t.h, a: t.a, neutral: t.neutral, venue: t.neutral ? S.cupVenue() : null, extraTime: true });
      });
      // Testspiel aus dem Vorbereitungsplan des Nutzers
      if (S.isBreak(st) && uc) {
        var pl = st.plan && st.plan[S.breakKey(st)];
        if (pl && pl.type === 'test' && st.clubs[pl.opp] && !list.some(function (x) { return x.h === uc || x.a === uc; }))
          list.push({ key: 'F-' + S.breakKey(st), comp: 'friendly', h: pl.home ? uc : pl.opp, a: pl.home ? pl.opp : uc });
      }
      // Europapokal: Spiele des eigenen Vereins (alle übrigen laufen als Schnellergebnis, siehe js/euro.js)
      if (st.phase === 'season' && R.euro && R.euro.weekFixtures && ec) R.euro.weekFixtures(st).forEach(function (x) { if (x.h === ec || x.a === ec) list.push(x); });
      if (st.phase === 'season') D.leagueKeys.forEach(function (l) {
        S.roundsOf(st, l, week).forEach(function (r) {
          st.leagues[l].fixtures[r].forEach(function (f, i) { list.push({ key: 'L-' + l + '-' + r + '-' + i, comp: 'league', h: f.h, a: f.a }); });
        });
      });
    } else if (st.phase === 'releg') {
      st.releg.forEach(function (rg, i) {
        var leg = rg.legs[st.relegLeg];
        var agg = st.relegLeg === 1 ? [rg.legs[0].r.ag, rg.legs[0].r.hg] : null; // aus Sicht des Heimteams im Rückspiel
        list.push({ key: 'R-' + i + '-' + st.relegLeg, comp: 'releg', h: leg.h, a: leg.a, extraTime: st.relegLeg === 1, aggregate: agg });
      });
    }
    list.forEach(function (x) { x.user = (x.h === uc || x.a === uc); });
    return { list: list };
  };

  S.createMatch = function (st, fx) {
    var m = M.create(st, fx.h, fx.a, { comp: fx.comp, neutral: fx.neutral, extraTime: fx.extraTime, aggregate: fx.aggregate });
    m.key = fx.key;
    return m;
  };

  // ---------- Neutrale Plätze, Final 4 ----------
  S.NEUTRAL = { total: 13000, ticket: 400000, cater: 60000, capacity: 13300, share: 180000 };
  S.cupVenue = function () { var v = D.euro && D.euro.cupVenue; return v ? { name: v[0], city: v[1], country: v[2], cap: v[3] } : null; };
  // Zuschauer und Einnahmen auf neutralem Platz; mit Spielort (fx.venue) richten sie sich nach dessen Größe
  S.neutralGate = function (st, fx, home, away) {
    var v = fx.venue, N = S.NEUTRAL, cap = v ? v.cap : N.capacity, share = v ? Math.round(cap * D.euro.gatePerSeat / 1000) * 1000 : N.share;
    [home, away].forEach(function (c) { if (c.foreign) return; c.cash += share; E.book(c, 'Eintrittsgelder', share); });
    return { total: v ? Math.round(cap * 0.97) : N.total, ticket: v ? share * 2 : N.ticket, cater: v ? Math.round(share * 0.22) : N.cater, parking: 0, capacity: cap, parts: {}, venue: v || null };
  };
  // Auswärtsspiel im Europapokal: Kulisse des Gastgebers, keine eigenen Einnahmen
  S.awayGate = function (home) { var cap = Math.round((home.fans || 10000) / 100) * 100; return { total: Math.round(cap * 0.93), ticket: 0, cater: 0, parking: 0, capacity: cap, parts: {} }; };
  // Finaltag nur im Handball (Final 4): das Endspiel folgt direkt auf das Halbfinale, ohne dass eine Woche vergeht
  S.finalDay = function (st) {
    if (st.phase !== 'season' || !D.euro || !D.euro.final4) return false;
    var cf = st.cup && st.cup.rounds[S.CUP_FINAL];
    if (cf && !st.cup.winner && cf.ties[0] && !cf.ties[0].winner) return true;
    return !!(R.euro && R.euro.finalOpen && R.euro.finalOpen(st));
  };
  S.playFinalDay = function (st, played) {
    var prep = S.prepareWeek(st), results = [];
    prep.list.forEach(function (fx) {
      var m = played[fx.key];
      if (!m) { m = S.createMatch(st, fx); M.simulate(m); }
      m.st = st;
      var ucF = S.userClub(st), cash0F = ucF ? ucF.cash : 0;
      var att = S.neutralGate(st, fx, st.clubs[fx.h], st.clubs[fx.a]);
      S.trackGate(st, fx, cash0F);
      m.attendance = att.total; m.attInfo = att;
      M.finalize(m);
      var sum = M.summary(m);
      S.storeResult(st, fx, sum, m);
      results.push({ fx: fx, sum: sum, match: m });
      if (fx.user) S.userMatchAftermath(st, fx, sum, m);
    });
    if (R.euro) R.euro.simWeek(st, true);
    S.advanceCup(st);
    st.lastResults = results.map(function (r) { return { key: r.fx.key, comp: r.fx.comp, h: r.fx.h, a: r.fx.a, hg: r.sum.hg, ag: r.sum.ag, pens: r.sum.pens, user: r.fx.user }; });
    st.rngState = R.rng.state;
    return results;
  };

  // ---------- Woche abschließen ----------
  // played: { key: fertiges Match-Objekt } (vom Nutzer live gespielte Partien)
  S.completeWeek = function (st, played) {
    played = played || {};
    st.lastUserMatches = []; // alle eigenen Spiele dieser Woche (Spielbericht mit Auswahl)
    if (S.finalDay(st)) return S.playFinalDay(st, played);
    var prep = S.prepareWeek(st);
    var results = [];
    var suspendedAtStart = {};
    var ucPlan = S.userClub(st); if (ucPlan && R.stadium) R.stadium.ensure(ucPlan); // Hallenplan für den eigenen Verein
    Object.keys(st.players).forEach(function (id) { if (st.players[id].susp > 0) suspendedAtStart[id] = true; });
    var isLeagueWeek = st.phase === 'season';
    if (isLeagueWeek) st.week++;
    st.tick = (st.tick || 0) + 1; // fortlaufende Kalenderwoche (auch Vorbereitung/Winterpause)
    if (E.seasonSales) E.seasonSales(st); // alte Spielstände: Dauerkarten/Logen nachträglich (anteilig)
    if (R.realty) R.realty.tick(st); // Immobilien: Monatsbuchungen am Monatsende (idempotent je Kalenderwoche)

    prep.list.forEach(function (fx) {
      var m = played[fx.key];
      if (!m) { m = S.createMatch(st, fx); M.simulate(m); }
      m.st = st;
      var home = st.clubs[fx.h], away = st.clubs[fx.a];
      // Zuschauer & Einnahmen
      var att, ucG = S.userClub(st), cash0 = ucG ? ucG.cash : 0;
      if (fx.comp === 'friendly') {
        // Testspiel: kleine Kulisse, kleine Einnahme, keine Tabellen/Sperren
        att = E.attendance(st, home, away, 'friendly');
        if (home.userControlled) E.matchdayIncome(st, home, att);
      } else if (fx.neutral) {
        att = S.neutralGate(st, fx, home, away);
      } else if (home.foreign) {
        att = S.awayGate(home);
      } else {
        att = E.attendance(st, home, away, fx.comp);
        E.matchdayIncome(st, home, att);
        if (home.userControlled) S.guestAftermath(st, home, away, att, fx);
        home.attendanceHist.push(att.total);
        if (home.userControlled) { // Zuschauerstatistik: Protokoll je Heimspiel (letzte 60)
          home.attLog = home.attLog || [];
          home.attLog.push({ s: st.season, w: st.week, opp: away.id, comp: fx.comp, t: att.total, cap: att.capacity, g: att.guests || 0, inc: Math.round((att.ticket || 0) + (att.cater || 0) + (att.parking || 0)), tk: Math.round(att.ticket || 0), sat: att.satisfaction != null ? Math.round(att.satisfaction) : null, p: att.parts ? { steh: att.parts.steh || 0, sitz: att.parts.sitz || 0, vip: (att.parts.vip || 0) + (att.parts.business || 0) + (att.parts.loge || 0) } : null });
          if (home.attLog.length > 60) home.attLog = home.attLog.slice(-60);
        }
        home.congestion = (home.congestion || 0) * 0.8 + att.congestion * 0.2;
        home.lastDemand = att.demand;
        home.freeTickets = 0; home.blockedArea = 0;
        if (att.total > home.records.attendance) home.records.attendance = att.total;
      }
      if (fx.comp !== 'friendly') S.trackGate(st, fx, cash0);
      m.attendance = att.total; m.attInfo = att;
      M.finalize(m);
      var sum = M.summary(m);
      var resH = sum.hg - sum.ag;
      if (fx.comp !== 'friendly') {
        if (!home.foreign) E.fanGrowthWeekly(st, home, resH, fx.neutral ? null : att);
        if (!away.foreign) E.fanGrowthWeekly(st, away, -resH, null);
        S.storeResult(st, fx, sum, m);
      } else S.friendlyAftermath(st, fx, sum, m);
      results.push({ fx: fx, sum: sum, match: m });
      if (fx.user && fx.comp !== 'friendly') S.userMatchAftermath(st, fx, sum, m);
    });
    // Nach dem Spieltag: Sperren abbauen (nur wer zu Beginn gesperrt war)
    Object.keys(suspendedAtStart).forEach(function (id) { var p = st.players[id]; if (p && p.susp > 0) p.susp--; });

    if (st.phase === 'season') {
      if (R.euro && R.euro.simWeek) R.euro.simWeek(st, false, st.week); // übrige Europapokalspiele dieser Woche
      S.weeklyUpdate(st);
      S.advanceCup(st);
      if (st.week >= S.SEASON_WEEKS) S.toRelegation(st);
      else if (st.week === S.WINTER_AFTER) {
        st.phase = 'winter'; st.winter = 1; st.winterCampDone = false;
        S.setPlanEvent(st, 'winter');
        S.news(st, 'Winterpause!', 'Nach dem ' + S.WINTER_AFTER + '. Spieltag ruht der Ball für ' + S.WINTER_WEEKS + ' Wochen. Zeit für Trainingslager, Testspiele und Transfers (Transferfenster bis einschließlich 19. Spieltag).', 'liga');
      }
    } else if (st.phase === 'preseason' || st.phase === 'winter') {
      S.breakWeek(st);
      if (st.phase === 'preseason') S.advanceCup(st); // nach der Qualifikation sofort die 1. Runde auslosen
      if (st.phase === 'preseason') {
        if ((st.prep || 1) >= S.PREP_WEEKS) {
          S.advanceCup(st);
          st.phase = 'season'; st.week = 0;
          E.seasonSales(st); // Dauerkarten & Logen für die neue Saison
          S.news(st, 'Die Saison beginnt!', 'Die Vorbereitung ist abgeschlossen – am Wochenende steigt der 1. Spieltag. Das Transferfenster ist noch bis einschließlich 3. Spieltag offen.', 'liga');
        } else st.prep = (st.prep || 1) + 1;
      } else {
        if ((st.winter || 1) >= S.WINTER_WEEKS) { st.phase = 'season'; S.news(st, 'Die Rückrunde beginnt!', 'Ende der Winterpause. Das Transferfenster schließt nach dem 19. Spieltag.', 'liga'); }
        else st.winter = (st.winter || 1) + 1;
      }
    } else if (st.phase === 'releg') {
      st.relegLeg++;
      Object.keys(st.clubs).forEach(function (k) { S.trainingWeek(st, st.clubs[k]); });
      if (st.relegLeg >= 2) S.finishRelegation(st);
    }
    T.checkTrials(st); // Probezeit von Nachwuchsspielern abgelaufen?
    st.lastResults = results.map(function (r) { return { key: r.fx.key, comp: r.fx.comp, h: r.fx.h, a: r.fx.a, hg: r.sum.hg, ag: r.sum.ag, pens: r.sum.pens, user: r.fx.user }; });
    st.rngState = R.rng.state;
    return results;
  };

  S.storeResult = function (st, fx, sum, m) {
    var parts = fx.key.split('-');
    if (parts[0] === 'L') { st.leagues[+parts[1]].fixtures[+parts[2]][+parts[3]].r = sum; }
    else if (parts[0] === 'E') R.euro.store(st, fx.key, sum);
    else if (parts[0] === 'C') {
      var ci = +parts[1], tie = st.cup.rounds[ci].ties[+parts[2]];
      tie.r = sum;
      tie.winner = (sum.pens ? (sum.pens[0] > sum.pens[1]) : (sum.hg > sum.ag)) ? tie.h : tie.a;
      var winner = st.clubs[tie.winner];
      winner.cash += S.CUP_PRIZE[ci]; E.book(winner, 'Prämien', S.CUP_PRIZE[ci]);
      if (winner.userControlled) S.compEarn(st, 'cup').prize += S.CUP_PRIZE[ci];
    } else if (parts[0] === 'R') {
      var rg = st.releg[+parts[1]], leg = rg.legs[+parts[2]];
      leg.r = sum;
      if (+parts[2] === 1) {
        var lowerGoals = rg.legs[0].r.hg + (leg.h === rg.lower ? sum.hg : sum.ag);
        var upperGoals = rg.legs[0].r.ag + (leg.h === rg.upper ? sum.hg : sum.ag);
        if (sum.pens) rg.winner = (sum.pens[0] > sum.pens[1]) ? leg.h : leg.a;
        else rg.winner = lowerGoals > upperGoals ? rg.lower : rg.upper;
      }
    }
  };

  // Bericht merken: Bezeichnung des Wettbewerbs (für die Auswahl im Spielbericht)
  S.keepUserMatch = function (st, fx) {
    var lm = st.lastUserMatch; if (!lm) return;
    lm.label = fx.comp === 'league' ? st.week + '. Spieltag' : fx.comp === 'friendly' ? 'Testspiel' : S.fxLabel(st, fx);
    lm.kind = fx.comp === 'euro' ? fx.euro : fx.comp === 'cup' || fx.comp === 'final' ? 'cup' : fx.comp === 'releg' ? 'releg' : fx.comp === 'friendly' ? 'friendly' : 'league';
    st.lastUserMatches = st.lastUserMatches || [];
    st.lastUserMatches.push(lm);
  };
  S.userMatchAftermath = function (st, fx, sum, m) {
    var uc = S.userClub(st); if (!uc) return;
    var side = fx.h === uc.id ? 0 : 1;
    var my = side === 0 ? sum.hg : sum.ag, op = side === 0 ? sum.ag : sum.hg;
    var won = sum.pens ? (sum.pens[side] > sum.pens[1 - side]) : my > op;
    if (won) S.achieve(st, 'firstWin');
    // Nachwuchskönig: fünf Eigengewächse eingesetzt
    var hg = Object.keys(m.played).filter(function (pid) { return m.played[pid] === side && W.isHomegrown(st.players[pid]); }).length;
    if (hg >= 5) S.achieve(st, 'youth');
    // Zeitung
    var H = st.clubs[fx.h], A = st.clubs[fx.a];
    var late = m.events.filter(function (e) { return e.type === 'goal' && e.min >= 59; }).pop();
    var winner = sum.hg > sum.ag ? H : sum.ag > sum.hg ? A : null, loser = winner === H ? A : H;
    var tpl;
    if (!winner) tpl = R.pick(D.headlinesDraw);
    else if (late && late.side === (winner === H ? 0 : 1) && Math.abs(sum.hg - sum.ag) === 1) tpl = R.pick(D.headlinesLate);
    else tpl = R.pick(D.headlinesWin);
    var head = tpl.replace(/\{W\}/g, winner ? winner.short.toUpperCase() : '').replace(/\{L\}/g, loser ? loser.short.toUpperCase() : '')
      .replace(/\{H\}/g, H.short.toUpperCase()).replace(/\{A\}/g, A.short.toUpperCase()).replace(/\{S\}/g, sum.hg + ':' + sum.ag).replace(/\{T\}/g, 'TRAINER');
    // Beste Werfer beider Teams statt aller Torschützen (im Handball fallen 50–70 Tore)
    var scorers = (sum.sc || []).slice(0, 4).map(function (x) { var p = st.players[x[0]]; return (p ? p.last : '?') + ' (' + x[1] + ')'; }).join(', ');
    S.news(st, head, (fx.comp === 'league' ? st.week + '. Spieltag' : fx.comp === 'releg' ? 'Aufstiegsrunde' : fx.comp === 'euro' ? R.euro.label(st, fx) : 'DHB-Pokal') + ': ' + H.name + ' – ' + A.name + ' ' + sum.hg + ':' + sum.ag + (sum.pens ? ' (n. 7m ' + sum.pens[0] + ':' + sum.pens[1] + ')' : '') + '. ' + (scorers ? 'Beste Werfer: ' + scorers + '. ' : '') + 'Zuschauer: ' + R.fmtNum(m.attendance || 0) + '.', 'match');
    // Vertrauen des Vorstands
    var exp = uc.expectedPos || 9;
    var oppC = st.clubs[side === 0 ? fx.a : fx.h];
    var expectWin = (oppC.expectedPos || 9) > exp + 3 && oppC.league >= uc.league;
    var delta = won ? (expectWin ? 2 : 4) : (my === op && !sum.pens ? (expectWin ? -1.5 : 1) : (expectWin ? -5 : -2.5));
    st.manager.trust = R.clamp(st.manager.trust + delta, 0, 100);
    st.lastUserMatch = { key: fx.key, comp: fx.comp, h: fx.h, a: fx.a, sum: sum, att: m.attInfo, ratings: m.rating, side: side, events: m.events.filter(function (e) { return e.type !== 'save' && e.type !== 'miss'; }).slice(-80).map(function (e) { return { min: e.min, type: e.type, side: e.side, text: e.text }; }), stats: { poss: m.stats.poss, shots: m.stats.shots, onT: m.stats.onTarget, chances: m.stats.chances, corners: m.stats.corners, fouls: m.stats.fouls, saves: m.stats.saves, twoMin: m.stats.twoMin, fastBreaks: m.stats.fastBreaks, turnovers: m.stats.turnovers }, goals: m.goals, assists: m.assists, motm: m.motm, headline: head };
    S.keepUserMatch(st, fx);
  };

  // ---------- Wöchentliche Prozesse ----------
  // Gästefans: Abnutzung des Gästeblocks, Schäden (z. B. zerstörte Toilette) als Ereigniskarte
  S.guestAftermath = function (st, home, away, att, fx) {
    var g = att.guests || 0; if (!g || !R.stadium) return;
    R.stadium.ensure(home);
    var plan = home.stadium, mu = E.matchup(st, home, away), derby = mu.derby >= 0.4, lgF = { 1: 1.3, 2: 1, 3: 0.8 }[home.league] || 1;
    // Fanfreundschaft: viele Gäste, aber friedlich – keine Abnutzung, keine Randale
    if (!mu.friend) plan.wear = Math.min(100, (plan.wear || 0) + g / 360 * (1 + mu.derby * 1.4) * (fx.comp === 'friendly' ? 0.3 : 1));
    home.guestStats = { season: st.season, last: g, demand: att.guestDemand, cap: att.guestCap, short: att.guestDemand > att.guestCap * 1.15 && g >= att.guestCap * 0.97 };
    var san = E.level(home, 'sanitaer') ? home.fac.sanitaer || 0 : 0;
    var p = Math.min(0.35, g / 200 * 0.014 * (1 + mu.derby * 1.7) * lgF * (1 + plan.wear / 45) * (1 - san * 0.12));
    if (mu.friend) return;
    if (st.pendingEvent || fx.comp === 'friendly' || !R.chance(p)) return;
    var type = S.forceDamageType || (R.chance(0.6) ? 'wc' : R.stadium.guestType(home) === 'steh' ? 'zaun' : 'sitze');
    var dmg = R.round({ wc: 600 + san * 900, zaun: 900, sitze: 400 }[type] * (1 + g / 500) * (derby ? 1.5 : 1), 100);
    var A = away.short;
    var texts = {
      wc: 'Nach dem Spiel gegen ' + away.name + ' ist die Toilettenanlage im Gästeblock ein Trümmerfeld: Waschbecken herausgerissen, Kabinen eingetreten, Spülkästen verschwunden. Schaden: ' + R.fmtMoney(dmg) + '.',
      zaun: 'Gästefans von ' + A + ' haben den Zaun im Gästeblock niedergerissen und Pyrotechnik gezündet. Schaden: ' + R.fmtMoney(dmg) + '.',
      sitze: 'Im Gästeblock wurden nach dem Spiel gegen ' + A + ' reihenweise Sitzschalen herausgerissen. Schaden: ' + R.fmtMoney(dmg) + '.'
    };
    st.pendingEvent = { custom: { t: texts[type], legal: true, ic: type === 'wc' ? '🚽' : type === 'zaun' ? '🚧' : '💺', o: [
      { l: 'Sofort reparieren lassen', cash: -dmg, wear: -15 },
      { l: 'Rechnung an ' + A + ' schicken (ohne Anwalt)', hint: 'Erfolgsaussicht 45 %', book: 'Rechtskosten', lottery: [[0.45, 0, A + ' übernimmt die Kosten zähneknirschend.', { legal: 'won' }], [0.55, -Math.round(dmg * 1.1), A + ' weigert sich – Sie bleiben auf dem Schaden sitzen.', { legal: 'lost' }]] },
      { l: 'Reparieren und ' + A + ' mit Anwalt auf Schadenersatz verklagen', hint: 'Reparatur ' + R.fmtMoney(dmg) + ', dann Verfahren mit Eskalationsstufen', cash: -dmg, wear: -15, legalOpen: { ic: '⚖️', kind: 'claim', title: 'Schadenersatz von ' + A, opp: away.name, oppClub: away.id, t: 'Sie fordern von ' + away.name + ' Ersatz für den Schaden im Gästeblock: ' + R.fmtMoney(dmg) + '.', stake: dmg, merit: 0.55, self: false, winBook: 'Rechtskosten', dropL: 'Doch verzichten', winTxt: A + ' ersetzt den Schaden vollständig.', loseTxt: 'Die Täter sind nicht zu ermitteln – ' + A + ' haftet nicht.' } },
      { l: type === 'wc' ? 'Dixi-Klos aufstellen, später sanieren' : 'Notdürftig flicken', cash: -Math.round(dmg * 0.3), fans: -0.3, wear: 10 }
    ] } };
    S.news(st, (type === 'wc' ? 'Toiletten zerstört! ' : 'Randale im Gästeblock! ') + A + '-Anhang wütet', texts[type], 'event');
  };

  // Woche in Vorbereitung/Winterpause: kein Ligaspiel, keine laufenden Finanzen (die laufen über die 34 Spielwochen),
  // aber Training, Trainingslager, Bauarbeiten, Transfers, Märkte und Ereignisse
  S.breakWeek = function (st) {
    var uc = S.userClub(st), key = S.breakKey(st);
    Object.keys(st.clubs).forEach(function (k) {
      var c = st.clubs[k];
      E.progressConstruction(st, c);
      S.trainingWeek(st, c);
      if (!c.userControlled) { T.aiWeekly(st, c, st.phase === 'preseason' ? 0.6 : 0.35); if (st.phase === 'preseason' && (st.prep || 1) === 1) S.aiSponsors(st, c); }
      else if (st.manager.role === 'gf') S.aiCoachDuties(st, c);
    });
    if (uc) {
      if (st.manager.role === 'trainer' || !S.planOwnerIsUser(st)) S.autoPlan(st, uc);
      var pl = st.plan && st.plan[key];
      if (pl && pl.type === 'camp' && !pl.done) { var r = S.applyCamp(st, uc, pl.camp, true); pl.done = true; pl.result = r.ok ? 'ok' : r.why; if (!r.ok) S.news(st, 'Trainingslager abgesagt', r.why, 'training'); }
    }
    E.updateMarkets(st);
    if (R.deals) R.deals.weekly(st);
    if (uc) {
      T.generateOffersForUser(st, uc);
      S.maybeLegal(st, uc);
      S.maybeEvent(st, uc);
      S.checkAchievements(st, uc);
      if (st.manager.role !== 'manager') S.autoDelegate(st, uc);
    }
    if (st.manager.unemployed) S.careerWeek(st);
  };
  // Wer plant Vorbereitung/Winterpause? Manager und Geschäftsführer selbst, beim Trainer die Vereinsführung
  S.planOwnerIsUser = function (st) { return st.manager.role !== 'trainer' && st.manager.role !== 'player'; };
  // Ereignis zu Beginn von Vorbereitung/Winterpause: führt den Spieler verpflichtend zur Planungsseite
  S.setPlanEvent = function (st, kind) { st.planEvent = (st.manager && !st.manager.unemployed && S.planOwnerIsUser(st)) ? { kind: kind, season: st.season, seen: false } : null; };
  S.planEventOpen = function (st) { var e = st.planEvent; return !!(e && !e.seen && e.season === st.season && ((e.kind === 'winter' && st.phase === 'winter') || (e.kind === 'preseason' && st.phase === 'preseason'))); };
  // Testspiel-Gegner: Vorschläge (stärker/ähnlich/schwächer)
  S.friendlyOpponents = function (st, club) {
    var all = Object.keys(st.clubs).map(function (k) { return st.clubs[k]; }).filter(function (c) { return c.id !== club.id; });
    all.sort(function (a, b) { return b.reputation - a.reputation; });
    var me = all.filter(function (c) { return c.league === club.league; });
    var up = all.filter(function (c) { return c.league < club.league || (c.league === club.league && c.reputation > club.reputation + 8); });
    var down = all.filter(function (c) { return c.league > club.league || (c.league === club.league && c.reputation < club.reputation - 8); });
    var pick = function (arr, n, off) { var out = []; for (var i = 0; i < arr.length && out.length < n; i++) { var c = arr[(i + (off || 0)) % arr.length]; if (out.indexOf(c) < 0) out.push(c); } return out; };
    var seed = (st.season * 7 + (st.phase === 'winter' ? 3 : 0)) % 11;
    var res = pick(up.slice(0, 12), 3, seed).concat(pick(me, 3, seed)).concat(pick(down.slice(-20), 3, seed));
    return res.filter(function (c, i) { return res.indexOf(c) === i; });
  };
  S.planWeeks = function (st) {
    var keys = [];
    if (st.phase === 'preseason' || st.phase === 'seasonEnd') for (var i = 1; i <= S.PREP_WEEKS; i++) keys.push({ k: 'p' + i, n: 'Vorbereitung Woche ' + i, cup: i >= S.PREP_WEEKS - 1, past: st.phase === 'preseason' && i < (st.prep || 1) });
    if (st.phase === 'winter' || (st.phase === 'season' && st.week < S.WINTER_AFTER)) for (var j = 1; j <= S.WINTER_WEEKS; j++) keys.push({ k: 'w' + j, n: 'Winterpause Woche ' + j, past: st.phase === 'winter' && j < (st.winter || 1) });
    return keys;
  };
  S.setPlan = function (st, key, item) {
    st.plan = st.plan || {};
    var old = st.plan[key];
    if (old && old.done) return { ok: false, why: 'Diese Woche ist schon vorbei.' };
    if (item && item.type === 'camp') {
      var isW = key.charAt(0) === 'w';
      var other = Object.keys(st.plan).filter(function (k) { return k !== key && k.charAt(0) === key.charAt(0) && st.plan[k] && st.plan[k].type === 'camp'; });
      if (other.length) return { ok: false, why: 'Pro ' + (isW ? 'Winterpause' : 'Vorbereitung') + ' ist ein Trainingslager möglich.' };
      if ((isW ? st.winterCampDone : st.campDone) && !(old && old.type === 'camp')) return { ok: false, why: 'Trainingslager bereits absolviert.' };
    }
    if (item && item.type === 'test' && (key === 'p' + S.PREP_WEEKS || key === 'p' + (S.PREP_WEEKS - 1))) return { ok: false, why: 'In dieser Woche steht eine Pokalrunde an.' };
    if (item) st.plan[key] = item; else delete st.plan[key];
    return { ok: true };
  };
  // Automatische Planung (Trainer-Rolle bzw. falls der Nutzer nichts geplant hat, nur für die Trainer-Rolle)
  S.autoPlan = function (st, club) {
    st.plan = st.plan || {};
    var pre = st.phase === 'preseason' ? 'p' : 'w', n = pre === 'p' ? S.PREP_WEEKS : S.WINTER_WEEKS;
    if (Object.keys(st.plan).some(function (k) { return k.charAt(0) === pre; })) return;
    var camp = D.camps.filter(function (c) { return c.cost < club.cash * 0.05; }).pop() || D.camps[0];
    var opps = S.friendlyOpponents(st, club);
    for (var i = 1; i <= n; i++) {
      var k = pre + i;
      if (i === 2) st.plan[k] = { type: 'camp', camp: camp.id };
      else if (!(pre === 'p' && i >= S.PREP_WEEKS - 1) && opps.length) st.plan[k] = { type: 'test', opp: opps[(i * 2) % opps.length].id, home: i % 2 === 1 };
    }
  };
  // Nach einem Testspiel: Teamchemie, keine Statistik
  S.friendlyAftermath = function (st, fx, sum, m) {
    [fx.h, fx.a].forEach(function (id) { var c = st.clubs[id]; if (c) c.chemistry = Math.min(100, (c.chemistry || 50) + 1.2); });
    var uc = S.userClub(st);
    if (fx.user && uc) {
      var H = st.clubs[fx.h], A = st.clubs[fx.a];
      S.news(st, 'Testspiel: ' + H.short + ' – ' + A.short + ' ' + sum.hg + ':' + sum.ag, 'Zuschauer: ' + R.fmtNum(m.attendance || 0) + '. Die Mannschaft sammelt Spielpraxis, die Teamchemie wächst.', 'match');
      st.lastUserMatch = { key: fx.key, comp: fx.comp, h: fx.h, a: fx.a, sum: sum, att: m.attInfo, ratings: m.rating, side: fx.h === uc.id ? 0 : 1, events: m.events.filter(function (e) { return e.type !== 'save' && e.type !== 'miss'; }).slice(-80).map(function (e) { return { min: e.min, type: e.type, side: e.side, text: e.text }; }), stats: { poss: m.stats.poss, shots: m.stats.shots, onT: m.stats.onTarget, chances: m.stats.chances, corners: m.stats.corners, fouls: m.stats.fouls, saves: m.stats.saves, twoMin: m.stats.twoMin, fastBreaks: m.stats.fastBreaks, turnovers: m.stats.turnovers }, goals: m.goals, assists: m.assists, motm: m.motm, headline: 'TESTSPIEL: ' + H.short.toUpperCase() + ' ' + sum.hg + ':' + sum.ag + ' ' + A.short.toUpperCase() };
      S.keepUserMatch(st, fx);
    }
  };

  S.weeklyUpdate = function (st, light) {
    var uc = S.userClub(st);
    Object.keys(st.clubs).forEach(function (k) {
      var c = st.clubs[k];
      E.weeklyFinance(st, c);
      E.progressConstruction(st, c);
      S.trainingWeek(st, c);
      if (!c.userControlled || (st.manager.role === 'trainer' && c.userControlled)) S.aiBusiness(st, c);
      if (!c.userControlled) { T.aiWeekly(st, c, st.phase === 'preseason' ? 0.6 : 0.25); S.aiYouth(st, c); }
      else if (st.manager.role === 'gf') S.aiCoachDuties(st, c);
      if (c.userControlled && c.cityAutoBuild && st.manager.role !== 'trainer') S.autoCity(st, c);
    });
    E.updateMarkets(st);
    if (R.deals) R.deals.weekly(st);
    // Verlauf für Diagramme (nur eigener Verein)
    Object.keys(st.clubs).forEach(function (k) {
      var c = st.clubs[k]; if (!c.userControlled) return;
      c.hist = c.hist || [];
      c.hist.push({ s: st.season, w: st.week, cash: Math.round(c.cash), pos: st.week > 0 ? E.leaguePos(st, c) : null, fans: c.fans });
      if (c.hist.length > 160) c.hist.splice(0, c.hist.length - 160);
    });
    if (uc) {
      T.generateOffersForUser(st, uc);
      S.maybeLegal(st, uc);
      S.maybeEvent(st, uc);
      S.checkAchievements(st, uc);
      if (!light) S.boardCheck(st, uc);
      if (st.manager.role !== 'manager') S.autoDelegate(st, uc);
    }
    if (R.plus && (uc || (R.pc && R.pc.active(st)))) R.plus.weekly(st); // Jugendligen, Karriereende
    if (R.pc && R.pc.active(st)) R.pc.weekly(st); // Spielerkarriere
    if (st.manager.unemployed) S.careerWeek(st);
    S.leagueNews(st);
  };

  // Training: Fitness, Entwicklung, Verletzungsheilung
  S.trainingWeek = function (st, club) {
    var focus = club.training || 'technik';
    var trainQ = 0.8 + E.level(club, 'training').q * 0.08 + [-0.1, 0, 0.1][club.budgets.trainorg] + ((club.coach ? club.coach.quality : 50) - 50) * 0.003 + E.staffLvl(club, 'co') * 0.03;
    var youthQ = 0.75 + E.level(club, 'jugend').q * 0.12 + (club.coach && club.coach.profile === 'Jugendförderung' ? 0.15 : 0);
    var med = E.level(club, 'medizin').q;
    var weekNo = Math.max(1, st.week);
    var focusAttr = { fitness: ['sta', 'spd'], taktik: ['pas', 'def'], angriff: ['sho', 'tec'], defensive: ['def', 'sta'], technik: ['tec', 'pas'], regeneration: [] }[focus];
    var growthF = focus === 'regeneration' ? 0.4 : 1;
    var recover = 14 + (focus === 'regeneration' ? 9 : 0) - (focus === 'fitness' ? 4 : 0) + med * 1.5 + E.staffLvl(club, 'fitness') * 1.5 + E.staffLvl(club, 'ernaehrung');
    var moraleTarget = 65 + ((D.training[focus] && D.training[focus].mor) || 0) + E.staffLvl(club, 'assistent') * 2, injF = E.injuryStaffF(club);
    if (E.staffLvl(club, 'assistent')) club.chemistry = Math.min(100, club.chemistry + E.staffLvl(club, 'assistent') * 0.15);
    if (focus === 'taktik') club.trainingBonus = 0.02;
    if (focus === 'angriff' || focus === 'defensive') club.trainingBonus = 0.008;
    for (var id in st.players) {
      var p = st.players[id];
      if (p.clubId !== club.id) continue;
      // Heilung
      if (p.inj) {
        var heal = 1 + (R.chance(med * 0.07 + E.staffLvl(club, 'reha') * 0.07) && p.inj.total < 12 ? 1 : 0);
        p.inj.weeks -= heal;
        if (p.inj.weeks <= 0) { p.inj = null; p.fitness = Math.min(p.fitness, 70); }
        continue;
      }
      p.fitness = R.clamp(p.fitness + recover, 0, 100);
      p.morale += (moraleTarget - p.morale) * 0.08;
      // Trainingsverletzung (selten; Prävention durch Medizin)
      if (focus !== 'regeneration' && R.chance(0.0025 * (focus === 'fitness' ? 1.6 : 1) * (1 - med * 0.08) * injF * (0.6 + p.risk))) {
        p.inj = M.rollInjury(st, p, med); p.inj.weeks = Math.min(p.inj.weeks, 4); p.inj.total = p.inj.weeks; p.inj.type += ' (Training)';
        if (club.userControlled) S.news(st, 'Trainingsunfall: ' + W.playerName(p), p.inj.type + ', ' + p.inj.weeks + ' Wochen Pause.', 'medizin');
      }
      // Entwicklung
      var gap = p.pot - W.overallFor(p, p.pos);
      var ageF = p.age <= 19 ? 1.35 : p.age <= 22 ? 1.1 : p.age <= 25 ? 0.65 : p.age <= 28 ? 0.3 : 0.1;
      var playF = p.youth ? 0.85 : 0.75 + 0.5 * Math.min(1, p.stats.apps / weekNo);
      var q = (p.youth ? youthQ : trainQ) * (R.plus ? R.plus.devF(st, club, p) : 1);
      if (gap > 0) {
        var g = gap * 0.0075 * ageF * playF * q * growthF;
        var w = D.posWeights[p.pos];
        D.attrKeys.forEach(function (k, i) {
          var share = w[i] + (focusAttr.indexOf(k) >= 0 ? 0.25 : 0);
          if (share > 0) p.attr[k] = Math.min(99, p.attr[k] + g * share * 1.6);
        });
      }
      if (p.youth && gap > 0 && R.plus) R.plus.youthBias(st, club, p, gap * 0.0075 * ageF * playF * q * growthF); // Vereinsphilosophie
      if (focus === 'fitness') p.attr.sta = Math.min(99, p.attr.sta + 0.02);
      if (p.age >= 30) {
        var dec = 0.012 * (p.age - 29);
        p.attr.spd = Math.max(1, p.attr.spd - dec * 1.5); p.attr.sta = Math.max(1, p.attr.sta - dec);
        p.attr.tec = Math.max(1, p.attr.tec - dec * 0.3);
        if (p.pos === 'TW') p.attr.gk = Math.max(1, p.attr.gk - dec * 0.4);
      }
      W.recalc(p);
    }
    S.devTrack(st, club);
  };

  // Entwicklungsverlauf des eigenen Vereins: Stand zum Saisonstart je Spieler und Ø-Stärke pro Woche (für die Trainingsansicht)
  S.devTrack = function (st, club) {
    if (!club || !club.userControlled) return;
    var sq = W.squad(st, club.id); if (!sq.length) return;
    var dv = club.devH = club.devH || { h: [] }, t = st.tick || 0;
    if (dv.s !== st.season) { dv.s = st.season; dv.p0 = {}; dv.h0 = dv.h.length ? dv.h[dv.h.length - 1][1] : null; dv.past = dv.past || []; if (dv.last) dv.past.push(dv.last); if (dv.past.length > 25) dv.past.shift(); }
    var vals = sq.map(function (p) { var v = Math.round(W.overallFor(p, p.pos) * 100) / 100; if (dv.p0[p.id] == null) dv.p0[p.id] = v; return v; }).sort(function (x, y) { return y - x; });
    var top = vals.slice(0, Math.max(1, Math.ceil(vals.length / 2))), avg = Math.round(top.reduce(function (x, y) { return x + y; }, 0) / top.length * 100) / 100;
    if (!dv.h.length || dv.h[dv.h.length - 1][0] !== t) { dv.h.push([t, avg]); if (dv.h.length > 260) dv.h.shift(); } else dv.h[dv.h.length - 1][1] = avg;
    dv.last = { s: st.season, v: avg };
  };
  S.applyCamp = function (st, club, campId) {
    var c = D.camps.filter(function (x) { return x.id === campId; })[0], winter = st.phase === 'winter';
    if (!c || (winter ? st.winterCampDone : st.campDone)) return { ok: false, why: 'Trainingslager bereits absolviert' };
    if (!S.isBreak(st)) return { ok: false, why: 'Trainingslager nur in der Vorbereitung und in der Winterpause' };
    if (club.cash < c.cost) return { ok: false, why: 'Nicht genug Geld für das Trainingslager in ' + c.name };
    club.cash -= c.cost; E.book(club, 'Trainingslager', -c.cost);
    if (winter) st.winterCampDone = true; else st.campDone = true;
    var msg = c.desc;
    W.squad(st, club.id).forEach(function (p) {
      p.morale = R.clamp(p.morale + c.mor, 0, 100);
      p.attr.sta = Math.min(99, p.attr.sta + c.fit * 0.15); W.recalc(p);
    });
    club.chemistry = R.clamp(club.chemistry + c.chem * 2, 0, 100);
    club.reputation = R.clamp(club.reputation + (c.pr > 4 ? 1 : 0), 1, 100);
    var ev = R.rand();
    if (ev < 0.25) {
      var p = R.pick(W.squad(st, club.id));
      var evs = [p.last + ' hat sich beim Beachvolleyball den Knöchel verstaucht.', p.last + ' gewinnt das interne Karaoke-Turnier. Die Moral steigt!', 'Der Mannschaftsbus hatte eine Panne. Drei Stunden Wartezeit am Rastplatz.', p.last + ' hat heimlich Nachtisch bestellt. Der Fitnesstrainer ist außer sich.'];
      var i = R.randInt(0, 3);
      msg += ' ' + evs[i];
      if (i === 0) { p.inj = { type: 'Verstauchung', weeks: 1, total: 1 }; }
      if (i === 1) W.squad(st, club.id).forEach(function (q) { q.morale = Math.min(100, q.morale + 3); });
    }
    S.news(st, 'Trainingslager in ' + c.name + ' beendet', msg, 'training');
    return { ok: true, text: msg };
  };

  // KI-Geschäftsführung (für KI-Vereine und Trainer-Rolle)
  S.aiBusiness = function (st, club) {
    // Sponsoren
    if (st.week % 6 === 0 || st.phase === 'preseason') S.aiSponsors(st, club);
    // Schulden abbauen
    var debt = E.debt(club);
    if (debt > 0 && club.cash > E.revenueEstimate(st, club) * 0.3) E.repayLoan(st, club, Math.min(debt, club.cash * 0.3));
    if (club.cash < -E.revenueEstimate(st, club) * 0.15 && E.creditLimit(st, club) > 0) E.takeLoan(st, club, Math.min(E.creditLimit(st, club), -club.cash));
    // Ticketpreise anpassen: hohe Auslastung → teurer
    if (st.week % 4 === 0 && club.attendanceHist.length) {
      var avg = R.avg(club.attendanceHist.slice(-3)), cap = E.capacity(club);
      var ref = E.refPrices[club.league];
      ['steh', 'sitz'].forEach(function (k) {
        if (avg > cap * 0.95) club.tickets[k] = Math.min(Math.round(ref[k] * 1.6), club.tickets[k] + 1);
        else if (avg < cap * 0.7) club.tickets[k] = Math.max(Math.round(ref[k] * 0.6), club.tickets[k] - 1);
      });
      club.avgAttendance = avg;
    }
    // Ausbau (selten, nur mit Polster)
    if (R.chance(0.05)) {
      var rev = E.revenueEstimate(st, club);
      var reserve = rev * 0.25;
      var options = [];
      var cap = E.capacity(club), demand = club.lastDemand || 0;
      if (demand > cap * 1.05 && !(R.stadium && R.stadium.has(club))) options.push(club.fac.sitz <= club.fac.steh ? 'sitz' : 'steh');
      if (E.transportCap(club) < cap * 0.8) options.push(R.pick(['oepnv', 'parken', 'strasse']));
      options.push(R.pick(['medizin', 'jugend', 'training', 'dach', 'sanitaer', 'hosp', 'fanshop', 'restaurant', 'museum', R.stadium && R.stadium.has(club) ? 'video' : 'vip', 'licht']));
      for (var i = 0; i < options.length; i++) {
        var pv = E.buildPreview(st, club, options[i]);
        if (!pv) continue;
        if (club.cash - pv.cost > reserve && pv.cost < rev * 0.5 && E.canBuild(st, club, options[i]).ok) { E.startBuild(st, club, options[i]); break; }
      }
    }
  };
  // Automatische Verwaltung der Wirtschaftsbetriebe (Nutzeroption)
  S.autoCity = function (st, club) {
    if (st.week % 2 || club.construction.length >= 3) return;
    var best = null;
    ['fanshop', 'restaurant', 'cafe', 'hotel', 'museum', 'eventhalle', 'erlebnis', 'gewerbe', 'solar'].forEach(function (k) {
      var pv = E.buildPreview(st, club, k);
      if (!pv || !E.canBuild(st, club, k).ok || pv.surplus <= 0 || !pv.payback || pv.payback > 9) return;
      if (club.cash - pv.cost < E.revenueEstimate(st, club) * 0.2) return;
      if (!best || pv.payback < best.pv.payback) best = { k: k, pv: pv };
    });
    if (best) { E.startBuild(st, club, best.k); S.news(st, 'Automatischer Ausbau: ' + best.pv.name, 'Die Betriebsleitung investiert ' + R.fmtMoney(best.pv.cost) + ' (Amortisation ca. ' + best.pv.payback.toFixed(1) + ' Jahre).', 'bau'); }
  };
  S.aiSponsors = function (st, club) {
    E.ensureBande(st, club);
    var have = {}; club.sponsors.forEach(function (s) { have[s.cat] = true; });
    Object.keys(D.sponsorCategories).forEach(function (cat) {
      if (cat === 'bande') { E.bandeFree(club).forEach(function (id) { club.sponsors.push(E.bandeOffer(st, club, id)); }); return; }
      if (have[cat]) return;
      if (cat === 'namensrechte' && !club.userControlled && R.chance(0.5)) return;
      var offers = E.sponsorOffers(st, club, cat);
      offers.sort(function (a, b) { return b.amount - a.amount; });
      club.sponsors.push(offers[0]);
    });
  };
  S.ensureSponsors = function (st, club) {
    // Offene Sponsorenkategorien → Angebote in den Posteingang
    E.ensureBande(st, club); club.bandeOff = {};
    var have = {}; club.sponsors.forEach(function (s) { have[s.cat] = true; });
    st.inbox = st.inbox.filter(function (o) { return o.type !== 'sponsor'; });
    Object.keys(D.sponsorCategories).forEach(function (cat) {
      if (cat === 'bande') { var fr = E.bandeFree(club).length; if (fr && st.manager.role !== 'trainer') st.inbox.push({ id: W.nextId(st, 'offer'), type: 'sponsor', cat: 'bande', offers: [], free: fr, season: st.season, week: st.week }); return; }
      if (have[cat]) return;
      if (st.manager.role === 'trainer') return;
      st.inbox.push({ id: W.nextId(st, 'offer'), type: 'sponsor', cat: cat, offers: E.sponsorOffers(st, club, cat), season: st.season, week: st.week });
    });
  };
  S.acceptSponsor = function (st, inboxId, idx) {
    var o = st.inbox.filter(function (x) { return x.id === inboxId; })[0];
    var uc = S.userClub(st); if (!o || !uc) return;
    var s = o.offers[idx];
    uc.sponsors = uc.sponsors.filter(function (x) { return x.cat !== s.cat; });
    uc.sponsors.push(s);
    st.inbox.splice(st.inbox.indexOf(o), 1);
    S.news(st, 'Neuer ' + D.sponsorCategories[s.cat] + ': ' + s.name, R.fmtMoney(s.amount) + ' pro Saison, Laufzeit ' + s.years + ' Jahr(e).', 'finanzen');
  };

  // KI-Trainer für die Geschäftsführer-Rolle
  S.aiCoachDuties = function (st, club) {
    var prof = club.coach ? club.coach.profile : 'Ausgewogen';
    var tired = R.avg(W.squad(st, club.id), function (p) { return p.fitness; });
    if (!club.trainingByUser) club.training = tired < 80 ? 'regeneration' : prof === 'Offensiv' ? 'angriff' : prof === 'Defensiv' ? 'defensive' : prof === 'Erfahrener Taktiker' ? 'taktik' : 'technik';
    // Jugend hochziehen
    W.youthOf(st, club.id).forEach(function (p) { if (!(R.pc && R.pc.isPc(st, p)) && p.ovr >= R.avg(W.squad(st, club.id), function (x) { return x.ovr; }) - 6 && W.squad(st, club.id).length < 26) p.youth = false; });
  };
  // Automatische Aufgaben, die nicht in der Rolle des Spielers liegen
  S.autoDelegate = function (st, club) {
    if (st.manager.role === 'trainer') {
      // KI-Geschäftsführung: Sponsoren bereits in aiBusiness. Budgets normal halten.
      if (club.cash < 0) Object.keys(club.budgets).forEach(function (k) { club.budgets[k] = Math.min(club.budgets[k], 1); });
    }
  };

  S.aiYouth = function (st, club) {
    if (st.week !== 20) return;
    var squad = W.squad(st, club.id), avg = R.avg(squad, function (p) { return p.ovr; });
    W.youthOf(st, club.id).forEach(function (p) {
      if (!(R.pc && R.pc.isPc(st, p)) && (p.ovr >= avg - 8 || p.pot >= avg + 8) && squad.length < 26) { p.youth = false; p.wage = Math.max(p.wage, Math.round(W.capWage(W.fairWage(p) * 0.7, club) / 500) * 500); }
    });
  };

  S.maybeEvent = function (st, club) {
    if (st.pendingEvent || st.week < 2) return;
    var f = W.diffSettings[st.settings.difficulty].events;
    if (!R.chance(0.085 * f)) return;
    var chaos = st.settings.difficulty === 'chaos' && R.chance(0.4);
    var pool = chaos ? D.chaosEvents : D.events;
    st.pendingEvent = { chaos: chaos, idx: R.randInt(0, pool.length - 1) };
  };
  // ---------- Rechtsfälle: Verfahren mit Eskalationsstufen und Rechtsruf ----------
  // Ablauf: Anwaltsschreiben → Klage (1. Instanz) → Berufung (2. Instanz) → höchste Instanz; dazwischen Druck aufbauen
  // (Presse, Verband, Pfändung), Vergleich anbieten oder aufgeben. Gewonnene Verfahren bauen einen Rechtsruf auf, der
  // Gegner abschreckt: Sie lenken schneller ein, gehen seltener in Berufung, und es gibt insgesamt weniger Ärger.
  var HALLE = /Halle/.test(D.sponsorCategories.namensrechte), ARENA = HALLE ? 'Halle' : 'Stadion', VERBAND = HALLE ? 'das Sportgericht der Liga' : 'das DFB-Sportgericht';
  var TOP = HALLE ? 'das Bundesgericht des Verbands' : 'den Internationalen Sportgerichtshof (CAS)';
  function lgF(club) { return ({ 1: 1, 2: 0.4, 3: 0.15 }[club.league] || 0.15) * (D.MONEY || 1); }
  function rnd(v) { return R.round(v, D.MONEY ? 100 : 1000); }
  function minFee() { return D.MONEY ? 100 : 1000; }
  function pct(p) { return Math.round(p * 100) + ' %'; }
  S.LEGAL_STAGES = ['Neuer Fall', 'Anwaltsschreiben verschickt', '1. Instanz', '2. Instanz (Berufung)', 'Höchste Instanz'];
  S.LEGAL_REP_TIERS = [[0, 'Unbeschriebenes Blatt'], [20, 'Wehrhaft'], [40, 'Respektiert'], [60, 'Gefürchtet'], [80, 'Legendär – Gegner zahlen lieber']];
  S.legalRepTier = function (club) { var r = club.legalRep || 0, t = S.LEGAL_REP_TIERS[0][1]; S.LEGAL_REP_TIERS.forEach(function (x) { if (r >= x[0]) t = x[1]; }); return t; };
  S.addLegalRep = function (st, club, d) {
    var before = S.legalRepTier(club);
    club.legalRep = R.clamp(Math.round(((club.legalRep || 0) + d) * 10) / 10, 0, 100);
    var after = S.legalRepTier(club);
    if (after !== before && d > 0) S.news(st, 'Rechtsruf: ' + club.short + ' gilt jetzt als „' + after + '“', 'Wer sich mit ' + club.name + ' anlegt, bekommt es mit der Rechtsabteilung zu tun. Gegner lenken künftig schneller ein.', 'verein');
  };
  S.legalPrev = function (club) { return E.LAWYERS[E.lawyerLvl(club)].prev + (club.legalRep || 0) / 250; }; // Vertragsprüfung + Abschreckung
  function law(club) { var L = E.lawyerLvl(club); return L ? E.LAWYERS[L] : E.LAWYER_ADHOC; }
  function lawName(club) { return E.lawyerLvl(club) ? club.lawyer.name : 'die kurzfristig beauftragte Kanzlei'; }
  // Chancen
  S.caseChance = function (st, club, cs, what) {
    var lw = law(club), rep = (club.legalRep || 0) / 100, pr = cs.pressure || 0;
    if (what === 'cave') return R.clamp(0.15 + lw.win * 0.6 + rep * 0.4 + pr * 0.08 + (cs.caveBonus || 0), 0.05, 0.9); // Gegner lenkt ein
    if (what === 'settle') return R.clamp(0.45 + rep * 0.3 + pr * 0.1, 0.1, 0.95); // Gegner nimmt Vergleich an
    if (what === 'appeal') return R.clamp(0.35 - rep * 0.25 - pr * 0.05, 0.05, 0.6); // Gegner geht nach Niederlage in Berufung
    if (S.forceCourt) return S.forceCourt === 'win' ? 1 : 0;
    var p = cs.merit + (what === 'self' ? -0.15 : lw.win) + rep * 0.1 + pr * 0.03 - (cs.stage >= 3 ? 0.03 : 0);
    return R.clamp(p, 0.05, 0.95);
  };
  S.caseFee = function (club, cs, what) {
    var lw = law(club), s = cs.stake;
    var f = what === 'letter' ? s * (E.lawyerLvl(club) ? 0.01 : 0.04) : what === 'press' ? s * 0.02 : what === 'verband' ? s * 0.015 : what === 'seize' ? s * 0.03 :
      s * lw.caseF * [1, 1, 1, 1.4, 1.8][Math.min(4, (cs.stage || 0) + (what === 'court' ? 1 : 0))];
    return Math.max(minFee(), rnd(f));
  };
  // Geldfluss eines Falls (für Bilanz und Ersparnis)
  function pay(st, club, cs, amount, book) { if (!amount) return; club.cash += amount; E.book(club, book || 'Rechtskosten', amount); cs.flow = (cs.flow || 0) + amount; }
  function finish(st, club, cs, res, msg) {
    var lg = club.legal = club.legal || { won: 0, lost: 0, settled: 0, balance: 0 };
    lg[res] = (lg[res] || 0) + 1; lg.balance = (lg.balance || 0) + (cs.flow || 0);
    lg.saved = (lg.saved || 0) + (cs.flow || 0) - (cs.kind === 'defend' ? -cs.payBase : 0);
    lg.log = [{ s: st.season, w: st.week, t: cs.title, res: res, flow: cs.flow || 0, stage: cs.stage }].concat(lg.log || []).slice(0, 12);
    S.addLegalRep(st, club, res === 'won' ? 4 + cs.stage * 2 + (cs.pressure || 0) : res === 'lost' ? -3 : -1);
    st.legalCase = null;
    S.news(st, (res === 'won' ? 'Rechtsstreit gewonnen: ' : res === 'lost' ? 'Rechtsstreit verloren: ' : 'Rechtsstreit beendet: ') + cs.title, msg, 'event');
    return msg;
  }
  // Fall eröffnen (spec aus den Szenarien) und erste Karte zeigen
  S.openCase = function (st, club, spec) {
    var cs = Object.assign({ owner: club.id, stage: 0, pressure: 0, flow: 0, kind: 'defend', merit: 0.5, press: 0 }, spec);
    cs.payBase = cs.kind === 'defend' ? (cs.payCash != null ? -cs.payCash : cs.stake) : 0;
    st.legalCase = cs; S.caseCard(st, club, cs, cs.t); return cs;
  };
  function O(label, act, hint, extra) { return Object.assign({ l: label, legalAct: act, hint: hint }, extra || {}); }
  S.caseCard = function (st, club, cs, text) {
    var o = [], lw = E.lawyerLvl(club), who = lw ? 'Hausanwalt (' + club.lawyer.name + ')' : 'kurzfristige Kanzlei';
    var status = 'Stand: ' + S.LEGAL_STAGES[cs.stage] + ' · Streitwert ' + R.fmtMoney(cs.stake) + (cs.flow ? ' · bisher ' + R.fmtMoney(cs.flow) : '') + (cs.pressure ? ' · Druck ' + cs.pressure : '') + ' · Rechtsruf: ' + S.legalRepTier(club);
    var giveL = cs.kind === 'defend' ? (cs.stage ? 'Nachgeben und zahlen' : cs.payL || 'Zahlen') : (cs.stage ? 'Fall aufgeben' : cs.dropL || 'Auf sich beruhen lassen');
    var giveH = cs.kind === 'defend' ? R.fmtMoney(-(cs.stage ? rnd(cs.stake * (1 + 0.1 * Math.max(0, cs.stage - 1))) : cs.payBase)) : 'kein Geld';
    if (cs.appealBy) {
      o.push(O('Berufung abwehren – ' + who, 'court', 'Erfolgsaussicht ' + pct(S.caseChance(st, club, cs, 'court')) + ' · Honorar ' + R.fmtMoney(S.caseFee(club, cs, 'court'))));
      if (cs.kind === 'claim' && !cs.seized) o.push(O('Urteil vorläufig vollstrecken (Konten pfänden)', 'seize', 'Gegner zahlt sofort: ' + pct(Math.min(0.9, S.caseChance(st, club, cs, 'cave') + 0.15)) + ' · ' + R.fmtMoney(S.caseFee(club, cs, 'seize'))));
      o.push(O('Vergleich anbieten (50 %)', 'settle', 'Annahme ' + pct(S.caseChance(st, club, cs, 'settle'))));
      o.push(O('Nachgeben', 'give', giveH));
    } else if (cs.stage === 0) {
      o.push(O(giveL, 'give', giveH));
      if (cs.extra) cs.extra.forEach(function (x) { o.push(x); });
      o.push(O('Anwaltsschreiben schicken – ' + who, 'letter', 'Gegner lenkt ein: ' + pct(S.caseChance(st, club, cs, 'cave')) + ' · ' + R.fmtMoney(S.caseFee(club, cs, 'letter'))));
      o.push(O('Sofort klagen – ' + who, 'court', 'Erfolgsaussicht ' + pct(S.caseChance(st, club, cs, 'court')) + ' · Honorar ' + R.fmtMoney(S.caseFee(club, cs, 'court'))));
      if (cs.self !== false) o.push(O('Ohne Anwalt vor Gericht', 'self', 'Erfolgsaussicht ' + pct(S.caseChance(st, club, cs, 'self')) + ' · kein Honorar'));
    } else {
      var next = cs.stage === 1 ? 'Klage einreichen (1. Instanz)' : cs.stage === 2 ? 'In Berufung gehen (2. Instanz)' : cs.stage === 3 ? 'Vor ' + TOP + ' ziehen' : null;
      if (next) o.push(O(next + ' – ' + who, 'court', 'Erfolgsaussicht ' + pct(S.caseChance(st, club, cs, 'court')) + ' · Honorar ' + R.fmtMoney(S.caseFee(club, cs, 'court'))));
      if (cs.press < 2) o.push(O('Öffentlich Druck machen (Presse, soziale Medien)', 'press', 'Druck +1 · ' + R.fmtMoney(S.caseFee(club, cs, 'press')) + ' · Risiko für das Image'));
      if (cs.oppClub && !cs.verband) o.push(O('Verband einschalten (Lizenz-/Punktabzug androhen)', 'verband', 'Druck +2 · ' + R.fmtMoney(S.caseFee(club, cs, 'verband'))));
      if (!cs.settleTried) o.push(O('Vergleich anbieten (50 %)', 'settle', 'Annahme ' + pct(S.caseChance(st, club, cs, 'settle'))));
      o.push(O(giveL, 'give', giveH));
    }
    st.pendingEvent = { custom: { t: text, st: status, ic: cs.ic || '⚖️', legal: true, o: o } };
  };
  // Aktion ausführen → Folgekarte oder Abschluss
  S.legalAct = function (st, club, o) {
    var cs = st.legalCase; if (!cs) return null;
    if (cs.owner && cs.owner !== club.id) { st.legalCase = null; return 'Das Verfahren betraf Ihren früheren Verein.'; }
    var act = o.legalAct, opp = cs.opp || 'Die Gegenseite';
    if (act === 'give') {
      if (cs.kind === 'defend') pay(st, club, cs, -(cs.stage ? rnd(cs.stake * (1 + 0.1 * Math.max(0, cs.stage - 1))) : cs.payBase), cs.payBook);
      if (cs.payFans) club.fans = Math.round(club.fans * (1 + cs.payFans / 100));
      return finish(st, club, cs, 'settled', cs.kind === 'defend' ? 'Sie zahlen – der Streit ist beendet.' : 'Sie verzichten auf die Forderung.');
    }
    if (act === 'settle') {
      cs.settleTried = true;
      if (R.chance(S.caseChance(st, club, cs, 'settle'))) { pay(st, club, cs, cs.kind === 'defend' ? -rnd(cs.stake * 0.5) : rnd(cs.stake * 0.5)); return finish(st, club, cs, 'settled', opp + ' akzeptiert den Vergleich über 50 % (' + R.fmtMoney(rnd(cs.stake * 0.5)) + ').'); }
      S.caseCard(st, club, cs, opp + ' lehnt den Vergleich ab und will es auf die harte Tour.'); return 'Vergleich abgelehnt.';
    }
    if (act === 'letter') {
      pay(st, club, cs, -S.caseFee(club, cs, 'letter')); cs.stage = 1;
      if (R.chance(S.caseChance(st, club, cs, 'cave'))) { if (cs.kind === 'claim') pay(st, club, cs, cs.stake, cs.winBook); return finish(st, club, cs, 'won', 'Das Schreiben von ' + lawName(club) + ' wirkt: ' + opp + ' lenkt ein. ' + (cs.winTxt || '')); }
      S.caseCard(st, club, cs, opp + ' reagiert nicht auf das Anwaltsschreiben. Wie geht es weiter?'); return 'Anwaltsschreiben verschickt – keine Reaktion.';
    }
    if (act === 'press' || act === 'verband' || act === 'seize') {
      pay(st, club, cs, -S.caseFee(club, cs, act));
      if (act === 'press') { cs.press++; cs.pressure++; if (R.chance(0.7)) { club.fans = Math.round(club.fans * 1.002); S.addLegalRep(st, club, 1); } else { club.reputation = R.clamp(club.reputation - 1, 1, 100); } }
      if (act === 'verband') { cs.verband = true; cs.pressure += 2; }
      if (act === 'seize') { cs.seized = true; cs.caveBonus = 0.15; }
      if (R.chance(S.caseChance(st, club, cs, 'cave'))) { if (cs.kind === 'claim') pay(st, club, cs, cs.stake, cs.winBook); return finish(st, club, cs, 'won', (act === 'press' ? 'Der öffentliche Druck ist zu groß' : act === 'verband' ? 'Nach dem Brief des Verbands knickt ' + opp + ' ein' : 'Der Gerichtsvollzieher steht vor der Tür') + ' – ' + opp + ' gibt nach. ' + (cs.winTxt || '')); }
      S.caseCard(st, club, cs, act === 'press' ? 'Die Geschichte ist in allen Zeitungen. ' + opp + ' gerät unter Druck, bleibt aber noch hart.' : act === 'verband' ? 'Der Verband hat ' + opp + ' angeschrieben. Noch keine Zahlung.' : 'Die Pfändung läuft ins Leere – die Konten sind fast leer. Das Berufungsverfahren läuft weiter.'); return 'Druck erhöht.';
    }
    if (act === 'court' || act === 'self') {
      var self = act === 'self', p = S.caseChance(st, club, cs, self ? 'self' : 'court'), wasAppeal = !!cs.appealBy;
      if (!self) pay(st, club, cs, -S.caseFee(club, cs, 'court'));
      if (!wasAppeal) cs.stage = Math.max(2, cs.stage + 1); else cs.stage = Math.min(4, cs.stage + 1);
      cs.appealBy = null;
      var inst = ['', '', '1. Instanz', '2. Instanz', 'höchsten Instanz'][cs.stage];
      if (R.chance(p)) {
        // Gewonnen – Gegner kann noch in Berufung gehen
        if (cs.stage < 4 && !self && R.chance(S.caseChance(st, club, cs, 'appeal'))) { cs.appealBy = true; S.caseCard(st, club, cs, 'Sieg in der ' + inst + '! Doch ' + opp + ' geht in Berufung.'); return 'Gewonnen – Gegner geht in Berufung.'; }
        if (cs.kind === 'claim') pay(st, club, cs, rnd(cs.stake * (1 + 0.03 * (cs.stage - 1))), cs.winBook);
        if (cs.winFx) { if (cs.winFx.fans) club.fans = Math.round(club.fans * (1 + cs.winFx.fans / 100)); if (cs.winFx.rep) club.reputation = R.clamp(club.reputation + cs.winFx.rep, 1, 100); }
        return finish(st, club, cs, 'won', 'Urteil der ' + inst + ': Recht bekommen! ' + (cs.winTxt || ''));
      }
      if (cs.stage < 4 && !self) { S.caseCard(st, club, cs, 'Niederlage in der ' + inst + '. ' + (cs.loseTxt || '') + ' Sie können in die nächste Instanz gehen.'); return 'Verloren in der ' + inst + '.'; }
      if (cs.kind === 'defend') pay(st, club, cs, -rnd(cs.stake * (1 + 0.1 * (cs.stage - 1)) * (self ? 1.15 : 1)), cs.payBook); else pay(st, club, cs, -rnd(cs.stake * 0.1));
      if (cs.loseFx) { if (cs.loseFx.fans) club.fans = Math.round(club.fans * (1 + cs.loseFx.fans / 100)); if (cs.loseFx.mor) W.squad(st, club.id).forEach(function (p) { p.morale = R.clamp(p.morale + cs.loseFx.mor, 0, 100); }); }
      return finish(st, club, cs, 'lost', 'Endgültig verloren in der ' + inst + '. ' + (cs.loseTxt || ''));
    }
    return null;
  };
  // Vormerkungen aus dem Spielgeschehen (Ablöse nicht gezahlt, Kündigungsklage) – werden in den Folgewochen zum Fall
  S.legalQueue = function (st, item) { st.legalQueue = (st.legalQueue || []).concat([Object.assign({ season: st.season, week: st.week }, item)]); };
  function anyOther(st, club, f) { var ks = Object.keys(st.clubs).filter(function (k) { var c = st.clubs[k]; return k !== club.id && (!f || f(c)); }); return ks.length ? st.clubs[R.pick(ks)] : null; }
  // ---------- Einsatzmöglichkeiten des Anwalts (Zufallsfälle) ----------
  S.LEGAL_CASES = {
    anwohner: function (st, club, f) { var s = rnd(250000 * f); return { ic: '🏘️', title: 'Anwohnerklage', opp: 'Die Anwohner-Initiative', t: 'Anwohner rund um das ' + ARENA + ' klagen wegen Lärm, Parkchaos und Müll an Spieltagen und fordern ' + R.fmtMoney(s) + ' für Schutzmaßnahmen.', stake: s, merit: 0.5, payL: 'Lärmschutz und Ordner bezahlen', payCash: -rnd(s * 0.6), payFans: 0.2, winTxt: 'Die Klage der Anwohner ist vom Tisch.', loseTxt: 'Das Gericht sieht die Ruhestörung als erwiesen an.' }; },
    berater: function (st, club, f) { var s = rnd(400000 * f); return { ic: '💼', title: 'Beraterprovision', opp: 'Der Spielerberater', t: 'Ein Spielerberater behauptet, ihm sei für einen früheren Transfer mündlich eine Provision zugesagt worden. Er fordert ' + R.fmtMoney(s) + '.', stake: s, merit: 0.55, payL: 'Halbe Summe zahlen', payCash: -rnd(s * 0.5), winTxt: 'Eine schriftliche Zusage gibt es nicht.', loseTxt: 'Ein Zeuge bestätigt die Zusage.' }; },
    sponsor: function (st, club, f) {
      var sp = club.sponsors.filter(function (s) { return s.cat !== 'bande'; }).sort(function (a, b) { return b.amount - a.amount; })[0]; if (!sp) return null; var s = rnd(sp.amount * 0.25);
      return { ic: '🧾', kind: 'claim', title: sp.name + ' zahlt nicht', opp: sp.name, t: sp.name + ' hat die fällige Sponsorenrate über ' + R.fmtMoney(s) + ' nicht überwiesen und verweist auf „interne Prüfungen“.', stake: s, merit: 0.65, winBook: 'Sponsoren', self: false, dropL: 'Abschreiben', extra: [{ l: 'Abwarten und nachfragen', hint: 'Zahlt vielleicht noch: 40 %', book: 'Sponsoren', lottery: [[0.4, s, sp.name + ' zahlt nach ein paar Wochen doch.'], [0.6, 0, 'Die Rate bleibt aus.']] }], winTxt: sp.name + ' zahlt samt Verzugszinsen.', loseTxt: 'Eine Klausel erlaubt den Zahlungsaufschub.' };
    },
    faelscher: function (st, club, f) { var s = rnd(150000 * f); return { ic: '👕', kind: 'claim', title: 'Gefälschte Fanartikel', opp: 'Der Online-Händler', t: 'Ein Online-Händler verkauft gefälschte Trikots und Schals mit dem Vereinswappen. Geschätzter Schaden für den Fanshop: ' + R.fmtMoney(s) + '.', stake: s, merit: 0.6, self: false, dropL: 'Ignorieren', payFans: -0.2, winFx: { fans: 0.2 }, winTxt: 'Schadenersatz und Verkaufsverbot.', loseTxt: 'Der Händler sitzt im Ausland.' }; },
    exspieler: function (st, club, f) { var s = rnd(200000 * f); return { ic: '⚖️', title: 'Prämienklage', opp: 'Der Ex-Spieler', t: 'Ein ehemaliger Spieler klagt auf ausstehende Punkt- und Einsatzprämien: ' + R.fmtMoney(s) + '.', stake: s, merit: 0.45, payL: 'Vergleich zu 70 % zahlen', payCash: -rnd(s * 0.7), loseFx: { mor: -2 }, winTxt: 'Die Prämienbedingungen waren nicht erfüllt.', loseTxt: 'Das Arbeitsgericht gibt dem Spieler recht.' }; },
    verband: function (st, club, f) { var s = rnd(120000 * f); return { ic: '🧨', title: 'Pyro-Strafe', opp: VERBAND.replace(/^das /, 'Das '), t: 'Wegen Pyrotechnik der eigenen Fans verhängt ' + VERBAND + ' eine Geldstrafe von ' + R.fmtMoney(s) + '.', stake: s, merit: 0.35, payL: 'Strafe akzeptieren', self: false, winTxt: 'Die Strafe wird aufgehoben – die Pyros kamen nachweislich aus dem Gästeblock.', loseTxt: 'Der Einspruch wird zurückgewiesen.' }; },
    tickets: function (st, club, f) { var s = rnd(80000 * f); return { ic: '🎟️', kind: 'claim', title: 'Ticket-Schwarzhandel', opp: 'Die Ticketbörse', t: 'Eine Ticketbörse verkauft Karten für Heimspiele zum Vielfachen des Preises. Der Verein verliert geschätzt ' + R.fmtMoney(s) + '.', stake: s, merit: 0.7, self: false, dropL: 'Nichts unternehmen', payFans: -0.3, winFx: { fans: 0.4 }, winTxt: 'Einstweilige Verfügung durchgesetzt, Schadenersatz gezahlt.', loseTxt: 'Kein Verstoß gegen die AGB.' }; },
    unfall: function (st, club, f) { var s = rnd(120000 * f); return { ic: '🚑', title: 'Schmerzensgeld', opp: 'Der verletzte Zuschauer', t: 'Ein Zuschauer ist im ' + ARENA + ' auf einer nassen Treppe gestürzt und fordert ' + R.fmtMoney(s) + ' Schmerzensgeld.', stake: s, merit: 0.5, payL: 'Kulant zahlen', payCash: -rnd(s * 0.8), payFans: 0.2, loseFx: { fans: -0.2 }, winTxt: 'Die Treppe war ordnungsgemäß gesichert.', loseTxt: 'Der Verein haftet.' }; },
    abwerbung: function (st, club, f) {
      var o = anyOther(st, club, function (c) { return c.league <= club.league; }), pl = W.squad(st, club.id).sort(function (a, b) { return b.ovr - a.ovr; })[0]; if (!o || !pl) return null; var s = rnd(500000 * f);
      return { ic: '🕵️', kind: 'claim', title: 'Unerlaubte Abwerbung', opp: o.name, oppClub: o.id, t: o.name + ' hat hinter Ihrem Rücken mit ' + W.playerName(pl) + ' über einen Wechsel verhandelt – ein klarer Verstoß gegen die Transferregeln. Sie können ' + R.fmtMoney(s) + ' Entschädigung fordern.', stake: s, merit: 0.55, dropL: 'Schwamm drüber', winTxt: o.short + ' zahlt Entschädigung und lässt künftig die Finger von Ihren Spielern.', loseTxt: 'Die Gespräche lassen sich nicht beweisen.' };
    },
    ausbildung: function (st, club, f) {
      var hp = Object.keys(st.players).map(function (k) { return st.players[k]; }).filter(function (p) { return p.homeClub === club.id && p.clubId && p.clubId !== club.id; })[0];
      var o = hp ? st.clubs[hp.clubId] : anyOther(st, club); if (!o) return null; var s = rnd(180000 * f);
      return { ic: '🎓', kind: 'claim', title: 'Ausbildungsentschädigung', opp: o.name, oppClub: o.id, t: (hp ? W.playerName(hp) + ', ein Eigengewächs aus Ihrer Jugend,' : 'Ein ehemaliger Nachwuchsspieler') + ' spielt inzwischen bei ' + o.name + '. Laut Statuten steht Ihnen eine Ausbildungsentschädigung von ' + R.fmtMoney(s) + ' zu – ' + o.short + ' will davon nichts wissen.', stake: s, merit: 0.7, dropL: 'Verzichten', winTxt: o.short + ' überweist die Ausbildungsentschädigung.', loseTxt: 'Die Ausbildungszeit war zu kurz für einen Anspruch.' };
    },
    vertragsbruch: function (st, club, f) {
      var pl = W.squad(st, club.id).sort(function (a, b) { return b.value - a.value; })[1]; if (!pl) return null; var s = rnd(Math.max(300000 * f, pl.value * 0.3));
      return { ic: '✍️', title: 'Streit um Ausstiegsklausel', opp: 'Das Lager von ' + W.playerName(pl), t: W.playerName(pl) + ' und sein Berater behaupten, eine Klausel erlaube ihm einen Wechsel für wenig Geld. Ihnen drohen ' + R.fmtMoney(s) + ' Verlust an Ablöse, falls das Gericht folgt.', stake: s, merit: 0.55, payL: 'Gehaltserhöhung als Kompromiss', payCash: -rnd(s * 0.4), loseFx: { mor: -3 }, winTxt: 'Die Klausel ist unwirksam – der Spieler bleibt zu den alten Bedingungen.', loseTxt: 'Das Gericht legt die Klausel zugunsten des Spielers aus.' };
    },
    presse: function (st, club, f) { var s = rnd(100000 * f); return { ic: '📰', kind: 'claim', title: 'Falschmeldung in der Presse', opp: 'Das Boulevardblatt', t: 'Ein Boulevardblatt berichtet frei erfunden über angebliche Finanzprobleme des Vereins. Sponsoren werden nervös. Sie können Gegendarstellung und ' + R.fmtMoney(s) + ' Schadenersatz verlangen.', stake: s, merit: 0.6, self: false, dropL: 'Aussitzen', payFans: -0.3, winFx: { fans: 0.3, rep: 1 }, winTxt: 'Gegendarstellung auf Seite 1 und Schadenersatz.', loseTxt: 'Das Gericht wertet den Artikel als zulässige Meinungsäußerung.' }; },
    stream: function (st, club, f) { var s = rnd(160000 * f); return { ic: '📺', kind: 'claim', title: 'Illegale Live-Streams', opp: 'Das Streamingportal', t: 'Ein Streamingportal überträgt Ihre Heimspiele illegal und verdient an Werbung. Entgangene Einnahmen: ' + R.fmtMoney(s) + '.', stake: s, merit: 0.6, self: false, dropL: 'Ignorieren', winTxt: 'Das Portal wird abgeschaltet und zahlt Lizenzgebühren nach.', loseTxt: 'Die Betreiber sind nicht zu fassen.' }; },
    marke: function (st, club, f) { var s = rnd(140000 * f); return { ic: '®️', title: 'Markenstreit', opp: 'Die Getränkefirma', t: 'Eine Getränkefirma hat sich eine Marke schützen lassen, die Ihrem Vereinsnamen verdächtig ähnelt, und verlangt nun ' + R.fmtMoney(s) + ' Lizenzgebühren für Ihre eigenen Fanartikel.', stake: s, merit: 0.6, payL: 'Lizenz zahlen', winTxt: 'Die Marke wird gelöscht – Sie hatten ältere Rechte.', loseTxt: 'Die Marke bleibt bestehen.' }; },
    caterer: function (st, club, f) { var s = rnd(90000 * f); return { ic: '🍽️', kind: 'claim', title: 'Caterer liefert schlecht', opp: 'Der Caterer', t: 'Der Caterer liefert kalte Würstchen, zu wenig Bier und kommt zu spät. Laut Vertrag steht Ihnen eine Vertragsstrafe von ' + R.fmtMoney(s) + ' zu.', stake: s, merit: 0.65, dropL: 'Schwamm drüber', winTxt: 'Der Caterer zahlt die Vertragsstrafe und bessert nach.', loseTxt: 'Die Mängel seien „branchenüblich“.' }; },
    steuer: function (st, club, f) { var s = rnd(350000 * f); return { ic: '🏛️', title: 'Steuernachforderung', opp: 'Das Finanzamt', t: 'Nach einer Betriebsprüfung fordert das Finanzamt ' + R.fmtMoney(s) + ' nach – angeblich wurden Spielerprämien falsch versteuert.', stake: s, merit: 0.45, payL: 'Nachzahlen', self: false, winTxt: 'Der Steuerbescheid wird aufgehoben.', loseTxt: 'Das Finanzgericht bestätigt die Nachforderung.' }; },
    namensrecht: function (st, club, f) { var sp = club.sponsors.filter(function (s) { return s.cat === 'namensrechte'; })[0]; if (!sp) return null; var s = rnd(sp.amount * 0.3);
      return { ic: '🏷️', kind: 'claim', title: 'Namenssponsor will raus', opp: sp.name, t: sp.name + ' will den Vertrag über die ' + ARENA + 'nnamensrechte vorzeitig kündigen und die letzte Rate über ' + R.fmtMoney(s) + ' nicht mehr zahlen.', stake: s, merit: 0.6, winBook: 'Sponsoren', dropL: 'Kündigung akzeptieren', winTxt: sp.name + ' muss den Vertrag erfüllen.', loseTxt: 'Eine Sonderkündigungsklausel greift.' }; }
  };
  // Baustreit: nur während Bauarbeiten
  S.legalBuild = function (st, club, f) {
    var jobs = (club.construction || []).concat(club.stadium && club.stadium.jobs || []); if (!jobs.length) return null;
    var job = R.pick(jobs), base = job.cost || 2000000 * f;
    if (R.chance(0.5)) { var s = rnd(base * R.randRange(0.08, 0.15)); return { ic: '🏗️', title: 'Nachtrag der Baufirma', opp: 'Die Baufirma', t: 'Die Baufirma stellt für die laufenden Bauarbeiten eine Nachtragsrechnung über ' + R.fmtMoney(s) + ' – angeblich wegen „unvorhersehbarer Bodenverhältnisse“.', stake: s, merit: 0.5, payL: 'Nachtrag bezahlen', payBook: 'Bauprojekte', winTxt: 'Der Nachtrag entfällt – die Bodenverhältnisse waren bekannt.', loseTxt: 'Der Gutachter gibt der Baufirma recht.' }; }
    var s2 = rnd(base * R.randRange(0.06, 0.12));
    return { ic: '🚧', title: 'Pfusch am Bau', opp: 'Die Baufirma', t: 'Bei der Abnahme fallen Mängel auf: Risse, undichte Stellen, schiefe Geländer. Nachbesserung: ' + R.fmtMoney(s2) + ' – die Baufirma lehnt die Verantwortung ab.', stake: s2, merit: 0.55, payL: 'Selbst nachbessern lassen', payBook: 'Bauprojekte', winTxt: 'Die Baufirma muss auf eigene Kosten nachbessern.', loseTxt: 'Die Mängel gelten als Abnutzung.' };
  };
  S.legalFromQueue = function (st, club, q) {
    if (q.type === 'abloese') { var A = st.clubs[q.club], an = A ? A.name : 'Der Käuferverein';
      return { ic: '💸', kind: 'claim', title: 'Offene Ablöse', opp: an, oppClub: A ? A.id : null, t: an + ' hat die zweite Rate der Ablöse für ' + q.player + ' über ' + R.fmtMoney(q.amount) + ' nicht gezahlt und vertröstet seit Wochen.', stake: q.amount, merit: 0.7, self: false, winBook: 'Transfererlöse', dropL: 'Forderung abschreiben', extra: [{ l: 'Weiter abwarten', hint: 'Zahlt vielleicht noch: 40 %', book: 'Transfererlöse', lottery: [[0.4, q.amount, an + ' überweist die Rate doch noch.'], [0.6, 0, an + ' meldet Zahlungsschwierigkeiten.']] }], winTxt: 'Die Rate kommt samt Verzugszinsen.', loseTxt: an + ' ist zahlungsunfähig.' }; }
    if (q.type === 'kuendigung') return { ic: '📄', title: 'Kündigungsklage', opp: q.name, t: q.name + ' (ehemals ' + q.role + ') klagt vor dem Arbeitsgericht gegen die Kündigung und fordert eine Abfindung von ' + R.fmtMoney(q.amount) + '.', stake: q.amount, merit: 0.5, payL: 'Abfindung zu 60 % zahlen', payCash: -rnd(q.amount * 0.6), payBook: 'Abfindungen', winTxt: 'Die Kündigung war wirksam.', loseTxt: 'Das Arbeitsgericht spricht die Abfindung zu.' };
    return null;
  };
  S.maybeLegal = function (st, club) {
    if (!club || st.pendingEvent || st.manager.role === 'trainer') return;
    if (st.legalCase && st.legalCase.owner && st.legalCase.owner !== club.id) st.legalCase = null; // Fälle bleiben beim Verein
    st.legalQueue = (st.legalQueue || []).filter(function (x) { return !x.owner || x.owner === club.id; });
    if (st.legalCase) { S.caseCard(st, club, st.legalCase, 'Das Verfahren „' + st.legalCase.title + '“ läuft weiter.'); return; }
    if (club.legalRep) club.legalRep = Math.max(0, club.legalRep - 0.05); // Ruf verblasst langsam
    var f = lgF(club), prev = Math.min(0.6, S.legalPrev(club)), c = null;
    var q = (st.legalQueue || []).filter(function (x) { return x.season * 100 + x.week + 2 <= st.season * 100 + st.week; })[0];
    if (q) { st.legalQueue.splice(st.legalQueue.indexOf(q), 1); c = S.legalFromQueue(st, club, q); }
    else if (S.forceLegal || R.chance(0.03 * (1 - prev))) { var k = S.forceLegal || R.pick(Object.keys(S.LEGAL_CASES)); c = k === 'bau' ? S.legalBuild(st, club, f) : S.LEGAL_CASES[k](st, club, f); }
    else if (R.chance(0.04 * (1 - prev))) c = S.legalBuild(st, club, f);
    if (c) { S.news(st, 'Rechtsstreit: ' + c.title, c.t, 'event'); S.openCase(st, club, c); }
  };
  S.resolveEvent = function (st, optIdx) {
    var pe = st.pendingEvent; if (!pe) return null;
    var ev = pe.custom || (pe.chaos ? D.chaosEvents : D.events)[pe.idx], o = ev.o[optIdx], club = S.userClub(st);
    if (!o) { st.pendingEvent = null; return null; }
    if (o.wear && club && club.stadium) club.stadium.wear = R.clamp((club.stadium.wear || 0) + o.wear, 0, 100);
    st.pendingEvent = null;
    if (o.plusAct && o.plusAct.k === 'pc' && R.pc) { var pcm = R.pc.act(st, o.plusAct) || (o.l + '.'); S.news(st, 'Entscheidung', pcm, 'karriere'); return pcm; }
    if (!club) return null;
    if (o.legalAct) return S.legalAct(st, club, o);
    if (ev.legal && st.legalCase && !o.legalOpen) st.legalCase = null; // Sonderoption (z. B. Abwarten) beendet das Verfahren
    var msg = o.l + '.';
    var cash = o.cash || 0, mor = o.mor || 0, fans = o.fans || 0;
    if (o.chance != null && R.chance(o.chance)) { msg = o.alt; cash = cash < 0 ? cash : -Math.abs(cash || 50000); mor = -Math.abs(mor); }
    var lfx = null;
    if (o.lottery) { var r = R.rand(), acc = 0; for (var i = 0; i < o.lottery.length; i++) { acc += o.lottery[i][0]; if (r <= acc || i === o.lottery.length - 1) { cash += o.lottery[i][1]; msg = o.lottery[i][2]; lfx = o.lottery[i][3] || null; break; } } }
    if (lfx) { mor += lfx.mor || 0; fans += lfx.fans || 0; if (lfx.rep) club.reputation = R.clamp(club.reputation + lfx.rep, 1, 100); }
    if (ev.legal && !o.legalOpen) { var lg = club.legal = club.legal || { won: 0, lost: 0, settled: 0, balance: 0 }; if (lfx && lfx.legal) { lg[lfx.legal] = (lg[lfx.legal] || 0) + 1; lg.balance = (lg.balance || 0) + cash; var base0 = ev.o[0] && !ev.o[0].lottery ? ev.o[0].cash || 0 : 0; lg.saved = (lg.saved || 0) + cash - base0; } else lg.settled = (lg.settled || 0) + 1; }
    if (cash) { club.cash += cash; E.book(club, o.book || 'Sonstiges', cash); }
    if (mor) W.squad(st, club.id).forEach(function (p) { p.morale = R.clamp(p.morale + mor, 0, 100); });
    if (fans) club.fans = Math.round(club.fans * (1 + fans / 100));
    if (o.rep) club.reputation = R.clamp(club.reputation + o.rep, 1, 100);
    if (o.plusAct && R.plus) { var pm = R.plus.act(st, club, o.plusAct); if (pm) msg = pm; }
    if (o.youth) { var y = W.genYouth(st, club, E.level(club, 'jugend').q + 1); y.pot = Math.min(95, y.pot + 5); msg += ' ' + W.playerName(y) + ' (' + y.age + ', ' + y.pos + ') ist jetzt in der Jugend.'; }
    S.news(st, 'Entscheidung: ' + ev.t.slice(0, 60) + (ev.t.length > 60 ? '…' : ''), msg, 'event');
    if (o.legalOpen) S.openCase(st, club, o.legalOpen);
    return msg;
  };

  S.checkAchievements = function (st, club) {
    if (E.capacity(club) >= 10000) S.achieve(st, 'stadium');
    if (club.cash >= 5000000) S.achieve(st, 'millionaire');
    if ((club.tradeProfit || 0) >= 100000) S.achieve(st, 'stocks');
    if ((club.fac.medizin || 1) >= 6) S.achieve(st, 'clinic');
    if ((club.fac.oepnv || 1) >= 6) S.achieve(st, 'ubahn');
  };

  S.leagueNews = function (st) {
    if (st.phase !== 'season' || st.week % 3 !== 0) return;
    var l = R.pick(D.leagueKeys), t = S.table(st, l);
    var leader = st.clubs[t[0].id];
    var heads = [leader.short + ' grüßt von der Tabellenspitze der ' + D.leagueNames[l], 'Fans von ' + st.clubs[t[t.length - 1].id].short + ' fordern Trainerwechsel'];
    var scorers = S.topScorers(st, l, 1)[0];
    if (scorers && scorers.stats.goals > 15) heads.push(scorers.last + ' (' + st.clubs[scorers.clubId].short + ') führt die Torschützenliste mit ' + scorers.stats.goals + ' Treffern an');
    S.news(st, R.pick(heads), '', 'liga');
  };

  S.topScorers = function (st, lvl, n, key) {
    key = key || 'goals';
    var arr = [];
    for (var id in st.players) { var p = st.players[id]; if (p.clubId && W.lk(st.clubs[p.clubId]) === lvl && p.stats[key] > 0) arr.push(p); }
    arr.sort(function (a, b) { return b.stats[key] - a.stats[key] || a.stats.apps - b.stats.apps; });
    return arr.slice(0, n || 20);
  };

  // ---------- Vorstand / Entlassung ----------
  S.boardCheck = function (st, club) {
    var mg = st.manager;
    if (st.week < 6 || !mg.canBeFired || mg.founder) { mg.pressure = 0; return; }
    var pos = E.leaguePos(st, club), target = mg.boardTarget ? mg.boardTarget.pos : 12;
    var sportBad = pos > target + 4;
    var finBad = club.cash < -E.revenueEstimate(st, club) * 0.25;
    var badness = 0;
    if (mg.role !== 'gf' && sportBad) badness += 1;
    if (mg.role !== 'trainer' && finBad) badness += 1;
    if (mg.role === 'gf') mg.trust = R.clamp(mg.trust + (finBad ? -2 : 0.5), 0, 100);
    if (badness && mg.trust < 35) {
      if (mg.warnings < 2 && (st.week - (mg.lastWarnWeek || -10)) >= 4) {
        mg.warnings++; mg.lastWarnWeek = st.week;
        S.news(st, mg.warnings === 1 ? 'Der Vorstand ist besorgt' : 'Letzte Warnung des Vorstands!', mg.warnings === 1 ? 'Die Ergebnisse entsprechen nicht den Erwartungen (' + mg.boardTarget.text + ').' : 'Ohne schnelle Besserung wird der Vorstand handeln.', 'vorstand');
        st.toast = { text: '⚠️ Warnung des Vorstands (' + mg.warnings + '/2)' };
      } else if (mg.warnings >= 2 && mg.trust < 20 && (st.week - mg.lastWarnWeek) >= 3) {
        S.fireManager(st, sportBad ? 'Sportliche Talfahrt: Platz ' + pos + ' statt Ziel „' + mg.boardTarget.text + '“' : 'Wirtschaftliche Schieflage');
      }
    }
  };

  S.fireManager = function (st, reason) {
    var mg = st.manager, club = st.clubs[mg.clubId];
    club.userControlled = false;
    club.coach = W.genCoach(30 + club.tier * 60, club.league);
    var h = mg.history[mg.history.length - 1]; h.to = st.season; h.fired = true; h.reason = reason;
    mg.unemployed = true; mg.firedReason = reason; mg.reputation = R.clamp(mg.reputation - 6, 5, 100);
    mg.offers = []; mg.jobWeeks = 0; mg.warnings = 0;
    S.news(st, 'ENTLASSEN! ' + club.short + ' trennt sich von ' + mg.name, reason, 'vorstand');
    S.generateJobOffers(st, 2);
  };

  // Mindestens zwei annehmbare Angebote – notfalls werden neue Vakanzen geschaffen
  S.generateJobOffers = function (st, min) {
    var mg = st.manager, rep = mg.reputation;
    var lastClub = mg.history.length ? mg.history[mg.history.length - 1].clubId : null;
    var cands = Object.keys(st.clubs).map(function (k) { return st.clubs[k]; }).filter(function (c) {
      return c.id !== lastClub && !c.userControlled && Math.abs(c.reputation - rep) < 30 && !mg.offers.some(function (o) { return o.clubId === c.id; });
    });
    // Bevorzugt Vereine mit Trainerproblemen (schlechter Tabellenplatz)
    cands.forEach(function (c) { c._score = (st.week > 3 ? E.leaguePos(st, c) : 9) + R.rand() * 6 - Math.abs(c.reputation - rep) / 5; });
    cands.sort(function (a, b) { return b._score - a._score; });
    while (mg.offers.length < Math.max(min, 2) && cands.length) {
      var c = cands.shift();
      var role = R.pick(['manager', 'manager', 'trainer', 'gf']);
      mg.offers.push({ clubId: c.id, role: role, week: st.week, season: st.season, text: c.short + ' sucht nach der Trennung vom bisherigen ' + (role === 'gf' ? 'Geschäftsführer' : 'Trainer') + ' einen Nachfolger.' });
    }
    if (mg.offers.length < 2) {
      // Fallback: beliebiger Verein der 3. Liga
      W.clubsInTier(st, 3).filter(function (c) { return !mg.offers.some(function (o) { return o.clubId === c.id; }) && c.id !== lastClub; }).slice(0, 2 - mg.offers.length)
        .forEach(function (c) { mg.offers.push({ clubId: c.id, role: 'manager', week: st.week, season: st.season, text: c.short + ' wagt einen Neuanfang.' }); });
    }
  };
  S.careerWeek = function (st) {
    var mg = st.manager; mg.jobWeeks++;
    mg.offers = mg.offers.filter(function (o) { return st.season === o.season && st.week - o.week < 6; });
    S.generateJobOffers(st, 2 + (R.chance(0.3) ? 1 : 0));
  };
  S.applyForJob = function (st, clubId) {
    var mg = st.manager, c = st.clubs[clubId];
    if (!c || c.userControlled) return { ok: false };
    var p = R.clamp(0.75 - (c.reputation - mg.reputation) / 40, 0.05, 0.95);
    if (R.chance(p)) {
      mg.offers.push({ clubId: c.id, role: 'manager', week: st.week, season: st.season, text: c.short + ' hat Ihre Bewerbung positiv beantwortet!' });
      return { ok: true, text: c.name + ' lädt Sie zum Gespräch ein – ein Angebot liegt vor!' };
    }
    return { ok: false, text: c.name + ' hat abgesagt: „Wir suchen jemanden mit mehr Erfahrung.“' };
  };
  S.acceptJob = function (st, idx) {
    var mg = st.manager, o = mg.offers[idx]; if (!o) return;
    var club = st.clubs[o.clubId];
    if (!mg.unemployed) { var oc = st.clubs[mg.clubId]; oc.userControlled = false; var h0 = mg.history[mg.history.length - 1]; h0.to = st.season; }
    club.userControlled = true; club.manualLineup = false;
    mg.clubId = club.id; mg.role = o.role; mg.unemployed = false; mg.offers = []; mg.trust = 55; mg.warnings = 0; mg.firedReason = null;
    mg.canBeFired = true; mg.founder = false;
    mg.history.push({ clubId: club.id, club: club.name, from: st.season, to: null, role: o.role, titles: [] });
    mg.boardTarget = S.targetFor(club);
    mg.transferBudget = Math.max(0, Math.round(club.cash * 0.4 / 5000) * 5000);
    club.history.push({ season: st.season, type: 'trainer', text: mg.name + ' übernimmt (' + S.roleName(o.role) + ')' });
    S.news(st, mg.name + ' übernimmt bei ' + club.name, 'Neue Aufgabe als ' + S.roleName(o.role) + '.', 'karriere');
  };
  S.roleName = function (r) { return { manager: 'Manager', trainer: 'Trainer', gf: 'Geschäftsführer', player: 'Spieler' }[r]; };

  // ---------- Pokal / Relegation / Saisonende ----------
  S.cupFinished = function (st) {
    var fin = st.cup.rounds[S.CUP_FINAL].ties[0];
    st.cup.winner = fin.winner;
    var w = st.clubs[fin.winner];
    w.titles.cup++; w.history.push({ season: st.season, type: 'titel', text: 'Pokalsieger' });
    w.reputation = R.clamp(w.reputation + 3, 1, 100); w.fans = Math.round(w.fans * 1.05);
    S.news(st, 'POKALSIEG! ' + w.name + ' gewinnt den DHB-Pokal!', 'Finale beim Final Four in Hamburg: ' + st.clubs[fin.h].short + ' – ' + st.clubs[fin.a].short + ' ' + fin.r.hg + ':' + fin.r.ag + (fin.r.pens ? ' (n. 7m ' + fin.r.pens[0] + ':' + fin.r.pens[1] + ')' : '') + '. Die Pokalübergabe wird frenetisch gefeiert.', 'titel');
    st.hall.cups.push({ season: st.season, club: w.name, clubId: w.id });
    if (w.userControlled) { S.achieve(st, 'cup'); st.manager.reputation = R.clamp(st.manager.reputation + 5, 0, 100); st.manager.history[st.manager.history.length - 1].titles.push('Pokal ' + st.season); }
  };

  // Saisonende: Abschlusstabellen aller Ligen; die vier Staffelsieger der 3. Liga spielen in der Aufstiegsrunde
  // (zwei Duelle mit Hin- und Rückspiel) die zwei Aufsteiger in die 2. Bundesliga aus.
  S.toRelegation = function (st) {
    st.finalTables = {}; st.finalRows = {};
    D.leagueKeys.forEach(function (l) { var t = S.table(st, l); st.finalTables[l] = t.map(function (r) { return r.id; }); st.finalRows[l] = t; });
    var ucR = S.celebClub(st);
    if (ucR) D.leagueKeys.forEach(function (l) {
      var t = st.finalRows[l]; if (!t || !t.length || t[0].id !== ucR.id) return;
      var a = t[0], b = t[1] || { pts: a.pts };
      S.celebrate(st, { kind: 'league', win: true, level: l, club: ucR.id, pts: a.pts, w: a.w, d: a.d, l: a.l, gf: a.gf, ga: a.ga, gap: a.pts - b.pts });
    });
    var champs = R.shuffle([3, 4, 5, 6].map(function (l) { return st.finalTables[l][0]; }).filter(Boolean));
    st.releg = [];
    for (var i = 0; i + 1 < champs.length; i += 2) {
      var a = champs[i], b = champs[i + 1];
      st.releg.push({ type: 'aufstieg', upper: a, lower: b, legs: [{ h: b, a: a, r: null }, { h: a, a: b, r: null }], winner: null, levels: [2, 3] });
    }
    st.phase = 'releg'; st.relegLeg = 0;
    S.news(st, 'Die Saison ist beendet – jetzt kommt die Aufstiegsrunde!', st.releg.map(function (rg) { return st.clubs[rg.lower].short + ' gegen ' + st.clubs[rg.upper].short; }).join(' und ') + ': Die Sieger steigen in die 2. Bundesliga auf.', 'liga');
  };

  S.finishRelegation = function (st) {
    st.phase = 'seasonEnd'; st.plan = {}; // Vorbereitung der neuen Saison kann jetzt geplant werden
    st.seasonSummary = S.buildSummary(st);
  };

  S.buildSummary = function (st) {
    var ft = st.finalTables, sum = { season: st.season, champions: {}, promoted: [], relegated: [], releg: [], cup: st.cup.winner, scorers: {}, players: {} };
    D.leagueKeys.forEach(function (l) {
      sum.champions[l] = ft[l][0];
      var sc = S.topScorers(st, l, 1)[0]; sum.scorers[l] = sc ? { id: sc.id, name: W.playerName(sc), club: st.clubs[sc.clubId].short, goals: sc.stats.goals } : null;
      var best = null, bv = 0;
      for (var id in st.players) { var p = st.players[id]; if (p.clubId && W.lk(st.clubs[p.clubId]) === l && p.stats.apps >= 18) { var v = p.stats.rsum / p.stats.apps + p.stats.goals * 0.004; if (v > bv) { bv = v; best = p; } } }
      sum.players[l] = best ? { id: best.id, name: W.playerName(best), club: st.clubs[best.clubId].short, avg: (best.stats.rsum / best.stats.apps).toFixed(2) } : null;
    });
    sum.promoted = [ft[2][0], ft[2][1]].concat(st.releg.map(function (rg) { return rg.winner; }).filter(Boolean));
    var n1 = ft[1].length, n2 = ft[2].length;
    sum.relegated = [ft[1][n1 - 2], ft[1][n1 - 1], ft[2][n2 - 2], ft[2][n2 - 1]];
    st.releg.forEach(function (rg) { sum.releg.push({ upper: rg.upper, lower: rg.lower, winner: rg.winner }); });
    // Eigene Liga (Spielklasse 4): Meister steigt in die 3. Liga auf, der schwächste Staffel-Letzte steigt ab
    if (R.customLeague && R.customLeague.active() && ft[7] && ft[7].length) {
      sum.promoted.push(ft[7][0]);
      var dn = R.customLeague.downFrom3(st); if (dn) { sum.relegated.push(dn); sum.down4 = dn; }
    }
    return sum;
  };

  // Neue Saison: Auf-/Abstieg, Prämien, Altern, Verträge, Jugend, KI-Kader
  S.newSeason = function (st) {
    var ft = st.finalTables, sum = st.seasonSummary || S.buildSummary(st);
    var uc = S.userClub(st), mg = st.manager;
    var oldLeague = uc ? uc.league : null, userPos = uc ? ft[W.lk(uc)].indexOf(uc.id) + 1 : null;

    // Prämien, Historie, Sponsorenboni
    D.leagueKeys.forEach(function (l) {
      var tier = D.leagueTier[l];
      ft[l].forEach(function (id, i) {
        var c = st.clubs[id], pr = S.prizeFor(l);
        var prize = Math.round(pr[0] - (pr[0] - pr[1]) * i / Math.max(1, ft[l].length - 1));
        c.cash += prize; E.book(c, 'Prämien', prize);
        var row = st.finalRows[l][i];
        c.history.push({ season: st.season, type: 'saison', league: l, pos: i + 1, pts: row.pts, gf: row.gf, ga: row.ga });
        c.lastPos = i + 1;
        // Ewige Tabelle
        var at = st.allTime[id] || (st.allTime[id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, seasons: 0, l1: 0 });
        at.p += row.p; at.w += row.w; at.d += row.d; at.l += row.l; at.gf += row.gf; at.ga += row.ga; at.seasons++;
        if (l === 1) { at.pts += row.w * 2 + row.d; at.l1++; }
        c.sponsors.forEach(function (s) {
          var bonus = 0;
          if (i + 1 <= s.topN) bonus += s.bonusTop;
          if (i === 0 && l === 1) bonus += s.bonusTitle;
          if (l > 1 && i < (tier >= 3 ? 1 : 2)) bonus += s.bonusPromo;
          if (bonus) { c.cash += bonus; E.book(c, 'Sponsorenboni', bonus); }
          s.years--;
        });
        c.sponsors = c.sponsors.filter(function (s) { return s.years > 0; });
        // Reputation & Fans
        var expected = c.expectedPos || 9;
        c.reputation = R.clamp(Math.round(c.reputation + (expected - (i + 1)) * 0.35 + ({ 1: 72, 2: 48, 3: 30, 4: 18 }[tier] - c.reputation) * 0.06), 1, 100);
        c.fans = R.clamp(Math.round(c.fans * (1 + (expected - (i + 1)) * 0.006 + [-0.01, 0, 0.015][c.budgets.marketing])), 300, 40000);
        c.pointsPenalty = 0;
        c.fin.last = c.fin.season;
        c.avgAttendance = c.attendanceHist.length ? R.avg(c.attendanceHist) : c.avgAttendance;
        if (c.userControlled && c.attendanceHist.length) { c.attSeasons = c.attSeasons || []; c.attSeasons.push({ s: st.season, avg: Math.round(R.avg(c.attendanceHist)), max: Math.max.apply(null, c.attendanceHist), n: c.attendanceHist.length, cap: E.capacity(c), lg: c.league }); if (c.attSeasons.length > 30) c.attSeasons = c.attSeasons.slice(-30); }
      });
      var champ = st.clubs[ft[l][0]];
      champ.history.push({ season: st.season, type: 'titel', text: l === 1 ? 'Deutscher Meister' : 'Meister ' + D.leagueNames[l] });
      if (l === 1) { champ.titles.league++; champ.reputation = R.clamp(champ.reputation + 3, 1, 100); champ.fans = Math.round(champ.fans * 1.06); st.hall.champions.push({ season: st.season, club: champ.name, clubId: champ.id }); }
      if (sum.scorers[l]) st.hall.topScorers.push({ season: st.season, league: l, name: sum.scorers[l].name, club: sum.scorers[l].club, goals: sum.scorers[l].goals });
    });

    // Auf- und Abstieg: Bundesliga 2 runter / 2 hoch, 2. Bundesliga 2 runter, aus der 3. Liga steigen die zwei
    // Sieger der Aufstiegsrunde auf. Absteiger in die 3. Liga kommen in die frei gewordenen Staffeln (Region bevorzugt).
    function move(id, to, why) {
      var c = st.clubs[id], from = c.league; c.league = to;
      if (to === 3) c.newInTier3 = true;
      if (to === 4) c.newInTier3 = false;
      if (to < from) { c.titles.promo++; c.history.push({ season: st.season, type: 'aufstieg', text: 'Aufstieg in die ' + D.tierNames[to] + (why ? ' (' + why + ')' : '') }); c.fans = Math.round(c.fans * 1.08); }
      else c.history.push({ season: st.season, type: 'abstieg', text: 'Abstieg in die ' + D.tierNames[to] + (why ? ' (' + why + ')' : '') });
    }
    var n1 = ft[1].length, n2 = ft[2].length, leagueBefore = {};
    Object.keys(st.clubs).forEach(function (k) { leagueBefore[k] = st.clubs[k].league; });
    move(ft[2][0], 1); move(ft[2][1], 1); move(ft[1][n1 - 2], 2); move(ft[1][n1 - 1], 2);
    move(ft[2][n2 - 2], 3); move(ft[2][n2 - 1], 3);
    st.releg.forEach(function (rg) { if (rg.winner) move(rg.winner, 2, 'Aufstiegsrunde'); });
    if (sum.down4 && ft[7] && ft[7][0]) { move(ft[7][0], 3, 'Meister ' + D.leagueNames[7]); move(sum.down4, 4, 'schwächster Staffel-Letzter'); }
    // Zwangsabstieg: eine Liga tiefer, der beste nicht aufgestiegene Verein der unteren Liga rückt nach
    Object.keys(st.clubs).forEach(function (k) {
      var fc = st.clubs[k]; if (!fc.forcedRelegation) return;
      fc.forcedRelegation = false;
      if (fc.league >= 3 || fc.league > leagueBefore[fc.id]) return; // bereits sportlich abgestiegen
      var from = fc.league, lower = from + 1;
      var pool = lower === 3 ? [3, 4, 5, 6].map(function (l) { return ft[l][1]; }) : ft[lower];
      var up = pool.filter(function (id) { return id && st.clubs[id].league === lower; })[0];
      move(fc.id, lower, 'Zwangsabstieg');
      if (up) move(up, from, 'Nachrücker');
      S.news(st, 'Zwangsabstieg: ' + fc.short + ' muss in die ' + D.tierNames[lower], up ? st.clubs[up].short + ' rückt nach.' : '', 'liga');
    });
    S.balanceStaffeln(st);

    // Lizenz: hohe Überschuldung → Punktabzug
    Object.keys(st.clubs).forEach(function (k) {
      var c = st.clubs[k], net = c.cash + c.savings - E.debt(c);
      if (net < -E.revenueEstimate(st, c) * 0.6) {
        c.pointsPenalty = 6;
        S.news(st, 'Lizenzauflagen: 6 Punkte Abzug für ' + c.short, 'Die Überschuldung hat Konsequenzen.', 'finanzen');
        if (!c.userControlled) { var best = W.squad(st, c.id).filter(function (x) { return !T.isCareer || !T.isCareer(st, x); }).sort(function (a, b) { return b.value - a.value; })[0]; var b = best && T.findAIBuyer(st, best, c); if (b) T.executeTransfer(st, best, b, Math.min(T.feeCap(b), best.value), best.wage, 3); }
      }
    });

    // Managerbewertung & Reputation
    if (uc) {
      var target = mg.boardTarget ? mg.boardTarget.pos : 12;
      var deltaRep = (target - userPos) * 0.6;
      if (uc.league < oldLeague) { deltaRep += 6; S.achieve(st, 'promotion'); mg.history[mg.history.length - 1].titles.push('Aufstieg ' + st.season); }
      if (uc.league > oldLeague) deltaRep -= 5;
      if (oldLeague === 1 && userPos === 1) { deltaRep += 10; S.achieve(st, 'champion'); mg.history[mg.history.length - 1].titles.push('Meister ' + st.season); }
      if (uc.cash < 0) deltaRep -= 2;
      mg.reputation = R.clamp(Math.round(mg.reputation + deltaRep), 0, 100);
      mg.lastRating = { pos: userPos, target: target, delta: Math.round(deltaRep), text: userPos <= target ? 'Saisonziel erreicht' : 'Saisonziel verfehlt' };
      mg.trust = R.clamp(mg.trust + (target - userPos) * 3, 0, 100);
      mg.seasonsPlayed++;
      if (mg.seasonsPlayed >= 10) S.achieve(st, 'seasons10');
      if (mg.canBeFired && !mg.founder && userPos > target + 6 && mg.trust < 30) {
        S.fireManager(st, 'Saisonziel klar verfehlt (Platz ' + userPos + ', Ziel: ' + mg.boardTarget.text + ')');
      }
    }

    // Saisonarchiv
    st.history.push({ season: st.season, champions: sum.champions, cup: sum.cup, promoted: sum.promoted, relegated: sum.relegated, scorers: sum.scorers, userClub: uc ? uc.id : null, userPos: userPos, userLeague: oldLeague, userKey: uc ? (oldLeague < 3 ? oldLeague : null) : null });

    // Vereinbarte Wechsel zur neuen Saison (vor dem Vertragsablauf, damit niemand dazwischenfunkt)
    if (R.pc && st.pc) R.pc.seasonEnd(st); // Spielerkarriere: Saisonbilanz
    T.executePending(st, true);
    // Spieler: Verträge, Altern, Karriereende
    T.pickTopLeavers(st);
    Object.keys(st.clubs).forEach(function (k) { var c = st.clubs[k]; if (!c.userControlled) T.aiRenewals(st, c); });
    if (R.plus) { R.plus.seasonEnd(st); R.plus.beforeReturnLoans(st); } // Jugendligen, TV-Prämie, Karriereende, Leihbilanz
    T.returnLoans(st);
    var retired = 0;
    Object.keys(st.players).forEach(function (id) {
      var p = st.players[id];
      p.age++;
      if (p.stats.apps || p.stats.goals) { p.hist = (p.hist || []).concat([{ s: st.season, c: p.clubId ? st.clubs[p.clubId].short : '-', a: p.stats.apps, g: p.stats.goals }]).slice(-12); }
      p.stats = { apps: 0, goals: 0, assists: 0, yc: 0, rc: 0, rsum: 0 }; p.yellow = 0;
      if (p.clubId) {
        p.contract--;
        if (p.contract < 0) p.contract = 0;
        if (p.contract === 0 && !p.youth) {
          var club = st.clubs[p.clubId];
          if (club.userControlled && !p.renewing) { S.news(st, W.playerName(p) + ' verlässt den Verein', 'Der Vertrag ist ausgelaufen.', 'transfer'); }
          T.release(st, p);
        }
        if (p.youth && p.contract === 0) p.contract = 2;
      }
      var retireP = p.age >= 38 ? 1 : p.age >= 35 ? 0.45 : p.age >= 33 ? 0.15 : 0;
      if (!p.clubId && p.age >= 32) retireP += 0.4;
      var isPc = R.pc && R.pc.isPc(st, p); if (isPc) retireP = 0; // eigener Spieler: Karriereende entscheidest du
      if (R.chance(retireP)) {
        if (p.clubId) { var cl = st.clubs[p.clubId]; if (p.career.apps > 250 || p.career.goals > 80) cl.legends.push({ name: W.playerName(p), apps: p.career.apps, goals: p.career.goals, season: st.season }); T.release(st, p); }
        delete st.players[id]; retired++;
        return;
      }
      if (!isPc && !p.clubId && p.freeSince != null && st.season - p.freeSince >= 1 && p.ovr < 50) { delete st.players[id]; }
    });

    // Jugend: Neuzugänge, Abgänge 19+
    Object.keys(st.clubs).forEach(function (k) {
      var c = st.clubs[k], q = E.level(c, 'jugend').q;
      var n = 2 + (q >= 2 ? 1 : 0) + (q >= 4 ? 1 : 0) + (c.budgets.scouting === 2 ? 1 : 0) + (c.youthBoost || 0); c.youthBoost = 0;
      for (var i = 0; i < n; i++) W.genYouth(st, c, q);
      W.youthOf(st, c.id).forEach(function (p) {
        if (p.age >= 20) {
          var squad = W.squad(st, c.id);
          if (R.pc && R.pc.isPc(st, p)) { if (p.youth) R.pc.promote(st, 'Mit 20 rückt er automatisch in den Profikader auf.'); }
          else if (!c.userControlled && (p.ovr >= R.avg(squad, function (x) { return x.ovr; }) - 10 || p.pot > 70) && squad.length < 20) p.youth = false;
          else if (!c.userControlled || p.age >= 21) { if (c.userControlled) S.news(st, W.playerName(p) + ' verlässt die Jugend', 'Zu alt für das Nachwuchszentrum – er sucht einen neuen Verein.', 'jugend'); T.release(st, p); }
        }
      });
      if (c.userControlled) S.news(st, 'Neuer Nachwuchsjahrgang', n + ' Talente sind ins Nachwuchsleistungszentrum gekommen.', 'jugend');
    });

    // KI-Kader auffüllen (vertragslose Spieler oder neue Spieler)
    Object.keys(st.clubs).forEach(function (k) {
      var c = st.clubs[k];
      if (c.userControlled) { S.emergencySignings(st, c); return; }
      // KI-Vereine investieren überschüssiges Kapital (Personal, Infrastruktur, Rücklagen der Gesellschafter)
      var revEst = E.revenueEstimate(st, c);
      if (c.cash > revEst * 0.8) { var excess = Math.round((c.cash - revEst * 0.8) * 0.5); c.cash -= excess; E.book(c, 'Investitionen & Ausschüttung', -excess); }
      var squad = W.squad(st, c.id);
      var avg = squad.length ? R.avg(squad.slice().sort(function (a, b) { return b.ovr - a.ovr; }).slice(0, 10), function (p) { return p.ovr; }) : 50;
      var target = 40 + c.tier * 38;
      var leagueMean = S.leagueMean(st, c.league);
      var genMean = (avg * 0.8 + leagueMean * 0.2); // Handball: Kräfteverhältnisse bleiben über Jahre stabil
      if (avg < target - 6) genMean += 2;
      var need = { TW: 2, AUS: 4, RUE: 6, KRS: 3 };
      Object.keys(need).forEach(function (pos) {
        var have = squad.filter(function (p) { return p.pos === pos; }).length;
        while (have < need[pos]) {
          var fa = T.freeAgents(st).filter(function (p) { return p.pos === pos && p.ovr >= genMean - 6 && p.ovr <= genMean + 6 && p.age <= 31; })[0];
          if (fa) { T.executeTransfer(st, fa, c, 0, R.round(W.fairWage(fa), 500), R.randInt(1, 3)); }
          else W.genPlayer(st, pos, R.clamp(R.gauss(genMean - 1, 4), 30, 88), R.randInt(19, 28), c.id);
          have++;
        }
      });
      // Trainerwechsel bei schlechter Saison
      if ((c.lastPos || 9) >= (c.league === 3 ? 14 : 15) && R.chance(0.5)) { c.coach = W.genCoach(30 + c.tier * 60 + R.randInt(-10, 10), c.league); c.history.push({ season: st.season, type: 'trainer', text: 'Neuer Trainer: ' + c.coach.name }); }
      // Stärke-Tier passt sich der Liga an (KI-Vereine verändern sich)
      c.tier = R.clamp(c.tier * 0.94 + ({ 1: 0.82, 2: 0.55, 3: 0.35, 4: 0.15 }[c.league]) * 0.06 + (c.reputation - 50) / 2500, 0.15, 1);
    });

    st.season++;
    if (R.plus) R.plus.newSeason(st);
    if (R.pc && st.pc) R.pc.newSeason(st);
    S.startSeason(st);
    if (uc && !mg.unemployed) { S.news(st, 'Saison ' + st.season + '/' + String(st.season + 1).slice(2) + ' – Saisonvorbereitung', 'Saisonziel des Vorstands: ' + mg.boardTarget.text + '. Transferbudget: ' + R.fmtMoney(mg.transferBudget) + '.', 'vorstand'); }
    if (mg.unemployed) S.generateJobOffers(st, 2);
    st.seasonSummary = null;
    st.rngState = R.rng.state;
  };

  // Durchschnittliche Stammspielerstärke je Spielklasse (wird beim Start der Karriere festgehalten, damit
  // nachrückende Spieler zum Niveau der Spielwelt passen)
  S.leagueMean = function (st, l) { return (st.leagueMean && st.leagueMean[l]) || { 1: 70, 2: 60, 3: 52, 4: 42 }[l]; };

  // Staffeln der 3. Liga ausgleichen: neue Drittligisten (Absteiger) kommen in die Staffeln mit den wenigsten
  // Vereinen, bei Gleichstand bevorzugt in ihre Heimatregion (club.region). Jede Staffel behält so 16 Vereine.
  S.balanceStaffeln = function (st) {
    var t3 = W.clubsInTier(st, 3), cnt = [0, 0, 0, 0];
    t3.forEach(function (c) { if (!c.newInTier3) cnt[c.staffel || 0]++; });
    t3.filter(function (c) { return c.newInTier3; }).forEach(function (c) {
      var best = 0;
      for (var i = 1; i < 4; i++) if (cnt[i] < cnt[best] || (cnt[i] === cnt[best] && i === c.region)) best = i;
      if (cnt[c.region || 0] === cnt[best]) best = c.region || 0;
      c.staffel = best; cnt[best]++; c.newInTier3 = false;
    });
  };

  // Notverpflichtungen, falls der Kader des Nutzers zu klein wird (keine Sackgasse)
  S.emergencySignings = function (st, club) {
    var squad = W.squad(st, club.id), signed = [];
    var need = { TW: 2, AUS: 3, RUE: 4, KRS: 2 };
    var mean = squad.length ? R.avg(squad, function (p) { return p.ovr; }) - 3 : S.leagueMean(st, club.league) - 4;
    function add(pos) {
      var fa = T.freeAgents(st).filter(function (p) { return p.pos === pos && p.age <= 32; }).sort(function (a, b) { return Math.abs(a.ovr - mean) - Math.abs(b.ovr - mean); })[0];
      var p = fa && Math.abs(fa.ovr - mean) < 10 ? fa : null;
      if (p) T.executeTransfer(st, p, club, 0, R.round(W.fairWage(p), 500), 1);
      else { p = W.genPlayer(st, pos, R.clamp(mean, 30, 85), R.randInt(20, 30), club.id); p.contract = 1; }
      signed.push(W.playerName(p) + ' (' + pos + ')');
    }
    Object.keys(need).forEach(function (pos) { var have = W.squad(st, club.id).filter(function (p) { return p.pos === pos; }).length; while (have++ < need[pos]) add(pos); });
    while (W.squad(st, club.id).length < 14) add(R.pick(['AUS', 'RUE', 'RUE', 'KRS']));
    if (signed.length) S.news(st, 'Notverpflichtungen: Kader aufgefüllt', 'Damit der Spielbetrieb gesichert ist, wurden Einjahresverträge abgeschlossen: ' + signed.join(', ') + '.', 'transfer');
    club.manualLineup = false;
  };

  // Ein „Klick auf NÄCHSTER SPIELTAG“ ohne Live-Spiel (für Schnellmodus und Tests)
  S.advance = function (st) {
    if (st.phase === 'seasonEnd') { S.newSeason(st); return 'newSeason'; }
    S.completeWeek(st, {});
    return st.phase;
  };
})(RFM);
