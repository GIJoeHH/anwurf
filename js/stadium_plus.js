// Halle/Stadion: steigende Baukosten und kompletter Neubau (gemeinsam für ANPFIFF und ANWURF)
// - Baupreisindex: Ausbau und Modernisierung werden jede Saison um 3 % teurer (ab dem ersten Spieljahr mit dieser Version).
// - Neubau: drei Varianten werden geplant und nebenan gebaut. Anzahlung 20 %, der Rest wird wöchentlich während der
//   Bauzeit abgebucht. Bei Fertigstellung ersetzt die neue Spielstätte den alten Tribünenplan (Abnutzung null, Ansehen +).
// - Neubau-Planer: eigene Planung mit Rängen je Tribüne, Platzarten, Farben, Name und Bauweise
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
  // Neubau-Planer (12.12.2026 überarbeitet): Blockweise Planung – je Tribüne (Haupttribüne, Gegengerade, Hintertor, Ecken)
  // wird jeder Rang einzeln mit seiner Platzart festgelegt (z. B. Rang 1 Stehplätze, Rang 2 Sitzplätze, Rang 3 Logen).
  // Jeder geplante Rang wird voll ausgebaut; die Kapazität ergibt sich daraus. So zeigen Zahlen, Grundriss und 3D-Bild
  // immer dieselbe Spielstätte.
  SP.NB_AREAS = [
    { k: 'rN', n: 'Haupttribüne', min: 1, ids: ['N1', 'N2', 'N3'], types: ['steh', 'sitz', 'business', 'loge'] },
    { k: 'rS', n: 'Gegengerade', min: 0, ids: ['S1', 'S2', 'S3'], types: ['steh', 'sitz', 'business', 'loge'] },
    { k: 'rW', n: HB ? 'Hinter dem Tor links' : 'Hintertor links (Westkurve)', min: 0, ids: ['W1', 'W2'], types: ['steh', 'sitz'] }, // beide Hintertor-Seiten getrennt planbar
    { k: 'rE', n: HB ? 'Hinter dem Tor rechts' : 'Hintertor rechts (Ostkurve)', min: 0, ids: ['E1', 'E2'], types: ['steh', 'sitz'] },
    { k: 'rC', n: 'Ecken', min: 0, ids: ['NW', 'NE', 'SW', 'SE'], types: ['steh', 'sitz'] }
  ];
  // Bauformen (12.12.2026): 10 Designs mit eigener 3D-Geometrie (Pylone, Ecktürme, Zeltdach, Bogen, Kissenhülle …) – beim Neubau oder als Umbau. Ohne Wahl bekommt jeder Verein
  // eine eigene Optik (aus der Vereins-ID), damit nicht alle Spielstätten gleich aussehen.
  SP.LOOKS = HB ? [
    { k: 'H01', n: 'Vereinshalle', d: 'Funktionaler Rechteckbau mit Flachdach, Oberlichtern und Metallfassade', big: 0, f: 0.5, form: 'eckig' },
    { k: 'H02', n: 'Sportzentrum', d: 'Moderne Box mit großer Glasfront und Lichtkuppeln', big: 0, f: 0.7, form: 'eckig' },
    { k: 'H03', n: 'City Arena', d: 'Abgerundete Arena mit flachem Rippendach und Lichtbändern', big: 1, f: 1.1, form: 'rund' },
    { k: 'H04', n: 'Grand Arena', d: 'Mächtiger Stahlbogen spannt sich über das Hallendach', big: 2, f: 1.4, form: 'rund' },
    { k: 'H05', n: 'Future Court', d: 'Rautenfassade, nachts in Vereinsfarbe beleuchtet', big: 1, f: 1.2, form: 'rund' },
    { k: 'H06', n: 'Hexenkessel', d: 'Traditionelle Rundhalle mit Kuppel und Säulenkranz', big: 1, f: 1.0, form: 'rund' },
    { k: 'H07', n: 'Urban Arena', d: 'Kubischer Bau mit geometrischer Dreiecksfassade', big: 1, f: 1.0, form: 'eckig' },
    { k: 'H08', n: 'Business Arena', d: 'Elegante Glasfassade unter gewölbtem Tonnendach', big: 1, f: 1.25, form: 'eckig' },
    { k: 'H09', n: 'Nationalarena', d: 'Repräsentative ovale Hülle mit umlaufenden Lichtlinien', big: 2, f: 1.4, form: 'rund' },
    { k: 'H10', n: 'Vision Arena', d: 'Futuristisch geschwungene Hülle mit LED-Bändern', big: 2, f: 1.5, form: 'rund' }
  ] : [
    { k: 'S01', n: 'Volkspark', d: 'Rechteckiges Stadion mit markanten Eckpylonen und Seilen', big: 0, f: 0.8, form: 'eckig' },
    { k: 'S02', n: 'Illuminated Arena', d: 'Geschwungene Membranfassade aus Luftkissen, nachts in Vereinsfarbe', big: 2, f: 1.5, form: 'rund' },
    { k: 'S03', n: 'Fan Fortress', d: 'Industrieller Stahlbau mit Pylonen in Vereinsfarbe', big: 1, f: 1.0, form: 'eckig' },
    { k: 'S04', n: 'Waldstadion', d: 'Ovales Ringdach an schrägen Masten und Seilen', big: 1, f: 1.2, form: 'rund' },
    { k: 'S05', n: 'Domstadion', d: 'Vier Dachsegmente an hohen Ecktürmen, Fahnen am Dachrand', big: 1, f: 1.25, form: 'eckig' },
    { k: 'S06', n: 'Hauptstadtstadion', d: 'Monumentaler Bau mit umlaufendem Säulenkranz', big: 2, f: 1.35, form: 'rund' },
    { k: 'S07', n: 'MultiDome', d: 'Geschlossene Fassade, gewölbtes Dach mit Schiebeelementen', big: 2, f: 1.45, form: 'eckig' },
    { k: 'S08', n: 'Rhein-Arena', d: 'Metall- und Glasfassade mit Rautengitter und Lichtband', big: 1, f: 1.15, form: 'rund' },
    { k: 'S09', n: 'Tradition', d: 'Beton und Klinker mit Rundbögen, Fahnen an den Ecken', big: 0, f: 0.7, form: 'eckig' },
    { k: 'S10', n: 'Future Park', d: 'Futuristisch gewelltes Dach über einer Glashülle', big: 2, f: 1.5, form: 'rund' }
  ];
  // Alte Spielstände: frühere Optik-Schlüssel auf die neuen Designs abbilden
  SP.LOOK_OLD = HB ? { standard: 'H01', kasten: 'H07', zelt: 'H05', tuerme: 'H02', medien: 'H05', pylonen: 'H02', speiche: 'H03', bogen: 'H04', welle: 'H10', sattel: 'H08', kuppel: 'H06', kissen: 'H09', klinker: 'H01' }
    : { standard: 'S01', kasten: 'S07', zelt: 'S04', tuerme: 'S05', medien: 'S08', pylonen: 'S03', speiche: 'S04', bogen: 'S10', welle: 'S10', sattel: 'S06', kuppel: 'S06', kissen: 'S02', klinker: 'S09' };
  SP.lookK = function (k) { return SP.LOOKS.filter(function (x) { return x.k === k; })[0] || null; };
  // Design einer Spielstätte: eigene Eigenschaft plan.look (unabhängig vom Ausbau), sonst vereinstypisch aus der ID
  SP.lookOf = function (club, plan) {
    plan = plan || (club && club.stadium) || {};
    if (plan.look && !SP.lookK(plan.look) && SP.LOOK_OLD[plan.look]) plan.look = SP.LOOK_OLD[plan.look];
    if (plan.look && SP.lookK(plan.look)) return plan.look;
    var cap = SP.planCap ? SP.planCap(plan) : 0, big = cap >= (HB ? 4000 : 30000) ? 2 : cap >= (HB ? 1800 : 12000) ? 1 : 0;
    var pool = SP.LOOKS.filter(function (x) { return x.big <= big; }), id = String((club && club.id) || 'x'), h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return pool[h % pool.length].k;
  };
  // Designwechsel an der bestehenden Spielstätte: gleiche Grundform = Fassadenmodernisierung (günstiger),
  // andere Grundform = Komplettumbau der Hülle. Ränge, Plätze und Ausbau bleiben unverändert.
  SP.facadeKind = function (club, k) { var a = SP.lookK(SP.lookOf(club)), b = SP.lookK(k); return a && b && a.form === b.form ? 'fassade' : 'komplett'; };
  SP.facadeCost = function (st, club, k) { var cap = Math.max(200, SP.planCap(SP.ensure(club))), L = SP.lookK(k) || { f: 1 }; return r5(cap * (HB ? 300 : 60) * L.f * (SP.facadeKind(club, k) === 'fassade' ? 0.45 : 1) * (SP.priceIdx ? SP.priceIdx(st) : 1)); };
  SP.setFacade = function (st, club, k) {
    var plan = SP.ensure(club); if (!SP.lookK(k)) return { ok: false, why: 'Bauform unbekannt.' }; if (club.newBuild) return { ok: false, why: 'Während des Neubaus nicht möglich.' };
    if (SP.lookOf(club, plan) === k) return { ok: false, why: 'Diese Optik hat ' + (HB ? 'die Halle' : 'das Stadion') + ' bereits.' };
    var c = SP.facadeCost(st, club, k); if (club.cash < c) return { ok: false, why: 'Es fehlen ' + R.fmtMoney(c - club.cash) + '.' };
    var kind = SP.facadeKind(club, k); club.cash -= c; plan.look = k; E.book(club, 'Bauprojekte', -c); return { ok: true, cost: c, kind: kind };
  };
  SP.nbMaxRanks = function () { return Math.max.apply(null, SP.SECTORS.map(SP.maxTiers)); };
  SP.NB_PRESET = {
    kompakt: { rN: ['sitz', 'sitz'], rS: ['steh', 'sitz'], rW: ['steh'], rE: ['steh'], rC: ['steh'] },
    modern: { rN: ['sitz', 'business', 'sitz'], rS: ['steh', 'sitz'], rW: ['steh', 'sitz'], rE: ['steh', 'sitz'], rC: ['sitz'] },
    arena: { rN: ['sitz', 'business', 'sitz', 'loge'], rS: ['sitz', 'business', 'sitz'], rW: ['steh', 'sitz', 'sitz'], rE: ['steh', 'sitz', 'sitz'], rC: ['sitz', 'sitz'] }
  };
  function hexOk(v, d) { return /^#[0-9a-f]{6}$/i.test(String(v || '')) ? String(v).toLowerCase() : d; }
  SP.nbArea = function (s) { return SP.NB_AREAS.filter(function (a) { return a.ids.indexOf(s.id) >= 0; })[0]; };
  SP.nbAreaK = function (k) { return SP.NB_AREAS.filter(function (a) { return a.k === k; })[0]; };
  // Ränge einer Tribüne bereinigen: nur erlaubte Platzarten, höchstens so viele Ränge wie baubar, Mindestzahl einhalten
  function cleanRanks(a, list) { var mx = SP.nbMaxRanks(), out = (Array.isArray(list) ? list : []).filter(function (t) { return a.types.indexOf(t) >= 0; }).slice(0, mx); while (out.length < a.min) out.push('sitz'); return out; }
  // Heutige Ränge je Tribüne (Platzart des ersten Sektors mit den meisten Rängen)
  SP.nbCurRanks = function (club) { var cur = SP.ensure(club), o = {}; SP.NB_AREAS.forEach(function (a) { var best = []; a.ids.forEach(function (id) { var t = (cur.sectors[id] && cur.sectors[id].tiers) || []; if (t.length > best.length) best = t; }); o[a.k] = cleanRanks(a, best.map(function (t) { return a.types.indexOf(t.type) >= 0 ? t.type : 'sitz'; })); }); return o; };
  SP.nbDraft = function (club) {
    var c0 = hexOk(club.colors && club.colors[0], '#1d4ed8'), c1 = hexOk(club.colors && club.colors[1], '#ffffff');
    var d = club.nbDraft || {}, p = SP.NB_PRESET.modern, out = {};
    if (Array.isArray(d.rE) && !Array.isArray(d.rW)) d.rW = d.rE.slice(); // ältere Entwürfe: eine gemeinsame Hintertor-Liste für beide Seiten
    SP.NB_AREAS.forEach(function (a) { out[a.k] = cleanRanks(a, Array.isArray(d[a.k]) ? d[a.k] : p[a.k]); }); // ältere Entwürfe (Zahlen statt Listen) starten mit der Vorlage
    out.preset = Array.isArray(d.rN) ? (d.preset || 'eigen') : 'modern';
    out.col = ['verein', 'tausch', 'frei'].indexOf(d.col) >= 0 ? d.col : 'verein'; out.c1 = hexOk(d.c1, c0); out.c2 = hexOk(d.c2, c1);
    out.look = SP.lookK(d.look) ? d.look : SP.lookOf(club); out.name = String(d.name || '').slice(0, 40); out.pace = d.pace === 'express' ? 'express' : 'normal';
    club.nbDraft = out; return out;
  };
  SP.nbApplyPreset = function (club, k) { var d = SP.nbDraft(club), p = k === 'heute' ? SP.nbCurRanks(club) : SP.NB_PRESET[k]; if (!p) return d; SP.NB_AREAS.forEach(function (a) { d[a.k] = p[a.k].slice(); }); d.preset = k; return SP.nbDraft(club); };
  // Einzelne Änderungen: Rang hinzufügen/entfernen, Platzart eines Rangs setzen
  SP.nbRankAdd = function (club, k) { var d = SP.nbDraft(club), a = SP.nbAreaK(k); if (!a || d[k].length >= SP.nbMaxRanks()) return false; d[k].push(a.types.indexOf('sitz') >= 0 ? 'sitz' : a.types[0]); d.preset = 'eigen'; return true; };
  SP.nbRankDel = function (club, k) { var d = SP.nbDraft(club), a = SP.nbAreaK(k); if (!a || d[k].length <= a.min) return false; d[k].pop(); d.preset = 'eigen'; return true; };
  SP.nbRankType = function (club, k, i, ty) { var d = SP.nbDraft(club), a = SP.nbAreaK(k); if (!a || i < 0 || i >= d[k].length || a.types.indexOf(ty) < 0) return false; d[k][i] = ty; d.preset = 'eigen'; return true; };
  SP.nbColors = function (club, d) { var c0 = hexOk(club.colors && club.colors[0], '#1d4ed8'), c1 = hexOk(club.colors && club.colors[1], '#ffffff'); return d.col === 'tausch' ? [c1, c0] : d.col === 'frei' ? [d.c1, d.c2] : [c0, c1]; };
  SP.LONG_IDS = { N: ['N1', 'N2', 'N3'], S: ['S1', 'S2', 'S3'] };
  SP.draftPlan = function (club, d) {
    var cur = SP.ensure(club);
    var plan = { v: SP.VERSION, sectors: {}, guest: cur.guest, guests: (cur.guests || [cur.guest]).slice(), jobs: [], wear: 0, colors: SP.nbColors(club, d) };
    if (d.name) plan.name = d.name;
    if (d.look) plan.look = d.look;
    SP.SECTORS.forEach(function (s) { var a = SP.nbArea(s), list = a ? d[a.k] : [], n = Math.min(SP.maxTiers(s), list.length), tr = []; for (var t = 0; t < n; t++) tr.push({ type: list[t], size: 1 }); plan.sectors[s.id] = { tiers: tr }; });
    // Gästebereich: bisherige Sektoren, sofern dort weiter Plätze sind, sonst ein Hintertor-/Ecksektor
    plan.guests = plan.guests.filter(function (id) { return plan.sectors[id] && plan.sectors[id].tiers.length; });
    if (!plan.guests.length) { var g = ['E2', 'E1', 'W2', 'W1', 'SE', 'S3', 'N3'].concat(SP.SECTORS.map(function (x) { return x.id; })).filter(function (id) { return plan.sectors[id].tiers.length; })[0]; plan.guests = [g || 'N3']; }
    plan.guest = plan.guests[0]; if (SP.fillGuests) SP.fillGuests(plan, 0.9);
    return plan;
  };
  // Plätze eines einzelnen Rangs einer Tribüne (alle Sektoren der Tribüne zusammen)
  SP.nbRankCap = function (k, ti, ty) { var a = SP.nbAreaK(k), n = 0; if (!a) return 0; a.ids.forEach(function (id) { var s = SP.sec(id); if (ti < SP.maxTiers(s)) n += SP.tierCap(s, ti, ty, 1); }); return n; };
  SP.nbQuote = function (st, club, d) {
    d = d || SP.nbDraft(club); var plan = SP.draftPlan(club, d), cur = Math.max(1, SP.planCap(club.stadium)), k = SP.priceIdx(st), ex = d.pace === 'express';
    var real = SP.planCap(plan), cost = r5(SP.planCost(plan) * 1.35 * k * (ex ? 1.25 : 1) * (1 - E.subRate(club, { sub: 0.12 })));
    var weeks = Math.round(Math.max(30, Math.min(70, 26 + real / (HB ? 500 : 2500))) * (ex ? 0.75 : 1));
    var parts = { steh: 0, sitz: 0, business: 0, loge: 0 }, ranks = 0, areas = {};
    SP.SECTORS.forEach(function (s) { var c = SP.secCap(plan, s.id), a = SP.nbArea(s); Object.keys(parts).forEach(function (x) { parts[x] += c[x]; }); ranks = Math.max(ranks, plan.sectors[s.id].tiers.length); if (a) areas[a.k] = (areas[a.k] || 0) + c.total; });
    var up = 0; SP.SECTORS.forEach(function (s) { plan.sectors[s.id].tiers.forEach(function (t, ti) { up += SP.tierCap(s, ti, t.type, t.size) * SP.TYPES[t.type].up; }); });
    return { k: 'custom', n: d.name || (real >= cur * 1.7 && ranks >= 3 ? 'Multifunktions-Arena' : (HB ? 'Neue Halle' : 'Neues Stadion')), cap: real, cur: cur, smaller: real < cur, cost: cost, down: r5(cost * 0.2), weeks: weeks, plan: plan, parts: parts, ranks: ranks, areas: areas, upkeep: up, colors: plan.colors, express: ex };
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
