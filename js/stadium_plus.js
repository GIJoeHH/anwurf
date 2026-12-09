// Halle/Stadion: steigende Baukosten und kompletter Neubau (gemeinsam für ANPFIFF und ANWURF)
// - Baupreisindex: Ausbau und Modernisierung werden jede Saison um 3 % teurer (ab dem ersten Spieljahr mit dieser Version).
// - Neubau: drei Varianten werden geplant und nebenan gebaut. Anzahlung 20 %, der Rest wird wöchentlich während der
//   Bauzeit abgebucht. Bei Fertigstellung ersetzt die neue Spielstätte den alten Tribünenplan (Abnutzung null, Ansehen +).
// - Neubau-Planer (09.12.2026): eigene Planung mit Größe, Rängen, Aufteilung der Platzarten, Farben, Name und Bauweise
//   (club.nbDraft → SP.nbQuote). Die drei Vorlagen bleiben als Startpunkte erhalten.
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
  // ---------- Neubau-Planer (eigene Planung) ----------
  // Entwurf je Verein (club.nbDraft): Größe relativ zur heutigen Kapazität, Zahl der Ränge, Aufteilung der Platzarten,
  // Hallen-/Stadionfarben, Name und Bauweise. SP.nbQuote rechnet daraus Plan, Kapazität, Kosten und Bauzeit.
  SP.NB_PRESET = {
    kompakt: { size: 1.2, ranks: 2, ends: 'steh', corners: 'steh', biz: 0, loge: 0 },
    modern: { size: 1.45, ranks: 3, ends: 'steh', corners: 'sitz', biz: 1, loge: 0 },
    arena: { size: 1.8, ranks: 4, ends: 'steh', corners: 'sitz', biz: 2, loge: 1 }
  };
  SP.NB_SIZE = [1.1, 2.4];
  function hexOk(v, d) { return /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : d; }
  SP.nbDraft = function (club) {
    var c0 = hexOk(club.colors && club.colors[0], '#1d4ed8'), c1 = hexOk(club.colors && club.colors[1], '#ffffff');
    var d = club.nbDraft || {}, p = SP.NB_PRESET.modern;
    club.nbDraft = {
      preset: d.preset || 'modern', size: Math.max(SP.NB_SIZE[0], Math.min(SP.NB_SIZE[1], +d.size || p.size)), ranks: Math.max(1, Math.min(5, Math.round(+d.ranks || p.ranks))),
      ends: d.ends === 'sitz' ? 'sitz' : 'steh', corners: ['steh', 'sitz', 'offen'].indexOf(d.corners) >= 0 ? d.corners : p.corners,
      biz: [0, 1, 2].indexOf(+d.biz) >= 0 ? +d.biz : p.biz, loge: [0, 1, 2].indexOf(+d.loge) >= 0 ? +d.loge : p.loge,
      col: ['verein', 'tausch', 'frei'].indexOf(d.col) >= 0 ? d.col : 'verein', c1: hexOk(d.c1, c0), c2: hexOk(d.c2, c1),
      name: String(d.name || '').slice(0, 40), pace: d.pace === 'express' ? 'express' : 'normal'
    };
    return club.nbDraft;
  };
  SP.nbApplyPreset = function (club, k) { var d = SP.nbDraft(club), p = SP.NB_PRESET[k]; if (!p) return d; Object.keys(p).forEach(function (x) { d[x] = p[x]; }); d.preset = k; return d; };
  SP.nbColors = function (club, d) { var c0 = hexOk(club.colors && club.colors[0], '#1d4ed8'), c1 = hexOk(club.colors && club.colors[1], '#ffffff'); return d.col === 'tausch' ? [c1, c0] : d.col === 'frei' ? [d.c1, d.c2] : [c0, c1]; };
  SP.LONG_IDS = { N: ['N1', 'N2', 'N3'], S: ['S1', 'S2', 'S3'] };
  // Platzart je Sektor und Rang nach dem Entwurf (null = dieser Rang wird nicht gebaut)
  SP.nbType = function (d, s, ti) {
    if (s.kind === 'goal') return d.ends;
    if (s.kind === 'corner') return d.corners === 'offen' ? null : d.corners;
    var main = s.side === 'N';
    if (d.loge && ti >= 2 && ti === Math.min(d.ranks, SP.maxTiers(s)) - 1 && (d.loge === 2 ? main : s.id === 'N2')) return 'loge';
    if (d.biz && ti === 1 && (main || d.biz === 2)) return 'business';
    return 'sitz';
  };
  SP.draftPlan = function (club, d) {
    var cur = SP.ensure(club), target = Math.max(1, SP.planCap(cur)) * d.size;
    var plan = { v: SP.VERSION, sectors: {}, guest: cur.guest, guests: (cur.guests || [cur.guest]).slice(), jobs: [], wear: 0, colors: SP.nbColors(club, d) };
    if (d.name) plan.name = d.name;
    SP.SECTORS.forEach(function (s) { plan.sectors[s.id] = { tiers: [] }; });
    var order = SP.SECTORS.slice().sort(function (a, b) { var r = { long: 0, goal: 1, corner: 2 }; return r[a.kind] - r[b.kind]; }), done = false;
    for (var t = 0; t < d.ranks && !done; t++) for (var i = 0; i < order.length; i++) {
      var s = order[i], tr = plan.sectors[s.id].tiers; if (tr.length !== t || t >= SP.maxTiers(s)) continue;
      var ty = SP.nbType(d, s, t); if (!ty) continue;
      var have = SP.planCap(plan), full = SP.tierCap(s, t, ty, 1);
      if (have >= target) { done = true; break; }
      var size = have + full <= target ? 1 : Math.max(0.25, Math.ceil((target - have) / full * 4) / 4);
      tr.push({ type: ty, size: size });
    }
    // Gästeblock muss Plätze haben (sonst wie bei alten Spielständen neu wählen)
    plan.guests = plan.guests.filter(function (id) { return plan.sectors[id] && plan.sectors[id].tiers.length; });
    if (!plan.guests.length) { var g = ['E2', 'E1', 'W2', 'W1', 'SE', 'S3', 'N3'].concat(SP.SECTORS.map(function (x) { return x.id; })).filter(function (id) { return plan.sectors[id].tiers.length; })[0]; plan.guests = [g || 'E2']; }
    plan.guest = plan.guests[0];
    return plan;
  };
  SP.nbQuote = function (st, club, d) {
    d = d || SP.nbDraft(club); var plan = SP.draftPlan(club, d), cur = Math.max(1, SP.planCap(club.stadium)), k = SP.priceIdx(st), ex = d.pace === 'express';
    var real = SP.planCap(plan), cost = r5(SP.planCost(plan) * 1.35 * k * (ex ? 1.25 : 1) * (1 - E.subRate(club, { sub: 0.12 })));
    var weeks = Math.round(Math.max(30, Math.min(70, 26 + real / (HB ? 500 : 2500))) * (ex ? 0.75 : 1));
    var parts = { steh: 0, sitz: 0, business: 0, loge: 0 }, ranks = 0;
    SP.SECTORS.forEach(function (s) { var c = SP.secCap(plan, s.id); Object.keys(parts).forEach(function (x) { parts[x] += c[x]; }); ranks = Math.max(ranks, plan.sectors[s.id].tiers.length); });
    var up = 0; SP.SECTORS.forEach(function (s) { plan.sectors[s.id].tiers.forEach(function (t, ti) { up += SP.tierCap(s, ti, t.type, t.size) * SP.TYPES[t.type].up; }); });
    return { k: 'custom', n: d.name || (real >= cur * 1.7 ? 'Multifunktions-Arena' : (HB ? 'Neue Halle' : 'Neues Stadion')), cap: real, target: Math.round(cur * d.size), reached: real >= cur * d.size * 0.97, cost: cost, down: r5(cost * 0.2), weeks: weeks, plan: plan, parts: parts, ranks: ranks, upkeep: up, colors: plan.colors, express: ex };
  };
  SP.startNewBuild = function (st, club, k) {
    if (club.newBuild) return { ok: false, why: 'Ein Neubau läuft bereits.' };
    var o = k === 'custom' ? SP.nbQuote(st, club) : SP.newBuildOptions(st, club).filter(function (x) { return x.k === k; })[0]; if (!o) return { ok: false, why: 'Variante unbekannt.' };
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
    if (b.plan.name) { if (club.namingUntil && club.originalStadiumName) club.originalStadiumName = b.plan.name; else club.stadiumName = b.plan.name; } // eigener Name (bei laufendem Namensrecht erst nach Vertragsende)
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
