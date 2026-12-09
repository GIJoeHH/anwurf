// Managerkarriere – Privates & Umfeld (gemeinsam für ANPFIFF und ANWURF)
// 1. Managergehalt fließt ins Privatvermögen aus der Spielerkarriere (Finanzmenü wie im Spielermodus).
// 2. Gespräche mit allen wichtigen Personen: Vorstand, Sponsor, Trainerstab, Kapitän, Fanvertreter –
//    mit Hinweisen, wie eine Antwort ankommt (wie im Spielermodus).
(function (R) {
  'use strict';
  var MX = R.mx, S = R.season, W = R.world, E = R.econ || R.economy, PF = R.pf, C = R.pc;
  if (!MX || !S) return;
  var clamp = MX.clamp, tick = MX.tick, money = MX.money, fx = MX.fx, TM = MX.TERM;
  var MP = R.mp = {};
  function club(st) { return S.userClub(st); }
  function O(l, go, x) { var o = { l: l, go: go }; if (x) for (var k in x) o[k] = x[k]; return o; }
  function end(r, e, extra) { var o = { r: r, e: e || [], end: true }; if (extra) for (var k in extra) o[k] = extra[k]; return o; }
  function nx(r, e, next) { return { r: r, e: e || [], next: next }; }
  function ch(p) { return R.rand() < p; }
  function rnd(v, s) { return Math.round(v / (s || 1000)) * (s || 1000); }

  // ============================================================================================
  // 1. Managergehalt und Privatvermögen
  // ============================================================================================
  MP.salary = function (st) {
    var c = club(st), mg = st.manager; if (!c || !mg || mg.unemployed) return 0;
    if (mg.salaryClub !== c.id || mg.salarySeason !== st.season || !mg.salary) {
      var sq = W.squad(st, c.id).filter(function (p) { return !p.youth; }).sort(function (a, b) { return b.wage - a.wage; }).slice(0, 14);
      var avg = sq.length ? R.avg(sq, function (p) { return p.wage || 0; }) : 20000;
      mg.salary = Math.max(12000, rnd(avg * 1.4 * (0.75 + (mg.reputation || 30) / 200)));
      mg.salaryClub = c.id; mg.salarySeason = st.season;
    }
    return mg.salary;
  };
  function finOn(st) { return !!(PF && st.pc && st.pc.retired && st.pc.fin); }
  MP.finOn = finOn;
  if (PF && PF.monthly) {
    var baseMon = PF.monthly;
    PF.monthly = function (st) {
      var r = baseMon.apply(this, arguments); if (!finOn(st)) return r;
      var sal = MP.salary(st);
      if (!r.inc['Nettogehalt']) delete r.inc['Nettogehalt'];
      if (sal) r.inc['Managergehalt (netto)'] = Math.round((sal - PF.taxOf(st, sal)) / 12);
      r.inSum = R.sum(Object.keys(r.inc), function (k) { return r.inc[k]; }); r.cf = r.inSum - r.exSum;
      return r;
    };
    var baseOd = PF.odLimit;
    PF.odLimit = function (st) { if (!finOn(st)) return baseOd.apply(this, arguments); var sal = MP.salary(st); return sal ? rnd((sal - PF.taxOf(st, sal)) / 12 * 2) : 0; };
  }
  MP.week = function (st) {
    if (!finOn(st)) return; var f = PF.ensure(st), w = f.w, t = tick(st), sal = MP.salary(st);
    if (sal) { var g = sal / (E.WEEKS || 52); PF.book(st, g, 'Managergehalt (brutto)'); PF.book(st, -g * PF.effRate(st, sal), 'Steuern & Abgaben'); }
    if (w.savings > 0 && st.savingsRate) w.interestAccrued = (w.interestAccrued || 0) + w.savings * st.savingsRate / (E.WEEKS || 52);
    if (w.interestAccrued && E.interestPayday && E.interestPayday(st)) E.payInterest(st, w);
    if (t > 0 && t % 4 === 0 && f.lastMonth !== t) { f.lastMonth = t; PF.month(st); var nw = PF.netWorth(st); f.peak = Math.max(f.peak || 0, nw); f.hist.push({ t: t, s: st.season, nw: Math.round(nw), liq: Math.round(PF.liquid(st)), debt: Math.round(PF.debt(st)) }); if (f.hist.length > 700) f.hist.splice(0, f.hist.length - 700); }
    st.pc.cash = w.cash;
  };
  if (S.completeWeek) {
    var baseCW = S.completeWeek;
    S.completeWeek = function (st) { var r = baseCW.apply(this, arguments); try { if (st.manager && !st.manager.unemployed) MP.week(st); } catch (e) { if (typeof console !== 'undefined') console.error(e); } return r; };
  }

  // ============================================================================================
  // 2. Gespräche mit dem Umfeld
  // ============================================================================================
  MP.COOL = 3; // Wochen bis zum nächsten Gespräch mit derselben Person
  MP.captain = function (st) { var c = club(st); if (!c) return null; var p = c.captain && st.players[c.captain]; if (p && p.clubId === c.id) return p; MX.computeRoles(st); var id = Object.keys(st.mx.roles).filter(function (k) { return st.mx.roles[k] === 'kap'; })[0]; return id ? st.players[id] : null; };
  // Gesprächspartner: Schlüssel → { n, role, ic, v, kind }
  MP.who = function (st, k) {
    var mx = MX.ensure(st), ps = mx.people || {};
    if (ps[k] && typeof ps[k] === 'object' && !Array.isArray(ps[k])) return { n: ps[k].name, role: ps[k].role + (ps[k].style ? ' · ' + ps[k].style : ''), ic: MX.PERSON_IC[k] || '👤', v: ps[k].v, kind: /fan|ultra/i.test(k) ? 'fans' : 'board' };
    if (k === 'spons') { var sp = MX.mainSponsor(st); return sp ? { n: sp.name, role: 'Hauptsponsor', ic: '🤝', v: mx.spons.v, kind: 'spons' } : null; }
    if (k === 'kap') { var p = MP.captain(st); return p ? { n: p.first + ' ' + p.last, role: 'Kapitän · ' + p.pos + ' · ' + p.age + ' J.', ic: '©️', v: MX.pl(st, p).rel, kind: 'kap', pid: p.id } : null; }
    if (/^st:/.test(k)) { var s = MX.staffP(st, k.slice(3)); return s ? { n: s.name, role: s.role, ic: '📋', v: s.v, kind: 'staff', sk: s.k } : null; }
    return null;
  };
  MP.canTalk = function (st, k) { return MX.cool(st, 'talk_' + k, MP.COOL); };
  MP.talk = function (st, k) { if (!MP.who(st, k)) return null; MX.setCool(st, 'talk_' + k); return MX.start(st, 'mx_talk', { k: k }, { prio: 6, manual: 1 }); };
  function relWord(v) { return v >= 70 ? 'herzlich' : v >= 50 ? 'freundlich' : v >= 30 ? 'kühl' : 'frostig'; }
  function said(st, k, txt, who) { MX.say(st, 'talk_' + k, txt, who); }

  function boardOpts(st, c, k, w) {
    var mx = st.mx, ps = mx.people[k], cb = club(st), rev = E.revenueEstimate ? E.revenueEstimate(st, cb) : 1e6, sk = {}; var good = ps.v >= 55;
    var o = [];
    o.push(O('Die Lage offen schildern und Rückendeckung erbitten', function () { if (good || ch(0.4)) { sk[k] = 4; sk.board = 3; return end('„Sie haben unser Vertrauen. Machen Sie weiter so.“', fx(st, sk)); } sk[k] = 1; return end('„Wir beobachten die Entwicklung sehr genau.“ Ein Satz, der lange nachhallt.', fx(st, sk)); }, { def: true, hint: good ? 'Gutes Verhältnis – Rückendeckung wahrscheinlich' : 'Verhältnis ' + relWord(ps.v) + ' – Ausgang offen' }));
    if (k === 'pres' || k === 'ceo' || k === 'inv') o.push(O('Um zusätzliches Transferbudget bitten', function () {
      var key = 'budget' + st.season, amt = rnd(Math.max(50000, rev * 0.04), 10000), okp = (ps.v - 30) / 60 + (cb.cash > 0 ? 0.15 : -0.3) + (ps.style === 'wachstumsorientiert' || ps.style === 'visionär' ? 0.15 : ps.style === 'sparsam' || ps.style === 'kaufmännisch vorsichtig' ? -0.15 : 0);
      if (mx.cd[key]) { sk[k] = -3; return end('„Wir haben in dieser Saison schon darüber gesprochen.“', fx(st, sk)); }
      mx.cd[key] = tick(st);
      if (ch(clamp(okp, 0.05, 0.85))) { sk[k] = 1; sk.cash = [amt, 'Sonderzuschuss Vorstand']; said(st, k, 'Zusätzliches Budget erhalten (' + money(amt) + ')', w.n); return end('„Gut. ' + money(amt) + ' zusätzlich – aber dann erwarten wir auch Ergebnisse.“', fx(st, sk)); }
      sk[k] = -4; return end('„Das gibt die Kasse nicht her.“', fx(st, sk)); }, { hint: 'Einmal pro Saison · klappt eher bei gutem Verhältnis und gesunder Kasse' }));
    if (k === 'sd') o.push(O('Kaderplanung und Wunschspieler besprechen', function () { sk.sd = 4; return end('„Ich höre mich um. Mein Netzwerk ist Ihres.“', fx(st, sk)); }, { hint: 'Sportdirektor schätzt Einbindung' }));
    o.push(O('Eine langfristige Vision vorstellen', function () { var vis = ps.style === 'visionär' || ps.style === 'wachstumsorientiert' || ps.style === 'Nachwuchsförderer'; sk[k] = vis ? 6 : 2; sk.mrep = vis ? 1 : 0; said(st, k, 'Vision für den Verein vorgestellt', w.n); return end(vis ? '„Genau so jemanden haben wir gesucht.“' : '„Schöne Worte. Zählen werden die Punkte.“', fx(st, sk)); }, { hint: ps.style ? 'Typ „' + ps.style + '“ – ' + (ps.style === 'visionär' || ps.style === 'wachstumsorientiert' || ps.style === 'Nachwuchsförderer' ? 'mag große Pläne' : 'eher nüchtern') : '' }));
    o.push(O('Kritik an der Vereinsführung äußern', function () { if (ps.v >= 65 && ch(0.5)) { sk[k] = 1; return end('„Danke für die Offenheit. Wir nehmen das mit.“', fx(st, sk)); } sk[k] = -7; sk.board = -2; said(st, k, 'Intern Kritik geäußert', w.n); return end('„So reden Sie nicht mit uns.“ Die Stimmung ist im Keller.', fx(st, sk)); }, { hint: 'Riskant – nur bei sehr gutem Verhältnis ohne Folgen' }));
    o.push(O('Einfach ein persönliches Gespräch führen', function () { sk[k] = 3; sk.stress = -1; return end('Ihr redet über Familie, Urlaub und alte Zeiten. Gut für das Verhältnis.', fx(st, sk)); }, { hint: 'Sicher · Verhältnis +' }));
    return o;
  }
  function fanOpts(st, c, k, w) {
    var sk = {}, o = [];
    o.push(O('Zuhören und Fragen beantworten', function () { sk[k] = 5; sk.fans = 1; return end('Nach zwei Stunden ist vieles geklärt. „Endlich redet mal einer mit uns.“', fx(st, sk)); }, { def: true, hint: 'Kommt bei Fans immer gut an' }));
    o.push(O('Ein öffentliches Training versprechen', function () { sk[k] = 4; sk.fans = 2; MX.say(st, 'talk_fans_training', 'Öffentliches Training versprochen', w.n); return end('Die Nachricht macht in der Kurve schnell die Runde.', fx(st, sk)); }, { hint: 'Fans + · Zusage wird erinnert' }));
    if (k === 'ultras') o.push(O('Klare Linie: Pyrotechnik wird nicht geduldet', function () { sk.ultras = -7; sk.pres = 2; sk.media = 1; return end('„Dann wissen wir ja, woran wir sind.“ Der Vorstand ist zufrieden, die Kurve nicht.', fx(st, sk)); }, { hint: 'Vorstand + · aktive Szene −' }));
    if (k === 'fanProj') o.push(O('Gemeinsames Sozialprojekt anstoßen', function () { sk.fanProj = 6; sk.rep = 1; sk.cash = [-rnd(Math.max(2000, (E.revenueEstimate ? E.revenueEstimate(st, club(st)) : 1e6) * 0.002), 1000), 'Sozialprojekt']; return end('Ein Projekt für Jugendliche aus dem Viertel. Die Lokalzeitung berichtet.', fx(st, sk)); }, { hint: 'Kostet etwas · Ansehen +' }));
    o.push(O('Um Unterstützung in schwierigen Zeiten bitten', function () { var bad = (st.mx.last && st.mx.last.streak || 0) <= -2; sk[k] = bad ? 4 : 1; sk.fans = bad ? 2 : 0; return end(bad ? '„Wir stehen hinter der Mannschaft. Aber wir wollen Einsatz sehen.“' : '„Läuft doch gerade?“ Freundliches Achselzucken.', fx(st, sk)); }, { hint: 'Wirkt vor allem nach Niederlagen' }));
    return o;
  }
  function sponsOpts(st, c, w) {
    var mx = st.mx, v = mx.spons.v, rev = E.revenueEstimate ? E.revenueEstimate(st, club(st)) : 1e6, o = [];
    o.push(O('Nach der Zufriedenheit fragen', function () { return end('„' + (v >= 70 ? 'Wir sind sehr zufrieden – die Sichtbarkeit stimmt.' : v >= 45 ? 'Solide. Ein paar mehr Auftritte wären schön.' : 'Ehrlich gesagt sind wir enttäuscht.') + '“', fx(st, { spons: 2 })); }, { def: true, hint: 'Sicher · zeigt, wo du stehst' }));
    o.push(O('Gemeinsamen Auftritt anbieten (Autogrammstunde, Firmenevent)', function () { return end('Ein Abend mit Häppchen und Handshakes. Der Sponsor ist begeistert.', fx(st, { spons: 6, media: 1, stress: 2 })); }, { hint: 'Sponsor + · kostet Zeit (Stress +)' }));
    o.push(O('Über ein größeres Engagement sprechen', function () {
      var key = 'sponsUp' + st.season; if (mx.cd[key]) return end('„Darüber reden wir nach der Saison wieder.“', fx(st, { spons: -2 }));
      mx.cd[key] = tick(st); var amt = rnd(Math.max(20000, rev * 0.02), 10000);
      if (v >= 60 && ch(0.35 + (v - 60) / 80)) return end('„Einverstanden – wir legen ' + money(amt) + ' als Sonderzahlung drauf.“', fx(st, { spons: 2, cash: [amt, 'Sponsoring'] }));
      return end('„Dafür ist die Zeit noch nicht reif.“', fx(st, { spons: -3 })); }, { hint: v >= 60 ? 'Zufriedenheit hoch – Chance auf Sonderzahlung' : 'Zufriedenheit zu niedrig – eher Absage' }));
    o.push(O('Den Sponsor zu einem Heimspiel in die Loge einladen', function () { return end('Ihr schaut das Spiel gemeinsam. Beim Torjubel liegt man sich in den Armen.', fx(st, { spons: 4 })); }, { hint: 'Sponsor +' }));
    return o;
  }
  function staffOpts(st, c, w) {
    var s = MX.staffP(st, w.sk), o = []; if (!s) return o;
    o.push(O('Einschätzung zur Mannschaft einholen', function () {
      var sq = MX.squad(st).slice().sort(function (a, b) { return (b.form || 6) - (a.form || 6); }), top = sq.slice(0, 3).map(function (p) { return p.last; }).join(', '), low = sq.slice(-2).map(function (p) { return p.last; }).join(' und ');
      return end('„Im Moment in Topform: ' + top + '. Sorgen machen mir ' + low + '.“ Kabinenstimmung aus seiner Sicht: ' + relWord(MX.kabine(st).v) + '.', fx(st, { staff: [s.k, 2] })); }, { def: true, hint: 'Liefert Infos zu Form und Stimmung' }));
    o.push(O('Seine Arbeit ausdrücklich loben', function () { return end('„Danke. Das tut gut – im Trainerteam wird das selten gesagt.“', fx(st, { staff: [s.k, 6] })); }, { hint: 'Zufriedenheit +' }));
    o.push(O('Über seine Ambitionen sprechen', function () { return end(s.amb >= 14 ? '„Irgendwann will ich selbst Cheftrainer sein.“ Ein ehrgeiziger Mann.' : s.amb >= 9 ? '„Ich fühle mich hier wohl, will aber weiterkommen.“' : '„Ich bin angekommen. Hier will ich bleiben.“', fx(st, { staff: [s.k, 3] })); }, { hint: 'Zeigt, wie lange er bleibt' }));
    o.push(O('Klare Kritik an seiner Arbeit üben', function () { var hi = s.comp >= 60; return end(hi ? '„Das sehe ich anders.“ Er ist sichtlich gekränkt.' : '„Verstanden. Ich arbeite daran.“', fx(st, { staff: [s.k, hi ? -8 : -3] })); }, { hint: 'Zufriedenheit − · gute Leute reagieren empfindlich' }));
    return o;
  }
  function kapOpts(st, c, w) {
    var p = st.players[w.pid], o = []; if (!p) return o; var q = MX.pers(p);
    o.push(O('Nach der Stimmung in der Mannschaft fragen', function () { var kb = MX.kabine(st), f = (kb.f || []).filter(function (x) { return x[1] < 0; }).slice(0, 2).map(function (x) { return x[0]; }); return end('„Die Stimmung ist ' + relWord(kb.v) + '.' + (f.length ? ' Was nervt: ' + f.join(', ') + '.' : ' Im Moment passt es.') + '“', fx(st, { rel: [p.id, 2] })); }, { def: true, hint: 'Ehrlicher Lagebericht aus der Kabine' }));
    o.push(O('Mehr Verantwortung übertragen', function () { return end('„Ich bin bereit. Auf mich können Sie zählen.“', fx(st, { mor: [p.id, 5], rel: [p.id, 4], kab: 1 })); }, { hint: 'Kapitän + · Kabine +' }));
    o.push(O('Die Leistung des Teams deutlich kritisieren', function () { var tough = (q.lead || 10) >= 13 || (q.team || 10) >= 13; return end(tough ? '„Sie haben recht. Ich rede mit den Jungs.“' : '„Das ist nicht fair. Wir geben alles.“', fx(st, tough ? { team: 1, rel: [p.id, 1] } : { rel: [p.id, -5], kab: -1 })); }, { hint: 'Wirkt bei Führungsspielern – sonst Verhältnis −' }));
    o.push(O('Einen Mannschaftsabend vorschlagen (Vereinskasse)', function () { var cost = rnd(Math.max(2000, (E.revenueEstimate ? E.revenueEstimate(st, club(st)) : 1e6) * 0.003), 1000); return end('Bowling, Pizza, Karaoke. Am nächsten Morgen sind alle müde – und ein bisschen enger zusammengerückt.', fx(st, { kab: 2, team: 2, cash: [-cost, 'Mannschaftsabend'] })); }, { hint: 'Kabine + · kostet etwas' }));
    return o;
  }
  MX.addDlg('mx_talk', function (st, c) {
    var w = MP.who(st, c.k); if (!w) return null; var o;
    if (w.kind === 'board') o = boardOpts(st, c, c.k, w); else if (w.kind === 'fans') o = fanOpts(st, c, c.k, w); else if (w.kind === 'spons') o = sponsOpts(st, c, w); else if (w.kind === 'staff') o = staffOpts(st, c, w); else o = kapOpts(st, c, w);
    var greet = { board: 'Ihr trefft euch in der Geschäftsstelle. Die Stimmung ist ' + relWord(w.v) + '.', fans: 'Treffen im Fanheim. ' + relWord(w.v).charAt(0).toUpperCase() + relWord(w.v).slice(1) + 'e Begrüßung.', spons: 'Mittagessen mit ' + w.n + '. Das Verhältnis ist ' + relWord(w.v) + '.', staff: 'Nach dem Training im Trainerbüro. ' + w.n + ' wirkt ' + (w.v >= 60 ? 'gut gelaunt' : w.v >= 40 ? 'konzentriert' : 'angespannt') + '.', kap: w.n + ' kommt in dein Büro. Euer Verhältnis ist ' + relWord(w.v) + '.' }[w.kind];
    return { title: 'Gespräch: ' + w.n, cat: w.kind === 'board' ? 'vorstand' : w.kind === 'fans' ? 'fans' : w.kind === 'spons' ? 'sponsoren' : w.kind === 'staff' ? 'stab' : 'kabine', imp: 'normal', img: w.kind === 'board' ? 'vorstand' : w.kind === 'fans' ? 'fans' : w.kind === 'kap' ? 'kabine' : 'buero', max: 1, ic: w.ic, noChron: true,
      who: { n: w.n, role: w.role, ic: w.ic }, nodes: { start: { say: greet + ' Worüber willst du sprechen?', opts: o } } };
  });
  // Liste für das Menü „Beziehungen“
  MP.groups = function (st) {
    var mx = MX.ensure(st), ps = mx.people || {}, g = [];
    g.push({ n: 'Vereinsführung', ic: 'landmark', ks: ['pres', 'ceo', 'sd', 'ar', 'inv'].filter(function (k) { return ps[k]; }) });
    if (MX.mainSponsor(st)) g.push({ n: 'Sponsoren', ic: 'handshake', ks: ['spons'] });
    g.push({ n: 'Trainerstab', ic: 'briefcase', ks: MX.staffList(st).map(function (s) { return 'st:' + s.k; }) });
    if (MP.captain(st)) g.push({ n: 'Mannschaft', ic: 'users', ks: ['kap'] });
    g.push({ n: 'Fans', ic: 'megaphone', ks: ['fanClubs', 'ultras', 'fanProj'].filter(function (k) { return ps[k]; }) });
    return g;
  };
  // ============================================================================================
  // 3. Familie, Kinder, Freunde und Freizeit (Privat › Familie & Kinder / Mein Leben)
  // ============================================================================================
  var HB = !!MX.HB, SPORT = HB ? 'Handball' : 'Fußball', ARENA = HB ? 'Halle' : 'Stadion';
  var FN_A = ['Monika', 'Brigitte', 'Renate', 'Gabriele', 'Ursula', 'Heike', 'Karin', 'Sabine', 'Petra', 'Birgit'], FN_B = ['Peter', 'Klaus', 'Wolfgang', 'Jürgen', 'Dieter', 'Rainer', 'Manfred', 'Bernd', 'Uwe', 'Hans'];
  var FR_N = ['Timo', 'Basti', 'Chris', 'Daniel', 'Flo', 'Mehmet', 'Lars', 'Philipp', 'Robert', 'Stefan'], FR_L = ['Wagner', 'Schulz', 'Yilmaz', 'Brandt', 'Weber', 'Möller', 'Kaiser', 'Peters', 'Engel', 'Frank'];
  function pkh(a, s) { return a[Math.floor(MX.hr(s, 3) * a.length) % a.length]; }
  function last(st) { var n = String((st.manager && st.manager.name) || 'Trainer Neumann').split(' '); return n[n.length - 1]; }
  function chip(t, v) { return { t: t + ' ' + (v > 0 ? '+' : '−') + Math.abs(Math.round(v)), pos: v > 0, neg: v < 0 }; }
  function bump(o, k, v) { o[k] = clamp((o[k] == null ? 60 : o[k]) + v, 0, 100); }
  function first(x) { return String(x.name).split(' ')[0]; }
  // Eltern und Geschwister: aus der Spielerkarriere übernommen oder neu angelegt
  MP.fam = function (st) {
    var lf = MX.ensure(st).life; if (lf.fam && lf.fam.length) return lf.fam;
    var pf = st.pc && st.pc.cx && st.pc.cx.life && st.pc.cx.life.fam, ln = last(st), sd = 'fam' + (st.seed || 0) + ln;
    lf.fam = pf && pf.length ? pf.map(function (f) { return { id: f.id, rel: f.rel, name: f.name, v: f.v != null ? f.v : 65, last: 0 }; })
      : [{ id: 'f1', rel: 'Mutter', name: pkh(FN_A, sd + 'm') + ' ' + ln, v: 74, last: 0 }, { id: 'f2', rel: 'Vater', name: pkh(FN_B, sd + 'v') + ' ' + ln, v: 66, last: 0 }, { id: 'f3', rel: MX.hr(sd, 4) < 0.5 ? 'Schwester' : 'Bruder', name: '', v: 62, last: 0 }];
    var sib = lf.fam[2]; if (sib && !sib.name) sib.name = (sib.rel === 'Schwester' ? pkh(['Anna', 'Lisa', 'Katrin', 'Nina', 'Sarah'], sd + 's') : pkh(['Tim', 'Jan', 'Lukas', 'Felix', 'Marc'], sd + 's')) + ' ' + ln;
    lf.fam.forEach(function (f) { f.age = f.rel === 'Mutter' ? 62 : f.rel === 'Vater' ? 65 : 35; });
    return lf.fam;
  };
  MP.friends = function (st) {
    var lf = MX.ensure(st).life; if (lf.friends && lf.friends.length) return lf.friends;
    var sd = 'fr' + (st.seed || 0) + last(st);
    lf.friends = [{ id: 'mf1', kind: 'Schulfreund', name: pkh(FR_N, sd + 'a') + ' ' + pkh(FR_L, sd + 'b'), v: 68, last: 0, note: 'Kennt dich, seit ihr zwölf wart – dein Job ist ihm herzlich egal.' },
      { id: 'mf2', kind: 'Ehemaliger Mitspieler', name: pkh(FR_N, sd + 'c') + ' ' + pkh(FR_L, sd + 'd'), v: 60, last: 0, note: 'Heute Versicherungsmakler, sieht jedes Spiel und hat zu allem eine Meinung.' },
      { id: 'mf3', kind: 'Nachbar', name: pkh(FR_N, sd + 'e') + ' ' + pkh(FR_L, sd + 'f'), v: 55, last: 0, note: 'Grillmeister, Rasenfanatiker, ehrlicher Ratgeber.' }];
    return lf.friends;
  };
  MP.kidAge = function (st, k) { return Math.max(0, st.season - k.born); };
  MP.kidBond = function (k) { if (k.bond == null) k.bond = 62; return k.bond; };
  MP.fit = function (st) { var lf = MX.ensure(st).life; if (lf.fit == null) lf.fit = 55; return lf.fit; };
  // Wöchentlich: Kontakte kühlen ohne Pflege langsam ab, Fitness sinkt leicht, gute Fitness baut Stress ab
  MP.lifeWeek = function (st) {
    var lf = st.mx && st.mx.life, t = tick(st); if (!lf) return;
    (lf.fam || []).forEach(function (f) { if (t - (f.last || 0) > 8) f.v = clamp(f.v - 0.4, 15, 100); });
    (lf.friends || []).forEach(function (f) { if (t - (f.last || 0) > 6) f.v = clamp(f.v - 0.5, 10, 100); });
    (lf.kids || []).forEach(function (k) { if (MP.kidAge(st, k) >= 1 && t - (k.lastT || 0) > 6) k.bond = clamp(MP.kidBond(k) - 0.5, 15, 100); });
    if (lf.fit != null) { lf.fit = clamp(lf.fit - 0.4, 20, 100); if (lf.fit >= 70) lf.stress = clamp(lf.stress - 0.6, 0, 100); else if (lf.fit < 35) lf.stress = clamp(lf.stress + 0.4, 0, 100); }
  };
  if (S.completeWeek) { var baseCW2 = S.completeWeek; S.completeWeek = function (st) { var r = baseCW2.apply(this, arguments); try { if (st.mx && !(st.manager && st.manager.unemployed)) MP.lifeWeek(st); } catch (e) { if (typeof console !== 'undefined') console.error(e); } return r; }; }
  var PCOOL = 2;
  MP.famFree = function (st, id) { return MX.cool(st, 'fam_' + id, PCOOL); };
  MP.famTalk = function (st, i) { var f = MP.fam(st)[i]; if (!f || !MP.famFree(st, f.id)) return false; MX.setCool(st, 'fam_' + f.id); MX.start(st, 'mx_fam', { i: i }, { prio: 6, manual: 1 }); return true; };
  MX.addDlg('mx_fam', function (st, c) {
    var fam = MP.fam(st), f = fam[c.i || 0]; if (!f) return null; var lf = st.mx.life, n = first(f), par = f.rel === 'Mutter' || f.rel === 'Vater', kids = lf.kids || [], pt = lf.partner, cl = club(st), t = tick(st), lst = st.mx.last || {};
    function g(v, spec, txt) { f.v = clamp(f.v + v, 0, 100); f.last = t; return end(txt, [chip(f.rel, v)].concat(fx(st, spec || {}))); }
    var o = [
      O('Anrufen und in Ruhe quatschen', function () { return g(4, { stress: -1 }, par ? n + ' erzählt vom Garten, von den Nachbarn und fragt dreimal, ob du genug schläfst.' : n + ' lästert über die Arbeit und erzählt den neuesten Familienklatsch.'); }, { def: true, hint: f.rel + ' + · Stress −' }),
      O(par ? 'Am Wochenende zum Essen besuchen' : 'Auf ein Bier treffen', function () { return g(8, { stress: -3, partner: pt && pt.v >= 50 ? 1 : 0 }, par ? 'Sonntagsbraten wie früher. ' + n + ' hat die Zeitungsartikel über dich ausgeschnitten.' : 'Ein langer Abend – zum ersten Mal seit Wochen redet ihr nicht über ' + SPORT + '.'); }, { hint: f.rel + ' ++ · Stress −' }),
      O('Zum nächsten Heimspiel einladen', function () { var w = (lst.streak || 0) >= 0; return g(w ? 6 : 3, {}, w ? n + ' sitzt auf der Ehrentribüne und erzählt allen Umstehenden, wer da unten an der Seitenlinie steht.' : n + ' ist gekommen – nach dem Spiel gibt es tröstende Worte statt Glückwünsche.'); }, { hint: f.rel + ' + (mehr bei Erfolg)' })
    ];
    if (par) o.push(O('Um Rat fragen – der Job frisst dich gerade auf', function () { var hi = lf.stress >= 60; return g(3, { stress: hi ? -5 : -2 }, f.rel === 'Vater' ? n + ' hört lange zu. „Du musst nicht jeden Kampf gewinnen. Nur die wichtigen.“' : n + ' nimmt deine Hand. „Du warst schon als Kind so streng mit dir. Gönn dir auch mal was.“'); }, { hint: 'Stress − (mehr bei hohem Stress)' }));
    if (par && kids.length) o.push(O('Die Enkel für ein Wochenende vorbeibringen', function () { kids.forEach(function (k) { k.bond = clamp(MP.kidBond(k) + 2, 0, 100); }); return g(9, { stress: -2, partner: pt ? 3 : 0 }, 'Oma und Opa sind im siebten Himmel. ' + (pt ? first(pt) + ' und du habt zwei ruhige Tage für euch.' : 'Du schläfst zum ersten Mal seit Langem aus.')); }, { hint: f.rel + ' ++' + (pt ? ' · ' + first(pt) + ' +' : '') + ' · Kinder +' }));
    if (R.mp && MP.finOn(st) && PF.liquid(st) > (HB ? 15000 : 40000)) o.push(O('Finanziell unter die Arme greifen', function () { var amt = HB ? 3000 : 8000; PF.book(st, -amt, 'Familie'); return g(6, {}, '„Das musst du doch nicht!“ Aber die neue Heizung kann ' + n + ' damit endlich bezahlen.'); }, { hint: f.rel + ' + · kostet Privatvermögen' }));
    o.push(O('Kurz halten: „Ich melde mich, wenn es ruhiger wird.“', function () { return g(-3, {}, '„Das sagst du immer.“ ' + n + ' klingt enttäuscht.'); }, { hint: f.rel + ' −' }));
    return { title: 'Familie: ' + f.name, cat: 'privat', imp: 'normal', img: 'familie', max: 1, ic: '🏡', who: { n: f.name, role: f.rel, ic: '🏡' },
      nodes: { start: { say: par ? n + ' freut sich hörbar. „Na, du Vielbeschäftigter! ' + (cl ? 'Wir haben gelesen, dass es bei ' + cl.short + ' ' + ((lst.streak || 0) >= 0 ? 'gut läuft.' : 'gerade schwierig ist.') : 'Was macht die Jobsuche?') + '“' : n + ': „Lebst du noch? Erzähl mal!“', opts: o } } };
  });
  // ---------- Kinder ----------
  MP.kidFree = function (st, k) { return MX.cool(st, 'kid_' + k.id, PCOOL); };
  MP.kidTalk = function (st, id) { var k = (st.mx.life.kids || []).filter(function (x) { return x.id === id; })[0]; if (!k || !MP.kidFree(st, k)) return false; MX.setCool(st, 'kid_' + k.id); MX.start(st, 'mx_kid', { kid: k.id }, { prio: 6, manual: 1 }); return true; };
  MP.kidOpts = function (a) { // Altersgruppen: Baby, Kita, Schule, Teenager, erwachsen
    return a < 3 ? [['feed', 'Füttern, wickeln, durch die Wohnung tragen', 6, -1, 2], ['night', 'Die Nachtschicht übernehmen', 5, 2, 5], ['walk', 'Mit dem Kinderwagen an die frische Luft', 5, -3, 1]]
      : a < 6 ? [['read', 'Gutenachtgeschichte vorlesen', 6, -2, 1], ['play', 'Nachmittag auf dem Spielplatz', 7, -3, 1], ['train', 'Mit zum Training nehmen', 6, 0, 0]]
      : a < 13 ? [['home', 'Bei den Hausaufgaben helfen', 5, 1, 2], ['ball', SPORT + ' im Garten spielen', 8, -3, 0], ['trip', 'Ausflug in den Freizeitpark', 9, -4, 2], ['game', 'Zum eigenen Spiel begleiten', 6, -1, 0]]
      : a < 18 ? [['talk', 'Ernstes Gespräch über Schule und Zukunft', 4, 1, 2], ['watch', 'Zusammen ein Topspiel im Fernsehen schauen', 6, -2, 0], ['money', 'Mehr Taschengeld aushandeln lassen', 5, 0, 0], ['drive', a >= 16 ? 'Fahrstunden auf dem Supermarktparkplatz' : 'Gemeinsam eine Konzertkarte kaufen', 7, -1, 1]]
      : [['dinner', 'Zum Essen einladen', 6, -2, 0], ['advice', 'Bei Beruf und Wohnung beraten', 5, 0, 1]]; };
  MX.addDlg('mx_kid', function (st, c) {
    var lf = st.mx.life, k = (lf.kids || []).filter(function (x) { return x.id === c.kid; })[0]; if (!k) return null; var a = MP.kidAge(st, k), n = first(k), pt = lf.partner, t = tick(st), b = MP.kidBond(k);
    var TX = { feed: n + ' gluckst zufrieden. Du bist voller Brei, aber glücklich.', night: 'Drei Uhr nachts, ' + n + ' schläft endlich auf deiner Brust ein. Morgen wird ein langer Tag.', walk: 'Eine Runde durch den Park – ' + n + ' schläft nach fünf Minuten, du genießt die Ruhe.',
      read: n + ' will dieselbe Geschichte zum dritten Mal hören – und schläft vor dem Ende ein.', play: 'Schaukeln, Rutschen, Sandkuchen. ' + n + ' erzählt allen Kindern, dass du ' + (HB ? 'Handballtrainer' : 'Fußballtrainer') + ' bist.', train: n + ' sitzt mit Mini-Trikot auf der Bank. Die Spieler sind hingerissen.',
      home: 'Bruchrechnen ist schwerer als jede Taktikbesprechung. Am Ende versteht ' + n + ' es – und du auch.', ball: n + ' ist schneller geworden. Und frecher: „Du bist ja gar nicht so gut, wie alle sagen.“', trip: 'Achterbahn, Zuckerwatte, ein Selfie mit dir, das ' + n + ' allen in der Schule zeigt.', game: n + ' steht hinter der Bank und jubelt bei jedem Tor lauter als die Ultras.',
      talk: n + ' verdreht erst die Augen, dann redet ihr eine Stunde. Über Noten, Freunde – und was ' + n + ' mal werden will.', watch: 'Ihr analysiert das Spiel gemeinsam – ' + n + ' hat erstaunlich gute Ideen.', money: n + ' verhandelt härter als jeder Spielerberater. Ihr einigt euch auf einen Kompromiss.', drive: n + ' strahlt den ganzen Abend. Solche Momente vergisst man nicht.',
      dinner: 'Ihr sitzt lange zusammen. Plötzlich ist ' + n + ' erwachsen – und du stolz.', advice: n + ' hört zu und entscheidet dann doch selbst. Genau richtig so.' };
    var o = MP.kidOpts(a).map(function (x) { var cost = x[0] === 'trip' ? (HB ? 120 : 250) : x[0] === 'money' ? (HB ? 20 : 50) : 0;
      return O(x[1], function () { k.bond = clamp(b + x[2], 0, 100); k.lastT = t; var spec = { stress: x[3], partner: pt ? x[4] : 0 }; if (cost && R.mp && MP.finOn(st)) PF.book(st, -cost, 'Familie'); return end(TX[x[0]], [chip(n, x[2])].concat(fx(st, spec))); }, { hint: n + ' +' + x[2] + (x[3] < 0 ? ' · Stress −' : x[3] > 0 ? ' · Stress +' : '') + (pt && x[4] ? ' · ' + first(pt) + ' +' : '') }); });
    o.push(O('Heute keine Zeit – der Verein ruft', function () { k.bond = clamp(b - 3, 0, 100); return end(n + ' schaut dir enttäuscht hinterher.', [chip(n, -3)].concat(fx(st, pt ? { partner: -1 } : {}))); }, { hint: n + ' −' }));
    var say = a < 3 ? n + ' streckt dir die Arme entgegen.' : a < 6 ? n + ' zieht an deinem Ärmel: „Spielst du mit mir?“' : a < 13 ? n + ' kommt aus der Schule gestürmt: „Hast du heute Zeit?“' : a < 18 ? n + ' sitzt mit Kopfhörern auf dem Sofa und tut so, als würde dich niemand brauchen.' : n + ' ruft an: „Hast du am Wochenende Zeit für mich?“';
    return { title: 'Zeit mit ' + n, cat: 'privat', imp: 'normal', img: 'familie', max: 1, ic: a < 3 ? '👶' : a < 13 ? '🧒' : '🧑', who: { n: k.name, role: (a ? a + (a === 1 ? ' Jahr' : ' Jahre') : 'unter 1 Jahr') + ' · Bindung ' + Math.round(b), ic: '🧒' }, nodes: { start: { say: say, opts: o } } };
  });
  // ---------- Freunde ----------
  MP.friendTalk = function (st, id) { var f = MP.friends(st).filter(function (x) { return x.id === id; })[0]; if (!f || !MX.cool(st, 'fr_' + id, PCOOL)) return false; MX.setCool(st, 'fr_' + id); MX.start(st, 'mx_friend', { id: id }, { prio: 6, manual: 1 }); return true; };
  MX.addDlg('mx_friend', function (st, c) {
    var f = MP.friends(st).filter(function (x) { return x.id === c.id; })[0]; if (!f) return null; var n = first(f), t = tick(st), lf = st.mx.life, lst = st.mx.last || {};
    function g(v, spec, txt) { f.v = clamp(f.v + v, 0, 100); f.last = t; return end(txt, [chip(n, v)].concat(fx(st, spec || {}))); }
    return { title: 'Treffen mit ' + f.name, cat: 'privat', imp: 'normal', img: 'familie', max: 1, ic: '🫂', who: { n: f.name, role: f.kind, ic: '🫂' },
      nodes: { start: { say: n + ': „' + ((lst.streak || 0) < -1 ? 'Alter, was ist denn bei euch los? Komm, wir reden – oder eben gerade nicht.' : 'Na endlich hast du mal Zeit! Was machen wir?') + '“', opts: [
        O('Feierabendbier in der Stammkneipe', function () { return g(7, { stress: -3 }, 'Zwei Bier, alte Geschichten, keiner fragt nach der Aufstellung. Genau das hast du gebraucht.'); }, { def: true, hint: n + ' + · Stress −' }),
        O('Grillabend mit allen', function () { return g(6, { stress: -2, partner: lf.partner ? 2 : 0 }, 'Bratwurst, Kinderlärm, ein lauer Abend. ' + n + ' hält eine viel zu lange Rede auf euch.'); }, { hint: n + ' + · Stress − · Partnerin +' }),
        O('Ehrliche Meinung zu deiner Arbeit hören', function () { var bad = (lst.streak || 0) < 0; return g(3, { stress: bad ? 1 : -1 }, bad ? '„Ehrlich? Du wirkst verkrampft. Früher hast du mehr gelacht – auch an der Seitenlinie.“ Das sitzt.' : '„Man merkt, dass die Mannschaft dir vertraut. Bleib so.“'); }, { hint: 'Offene Worte – können auch wehtun' }),
        O('Absagen – zu viel im Verein', function () { return g(-4, {}, '„Schon klar. Wenn du wieder Mensch bist, melde dich.“'); }, { hint: n + ' −' })
      ] } } };
  });
  // ---------- Freizeit & Ausgleich: je Woche zwei Dinge für dich ----------
  MP.LEIS = {
    run: { n: 'Laufen gehen', ic: '🏃', fit: 6, stress: -3, txt: 'Zehn Kilometer am Fluss. Danach ist der Kopf frei.' },
    gym: { n: 'Fitnessstudio', ic: '🏋️', fit: 7, stress: -2, txt: 'Eine Stunde Eisen. Die Spieler staunen am nächsten Tag über den neuen Ehrgeiz.' },
    sauna: { n: 'Sauna & Wellness', ic: '🧖', fit: 1, stress: -6, cost: HB ? 60 : 120, txt: 'Hitze, Ruhe, Handy im Spind. Selten warst du so entspannt.' },
    golf: { n: 'Golf mit Geschäftsleuten', ic: '⛳', fit: 2, stress: -2, spons: 1, cost: HB ? 80 : 200, txt: 'Achtzehn Löcher – und am Ende redet einer über ein mögliches Sponsoring.' },
    music: { n: 'Gitarre spielen', ic: '🎸', fit: 0, stress: -4, txt: 'Drei Akkorde, ein alter Song. Für eine Stunde gibt es keinen ' + SPORT + '.' },
    charity: { n: 'Ehrenamt im Jugendverein', ic: '🤲', fit: 1, stress: -1, media: 1, mrep: 1, txt: 'Du trainierst eine F-Jugend. Ein Lokalreporter macht ein Foto – sympathische Geschichte.' },
    course: { n: 'Trainerfortbildung', ic: '🎓', fit: 0, stress: 2, mrep: 2, cost: HB ? 150 : 400, txt: 'Ein Wochenende Videoanalyse und Trainingslehre. Anstrengend – aber du kommst mit neuen Ideen zurück.' },
    doctor: { n: 'Check-up beim Arzt', ic: '🩺', fit: 3, stress: -1, txt: 'Blutdruck etwas hoch, sonst alles gut. „Weniger Kaffee, mehr Schlaf“, sagt der Arzt.' },
    holiday: { n: 'Kurzurlaub allein', ic: '🏖️', fit: 2, stress: -9, cost: HB ? 400 : 900, onlyBreak: true, txt: 'Drei Tage am Meer. Nur du, ein Buch und viel zu viel Eis.' }
  };
  MP.LEIS_MAX = 2;
  MP.leisState = function (st) { var lf = MX.ensure(st).life, t = tick(st); if (!lf.leisW || lf.leisW.t !== t) lf.leisW = { t: t, n: 0, k: [] }; return lf.leisW; };
  MP.leisBlock = function (st, k) { var a = MP.LEIS[k], w = MP.leisState(st); if (!a) return 'unbekannt'; if (w.n >= MP.LEIS_MAX) return 'diese Woche keine Zeit mehr'; if (w.k.indexOf(k) >= 0) return 'diese Woche schon gemacht';
    if (a.onlyBreak && !(S.isBreak && S.isBreak(st))) return 'nur in der Sommer- oder Winterpause'; if (k === 'doctor' && !MX.cool(st, 'leis_doc', 12)) return 'erst vor Kurzem beim Arzt'; if (k === 'course' && !MX.cool(st, 'leis_course', 16)) return 'die nächste Fortbildung startet später'; return ''; };
  MP.doLeis = function (st, k) {
    var why = MP.leisBlock(st, k); if (why) return { ok: false, why: why }; var a = MP.LEIS[k], w = MP.leisState(st), lf = st.mx.life; w.n++; w.k.push(k);
    if (k === 'doctor') MX.setCool(st, 'leis_doc'); if (k === 'course') MX.setCool(st, 'leis_course');
    lf.fit = clamp(MP.fit(st) + (a.fit || 0), 0, 100); var e = a.fit ? [chip('Fitness', a.fit)] : [];
    if (a.cost && MP.finOn(st)) { PF.book(st, -a.cost, 'Freizeit'); e.push({ t: '−' + money(a.cost), neg: true }); }
    e = e.concat(fx(st, { stress: a.stress, media: a.media || 0, mrep: a.mrep || 0, spons: a.spons || 0 })); MX.chron(st, a.ic, a.n, a.txt, 1);
    return { ok: true, txt: a.txt, fx: e, name: a.n };
  };
})(RFM);
