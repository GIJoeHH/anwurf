// Spielerkarriere – Familie & Übergang (gemeinsam für ANPFIFF und ANWURF)
// 1. Schwangerschaft mit Vorbereitung: Klinikwahl, Namensfindung, Kinderzimmer, Geburtsvorbereitung, Wehen, Geburt mit eigener Meldung.
// 2. Familienalltag mit Kindern: Kita, Eingewöhnung, Krankheit, Einschulung, Schule, Elternabend, Feiern, Urlaub.
//    Alles wirkt auf Belastung (Stress), Frische, Wohlbefinden, Partnerschaft, Familie und Trainervertrauen.
// 3. Fernstudium Sportmanagement neben der Karriere und ein Karriereende, bei dem Partnerin, Kinder und Vermögen bleiben:
//    Verdiente Spieler bekommen im eigenen Verein eine Anschlussrolle (Jugendtrainer, Geschäftsstelle oder direkt Cheftrainer).
(function (R) {
  var L = R.life, X = R.cx, C = R.pc, S = R.season;
  if (!L || !X || !C) return;
  var HB = X.HB, clamp = X.clamp, K = HB ? 0.45 : 1;
  var F = R.fam = {};
  function tick(st) { return st.tick || 0; }
  function fn(x) { return x && x.name ? String(x.name).split(' ')[0] : ''; }
  function rnd(v, s) { return Math.round(v / s) * s; }
  function book(st, v, cat) { if (R.pf) R.pf.book(st, v, cat || 'Familie'); else if (st.pc) st.pc.cash += v; }
  function eur(v) { return R.fmtMoney(v); }
  function life(c) { return c.life || (c.st && L.life(c.st)); }
  function kids(c) { var lf = life(c); return (lf && lf.kids) || []; }
  function kidsAge(c, a, b) { return kids(c).filter(function (k) { var x = L.kidAge(c.st, k); return x >= a && x <= b; }); }
  function kid(c, a, b) { var l = kidsAge(c, a, b); return l.length ? l[Math.floor(R.rand() * l.length)] : null; }
  function pgx(st) { return L.life(st).preg || {}; } // Antwort kommt evtl. erst nach der Geburt an: dann ins Leere schreiben statt abstürzen
  function preg(c) { var lf = life(c); return lf && lf.preg; }
  function pt(c) { var lf = life(c); return lf && lf.partner; }
  function ptn(c) { return fn(pt(c)) || 'Deine Partnerin'; }
  function inSeason(c) { return c.st.phase === 'season'; }
  function eff(st, o) { return L.eff(st, o); }
  function act(c) { return !!(c.pro || c.p); }
  var ARENA = HB ? 'Halle' : 'Stadion';

  // =====================================================================
  // 1. Schwangerschaft und Geburt
  // =====================================================================
  var STEPS = [['fam_clinic', 28], ['fam_name', 20], ['fam_room', 13], ['fam_course', 6], ['fam_labor', 0]];
  // Termine der Vorbereitung einplanen (auch für Schwangerschaften aus älteren Spielständen)
  function planPreg(st, lf) {
    var pg = lf.preg, t = tick(st); if (!pg || pg.plan) return; pg.plan = 1;
    if (pg.g == null) pg.g = R.rand() < 0.5 ? 'a' : 'b';
    STEPS.forEach(function (s, i) {
      var at = s[0] === 'fam_labor' ? pg.due - 1 : pg.due - s[1];
      if (at <= t && s[0] !== 'fam_labor') { if (pg.due - t <= 2) return; at = t + 1 + i; } // verspätet: kurz nacheinander nachholen
      X.later(st, Math.max(1, at - t), s[0], {});
    });
  }
  F.pregInfo = function (st) {
    var lf = L.life(st), pg = lf && lf.preg; if (!pg) return null;
    var w = Math.max(1, pg.due - tick(st)), out = [];
    out.push(pg.clinic ? 'Geburt: ' + pg.clinic : 'Klinik noch offen');
    out.push(pg.name ? 'Name: ' + pg.name : 'Name noch offen');
    out.push(pg.room ? 'Kinderzimmer fertig' : pg.room === false ? 'Kinderzimmer noch nicht eingerichtet' : 'Kinderzimmer noch offen');
    return { weeks: w, txt: '🤰 Ihr erwartet ein Kind – noch etwa ' + w + ' Woche' + (w === 1 ? '' : 'n') + '. ' + out.join(' · ') + '.' };
  };

  // Wöchentlich: Vorbereitung einplanen, Belastung der letzten Wochen, Geburt mit eigener Meldung
  var baseWeekly = L.weekly;
  L.weekly = function (st) {
    var pc = st.pc, lf = pc && !pc.retired && L.life(st), pre = lf && lf.preg, nk = lf ? lf.kids.length : 0;
    var r = baseWeekly.apply(this, arguments);
    if (!lf || pc.retired) return r;
    if (lf.preg) {
      planPreg(st, lf);
      var left = lf.preg.due - tick(st), cx = L.ensure(st);
      if (left <= 6) { cx.per.stress = clamp(cx.per.stress + 0.6, 0, 100); } // Endspurt: Kliniktasche, Termine, wenig Schlaf
      if (lf.preg.room === false && left <= 4) cx.per.stress = clamp(cx.per.stress + 0.4, 0, 100);
    }
    if (pre && !lf.preg && lf.kids.length > nk) birth(st, lf, pre, lf.kids[lf.kids.length - 1]);
    // Elternzeit: kein Zusatzstress, aber weniger Training
    if (lf.parental && lf.parental > tick(st)) { var p = C.player(st); if (p) p.fitness = clamp(p.fitness + 1.5, 20, 100); }
    studyWeek(st);
    return r;
  };
  var wi = C.on.weekly.indexOf(baseWeekly); if (wi >= 0) C.on.weekly[wi] = L.weekly; else C.on.weekly.push(L.weekly);
  function birth(st, lf, pre, k) {
    if (pre.g) { k.g = pre.g; }
    if (pre.name) k.name = pre.name + ' ' + String(k.name).split(' ').slice(1).join(' ');
    k.clinic = pre.clinic || ''; lf.birthT = tick(st);
    // Die Chronik meldet die Geburt bereits – hier kommt die Meldung mit Entscheidung
    var cx = L.ensure(st); if (cx.chron[0] && cx.chron[0].ti === 'Geburt') cx.chron[0].x = k.name + ' ist auf der Welt' + (k.clinic ? ' (' + k.clinic + ')' : '') + '. Willkommen!';
    X.fire(st, 'fam_birth', { kid: k.id });
  }
  function kidById(st, id) { var lf = L.life(st); return lf ? lf.kids.filter(function (k) { return k.id === id; })[0] : null; }
  function names(g, n) { var a = []; for (var i = 0; i < 40 && a.length < n; i++) { var x = L.first(g); if (a.indexOf(x) < 0) a.push(x); } return a; }

  X.add('familie', [
    { id: 'fam_clinic', cat: 'familie', ic: '🏥', follow: true, prio: 1, when: function (c) { return !!preg(c); }, ti: 'Wo soll das Kind zur Welt kommen?',
      t: function (c) { return ptn(c) + ' möchte die Geburt planen. Die Uniklinik liegt nah am ' + ARENA + ', das Geburtshaus wäre ruhiger, die Privatklinik teuer. Und die Infoabende liegen natürlich auf Trainingstagen.'; },
      o: [{ l: 'Uniklinik – kurze Wege zum ' + ARENA, fx: function (st) { pgx(st).clinic = 'Uniklinik'; return eff(st, { partner: 2, stress: 1 }); } },
        { l: 'Geburtshaus, wie es sich ' + 'deine Partnerin wünscht', fx: function (st) { pgx(st).clinic = 'Geburtshaus'; return eff(st, { partner: 7, stress: 3 }); } },
        { l: 'Privatklinik mit Familienzimmer (' + eur(rnd(6000 * K, 100)) + ')', req: function (c) { return !R.pf || R.pf.liquid(c.st) > 6000 * K; }, fx: function (st) { book(st, -rnd(6000 * K, 100)); pgx(st).clinic = 'Privatklinik'; return eff(st, { partner: 4, well: 2, stress: -1 }); } },
        { l: 'Alle drei Infoabende gemeinsam besuchen', hint: 'kostet Termine und Frische', fx: function (st) { var pg = L.life(st).preg; pg.clinic = 'Uniklinik'; return eff(st, { partner: 6, family: 2, fit: -3, stress: 3, coach: -1 }) + '. Am Ende wird es die Uniklinik.'; } }] },
    { id: 'fam_name', cat: 'familie', ic: '📝', follow: true, prio: 1, when: function (c) { return !!preg(c); }, ti: 'Wie soll es heißen?',
      t: function (c) { var pg = preg(c); pg.opts = pg.opts || names(pg.g, 4); return 'Ihr wisst jetzt: Es wird ' + (pg.g === 'a' ? 'ein Mädchen' : 'ein Junge') + '. Seit Tagen geht es nur noch um den Namen. ' + ptn(c) + ' mag ' + pg.opts[0] + ', du eher ' + pg.opts[1] + '. Und die Familie hat auch eine Meinung.'; },
      o: [{ l: 'Den Namen von deiner Partnerin nehmen', fx: function (st) { var pg = L.life(st).preg; pg.name = (pg.opts || names(pg.g, 4))[0]; return 'Es wird ' + pg.name + '. ' + eff(st, { partner: 6 }); } },
        { l: 'Für deinen Favoriten kämpfen', fx: function (st) { var pg = L.life(st).preg; pg.name = (pg.opts || names(pg.g, 4))[1]; return 'Es wird ' + pg.name + ' – nach zähen Verhandlungen. ' + eff(st, { partner: -4, conf: 2, stress: 2 }); } },
        { l: 'Gemeinsam mit dem Namensbuch aussuchen', hint: 'ihr wählt aus mehreren Vorschlägen', fx: function (st) { var pg = L.life(st).preg; if (!L.active(st) && L.start(st, 'kidname', {})) return 'Ihr setzt euch mit dem Namensbuch zusammen. ' + eff(st, { partner: 4, stress: -2 }); pg.name = (pg.opts || names(pg.g, 4))[2]; return 'Um Mitternacht steht es fest: ' + pg.name + '. ' + eff(st, { partner: 4, stress: -2 }); } },
        { l: 'Die Familie mitentscheiden lassen', fx: function (st) { var pg = L.life(st).preg; pg.name = (pg.opts || names(pg.g, 4))[3]; return 'Die Großeltern sind begeistert von ' + pg.name + '. ' + eff(st, { family: 5, partner: -2 }); } }] },
    { id: 'fam_room', cat: 'familie', ic: '🧸', follow: true, prio: 1, when: function (c) { return !!preg(c); }, ti: 'Das Kinderzimmer',
      t: function (c) { return 'Noch etwa ' + Math.max(1, preg(c).due - tick(c.st)) + ' Wochen. Das Kinderzimmer ist noch eine Abstellkammer: Wickelkommode, Bett, Farbe – ' + ptn(c) + ' wird langsam nervös.'; },
      o: [{ l: 'Selbst aufbauen und streichen', hint: 'Frische −, Partnerschaft +', fx: function (st) { pgx(st).room = true; book(st, -rnd(1500 * K, 100)); return eff(st, { partner: 7, well: 3, fit: -6, stress: 3 }); } },
        { l: 'Handwerker beauftragen (' + eur(rnd(4500 * K, 100)) + ')', fx: function (st) { pgx(st).room = true; book(st, -rnd(4500 * K, 100)); return eff(st, { partner: 2, stress: -1 }); } },
        { l: 'Die Schwiegereltern helfen mit', fx: function (st) { pgx(st).room = true; return eff(st, { family: 4, partner: 2, stress: 3 }) + '. Über die Wandfarbe wird lange diskutiert.'; } },
        { l: 'Später – erst die nächsten Spiele', fx: function (st) { pgx(st).room = false; X.later(st, 3, 'fam_room_late', {}); return eff(st, { partner: -7, stress: 2 }); } }] },
    { id: 'fam_room_late', cat: 'familie', ic: '🧸', follow: true, when: function (c) { return !!preg(c) && preg(c).room === false; }, ti: 'Das Kinderzimmer ist immer noch nicht fertig',
      t: function (c) { return ptn(c) + ' steht im halbfertigen Zimmer: „In ' + Math.max(1, preg(c).due - tick(c.st)) + ' Wochen kommt das Baby. Wann, wenn nicht jetzt?“'; },
      o: [{ l: 'Nachtschicht mit Akkuschrauber', fx: function (st) { pgx(st).room = true; book(st, -rnd(1500 * K, 100)); return eff(st, { partner: 4, fit: -8, stress: 4 }); } },
        { l: 'Express-Service buchen (' + eur(rnd(6500 * K, 100)) + ')', fx: function (st) { pgx(st).room = true; book(st, -rnd(6500 * K, 100)); return eff(st, { partner: 1, stress: -1 }); } }] },
    { id: 'fam_course', cat: 'familie', ic: '🤱', follow: true, prio: 1, when: function (c) { return !!preg(c); }, ti: 'Geburtsvorbereitung',
      t: function (c) { return 'Der Geburtsvorbereitungskurs für Paare liegt genau auf dem Abschlusstraining. Die Kliniktasche steht schon im Flur, ' + ptn(c) + ' schläft kaum noch.'; },
      o: [{ l: 'Zum Kurs gehen', fx: function (st) { return eff(st, { partner: 7, family: 3, coach: -2 }); } },
        { l: 'Halbe Sache: nach dem Training dazukommen', fx: function (st) { return eff(st, { partner: 2, fit: -2, stress: 2 }); } },
        { l: 'Training geht vor', fx: function (st) { return eff(st, { partner: -7, coach: 1, stress: 1 }); } }] },
    { id: 'fam_labor', cat: 'familie', ic: '🚑', follow: true, prio: 2, when: function (c) { return !!preg(c); }, ti: 'Es geht los!',
      t: function (c) { var pg = preg(c); return 'Mitten in der Nacht: Die Fruchtblase ist geplatzt! ' + ptn(c) + ' sitzt mit der Kliniktasche im Flur. ' + (inSeason(c) ? 'Übermorgen ist Spieltag.' : 'Morgen früh ist Training.') + (pg.clinic ? ' Ziel: ' + pg.clinic + '.' : ''); },
      o: [{ l: 'Sofort los – alles andere ist egal', fx: function (st) { var pg = L.life(st).preg; if (pg) pg.due = Math.min(pg.due, tick(st) + 1); return eff(st, { partner: 8, family: 6, fit: -5, stress: 4, coach: -1 }); } },
        { l: 'Hinfahren, morgen trotzdem zum Training', fx: function (st) { var pg = L.life(st).preg; if (pg) pg.due = Math.min(pg.due, tick(st) + 1); return eff(st, { partner: 1, fit: -8, stress: 6, coach: 1 }); } },
        { l: 'Erst nach dem Spiel nachkommen', req: function (c) { return inSeason(c); }, fx: function (st) { var pg = L.life(st).preg; if (pg) pg.due = Math.min(pg.due, tick(st) + 1); L.life(st).missedBirth = 1; return eff(st, { partner: -14, family: -6, well: -5, coach: 2 }); } }] },
    { id: 'fam_birth', cat: 'familie', ic: '👶', follow: true, prio: 2, ti: function (c, d) { var k = kidById(c.st, d.kid); return 'Willkommen, ' + (k ? fn(k) : 'kleiner Mensch') + '!'; },
      t: function (c, d) { var k = kidById(c.st, d.kid), lf = life(c), kg = (R.randInt(29, 41) / 10).toFixed(1).replace('.', ','), h = ['3:47', '5:12', '11:30', '17:05', '22:41'][Math.floor(R.rand() * 5)];
        return (k ? k.name : 'Euer Kind') + ' ist um ' + h + ' Uhr' + (k && k.clinic ? ' im ' + (k.clinic === 'Geburtshaus' ? 'Geburtshaus' : 'Krankenhaus') : '') + ' zur Welt gekommen – ' + kg + ' kg, kerngesund. ' + (lf.missedBirth ? 'Du warst nicht dabei. ' + ptn(c) + ' sagt nichts, aber es tut weh.' : ptn(c) + ' ist erschöpft und überglücklich.') + ' Der Verein fragt, wann du zurückkommst.'; },
      o: [{ l: 'Zwei Wochen Elternzeit', hint: 'Familie +, Trainer −', fx: function (st) { var lf = L.life(st); lf.parental = tick(st) + 2; lf.missedBirth = 0; return eff(st, { partner: 8, family: 6, well: 6, stress: -3, coach: -3 }); } },
        { l: 'Ein paar Tage, dann zurück', fx: function (st) { L.life(st).missedBirth = 0; return eff(st, { partner: 3, family: 3, well: 4, coach: -1 }); } },
        { l: 'Sofort zurück ins Training', fx: function (st) { L.life(st).missedBirth = 0; return eff(st, { partner: -8, family: -3, stress: 5, coach: 2 }); } }] }
  ]);

  // =====================================================================
  // 2. Familienalltag mit Kindern
  // =====================================================================
  X.add('familie', [
    { id: 'fk_kita_place', cat: 'familie', ic: '🏫', cd: 200, when: function (c) { return act(c) && kidsAge(c, 1, 2).length && !life(c).kita; }, ti: 'Kein Kita-Platz',
      t: function (c) { return 'Absage Nummer sieben: Für ' + fn(kid(c, 1, 2)) + ' gibt es im Viertel keinen Kita-Platz. ' + ptn(c) + ' will wieder arbeiten.'; },
      o: [{ l: 'Private Kita (' + eur(rnd(9000 * K, 500)) + ' im Jahr)', fx: function (st) { L.life(st).kita = 'privat'; book(st, -rnd(9000 * K, 500)); return eff(st, { partner: 4, stress: -2 }); } },
        { l: 'Tagesmutter suchen', fx: function (st) { L.life(st).kita = 'tagesmutter'; book(st, -rnd(4000 * K, 500)); return eff(st, { partner: 2, stress: 3, ap: -1 }); } },
        { l: 'Großeltern springen ein', fx: function (st) { L.life(st).kita = 'oma'; return eff(st, { family: 3, partner: 1, stress: 1 }); } },
        { l: 'Partnerin bleibt noch ein Jahr zu Hause', fx: function (st) { var p = L.life(st).partner; if (p) p.time = Math.min(95, (p.time || 50) + 6); return eff(st, { partner: -6 }); } }] },
    { id: 'fk_kita_settle', cat: 'familie', ic: '🎒', cd: 300, when: function (c) { return act(c) && kidsAge(c, 1, 3).length && life(c).kita && !life(c).kitaSettled; }, ti: 'Eingewöhnung',
      t: function (c) { return 'Zwei Wochen Eingewöhnung: Jemand muss jeden Morgen mit ' + fn(kid(c, 1, 3)) + ' in die Kita – genau zur Zeit des Vormittagstrainings.'; },
      o: [{ l: 'Du übernimmst – Training nachholen', fx: function (st) { L.life(st).kitaSettled = 1; return eff(st, { family: 5, partner: 5, fit: -3, coach: -1, stress: 2 }); } },
        { l: 'Partnerin übernimmt', fx: function (st) { L.life(st).kitaSettled = 1; return eff(st, { partner: -4 }); } },
        { l: 'Ihr wechselt euch ab', fx: function (st) { L.life(st).kitaSettled = 1; return eff(st, { partner: 2, family: 2, fit: -1, stress: 1 }); } }] },
    { id: 'fk_fever', cat: 'familie', ic: '🤒', cd: 30, when: function (c) { return act(c) && kidsAge(c, 0, 10).length; }, ti: 'Fieber in der Nacht',
      t: function (c) { return fn(kid(c, 0, 10)) + ' hat 39,8 Grad Fieber und weint seit Stunden. ' + (inSeason(c) ? 'Morgen ist Spieltag.' : 'Morgen ist Training.'); },
      o: [{ l: 'Nachtwache übernehmen', fx: function (st) { return eff(st, { partner: 4, family: 3, fit: -6, stress: 2 }); } },
        { l: 'Abwechselnd wachen', fx: function (st) { return eff(st, { partner: 2, fit: -3, stress: 1 }); } },
        { l: 'Im Gästezimmer schlafen', fx: function (st) { return eff(st, { partner: -4, fit: 1 }); } },
        { l: 'Zur Notaufnahme fahren', hint: 'sicher ist sicher', fx: function (st) { return 'Nur ein Infekt – aber die Nacht ist vorbei. ' + eff(st, { family: 5, partner: 3, fit: -8, stress: 4 }); } }] },
    { id: 'fk_bug', cat: 'familie', ic: '🦠', cd: 60, when: function (c) { return act(c) && kidsAge(c, 1, 8).length; }, ti: 'Magen-Darm-Welle',
      t: function (c) { return 'Erst ' + fn(kid(c, 1, 8)) + ', dann ' + ptn(c) + ': Der Kita-Virus geht durchs ganze Haus.'; },
      o: [{ l: 'Pflegen und hoffen', fx: function (st) { if (R.rand() < 0.45) return 'Dich hat es auch erwischt. ' + eff(st, { fit: -14, partner: 4, stress: 2 }); return 'Du bleibst verschont. ' + eff(st, { partner: 5, fit: -3 }); } },
        { l: 'Für ein paar Tage ins Hotel', fx: function (st) { book(st, -rnd(600 * K, 50)); return eff(st, { partner: -8, family: -3 }); } }] },
    { id: 'fk_school_start', cat: 'familie', ic: '🎒', cd: 300, when: function (c) { return act(c) && kidsAge(c, 6, 6).length; }, ti: 'Einschulung',
      t: function (c) { return fn(kid(c, 6, 6)) + ' wird am Samstag eingeschult – mit Schultüte, Gottesdienst und Familienfest. ' + (inSeason(c) ? 'Anpfiff ist um 15:30 Uhr.' : ''); },
      o: [{ l: 'Dabei sein, auch wenn es knapp wird', fx: function (st) { return eff(st, { family: 8, well: 5, partner: 4, fit: -2, stress: 2 }); } },
        { l: 'Den Trainer um Freigabe bitten', req: function (c) { return inSeason(c); }, fx: function (st, c) { return X.roll(st, 0.45, [(c.pc.trust - 50) / 200]) ? 'Der Trainer gibt dir frei. ' + eff(st, { family: 9, well: 6, partner: 4, coach: -1 }) : 'Abgelehnt – du bist nur per Videoanruf dabei. ' + eff(st, { family: -4, coach: -1 }); } },
        { l: 'Per Videoanruf zuschalten', fx: function (st) { return eff(st, { family: -5, partner: -3 }); } }] },
    { id: 'fk_school', cat: 'familie', ic: '📚', cd: 70, when: function (c) { return act(c) && kidsAge(c, 7, 16).length; }, ti: 'Ärger in der Schule',
      t: function (c) { var k = kid(c, 7, 16); return ['Die Klassenlehrerin von ' + fn(k) + ' bittet um ein Gespräch: Die Noten rutschen ab.', fn(k) + ' wird in der Schule gehänselt, weil der Vater ständig in der Zeitung steht.', fn(k) + ' hat einen blauen Brief bekommen – Mathe.'][Math.floor(R.rand() * 3)]; },
      o: [{ l: 'Selbst zum Gespräch gehen', hint: 'kostet einen Termin', fx: function (st) { return eff(st, { family: 6, partner: 3, stress: 2, ap: -1 }); } },
        { l: 'Nachhilfe bezahlen (' + eur(rnd(1500 * K, 100)) + ')', fx: function (st) { book(st, -rnd(1500 * K, 100)); return eff(st, { family: 2 }); } },
        { l: 'Partnerin soll das regeln', fx: function (st) { return eff(st, { partner: -5, family: -2 }); } }] },
    { id: 'fk_parents', cat: 'familie', ic: '🪑', cd: 90, when: function (c) { return act(c) && kidsAge(c, 3, 16).length; }, ti: 'Elternabend',
      t: function (c) { return 'Elternabend in der ' + (kidsAge(c, 6, 16).length ? 'Schule' : 'Kita') + ': Es geht um den Ausflug, das Sommerfest – und wer den Grill übernimmt.'; },
      o: [{ l: 'Hingehen und den Grill übernehmen', fx: function (st) { return eff(st, { family: 4, partner: 3, fit: -1, fans: 1 }); } },
        { l: 'Hingehen, aber still in der letzten Reihe', fx: function (st) { return eff(st, { family: 2, partner: 1 }); } },
        { l: 'Keine Zeit', fx: function (st) { return eff(st, { partner: -3 }); } }] },
    { id: 'fk_party', cat: 'familie', ic: '🎈', cd: 60, when: function (c) { return act(c) && kidsAge(c, 2, 12).length; }, ti: 'Kindergeburtstag zu Hause',
      t: function (c) { var k = kid(c, 2, 12); return fn(k) + ' wird ' + (L.kidAge(c.st, k) + 1) + ' und hat zwölf Kinder eingeladen. Topfschlagen, Kuchen, Chaos – am Tag nach dem Spiel.'; },
      o: [{ l: 'Selbst organisieren', fx: function (st) { return eff(st, { family: 8, partner: 5, well: 3, fit: -3, stress: 3 }); } },
        { l: 'Indoorspielplatz buchen (' + eur(rnd(450 * K, 50)) + ')', fx: function (st) { book(st, -rnd(450 * K, 50)); return eff(st, { family: 5, partner: 2 }); } },
        { l: 'Partnerin macht das, du erholst dich', fx: function (st) { return eff(st, { partner: -5, family: -2, fit: 2 }); } }] },
    { id: 'fk_famfest', cat: 'familie', ic: '🎂', cd: 80, when: function (c) { return act(c) && (kids(c).length || (pt(c) && pt(c).stage >= 5)); }, ti: 'Familienfeier',
      t: function (c) { return ['Oma wird 80 und erwartet die ganze Familie – 400 km entfernt.', 'Taufe im Familienkreis: Alle wollen dich sehen, alle wollen Fotos.', 'Weihnachten bei den Schwiegereltern – drei Tage, volles Haus.'][Math.floor(R.rand() * 3)]; },
      o: [{ l: 'Mit der ganzen Familie hinfahren', fx: function (st) { return eff(st, { family: 7, partner: 4, well: 3, fit: -3, stress: 2 }); } },
        { l: 'Nur kurz vorbeischauen', fx: function (st) { return eff(st, { family: 2, partner: 1, fit: -1 }); } },
        { l: 'Absagen und Ruhe genießen', fx: function (st) { return eff(st, { family: -6, partner: -3, stress: -2, fit: 2 }); } }] },
    { id: 'fk_mascot', cat: 'familie', ic: '🏟️', cd: 120, when: function (c) { return c.pro && inSeason(c) && kidsAge(c, 4, 11).length; }, ti: 'Einlaufkind',
      t: function (c) { return fn(kid(c, 4, 11)) + ' will unbedingt mit dir einlaufen – vor vollem ' + ARENA + '.'; },
      o: [{ l: 'Klar – Hand in Hand aufs Feld', fx: function (st) { C.addFame(st, 1); return eff(st, { family: 7, well: 5, fans: 2 }); } },
        { l: 'Lieber nicht, ich brauche den Fokus', fx: function (st) { return eff(st, { family: -3 }); } }] },
    { id: 'fk_hobby', cat: 'familie', ic: HB ? '🤾' : '⚽', cd: 70, when: function (c) { return act(c) && kidsAge(c, 5, 14).length; }, ti: 'Turnier am Wochenende',
      t: function (c) { return fn(kid(c, 5, 14)) + ' spielt am Sonntag ein Jugendturnier und hofft, dass du am Rand stehst. Ihr seid gerade erst vom Auswärtsspiel zurück.'; },
      o: [{ l: 'Den ganzen Tag am Spielfeldrand', fx: function (st) { return eff(st, { family: 7, well: 4, fit: -3 }); } },
        { l: 'Für das Finale vorbeikommen', fx: function (st) { return eff(st, { family: 3, fit: -1 }); } },
        { l: 'Regeneration geht vor', fx: function (st) { return eff(st, { family: -4, fit: 3 }); } }] },
    { id: 'fk_holiday', cat: 'familie', ic: '🏖️', cd: 150, when: function (c) { return act(c) && !inSeason(c) && kids(c).length; }, ti: 'Sommerurlaub mit Kindern',
      t: function () { return 'Die Sommerpause ist kurz. Die Kinder wollen ans Meer, der Athletiktrainer will, dass du fit zurückkommst.'; },
      o: [{ l: 'Zwei Wochen Strand (' + eur(rnd(7000 * K, 500)) + ')', fx: function (st) { book(st, -rnd(7000 * K, 500)); return eff(st, { family: 8, partner: 6, well: 8, stress: -6, fit: -2 }); } },
        { l: 'Ferien zu Hause mit Ausflügen', fx: function (st) { book(st, -rnd(1200 * K, 100)); return eff(st, { family: 4, partner: 2, stress: -3 }); } },
        { l: 'Familie fährt allein, du trainierst', fx: function (st) { return eff(st, { family: -6, partner: -6, fit: 4, coach: 1 }); } }] },
    { id: 'fk_teen', cat: 'familie', ic: '🎧', cd: 120, when: function (c) { return act(c) && kidsAge(c, 13, 17).length; }, ti: 'Pubertät',
      t: function (c) { return fn(kid(c, 13, 17)) + ' redet kaum noch mit dir und will lieber bei Freunden übernachten als zum Spiel kommen.'; },
      o: [{ l: 'Einen Tag nur zu zweit planen', fx: function (st) { return eff(st, { family: 6, well: 3, ap: -1 }); } },
        { l: 'Grenzen setzen', fx: function (st) { return eff(st, { family: -2, stress: 2 }); } },
        { l: 'Laufen lassen', fx: function (st) { return eff(st, { family: -3 }); } }] }
  ]);

  // =====================================================================
  // 3a. Fernstudium Sportmanagement
  // =====================================================================
  X.ACTS.study = { n: 'Fernstudium Sportmanagement', ic: 'book-open', c: 1, d: 'Vorbereitung auf die Zeit nach der Karriere (Vereinsführung, Trainerlizenz). Kostet Kraft: mehr Stress, weniger Frische, Studiengebühren.', fit: -1.5, stress: 0.8 };
  var STUDY_D = X.ACTS.study.d;
  try { Object.defineProperty(X.ACTS.study, 'd', { enumerable: true, get: function () { var st = R.ui && R.ui.st, s = st && st.pc && st.pc.study; return STUDY_D + (s ? (s.done ? ' Abgeschlossen ✓' : ' Fortschritt: ' + Math.floor(s.p) + ' %.') : ' Dauer mit 1 Termin pro Woche: gut zwei Spielzeiten, mit 2 Terminen etwa eine.'); } }); } catch (e) {}
  var baseSet = X.setPlan;
  X.setPlan = function (st, k, d) {
    if (k === 'study' && d > 0) { var p = C.player(st), pc = st.pc; if (p && p.age < 18) return { ok: false, why: 'Das Studium beginnt frühestens mit 18.' }; if (pc && pc.study && pc.study.done) return { ok: false, why: 'Das Studium ist schon abgeschlossen.' }; }
    return baseSet.apply(this, arguments);
  };
  // Sichtbarer Studienverlauf: Module, Tagebuch, Prognose – angezeigt im Wochenplan und unter „Mein Leben“
  var STUDY_MODS = ['Grundlagen BWL & Rechnungswesen', 'Sportrecht & Verträge', 'Marketing & Sponsoring', 'Vereins- und Verbandsführung', 'Trainingslehre (Trainerlizenz-Basis)', 'Bachelorarbeit'];
  F.STUDY_MODS = STUDY_MODS;
  F.studyMod = function (p) { return Math.min(STUDY_MODS.length, Math.floor((p || 0) / (100 / STUDY_MODS.length) + 1e-9)); };
  function stP(st, d) { var s = st.pc.study || (st.pc.study = { p: 0, start: st.season }); s.p = clamp((s.p || 0) + d, 0, 99); }
  F.studyLog = function (st, txt) { var s = st.pc && st.pc.study; if (!s) return; s.log = s.log || []; s.log.unshift({ t: tick(st), s: st.season, w: st.week, txt: txt }); s.log = s.log.slice(0, 8); };
  F.studyInfo = function (st) {
    var pc = st.pc, s = pc && pc.study, a = pc && pc.cx && pc.cx.plan && pc.cx.plan.a, n = (a && a.study) || 0, p = C.player(st);
    var stress = L.ensure(st).per.stress, rate = 1.3 * n * (stress > 75 ? 0.6 : 1), pr = s ? s.p : 0;
    return { on: !!s || n > 0, done: !!(s && s.done), p: pr, n: n, rate: rate, slow: stress > 75 && n > 0, weeks: rate > 0 ? Math.ceil((100 - pr) / rate) : null, cost: rnd(90 * K, 10) * Math.min(n, 2), mod: F.studyMod(pr), minor: !!(p && p.age < 18), log: (s && s.log) || [], start: s ? s.start : null };
  };
  F.studyPanel = function (st) {
    var U = R.ui, i = F.studyInfo(st), esc = U.esc || function (x) { return x; }, ic = function (n, z) { return U.lc ? U.lc(n, z || 16) : ''; };
    var h = '<div class="panel" id="studyPanel"><div class="panel-h"><h2>' + ic('graduation-cap', 17) + ' Fernstudium Sportmanagement</h2>' + (i.done ? '<span class="pill ok">Abgeschlossen ' + i.done + '</span>' : i.n ? '<span class="pill ok">eingeschrieben · ' + i.n + ' Einh./Woche</span>' : i.on ? '<span class="pill warn">pausiert</span>' : '') + '</div>';
    if (i.minor) return h + '<p class="muted small">Das Studium beginnt frühestens mit 18.</p></div>';
    if (i.done) return h + '<p class="small">Bachelor Sportmanagement in der Tasche. Nach der Karriere öffnet das Türen: Geschäftsstelle, Vereinsführung oder Trainerlaufbahn.</p></div>';
    h += '<div class="row" style="justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b style="font-size:22px">' + Math.floor(i.p) + ' %</b><span class="muted small">' + (i.n ? 'ca. +' + i.rate.toFixed(1).replace('.', ',') + ' % pro Woche · noch etwa ' + i.weeks + ' Wochen' + (i.slow ? ' (hoher Stress bremst)' : '') + ' · ' + R.fmtMoney(i.cost) + ' Gebühren/Woche' : (i.on ? 'Ohne Termin im Wochenplan ruht das Studium.' : 'Mit 1 Termin pro Woche gut zwei Spielzeiten, mit 2 Terminen etwa eine.')) + '</span></div>' +
      '<div style="height:10px;background:var(--panel2);border-radius:6px;overflow:hidden;margin:8px 0 10px"><i style="display:block;height:100%;width:' + Math.min(100, i.p) + '%;background:var(--green)"></i></div>';
    h += '<table class="t small">' + STUDY_MODS.map(function (m, k) { var st2 = k < i.mod ? 'ok' : k === i.mod && i.n ? 'cur' : ''; return '<tr><td style="width:22px">' + (st2 === 'ok' ? '✅' : st2 === 'cur' ? '📖' : '⬜') + '</td><td' + (st2 === 'cur' ? ' style="font-weight:700"' : st2 ? '' : ' class="muted"') + '>' + esc(m) + '</td></tr>'; }).join('') + '</table>';
    if (i.log.length) h += '<div style="margin-top:8px"><div class="muted small">Zuletzt</div>' + i.log.slice(0, 4).map(function (e) { return '<div class="small">' + esc(e.txt) + ' <span class="muted">(Saison ' + e.s + ', Woche ' + e.w + ')</span></div>'; }).join('') + '</div>';
    h += '<div class="row" style="gap:6px;margin-top:10px;flex-wrap:wrap"><button class="sm' + (i.n ? '' : ' primary') + '" data-act="cxPlan" data-k="study" data-d="1">' + (i.n ? '+1 Termin' : 'Einschreiben / fortsetzen (1 Termin)') + '</button>' + (i.n ? '<button class="sm" data-act="cxPlan" data-k="study" data-d="-1">−1 Termin' + (i.n === 1 ? ' (pausieren)' : '') + '</button>' : '') + '</div>';
    return h + '</div>';
  };
  F.study = function (st) { var pc = st.pc; return pc && pc.study ? pc.study : { p: 0 }; };
  function studyWeek(st) {
    var pc = st.pc, cx = pc && pc.cx, a = cx && cx.plan && cx.plan.a, n = a && a.study || 0; if (!n) return;
    var s = pc.study || (pc.study = { p: 0, start: st.season });
    if (s.done) { delete a.study; return; }
    var cxx = L.ensure(st), g = 1.3 * n * (cxx.per.stress > 75 ? 0.6 : 1);
    var m0 = s.mod != null ? s.mod : F.studyMod(s.p); s.p = Math.min(100, s.p + g); book(st, -rnd(90 * K, 10) * Math.min(n, 2), 'Studium');
    var m1 = F.studyMod(s.p); s.mod = m1; if (m1 > m0 && m0 < STUDY_MODS.length) { F.studyLog(st, '✅ Modul abgeschlossen: ' + STUDY_MODS[m0]); X.chron(st, 'karriere', '📘', 'Studium: Modul geschafft', STUDY_MODS[m0] + ' bestanden (' + Math.floor(s.p) + ' %).', 1); if (S && S.news) S.news(st, 'Studium: Modul geschafft', STUDY_MODS[m0] + ' bestanden.', 'karriere'); }
    if (s.p >= 100) { s.done = st.season; delete a.study; C.milestone(st, 'study', 'Studienabschluss Sportmanagement', 'Ein Abschluss für die Zeit nach der Karriere: Vereinsführung und Trainerlizenz.'); X.chron(st, 'highlight', '🎓', 'Studium abgeschlossen', 'Bachelor Sportmanagement – neben dem Profisport.', 3); eff(st, { conf: 3, well: 4 }); }
  }
  X.add('familie', [
    { id: 'st_exam', cat: 'karriere', ic: '📖', cd: 25, when: function (c) { var a = c.st.pc.cx.plan.a; return a && a.study > 0 && c.st.pc.study && !c.st.pc.study.done; }, ti: 'Klausurphase im Studium',
      t: function () { return 'Drei Klausuren in zwei Wochen – und dazwischen Training und Spiele.'; },
      o: [{ l: 'Nächte durchlernen', fx: function (st) { stP(st, 5); return 'Studium +5 %. ' + eff(st, { fit: -5, stress: 4 }); } },
        { l: 'Lerngruppe mit einem Mitspieler', fx: function (st) { stP(st, 3); return 'Studium +3 %. ' + eff(st, { mates: 2, ap: -1 }); } },
        { l: 'Eine Klausur verschieben', fx: function (st) { stP(st, -3); return 'Studium −3 %. ' + eff(st, { stress: -2 }); } }] },
    { id: 'st_paper', cat: 'karriere', ic: '📝', cd: 30, when: function (c) { var a = c.st.pc.cx.plan.a, s = c.st.pc.study; return a && a.study > 0 && s && !s.done && s.p >= 8; }, ti: 'Hausarbeit fällig',
      t: function (c) { return 'Abgabe in einer Woche: eine Hausarbeit über ' + ['Sponsoringverträge im Profisport', 'die Finanzierung einer neuen ' + ARENA, 'Nachwuchsförderung im Verein', 'Fanbindung in sozialen Medien'][Math.floor(R.rand() * 4)] + '.'; },
      o: [{ l: 'Gründlich schreiben', fx: function (st) { stP(st, 4); F.studyLog(st, '📝 Hausarbeit mit Note 1,7 abgegeben'); return 'Studium +4 %. ' + eff(st, { fit: -3, stress: 2 }); } },
        { l: 'Auf den letzten Drücker', fx: function (st) { stP(st, 1); F.studyLog(st, '📝 Hausarbeit gerade so bestanden'); return 'Studium +1 %. ' + eff(st, { stress: 3 }); } },
        { l: 'Verlängerung beantragen', fx: function (st) { F.studyLog(st, '📝 Abgabe der Hausarbeit verschoben'); return 'Die Frist verschiebt sich um zwei Wochen. ' + eff(st, { stress: -1 }); } }] },
    { id: 'st_intern', cat: 'karriere', ic: '🏢', cd: 60, when: function (c) { var a = c.st.pc.cx.plan.a, s = c.st.pc.study; return c.pro && a && a.study > 0 && s && !s.done && s.p >= 30; }, ti: 'Praxisprojekt im Verein',
      t: function () { return 'Für das Modul Vereinsführung darfst du ein paar Tage in der Geschäftsstelle deines Vereins mitarbeiten – Ticketing, Sponsoring, Kaderplanung.'; },
      o: [{ l: 'Mitmachen', fx: function (st) { stP(st, 3); F.studyLog(st, '🏢 Praxisprojekt in der Geschäftsstelle'); return 'Studium +3 %. ' + eff(st, { board: 3, fit: -2 }); } },
        { l: 'Lieber in der Sommerpause', fx: function () { return 'Die Geschäftsstelle merkt sich dich vor.'; } }] },
    { id: 'st_group', cat: 'karriere', ic: '👥', cd: 45, when: function (c) { var a = c.st.pc.cx.plan.a, s = c.st.pc.study; return a && a.study > 0 && s && !s.done; }, ti: 'Lerngruppe',
      t: function () { return 'Zwei Mitspieler studieren ebenfalls nebenher. Sie fragen, ob du nach dem Training mit ihnen lernst.'; },
      o: [{ l: 'Gern, zweimal pro Woche', fx: function (st) { stP(st, 2); F.studyLog(st, '👥 Lerngruppe mit Mitspielern'); return 'Studium +2 %. ' + eff(st, { mates: 2, stress: 1 }); } },
        { l: 'Ich lerne lieber allein', fx: function (st) { stP(st, 1); return 'Studium +1 %. ' + eff(st, { stress: -1 }); } }] },
    { id: 'st_offer', cat: 'karriere', ic: '🎓', cd: 400, w: 0.7, when: function (c) { return c.pro && c.age >= 24 && !(c.st.pc.study && (c.st.pc.study.p || c.st.pc.study.done)); }, ti: 'Ein zweites Standbein',
      t: function () { return 'Die Spielergewerkschaft wirbt für ein Fernstudium Sportmanagement neben dem Profisport. Wer später im Verein Verantwortung übernehmen will, hat damit die besten Karten.'; },
      o: [{ l: 'Einschreiben (Wochenplan: 1 Termin Studium)', fx: function (st) { var cx = st.pc.cx; cx.plan.a = cx.plan.a || { team: 1 }; var r = X.setPlan(st, 'study', 1); st.pc.study = st.pc.study || { p: 0, start: st.season }; return r.ok ? 'Eingeschrieben. Das Studium steht jetzt in deinem Wochenplan.' : 'Eingeschrieben – im Wochenplan ist gerade kein Platz, plane einen Termin Studium ein.'; } },
        { l: 'Später vielleicht', fx: function () { return 'Du konzentrierst dich auf den Sport.'; } }] }
  ]);

  // =====================================================================
  // 3b. Karriereende: Familie, Vermögen und Verein bleiben
  // =====================================================================
  function clubApps(st, pc, cid, p) { var n = 0; (pc.seasons || []).forEach(function (s) { if (s.clubId === cid && !s.youth) n += s.apps || 0; }); if (p && p.clubId === cid && p.stats) n += p.stats.apps || 0; return n; }
  var baseRetire = C.retire;
  C.retire = function (st) {
    var pc = st.pc, p = C.player(st); if (!pc || pc.retired) return baseRetire.apply(this, arguments);
    var snap = p ? { clubId: p.clubId || null, apps: p.clubId ? clubApps(st, pc, p.clubId, p) : 0, career: p.career ? p.career.apps : 0 } : {};
    var r = baseRetire.apply(this, arguments);
    if (pc.retired) { try { afterRetire(st, snap); } catch (e) { if (typeof console !== 'undefined') console.error(e); } }
    return r;
  };
  // Partnerin, Kinder und frühere Beziehungen gehen in das Privatleben der Managerkarriere über
  F.carryLife = function (st) {
    var MX = R.mx, lf = L.life(st); if (!MX || !MX.ensure || !lf || st.pc.lifeCarried) return;
    var mx = MX.ensure(st), ml = mx.life; st.pc.lifeCarried = 1;
    var p = lf.partner;
    if (p && !ml.partner) {
      var stg = clamp((p.stage || 3) - 1, 2, 5);
      ml.partner = { id: 'mp_' + (p.id || 'x'), name: p.name, job: p.job || '', intr: p.intr || [], v: Math.max(45, p.v || 60), stage: stg, since: p.since || tick(st), stageT: tick(st), look: p.look, g: p.g, dates: 10, acts: [], football: Math.round((p.sport || 50) / 10), fromPc: 1 };
      ml.status = stg >= 5 ? 'verheiratet' : stg === 4 ? 'verlobt' : 'partner'; ml.dates = Math.max(ml.dates || 0, 10);
    }
    ml.kids = (ml.kids || []).concat((lf.kids || []).map(function (k) { return { id: k.id, name: k.name, g: k.g, born: k.born }; }));
    ml.exes = (lf.exes || []).map(function (e) { return { name: e.name, s: e.s, why: e.why || '' }; }).concat(ml.exes || []);
    if (lf.preg) ml.preg = { due: lf.preg.due, name: lf.preg.name || null, g: lf.preg.g || (R.rand() < 0.5 ? 'a' : 'b') };
    ml.stress = clamp(Math.round((L.ensure(st).per.stress || 30) * 0.7), 10, 80);
  };
  function afterRetire(st, snap) {
    var pc = st.pc, mg = st.manager, club = snap.clubId && st.clubs[snap.clubId], fame = pc.fame || 0, studied = !!(pc.study && pc.study.done);
    F.carryLife(st);
    if (studied) mg.reputation = clamp((mg.reputation || 20) + 12, 10, 85);
    var legend = snap.apps >= 100 || (snap.apps >= 50 && fame >= 35) || snap.career >= 300;
    pc.after = { clubId: club ? club.id : null, apps: snap.apps, legend: legend, studied: studied };
    var lf = L.life(st), nw = st.pc.finalNw != null ? st.pc.finalNw : (R.pf && R.pf.netWorth ? Math.round(R.pf.netWorth(st)) : 0);
    var keep = [lf && lf.partner ? fn(lf.partner) + ' bleibt an deiner Seite' : '', lf && lf.kids.length ? (lf.kids.length === 1 ? 'dein Kind' : 'deine ' + lf.kids.length + ' Kinder') + ' auch' : '', nw ? 'dein Vermögen (' + eur(nw) + ') bleibt dir' : ''].filter(Boolean).join(', ');
    if (!club || club.foreign) { if (keep) X.chron(st, 'familie', '🏡', 'Neues Kapitel', keep.charAt(0).toUpperCase() + keep.slice(1) + '.', 2); return; }
    var o = [];
    var direct = legend && (studied || fame >= 60);
    if (direct) o.push({ l: 'Cheftrainer bei ' + club.short + ' werden', hint: 'Der Verein will dich sofort', plusAct: { k: 'pc', e: 'post_mgr' } });
    if (legend || studied) {
      o.push({ l: 'Erst ein Jahr Jugendtrainer bei ' + club.short, hint: 'Lehrjahr, danach Angebot als Cheftrainer', plusAct: { k: 'pc', e: 'post_youth' } });
      o.push({ l: 'In die Geschäftsstelle von ' + club.short, hint: 'Sportliche Leitung kennenlernen, danach Angebot als Cheftrainer', plusAct: { k: 'pc', e: 'post_office' } });
    }
    o.push({ l: 'Auf Angebote anderer Vereine warten', plusAct: { k: 'pc', e: 'post_wait' } });
    var why = legend ? 'Nach ' + snap.apps + ' Einsätzen für ' + club.short + ' will dich der Verein nicht einfach gehen lassen.' : studied ? 'Dein Studienabschluss hat sich herumgesprochen: ' + club.short + ' bietet dir eine Aufgabe an.' : club.short + ' bedankt sich für die gemeinsame Zeit – eine feste Rolle im Verein gibt es aber nicht.';
    var tip = !studied ? ' (Ein Fernstudium neben der Karriere hätte mehr Türen geöffnet.)' : '';
    st.pendingEvent = { custom: { t: 'Die Schuhe hängen am Nagel – das Leben geht weiter. ' + (keep ? keep.charAt(0).toUpperCase() + keep.slice(1) + '. ' : '') + why + tip + ' Wie geht es für dich weiter?', ic: '🧭', o: o } };
  }
  function interimOffer(st) {
    var mg = st.manager, it = mg.interim; if (!it) return;
    var club = st.clubs[it.clubId]; mg.interim = null; if (!club || !mg.unemployed) return;
    mg.reputation = clamp((mg.reputation || 20) + 6, 10, 90);
    if (club.userControlled) return;
    mg.offers = (mg.offers || []).filter(function (o) { return o.clubId !== club.id; });
    mg.offers.unshift({ clubId: club.id, role: 'manager', week: st.week, season: st.season, keep: 1, text: 'Nach deinem Jahr ' + (it.role === 'jugend' ? 'als Jugendtrainer' : 'in der Geschäftsstelle') + ' möchte ' + club.short + ' dich als Cheftrainer.' });
    if (S.news) S.news(st, club.short + ' bietet dir den Cheftrainerposten an', 'Das Lehrjahr ist vorbei. Das Angebot liegt in der Managerkarriere bereit.', 'karriere');
  }
  F.interimOffer = interimOffer;
  F.postAct = function (st, a) {
    var pc = st.pc, mg = st.manager, af = pc.after || {}, club = af.clubId && st.clubs[af.clubId];
    if (a.e === 'post_wait' || !club) return 'Du wartest auf Angebote. Die Familie freut sich über die gemeinsame Zeit.';
    if (a.e === 'post_mgr') {
      if (club.userControlled) return 'Der Posten ist nicht frei.';
      mg.offers = [{ clubId: club.id, role: 'manager', week: st.week, season: st.season, text: 'Rückkehr als Cheftrainer' }];
      S.acceptJob(st, 0); mg.reputation = clamp((mg.reputation || 20) + 5, 10, 90);
      return 'Du bist neuer Cheftrainer bei ' + club.name + '. Die Fans feiern die Rückkehr ihres Spielers.';
    }
    var role = a.e === 'post_youth' ? 'jugend' : 'office';
    mg.interim = { clubId: club.id, role: role, from: st.season, until: st.season };
    mg.firedReason = role === 'jugend' ? 'Jugendtrainer bei ' + club.short + ' (Lehrjahr)' : 'Geschäftsstelle bei ' + club.short + ' (Lehrjahr)';
    mg.reputation = clamp((mg.reputation || 20) + (role === 'jugend' ? 4 : 5), 10, 90);
    if (X.chron) X.chron(st, 'karriere', role === 'jugend' ? '🧑‍🏫' : '🗂️', role === 'jugend' ? 'Jugendtrainer' : 'Geschäftsstelle', 'Neue Aufgabe bei ' + club.short + '. Nach der Saison soll das Angebot als Cheftrainer folgen.', 3);
    return role === 'jugend' ? 'Du trainierst ab sofort die Jugend von ' + club.short + '. Nach der Saison will dich der Verein als Cheftrainer.' : 'Du arbeitest ab sofort in der Geschäftsstelle von ' + club.short + '. Nach der Saison will dich der Verein als Cheftrainer.';
  };
  var baseAct = C.act;
  C.act = function (st, a) { if (a && /^post_/.test(a.e || '') && st.pc && st.pc.retired) return F.postAct(st, a); return baseAct.apply(this, arguments); };
  // Angebote aus dem Lehrjahr nicht nach sechs Wochen verfallen lassen; Saisonwechsel: Angebot als Cheftrainer
  if (S && S.careerWeek) {
    var baseCW = S.careerWeek;
    S.careerWeek = function (st) { var keep = (st.manager.offers || []).filter(function (o) { return o.keep; }); var r = baseCW.apply(this, arguments); keep.forEach(function (o) { if (st.manager.offers.indexOf(o) < 0) st.manager.offers.unshift(o); }); mgrFamWeek(st); return r; };
  }
  if (S && S.newSeason) {
    var baseNS = S.newSeason;
    S.newSeason = function (st) { var r = baseNS.apply(this, arguments); try { var it = st.manager && st.manager.interim; if (it && st.season > it.until) interimOffer(st); } catch (e) { if (typeof console !== 'undefined') console.error(e); } return r; };
  }
  // Managerkarriere: eine aus der Spielerzeit mitgebrachte Schwangerschaft endet mit der Geburt
  function mgrFamWeek(st) {
    var ml = st.mx && st.mx.life; if (!ml || !ml.preg || tick(st) < ml.preg.due) return;
    var g = ml.preg.g || 'a', last = (st.manager.name || '').split(' ').slice(1).join(' ') || '', k = { id: 'mk' + tick(st), name: (ml.preg.name || L.first(g)) + (last ? ' ' + last : ''), g: g, born: st.season };
    ml.kids = (ml.kids || []).concat([k]); ml.preg = null;
    if (R.mx && R.mx.chron) R.mx.chron(st, '👶', 'Geburt', k.name + ' ist auf der Welt. Willkommen!', 3);
  }
  F.mgrFamWeek = mgrFamWeek;
  if (S && S.completeWeek) {
    var baseCWk = S.completeWeek;
    S.completeWeek = function (st) { var r = baseCWk.apply(this, arguments); try { if (st.pc && st.pc.retired && st.manager && !st.manager.unemployed) mgrFamWeek(st); } catch (e) {} return r; };
  }
  // Namen gemeinsam aussuchen (vor der Geburt) oder später ändern: Auswahl aus Vorschlägen, beliebig oft neue Vorschläge
  F.setKidName = function (st, kidId, first) {
    first = String(first || '').replace(/[<>"]/g, '').trim().slice(0, 24); if (!first) return false;
    var lf = L.life(st); if (!lf) return false;
    if (!kidId) { if (!lf.preg) return false; lf.preg.name = first; return true; }
    var k = kidById(st, kidId); if (!k || k.renamed) return false; // nachträglich nur einmal umbenennbar
    var old = k.name; k.name = first + ' ' + String(k.name).split(' ').slice(1).join(' '); k.name = k.name.trim(); if (old !== k.name) k.renamed = true;
    if (R.cx && R.cx.chron && old !== k.name) R.cx.chron(st, 'familie', '📝', 'Neuer Name', old + ' heißt jetzt ' + k.name + '.', 1);
    return true;
  };
  L.addDlg([{
    id: 'kidname', cat: 'familie', ic: '📝', scene: 'partner', max: 8,
    title: function (c, d) { var k = d.kid && kidById(c.st, d.kid); return k ? 'Ein neuer Name für ' + fn(k) : 'Den Namen aussuchen'; },
    who: function (c) { var p = pt(c); return { n: p ? p.name : 'Namensbuch', role: 'Namenssuche', ic: '📝', kind: 'partner', pt: 1 }; },
    init: function (st, c, d, s) { var lf = L.life(st), k = d.kid && kidById(st, d.kid); if (d.kid ? !k || k.renamed : !lf.preg) { s.done = true; return; } d.g = k ? k.g : (lf.preg.g || (R.rand() < 0.5 ? 'a' : 'b')); if (!k && !lf.preg.g) lf.preg.g = d.g; d.list = d.list || names(d.g, 6); },
    nodes: { start: {
      say: function (c, d) { var k = d.kid && kidById(c.st, d.kid); return k ? 'Ihr überlegt, wie ' + fn(k) + ' künftig heißen soll. Welcher Name gefällt euch?' : 'Ihr blättert gemeinsam durch das Namensbuch' + (pt(c) ? ' – ' + ptn(c) + ' hat schon ein paar Seiten markiert' : '') + '. Welcher Name soll es werden?'; },
      opts: function (c, d) {
        var o = (d.list || []).map(function (n) { return { l: n, fx: function (st) { F.setKidName(st, d.kid, n); return { r: 'Abgemacht: ' + n + '!', e: { partner: 2 }, end: true }; } }; });
        o.push({ l: 'Andere Vorschläge', fx: function () { d.list = names(d.g, 6); return { r: 'Ihr blättert weiter.', next: 'start' }; } });
        if (d.kid) o.push({ l: 'Doch beim alten Namen bleiben', fx: function () { return { r: 'Alles bleibt, wie es ist.', end: true }; } });
        return o;
      } } }
  }]);
  // ---------- Zeit mit den Kindern (Spielermodus): je Kind alle zwei Wochen, kostet meist einen Termin ----------
  F.kidBond = function (k) { if (k.bond == null) k.bond = 62; return k.bond; };
  F.kidFree = function (st, k) { return tick(st) - (k.lastT == null ? -99 : k.lastT) >= 2; };
  F.KIDO = function (a) { var SP = HB ? 'Handball' : 'Fußball';
    return a < 3 ? [['feed', 'Füttern, wickeln, herumtragen', 6, -1, 2, 1], ['night', 'Die Nachtschicht übernehmen', 5, 3, 5, 0], ['walk', 'Mit dem Kinderwagen in den Park', 5, -3, 1, 1]]
      : a < 6 ? [['read', 'Gutenachtgeschichte vorlesen', 6, -2, 1, 0], ['play', 'Nachmittag auf dem Spielplatz', 7, -3, 1, 1], ['train', 'Zum Training mitnehmen', 6, 0, 0, 0]]
      : a < 13 ? [['home', 'Bei den Hausaufgaben helfen', 5, 1, 2, 1], ['ball', SP + ' im Garten spielen', 8, -3, 0, 1], ['trip', 'Ausflug in den Freizeitpark', 9, -4, 2, 1], ['game', 'Als Einlaufkind mit zum Spiel', 7, -1, 0, 0]]
      : a < 18 ? [['talk', 'Ernstes Gespräch über Schule und Zukunft', 4, 1, 2, 0], ['watch', 'Zusammen ein Topspiel schauen', 6, -2, 0, 1], ['money', 'Mehr Taschengeld aushandeln lassen', 5, 0, 0, 0], ['drive', a >= 16 ? 'Fahrstunden auf dem Supermarktparkplatz' : 'Gemeinsam auf ein Konzert gehen', 7, -1, 1, 1]]
      : [['dinner', 'Zum Essen einladen', 6, -2, 0, 1], ['advice', 'Bei Beruf und Wohnung beraten', 5, 0, 1, 0]]; };
  L.addDlg([{
    id: 'kidtime', cat: 'familie', ic: '🧒', scene: 'familie', max: 1,
    title: function (c, d) { var k = d.kid && kidById(c.st, d.kid); return k ? 'Zeit mit ' + fn(k) : 'Zeit mit den Kindern'; },
    who: function (c, d) { var k = d.kid && kidById(c.st, d.kid), a = k ? L.kidAge(c.st, k) : 0; return { n: k ? k.name : 'Kind', role: (a ? a + (a === 1 ? ' Jahr' : ' Jahre') : 'unter 1 Jahr') + (k ? ' · Bindung ' + Math.round(F.kidBond(k)) : ''), ic: '🧒', kind: 'family' }; },
    init: function (st, c, d, s) { var k = d.kid && kidById(st, d.kid); if (!k) s.done = true; },
    nodes: { start: {
      say: function (c, d) { var k = kidById(c.st, d.kid), a = L.kidAge(c.st, k), n = fn(k); return a < 3 ? n + ' streckt dir die Arme entgegen.' : a < 6 ? n + ' zieht an deinem Ärmel: „Spielst du mit mir?“' : a < 13 ? n + ' kommt aus der Schule gestürmt: „Hast du heute Zeit?“' : a < 18 ? n + ' sitzt mit Kopfhörern auf dem Sofa und tut so, als würde dich niemand brauchen.' : n + ' ruft an: „Hast du am Wochenende Zeit für mich?“'; },
      opts: function (c, d) { var st = c.st, k = kidById(st, d.kid), a = L.kidAge(st, k), n = fn(k), p = pt(c);
        var TX = { feed: n + ' gluckst zufrieden. Du bist voller Brei, aber glücklich.', night: 'Drei Uhr nachts, ' + n + ' schläft endlich auf deiner Brust ein. Das Training morgen wird hart.', walk: 'Eine Runde durch den Park – ' + n + ' schläft nach fünf Minuten, du genießt die Ruhe.',
          read: n + ' will dieselbe Geschichte zum dritten Mal hören und schläft vor dem Ende ein.', play: 'Schaukeln, Rutschen, Sandkuchen. ' + n + ' erzählt allen Kindern, dass du Profi bist.', train: n + ' sitzt im Mini-Trikot am Spielfeldrand. Die Mitspieler sind hingerissen.',
          home: 'Bruchrechnen ist schwerer als jede Taktikbesprechung. Am Ende versteht ' + n + ' es – und du auch.', ball: n + ' ist schneller geworden. Und frecher: „Du bist ja gar nicht so gut, wie alle sagen.“', trip: 'Achterbahn, Zuckerwatte, ein Selfie mit dir, das ' + n + ' allen in der Schule zeigt.', game: n + ' läuft an deiner Hand ein und strahlt im Flutlicht. Gänsehaut – bei euch beiden.',
          talk: n + ' verdreht erst die Augen, dann redet ihr eine Stunde. Über Noten, Freunde und was ' + n + ' mal werden will.', watch: 'Ihr analysiert das Spiel gemeinsam – ' + n + ' hat erstaunlich gute Ideen.', money: n + ' verhandelt härter als dein Berater. Ihr einigt euch auf einen Kompromiss.', drive: n + ' strahlt den ganzen Abend. Solche Momente vergisst man nicht.',
          dinner: 'Ihr sitzt lange zusammen. Plötzlich ist ' + n + ' erwachsen – und du stolz.', advice: n + ' hört zu und entscheidet dann doch selbst. Genau richtig so.' };
        var o = F.KIDO(a).map(function (x) { var cost = x[0] === 'trip' ? (HB ? 120 : 250) : x[0] === 'money' ? (HB ? 20 : 50) : 0;
          return { l: x[1] + (x[5] ? ' (1 Termin)' : ''), hint: n + ' +' + x[2] + (x[3] < 0 ? ' · Belastung −' : x[3] > 0 ? ' · Belastung +' : '') + (p && x[4] ? ' · ' + fn(p) + ' +' : '') + (cost ? ' · ' + eur(cost) : ''), fx: function (st2) {
            if (x[5] || cost) { var r = L.spend(st2, x[5] ? 1 : 0, cost); if (!r.ok) return { r: r.why, end: true }; }
            k.bond = clamp(F.kidBond(k) + x[2], 0, 100); k.lastT = tick(st2);
            return { r: TX[x[0]], e: { stress: x[3], well: 2, family: 2, partner: p ? x[4] : 0 }, end: true }; } }; });
        o.push({ l: 'Heute keine Zeit – Training geht vor', hint: n + ' −', fx: function (st2) { k.bond = clamp(F.kidBond(k) - 3, 0, 100); k.lastT = tick(st2); return { r: n + ' schaut dir enttäuscht hinterher.', e: { partner: p ? -1 : 0 }, end: true }; } });
        return o; } } }
  }]);
  // Bindung kühlt ohne gemeinsame Zeit langsam ab
  if (S && S.completeWeek) { var baseCWkid = S.completeWeek; S.completeWeek = function (st) { var r = baseCWkid.apply(this, arguments); try { var lf = st.pc && st.pc.cx && st.pc.cx.life; if (lf && !st.pc.retired) (lf.kids || []).forEach(function (k) { if (L.kidAge(st, k) >= 1 && tick(st) - (k.lastT == null ? 0 : k.lastT) > 6) k.bond = clamp(F.kidBond(k) - 0.5, 15, 100); }); } catch (e) { if (typeof console !== 'undefined') console.error(e); } return r; }; }
})(RFM);
