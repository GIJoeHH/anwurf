// Halle/Stadion: steigende Baukosten und kompletter Neubau (gemeinsam für ANPFIFF und ANWURF)
// - Baupreisindex: Ausbau und Modernisierung werden jede Saison um 3 % teurer (ab dem ersten Spieljahr mit dieser Version).
// - Neubau: drei Varianten werden geplant und nebenan gebaut. Anzahlung 20 %, der Rest wird wöchentlich während der
//   Bauzeit abgebucht. Bei Fertigstellung ersetzt die neue Spielstätte den alten Tribünenplan (Abnutzung null, Ansehen +).
(function (R) {
  'use strict';
  var SP = R.stadium, E = R.econ, D = R.data;
  if (!SP || !E) return;
  var HB = !!D.HB || /ANWURF/i.test(String(R.GAME || '')) || (SP.BASE && SP.BASE.long && SP.BASE.long[0] < 1000);
  var ARENA = HB ? 'Halle' : 'Stadion';
  SP.PRICE_RATE = 0.03;
  SP.priceIdx = function (st) {
    if (!st) return 1; if (st.priceBase == null) st.priceBase = st.season;
    return Math.pow(1 + SP.PRICE_RATE, Math.max(0, st.season - st.priceBase));
  };
  function r5(v) { return Math.max(0, Math.round(v / 5000) * 5000); }
  // Tribünenmaßnahmen
  var baseOpts = SP.options;
  SP.options = function (st, club, id) { var out = baseOpts.apply(this, arguments), k = SP.priceIdx(st); if (k !== 1) out.forEach(function (o) { o.cost = r5(o.cost * k); }); return out; };
  // Ausbaustufen (Ausstattung, Infrastruktur, Abteilungen)
  var basePrev = E.buildPreview;
  E.buildPreview = function (st, club) { var r = basePrev.apply(this, arguments), k = SP.priceIdx(st); if (r && k !== 1) { r.cost = Math.round(r.cost * k); r.subsidy = Math.round((r.subsidy || 0) * k); r.payback = r.surplus > 0 ? r.cost / r.surplus : null; } return r; };
  var baseCan = E.canBuild;
  E.canBuild = function (st, club) { var r = baseCan.apply(this, arguments), k = SP.priceIdx(st); if (r && r.ok && k !== 1) { r.cost = Math.round(r.cost * k); if (club.cash < r.cost) return { ok: false, why: 'Nicht genug Geld (' + R.fmtMoney(r.cost) + ')' }; } return r; };

  // ---------- Kompletter Neubau ----------
  SP.NB = [
    { k: 'kompakt', n: HB ? 'Moderne Kompakthalle' : 'Modernes Kompaktstadion', f: 1.2, biz: 0, loge: 0, mix: { steh: 0.45, sitz: 0.47, vip: 0.08 }, d: 'Etwas größer, deutlich moderner – solide und bezahlbar.' },
    { k: 'modern', n: (HB ? 'Neue Halle' : 'Neues Stadion') + ' mit Business-Bereich', f: 1.45, biz: 1, loge: 0, mix: { steh: 0.38, sitz: 0.5, vip: 0.12 }, d: 'Mehr Plätze, Business-Seats und Logen für höhere Erlöse.' },
    { k: 'arena', n: 'Multifunktions-Arena', f: 1.8, biz: 1, loge: 1, mix: { steh: 0.32, sitz: 0.52, vip: 0.16 }, d: 'Das ganz große Projekt: Kapazität, Komfort, Prestige.' }
  ];
  SP.planCost = function (plan) { var v = 0; SP.SECTORS.forEach(function (s) { (plan.sectors[s.id].tiers || []).forEach(function (t, ti) { v += SP.tierCap(s, ti, t.type, t.size) * SP.TYPES[t.type].cost * SP.TIER_COST[ti]; }); }); return v; };
  SP.planCap = function (plan) { var n = 0; SP.SECTORS.forEach(function (s) { n += SP.secCap(plan, s.id).total; }); return n; };
  // Neuer Plan: vom bestehenden ausgehend alle Ränge voll ausbauen und weitere Ränge ergänzen, bis die Zielgröße erreicht ist
  SP.grownPlan = function (cur, target, v) {
    var plan = JSON.parse(JSON.stringify(cur)); plan.jobs = []; plan.wear = 0;
    SP.SECTORS.forEach(function (s) { (plan.sectors[s.id].tiers || []).forEach(function (t) { t.size = 1; if (v.k !== 'kompakt' && s.kind === 'corner' && t.type === 'steh') t.type = 'sitz'; }); });
    if (v.biz && plan.sectors.N2.tiers[1] && plan.sectors.N2.tiers[1].type === 'sitz') plan.sectors.N2.tiers[1].type = 'business';
    var order = SP.SECTORS.slice().sort(function (a, b) { var r = { long: 0, goal: 1, corner: 2 }; return r[a.kind] - r[b.kind]; }), maxT = Math.max.apply(null, SP.SECTORS.map(SP.maxTiers));
    for (var t = 0; t < maxT; t++) for (var i = 0; i < order.length; i++) {
      if (SP.planCap(plan) >= target) return plan;
      var s = order[i], tr = plan.sectors[s.id].tiers; if (tr.length !== t || t >= SP.maxTiers(s)) continue;
      var ty = s.kind === 'goal' ? 'steh' : (v.biz && s.kind === 'long' && t === 1 && (s.id === 'N1' || s.id === 'N2' || s.id === 'N3')) ? 'business' : (v.loge && s.id === 'N2' && t >= 2) ? 'loge' : 'sitz';
      tr.push({ type: ty, size: 1 });
    }
    return plan;
  };
  SP.newBuildOptions = function (st, club) {
    SP.ensure(club); var cur = Math.max(1, SP.planCap(club.stadium)), k = SP.priceIdx(st);
    return SP.NB.map(function (v) {
      var plan = SP.grownPlan(club.stadium, cur * v.f, v);
      var real = SP.planCap(plan), cost = r5(SP.planCost(plan) * 1.35 * k * (1 - E.subRate(club, { sub: 0.12 }))), weeks = Math.round(Math.max(30, Math.min(70, 26 + real / (HB ? 500 : 2500))));
      return { k: v.k, n: v.n, d: v.d, cap: real, cost: cost, down: r5(cost * 0.2), weeks: weeks, plan: plan };
    });
  };
  SP.startNewBuild = function (st, club, k) {
    if (club.newBuild) return { ok: false, why: 'Ein Neubau läuft bereits.' };
    var o = SP.newBuildOptions(st, club).filter(function (x) { return x.k === k; })[0]; if (!o) return { ok: false, why: 'Variante unbekannt.' };
    if (club.cash < o.down) return { ok: false, why: 'Für die Anzahlung fehlen ' + R.fmtMoney(o.down - club.cash) + '.' };
    club.cash -= o.down; E.book(club, 'Bauprojekte', -o.down);
    club.newBuild = { k: o.k, n: o.n, cap: o.cap, cost: o.cost, paid: o.down, weeks: o.weeks, total: o.weeks, per: Math.round((o.cost - o.down) / o.weeks), plan: o.plan, s: st.season };
    if (club.history) club.history.push({ season: st.season, type: 'bau', text: 'Baubeginn Neubau: ' + o.n + ' (' + R.fmtMoney(o.cost) + ')' });
    if (R.mx && R.mx.chron && st.mx) R.mx.chron(st, '🏗️', 'Spatenstich: ' + o.n, R.fmtNum(o.cap) + ' Plätze, ' + R.fmtMoney(o.cost) + ', Bauzeit ' + o.weeks + ' Wochen.', 3);
    return { ok: true, o: o };
  };
  SP.newBuildWeek = function (st, club) {
    var b = club && club.newBuild; if (!b) return;
    var pay = Math.min(b.per, b.cost - b.paid); if (pay > 0) { club.cash -= pay; E.book(club, 'Bauprojekte', -pay); b.paid += pay; }
    b.weeks--; if (b.weeks > 0) return;
    var old = club.stadium; b.plan.v = SP.VERSION; b.plan.jobs = []; b.plan.wear = 0; club.stadium = b.plan; if (SP.migrate) SP.migrate(club);
    club.newBuild = null; club.reputation = Math.min(100, (club.reputation || 50) + 2); club.publicImage = Math.min(100, (club.publicImage != null ? club.publicImage : 50) + 5);
    if (club.stadiumHist) club.stadiumHist.push({ season: st.season, week: st.week, key: 'neubau', level: 0, name: b.n });
    if (club.userControlled && R.season.news) R.season.news(st, 'Eröffnung: ' + b.n, club.name + ' zieht um! ' + R.fmtNum(E.capacity(club)) + ' Plätze, alles neu. Die Fans sind begeistert.', 'bau');
    if (R.mx && R.mx.chron && st.mx && club.userControlled) R.mx.chron(st, '🎉', 'Eröffnung: ' + b.n, 'Der Neubau ist fertig – ' + R.fmtNum(E.capacity(club)) + ' Plätze.', 3);
    if (R.mx && R.mx.hist && st.mx && club.userControlled) st.mx.hist.builds.push({ n: b.n, s: st.season });
    return old;
  };
  var baseProg = E.progressConstruction;
  E.progressConstruction = function (st, club) { var r = baseProg.apply(this, arguments); try { SP.newBuildWeek(st, club); } catch (e) { if (typeof console !== 'undefined') console.error(e); } return r; };
})(RFM);
