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
})(RFM);
