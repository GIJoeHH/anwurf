// ANWURF! – Oberfläche: Vereinsmanagement, Stadion, Vereinsstadt, Bank & Finanzen
(function (R) {
  var D = R.data, W = R.world, E = R.econ, S = R.season, U = R.ui;
  var esc = R.esc, money = R.fmtMoney;

  // ---------- Vereinsmanagement (Kacheln, Details in Fenstern) ----------
  var SP_IC = { haupt: 'trophy', trikot: 'shirt', aermel: 'medal', ausruester: 'activity', namensrechte: 'stadium', bande: 'megaphone' };
  var BUD_IC = { admin: 'receipt', marketing: 'megaphone', fans: 'handshake', scouting: 'scan-search', trainorg: 'calendar-days' };
  var STAFF_IC = { co: 'users', reha: 'heart-pulse', fitness: 'dumbbell', ernaehrung: 'utensils', assistent: 'briefcase' };
  var BUD_FX = {
    admin: ['Sponsorenkonditionen', 'Bessere Verträge mit Sponsoren (bis +6 %).'],
    marketing: ['Fanwachstum & Sponsoren', 'Mehr neue Fans pro Saison und etwas höhere Sponsorenangebote.'],
    fans: ['Zuschauer & Fanbindung', 'Mehr Zuschauer, stabileres Fanvertrauen.'],
    scouting: ['Talente & Potenzial', 'Genauere Potenzialangaben; auf „Premium“ ein zusätzliches Talent je Jahrgang.'],
    trainorg: ['Spielerentwicklung', 'Training wirkt bis zu 10 % besser bzw. schlechter.']
  };
  U.stars = function (n, max) { var s = ''; for (var i = 1; i <= max; i++) s += i <= n ? '★' : '<span class="off">★</span>'; return '<span class="stars">' + s + '</span>'; };
  // Cheftrainer: Ist der Nutzer Manager oder Trainer, steht sein eigener Name an der Seitenlinie
  U.coachName = function (c) {
    var st = U.st;
    if (c && c.userControlled && st && !st.manager.unemployed && (st.manager.role === 'manager' || st.manager.role === 'trainer')) return st.manager.name;
    return c && c.coach ? c.coach.name : '–';
  };
  // Firmenlogo (selbst gezeichnet aus dem Namen – keine echten Marken)
  var LOGO_IC = [[/versicher|optimus|insolvenz/i, 'shield'], [/brauerei|bier|brauhaus|getränk|wasser|quell/i, 'coffee'], [/bäcker|backer|wurst|würst|kartoffel|pommes|nudel|feinkost/i, 'utensils'], [/auto|kfz|turbo|rastst/i, 'car'], [/energie|solar|strom|flutlicht|elektro/i, 'zap'], [/telekom|software|pixel|tech/i, 'activity'], [/logistik|spedition|versand/i, 'bus'], [/kredit|sparkasse|bank/i, 'landmark'], [/möbel|baumarkt|schraube/i, 'hammer'], [/optik|brille/i, 'eye'], [/reise/i, 'map-pin'], [/schuh/i, 'activity'], [/friseur|haar|zahn/i, 'sparkles'], [/kohle|stahl/i, 'factory']];
  var LOGO_COL = [['#1d4ed8', '#60a5fa'], ['#b91c1c', '#f87171'], ['#047857', '#34d399'], ['#7c3aed', '#c4b5fd'], ['#c2410c', '#fdba74'], ['#0f766e', '#5eead4'], ['#a16207', '#fde047'], ['#be185d', '#f9a8d4'], ['#334155', '#cbd5e1']];
  function hashStr(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  U.brandLogo = function (name, size, isKit) {
    size = size || 64; name = String(name || '?');
    // tecis: offizielles Logo (mit Freigabe), liegt dem Spiel bei
    if (name === 'tecis' && !isKit) return '<span class="brand-img" style="width:' + size + 'px;height:' + size + 'px;padding:' + Math.round(size * 0.08) + 'px;background:#fff;border-radius:' + Math.round(size * 0.18) + 'px;display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box" aria-label="tecis"><img src="img/tecis.jpg" alt="tecis" style="max-width:100%;max-height:100%;object-fit:contain"></span>';
    // Echtes Firmenlogo, wenn es auf diesem Gerät geladen wurde (nur privat, siehe js/logos.js)
    var real = R.logos && (!U.st || R.logos.enabled(U.st)) ? R.logos.get(name) : null;
    if (real) return '<span class="brand-img" style="width:' + size + 'px;height:' + size + 'px;padding:' + Math.round(size * 0.1) + 'px" aria-label="' + esc(name) + '"><img src="' + real + '" alt="' + esc(name) + '"></span>';
    var h = hashStr(name), col = LOGO_COL[h % LOGO_COL.length], shape = (h >> 4) % 3, ic = isKit ? '👕' : '';
    if (!ic) for (var i = 0; i < LOGO_IC.length; i++) if (LOGO_IC[i][0].test(name)) { ic = LOGO_IC[i][1]; break; }
    var words = name.replace(/[&.,]/g, ' ').split(/\s+/).filter(function (w) { return w && !/^(AG|GmbH|SE|und|&|Zum|Der|Die|Das|Holding)$/i.test(w); });
    var ini = esc(((words[0] || '?').charAt(0) + (words[1] ? words[1].charAt(0) : '')).toUpperCase());
    var id = 'lg' + h, bg = shape === 0 ? '<rect x="4" y="4" width="92" height="92" rx="22" fill="url(#' + id + ')"/>' : shape === 1 ? '<circle cx="50" cy="50" r="46" fill="url(#' + id + ')"/>' : '<path d="M50 4 L92 18 V52 Q92 82 50 96 Q8 82 8 52 V18 Z" fill="url(#' + id + ')"/>';
    return '<svg width="' + size + '" height="' + size + '" viewBox="0 0 100 100" aria-label="' + esc(name) + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + col[1] + '"/><stop offset="1" stop-color="' + col[0] + '"/></linearGradient></defs>' + bg +
      '<path d="M14 30 Q50 10 86 30" stroke="rgba(255,255,255,.35)" stroke-width="3" fill="none"/>' +
      (ic ? '<g transform="translate(32,18) scale(1.5)" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (R.ICONS[ic === '👕' ? 'shirt' : ic] || '') + '</g><text x="50" y="84" font-size="15" font-weight="900" text-anchor="middle" fill="#fff" font-family="-apple-system,system-ui,sans-serif" letter-spacing="1">' + ini + '</text>' : '<text x="50" y="64" font-size="34" font-weight="900" text-anchor="middle" fill="#fff" font-family="Inter,-apple-system,sans-serif">' + ini + '</text>') + '</svg>';
  };

  U.screens.verein = function () {
    var st = U.st, c = U.club(), can = U.can('business');
    var h = '<div class="page-h"><div><h1 class="row" style="gap:10px">' + U.crest(c, 32) + 'Vereinsmanagement</h1><div class="page-sub">Sponsoren, Trainerteam und Verwaltung von ' + esc(c.name) + '</div></div></div>' + U.roleNote('business');
    // Sponsoren
    E.ensureBande(st, c);
    h += '<div class="sec-h">' + U.lc('handshake', 17) + ' Sponsoren <span style="margin-left:auto">' + money(E.sponsorTotal(c)) + ' pro Saison</span></div><div class="cards3">' + Object.keys(D.sponsorCategories).map(function (cat) {
      if (cat === 'bande') {
        var bs = E.bandeOf(c), bn = bs.length, bexp = bs.filter(function (x) { return x.years <= 1; }).length;
        var bst = bn >= 20 ? (bexp ? '<span class="pill warn">' + bexp + ' laufen aus</span>' : '<span class="pill ok">ausgebucht</span>') : '<span class="pill warn">' + (20 - bn) + ' frei</span>';
        return '<div class="ccard' + (bn ? '' : ' empty') + (bn < 20 ? ' attn' : '') + '" data-act="bandeOpen" tabindex="0" role="button"><div class="cc-top"><div class="ic-tile ' + (bn ? 'ok' : 'neutral') + '">' + U.lc(SP_IC.bande, 19) + '</div><div class="cc-t"><b>' + D.sponsorCategories.bande + '</b><span>' + bn + ' von 20 Banden vermietet</span></div>' + bst + '</div>' +
          '<div class="cc-val"><b>' + money(R.sum(bs, function (x) { return x.amount; })) + '</b><small>/Saison</small></div><div class="cc-sub">Je Tor 4 Banden (2 links, 2 rechts vom Tor), je Längsseite 6 – einzeln vermietbar</div></div>';
      }
      var s = c.sponsors.filter(function (x) { return x.cat === cat; })[0], off = st.inbox.filter(function (o) { return o.type === 'sponsor' && o.cat === cat; })[0];
      var status = off ? '<span class="pill warn">' + off.offers.length + ' Angebote offen</span>' : s ? (s.years <= 1 ? '<span class="pill warn">läuft aus</span>' : '<span class="pill ok">aktiv</span>') : '<span class="pill">offen</span>';
      var bonus = s ? [s.bonusTop ? 'Top-' + s.topN + ': ' + money(s.bonusTop) : '', s.bonusPromo ? 'Aufstieg: ' + money(s.bonusPromo) : '', s.bonusTitle ? 'Meister: ' + money(s.bonusTitle) : ''].filter(Boolean) : [];
      return '<div class="ccard' + (s ? '' : ' empty') + (off ? ' attn' : '') + '" data-act="sponsorOpen" data-k="' + cat + '" tabindex="0" role="button"><div class="cc-top"><div class="ic-tile ' + (s ? 'ok' : 'neutral') + '">' + U.lc(SP_IC[cat], 19) + '</div><div class="cc-t"><b>' + D.sponsorCategories[cat] + '</b><span>' + (s ? s.years + ' J. Laufzeit' : 'kein Vertrag') + '</span></div>' + status + '</div>' +
        (s ? '<div class="cc-brand">' + U.brandLogo(s.name, 36, cat === 'ausruester') + '<span>' + esc(s.name) + '</span></div><div class="cc-val"><b>' + money(s.amount) + '</b><small>/Saison</small></div>' + (bonus.length ? '<div class="cc-sub">Prämien: ' + bonus.join(' · ') + '</div>' : '')
          : '<div class="cc-sub">' + (off ? 'Angebote vergleichen und unterschreiben' : can ? 'Antippen, um Angebote einzuholen' : 'Noch kein Sponsor') + '</div>') + '</div>';
    }).join('') + (U.tvCard ? U.tvCard(st, c) : '') + '</div>';
    // Trainerteam
    h += '<div class="sec-h">' + U.lc('users', 17) + ' Trainerteam <span style="margin-left:auto">Personalkosten ' + money((c.coach ? c.coach.wage : 0) + E.staffWages(c)) + ' pro Saison</span></div><div class="cards3">' +
      '<div class="ccard" data-act="coachOpen" tabindex="0" role="button"><div class="cc-top"><div class="ic-tile ok">' + U.lc('user-round', 19) + '</div><div class="cc-t"><b>Cheftrainer</b><span>' + esc(c.coach.profile) + '</span></div>' + U.stars(Math.round(c.coach.quality / 20), 5) + '</div><div class="cc-name">' + esc(U.coachName(c)) + '</div><div class="cc-sub">Taktik, Aufstellung und Trainingsarbeit · ' + money(c.coach.wage) + '/Saison</div></div>' +
      Object.keys(D.staff).map(function (k) {
        var s = c.staff && c.staff[k], l = s ? s.lvl : 0;
        return '<div class="ccard' + (l ? '' : ' empty') + '" data-act="staffOpen" data-k="' + k + '" tabindex="0" role="button"><div class="cc-top"><div class="ic-tile ' + (l ? 'ok' : 'neutral') + '">' + U.lc(STAFF_IC[k], 19) + '</div><div class="cc-t"><b>' + D.staff[k].n + '</b><span>' + (l ? D.staffLevels[l] : 'Vakanz') + '</span></div>' + U.stars(l, 3) + '</div>' +
          '<div class="cc-name">' + (s ? esc(s.name) : '<span class="muted">nicht besetzt</span>') + '</div><div class="cc-sub">' + esc(D.staff[k].eff) + (s ? ' · ' + money(s.wage) + '/Saison' : '') + '</div>' + (!l && (can || U.can('sport')) ? '<button class="sm secondary cc-btn" data-act="staffOpen" data-k="' + k + '">' + U.lc('user-plus', 14) + 'Einstellen</button>' : '') + '</div>';
      }).join('') + '</div>';
    // Rechtsabteilung
    var lw = c.lawyer, lwL = E.lawyerLvl(c), lg = c.legal || {};
    h += '<div class="sec-h">' + U.lc('scale', 17) + ' Rechtsabteilung <span style="margin-left:auto">' + (lwL ? money(lw.wage) + ' pro Saison' : 'kein Hausanwalt') + '</span></div><div class="cards3">' +
      '<div class="ccard' + (lwL ? '' : ' empty') + '" data-act="lawyerOpen" tabindex="0" role="button"><div class="cc-top"><div class="ic-tile ' + (lwL ? 'ok' : 'neutral') + '">' + U.lc('scale', 19) + '</div><div class="cc-t"><b>Rechtsanwalt</b><span>' + E.LAWYERS[lwL].n + '</span></div>' + U.stars(lwL, 5) + '</div>' +
      '<div class="cc-name">' + (lwL ? esc(lw.name) : '<span class="muted">nicht beauftragt</span>') + '</div><div class="cc-sub">' + (lwL ? '+' + Math.round(E.LAWYERS[lwL].win * 100) + ' % Erfolgsaussicht vor Gericht · ' + Math.round(E.LAWYERS[lwL].prev * 100) + ' % weniger Rechtsstreit' : 'Hilft bei Vandalismus, Baustreit, offenen Ablösen, Kündigungsklagen, Verbandsstrafen u. v. m.') + '</div></div>' +
      '<div class="ccard"><div class="cc-top"><div class="ic-tile">' + U.lc('landmark', 19) + '</div><div class="cc-t"><b>Verfahren</b><span>bisherige Bilanz</span></div></div><div class="cc-val"><b>' + (lg.won || 0) + ' : ' + (lg.lost || 0) + '</b><small> gewonnen : verloren</small></div><div class="cc-sub">' + (lg.settled || 0) + ' Vergleiche/Zahlungen · ' + ((lg.saved || 0) >= 0 ? 'gespart/erstritten ' : 'Mehrkosten ') + money(Math.abs(lg.saved || 0)) + ' gegenüber Zahlen bzw. Vergleich</div></div>' +
      (function () { var rr = c.legalRep || 0, cs = st.legalCase, last = (lg.log || [])[0];
        return '<div class="ccard"><div class="cc-top"><div class="ic-tile' + (rr >= 40 ? ' ok' : rr >= 20 ? '' : ' neutral') + '">' + U.lc('shield', 19) + '</div><div class="cc-t"><b>Rechtsruf</b><span>' + esc(R.season.legalRepTier(c)) + '</span></div></div>' +
          '<div class="cc-val"><b>' + Math.round(rr) + '</b><small> / 100</small></div><div class="cc-sub">' +
          (cs ? '<b>Laufend:</b> ' + esc(cs.title) + ' (' + esc(R.season.LEGAL_STAGES[cs.stage]) + ')' : last ? 'Zuletzt: ' + esc(last.t) + ' – ' + (last.res === 'won' ? 'gewonnen' : last.res === 'lost' ? 'verloren' : 'beendet') : 'Gewonnene Verfahren schrecken Gegner ab: Sie lenken schneller ein und gehen seltener in Berufung.') + '</div></div>'; })() +
      '</div>';
    // Verwaltung: Budgetstufen direkt wählbar
    h += '<div class="sec-h">' + U.lc('briefcase', 17) + ' Verwaltung &amp; Budgets <span style="margin-left:auto">' + money(Object.keys(D.budgetAreas).reduce(function (n, a) { return n + E.budgetCost(c, a); }, 0)) + ' pro Saison</span></div><div class="cards3">' + Object.keys(D.budgetAreas).map(function (a) {
      return '<div class="ccard bud"><div class="cc-top" data-act="budgetOpen" data-k="' + a + '"><div class="ic-tile">' + U.lc(BUD_IC[a], 19) + '</div><div class="cc-t"><b>' + D.budgetAreas[a] + '</b><span>' + BUD_FX[a][0] + '</span></div><b class="cc-cost">' + money(E.budgetCost(c, a)) + '</b></div><div class="cc-sub">' + BUD_FX[a][1] + '</div>' +
        '<div class="seg cc-seg">' + D.budgetLevels.map(function (l, i) { return '<button class="sm ' + (c.budgets[a] === i ? 'on' : '') + '" data-act="budgetQuick" data-k="' + a + '" data-v="' + i + '"' + (can ? '' : ' disabled') + '>' + l + '</button>'; }).join('') + '</div></div>';
    }).join('') + '</div>';
    // Vereinsdaten
    h += '<div class="sec-h">' + U.lc('shield', 17) + ' Verein</div><div class="grid g4">' + U.ikpi('star', 'Reputation', Math.round(c.reputation) + '/100', '', U.bar(c.reputation, 100, 'var(--act)')) + U.ikpi('users', 'Fanbasis', R.fmtNum(c.fans)) +
      U.ikpi('trophy', 'Titel', c.titles.league + ' · ' + c.titles.cup + ' · ' + c.titles.promo, '', '<div class="small muted">Meister · Pokal · Aufstiege</div>') + U.ikpi('ticket', 'Zuschauerrekord', R.fmtNum(c.records.attendance)) + '</div>';
    h += U.dealPanel(c);
    return h;
  };
  // Sponsorenfenster: bestehender Vertrag bzw. drei Angebote nebeneinander
  // Hinweis zur Auszahlung: Jahressumme in Wochenraten nach jedem Pflichtspieltag, Boni am Saisonende
  U.sponsorPayNote = function (st, amount) {
    var n = E.WEEKS, nxt = st.phase === 'season' ? 'ab dem nächsten Spieltag' : 'ab dem 1. Spieltag';
    return '<p class="muted small" style="margin-top:10px">' + U.lc('coins', 13) + ' <b>Auszahlung:</b> Kein Geld auf einen Schlag – der Sponsor zahlt die Jahressumme in ' + n + ' Wochenraten' + (amount ? ' (je ca. ' + money(Math.round(amount / n)) + ')' : '') + ', jeweils nach einem Spieltag, ' + nxt + '. In Vorbereitung und Winterpause wird nichts gezahlt. Boni für Platzierung, Aufstieg und Meisterschaft kommen am Saisonende.</p>';
  };
  U.acts.sponsorOpen = function (d) {
    var st = U.st, c = U.club(), cat = d.k, can = U.can('business');
    var s = c.sponsors.filter(function (x) { return x.cat === cat; })[0], off = st.inbox.filter(function (o) { return o.type === 'sponsor' && o.cat === cat; })[0];
    if (!s && !off && can) { U.acts.sponsorSearch({ k: cat }, true); off = st.inbox.filter(function (o) { return o.type === 'sponsor' && o.cat === cat; })[0]; }
    var title = U.lc(SP_IC[cat], 17) + ' ' + D.sponsorCategories[cat], h = '';
    function rows(x) { return [['Pro Jahr', x.amount], ['Laufzeit', x.years], ['Gesamtwert', x.amount * x.years], ['Bonus Top-' + x.topN, x.bonusTop], ['Bonus Aufstieg', x.bonusPromo], ['Bonus Meister', x.bonusTitle]]; }
    if (s) {
      h += '<div class="cmp"><div class="cmp-card best"><div class="logo">' + U.brandLogo(s.name, 84, cat === 'ausruester') + '</div><b>' + esc(s.name) + '</b><span class="tag green">Laufender Vertrag</span><table>' + rows(s).map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + (r[0] === 'Laufzeit' ? r[1] + ' J.' : money(r[1])) + '</td></tr>'; }).join('') + '</table></div></div><p class="muted small" style="margin-top:10px">Läuft der Vertrag aus, können Sie hier neue Angebote einholen.</p>';
      h += U.sponsorPayNote(st, s.amount);
      U.modal(title, h, '<button class="primary" data-act="closeModal">Schließen</button>');
      return;
    }
    if (!off) { U.modal(title, '<p class="muted">Keine Angebote.</p>'); return; }
    var all = off.offers.map(rows), best = all[0].map(function (r, j) { return Math.max.apply(null, all.map(function (x) { return x[j][1]; })); });
    var bestTotal = Math.max.apply(null, off.offers.map(function (x) { return x.amount * x.years; }));
    h += '<div class="cmp">' + off.offers.map(function (x, i) {
      return '<div class="cmp-card' + (x.amount * x.years === bestTotal ? ' best' : '') + '"><div class="logo">' + U.brandLogo(x.name, 84, cat === 'ausruester') + '</div><b>' + esc(x.name) + '</b><table>' + all[i].map(function (r, j) { return '<tr><td>' + r[0] + '</td><td class="' + (r[1] === best[j] && j !== 1 ? 'top' : '') + '">' + (j === 1 ? r[1] + ' J.' : money(r[1])) + '</td></tr>'; }).join('') + '</table>' +
        (can ? '<button class="primary" data-act="sponsorPick" data-id="' + off.id + '" data-i="' + i + '">Unterschreiben</button>' : '') + '</div>';
    }).join('') + '</div><p class="muted small" style="margin-top:10px">★ = bester Wert. Höhe der Angebote: Liga, Ruf, Fanbasis, Erfolg; Verwaltung und Marketing auf „Premium“ verbessern die Konditionen.</p>' + U.sponsorPayNote(st, 0);
    U.modal(title + ' – Angebote vergleichen', h, (can ? '<button data-act="sponsorRefresh" data-k="' + cat + '">Neue Angebote einholen</button>' : '') + '<button data-act="closeModal">Später</button>', true);
  };
  // ---------- Bandenwerbung: Übersichtsplan und einzelne Banden ----------
  function bandeInbox(st, c) {
    var it = st.inbox.filter(function (o) { return o.type === 'sponsor' && o.cat === 'bande'; })[0], fr = E.bandeFree(c).length;
    if (it) { if (fr) it.free = fr; else st.inbox.splice(st.inbox.indexOf(it), 1); }
  }
  U.acts.bandeOpen = function () {
    var st = U.st, c = U.club(), can = U.can('business'), bs = E.bandeOf(c), by = {};
    bs.forEach(function (s) { by[s.slot] = s; });
    function slot(id) {
      var s = by[id], cls = s ? (s.years <= 1 ? 'warn' : 'ok') : 'free';
      return '<button class="bd-slot ' + cls + '" data-act="bandeSlot" data-k="' + id + '" title="' + esc(E.bandeLabel(id)) + '"><i>' + id + '</i><b>' + (s ? esc(s.name) : 'frei') + '</b><small>' + (s ? money(s.amount) : '') + '</small></button>';
    }
    function ids(side) { return E.BANDE_SLOTS.filter(function (s) { return s.side === side; }).map(function (s) { return s.id; }); }
    function col(side) { var l = ids(side); return '<div class="bd-col">' + slot(l[0]) + slot(l[1]) + '<div class="bd-goal">Tor</div>' + slot(l[2]) + slot(l[3]) + '</div>'; }
    var sum = R.sum(bs, function (s) { return s.amount; }), free = E.bandeFree(c).length;
    var h = '<div class="bd-sum"><span><b>' + bs.length + '</b> von 20 Banden vermietet</span><span><b>' + money(sum) + '</b> pro Saison</span>' + (free ? '<span class="pill warn">' + free + ' frei</span>' : '<span class="pill ok">ausgebucht</span>') + '</div>' +
      '<div class="bd-map"><div class="bd-cap">' + E.BANDE_SIDES.G + '</div><div class="bd-row">' + ids('G').map(slot).join('') + '</div>' +
      '<div class="bd-mid">' + col('L') + '<div class="bd-pitch"><span>' + (R.data.sponsorCategories.namensrechte.indexOf('Halle') >= 0 ? 'Spielfeld' : 'Spielfeld') + '</span></div>' + col('R') + '</div>' +
      '<div class="bd-row">' + ids('H').map(slot).join('') + '</div><div class="bd-cap">' + E.BANDE_SIDES.H + '</div></div>' +
      (function () {
        if (free < 2) return '';
        c.bandePkg = c.bandePkg && c.bandePkg.length && c.bandePkg.every(function (p) { return p.slots.every(function (id) { return !by[id]; }); }) ? c.bandePkg : E.bandePackages(st, c);
        if (!c.bandePkg.length) return '';
        return '<h3 style="margin:16px 0 8px">Paketangebote</h3><div class="bd-pkgs">' + c.bandePkg.map(function (p, i) {
          return '<div class="bd-pkg"><div class="row" style="gap:10px;flex-wrap:nowrap">' + U.brandLogo(p.name, 40) + '<div style="min-width:0"><b>' + esc(p.name) + '</b><div class="small muted">' + p.slots.length + ' Banden: ' + esc(E.bandeGroupName(p.slots)) + '</div></div></div>' +
            '<table class="t small"><tr><td>Gesamtpreis/Saison</td><td class="num"><b>' + money(p.total) + '</b></td></tr><tr><td>Preis pro Bande</td><td class="num">' + money(p.per) + '</td></tr><tr><td>Laufzeit</td><td class="num">' + p.years + ' J.</td></tr><tr><td>Gesamtwert</td><td class="num">' + money(p.total * p.years) + '</td></tr>' + (p.disc ? '<tr><td>Paketrabatt</td><td class="num">' + p.disc + ' %</td></tr>' : '') + '</table>' +
            (can ? '<button class="sm primary" data-act="bandePkg" data-i="' + i + '">Paket unterschreiben</button>' : '') + '</div>';
        }).join('') + '</div>';
      })() +
      '<p class="muted small" style="margin-top:10px">Bande antippen, um Angebote zu vergleichen. Die Mitte der Gegengerade ist im Fernsehen am besten zu sehen und bringt am meisten; die äußeren Banden hinter den Toren am wenigsten. Verträge laufen 1–3 Jahre.</p>';
    U.modal(U.lc('megaphone', 17) + ' Bandenwerbung', h, (can && free >= 2 ? '<button data-act="bandePkgNew">Neue Paketangebote</button>' : '') + (can && free ? '<button data-act="bandeFillAll">Alle freien Banden einzeln vergeben</button>' : '') + '<button class="primary" data-act="closeModal">Schließen</button>', true);
  };
  U.acts.bandeSlot = function (d) {
    var st = U.st, c = U.club(), can = U.can('business'), id = d.k, s = E.bandeOf(c).filter(function (x) { return x.slot === id; })[0];
    function rows(x) { return [['Pro Jahr', x.amount], ['Laufzeit', x.years], ['Gesamtwert', x.amount * x.years], ['Bonus Top-' + x.topN, x.bonusTop], ['Bonus Aufstieg', x.bonusPromo], ['Bonus Meister', x.bonusTitle]]; }
    var title = U.lc('megaphone', 17) + ' ' + esc(E.bandeLabel(id)), back = '<button data-act="bandeOpen">Zurück zum Plan</button>';
    if (s) {
      U.modal(title, '<div class="cmp"><div class="cmp-card best"><div class="logo">' + U.brandLogo(s.name, 84) + '</div><b>' + esc(s.name) + '</b><span class="tag green">Laufender Vertrag</span>' + (s.pkg ? '<div class="small" style="margin:6px 0">Teil eines Pakets: <b>' + s.pkgN + ' Banden</b> · Gesamtpreis <b>' + money(s.pkgTotal) + '</b>/Saison · Ø ' + money(Math.round(s.pkgTotal / s.pkgN)) + ' pro Bande</div>' : '') + '<table>' + rows(s).map(function (r) { return '<tr><td>' + r[0] + '</td><td>' + (r[0] === 'Laufzeit' ? r[1] + ' J.' : money(r[1])) + '</td></tr>'; }).join('') + '</table></div></div><p class="muted small" style="margin-top:10px">Läuft der Vertrag aus, wird die Bande wieder frei.</p>', back + '<button class="primary" data-act="closeModal">Schließen</button>');
      return;
    }
    c.bandeOff = c.bandeOff || {};
    var off = c.bandeOff[id] || (c.bandeOff[id] = E.bandeOffers(st, c, id));
    var bestTotal = Math.max.apply(null, off.map(function (x) { return x.amount * x.years; }));
    var h = '<div class="cmp">' + off.map(function (x, i) {
      return '<div class="cmp-card' + (x.amount * x.years === bestTotal ? ' best' : '') + '"><div class="logo">' + U.brandLogo(x.name, 84) + '</div><b>' + esc(x.name) + '</b><table>' + rows(x).map(function (r, j) { return '<tr><td>' + r[0] + '</td><td>' + (j === 1 ? r[1] + ' J.' : money(r[1])) + '</td></tr>'; }).join('') + '</table>' +
        (can ? '<button class="primary" data-act="bandePick" data-k="' + id + '" data-i="' + i + '">Unterschreiben</button>' : '') + '</div>';
    }).join('') + '</div>';
    U.modal(title + ' – Angebote', h, back + (can ? '<button data-act="bandeRefresh" data-k="' + id + '">Neue Angebote einholen</button>' : ''), true);
  };
  U.acts.bandePick = function (d) {
    var st = U.st, c = U.club(), off = c.bandeOff && c.bandeOff[d.k], o = off && off[+d.i]; if (!o) return;
    E.signBande(st, c, d.k, o); bandeInbox(st, c);
    U.toast('Bande ' + d.k + ' vermietet: ' + o.name + ' · ' + money(o.amount) + '/Saison'); U.render(); U.acts.bandeOpen();
  };
  U.acts.bandePkg = function (d) {
    var st = U.st, c = U.club(), p = c.bandePkg && c.bandePkg[+d.i]; if (!p) return;
    var r = E.signBandePackage(st, c, p); if (!r.ok) { U.toast(r.why); return; }
    c.bandePkg = null; bandeInbox(st, c);
    U.toast('Paket an ' + p.name + ': ' + p.slots.length + ' Banden für ' + money(p.total) + '/Saison (' + money(p.per) + ' je Bande)'); U.render(); U.acts.bandeOpen();
  };
  U.acts.bandePkgNew = function () { U.club().bandePkg = null; U.acts.bandeOpen(); };
  U.acts.bandeRefresh = function (d) { var c = U.club(); c.bandeOff = c.bandeOff || {}; delete c.bandeOff[d.k]; U.acts.bandeSlot(d); };
  U.acts.bandeFillAll = function () {
    var st = U.st, c = U.club(), n = 0, sum = 0; c.bandeOff = c.bandeOff || {};
    E.bandeFree(c).forEach(function (id) {
      var off = c.bandeOff[id] || E.bandeOffers(st, c, id), best = off.slice().sort(function (a, b) { return b.amount * b.years - a.amount * a.years; })[0];
      E.signBande(st, c, id, best); n++; sum += best.amount;
    });
    bandeInbox(st, c); U.toast(n + ' Banden vermietet · ' + money(sum) + '/Saison'); U.render(); U.acts.bandeOpen();
  };
  U.acts.sponsorPick = function (d) { S.acceptSponsor(U.st, d.id, +d.i); U.closeModal(); U.render(); U.toast('Vertrag unterschrieben! Die erste Rate kommt ' + (U.st.phase === 'season' ? 'nach dem nächsten Spieltag.' : 'nach dem 1. Spieltag.')); };
  U.acts.sponsorSearch = function (d, silent) {
    var st = U.st, c = U.club();
    st.inbox = st.inbox.filter(function (o) { return !(o.type === 'sponsor' && o.cat === d.k); });
    st.inbox.push({ id: W.nextId(st, 'offer'), type: 'sponsor', cat: d.k, offers: E.sponsorOffers(st, c, d.k), season: st.season, week: st.week });
    if (!silent) U.render();
  };
  U.acts.sponsorRefresh = function (d) { U.acts.sponsorSearch(d, true); U.acts.sponsorOpen(d); U.render(); };
  // Verwaltungsbudget-Fenster
  U.acts.budgetOpen = function (d) {
    var c = U.club(), a = d.k, can = U.can('business');
    var h = '<p class="small">' + BUD_FX[a][1] + '</p><div class="cmp">' + D.budgetLevels.map(function (l, i) {
      var old = c.budgets[a]; c.budgets[a] = i; var cost = E.budgetCost(c, a); c.budgets[a] = old;
      return '<div class="cmp-card' + (c.budgets[a] === i ? ' best' : '') + '"><div class="ic-tile ' + ['neutral', '', 'ok'][i] + '" style="margin:0 auto">' + U.lc(['coins', 'briefcase', 'gem'][i], 20) + '</div><b>' + l + '</b><div class="tv mono">' + money(cost) + '/J.</div><div class="ts small muted">' + ['Spart Geld, leichte Nachteile', 'Ausgewogen', 'Teuer, spürbare Vorteile'][i] + '</div>' +
        (c.budgets[a] === i ? '<span class="tag green">aktiv</span>' : can ? '<button class="primary sm" data-act="budgetSet" data-k="' + a + '" data-v="' + i + '">Wählen</button>' : '') + '</div>';
    }).join('') + '</div>';
    U.modal(U.lc(BUD_IC[a], 17) + ' ' + D.budgetAreas[a], h, '<button data-act="closeModal">Schließen</button>', true);
  };
  U.acts.budgetSet = function (d) { U.club().budgets[d.k] = +d.v; U.acts.budgetOpen(d); U.render(); };
  U.acts.budget = U.acts.budgetSet;
  U.acts.budgetQuick = function (d) { if (!U.can('business')) return; U.club().budgets[d.k] = +d.v; U.render(); };
  // Trainerstab-Fenster
  U.acts.staffOpen = function (d) {
    var st = U.st, c = U.club(), k = d.k, def = D.staff[k], cur = E.staffLvl(c, k), can = U.can('business') || U.can('sport');
    var h = '<p class="small">' + def.d + ' <b>Wirkung:</b> ' + def.eff + '.</p><div class="cmp">' + D.staffLevels.map(function (l, i) {
      return '<div class="cmp-card' + (cur === i ? ' best' : '') + '"><div>' + U.stars(i, 3) + '</div><b>' + l + '</b><div class="tv mono">' + (i ? money(E.staffWageFor(c, i)) + '/J.' : '–') + '</div>' +
        (cur === i ? '<span class="tag green">' + (i ? esc(c.staff[k].name) : 'aktuell') + '</span>' : can ? '<button class="' + (i ? 'primary' : '') + ' sm" data-act="staffSet" data-k="' + k + '" data-v="' + i + '">' + (i ? (cur ? 'Wechseln' : 'Einstellen') : 'Entlassen') + '</button>' : '') + '</div>';
    }).join('') + '</div><p class="muted small" style="margin-top:10px">Bei einem Wechsel oder einer Entlassung fällt eine Abfindung von einem Vierteljahresgehalt an.</p>';
    U.modal(U.lc(STAFF_IC[k], 17) + ' ' + def.n, h, '<button data-act="closeModal">Schließen</button>', true);
  };
  U.acts.staffSet = function (d) { var r = E.setStaff(U.st, U.club(), d.k, +d.v); if (r.ok) U.toast(+d.v ? D.staff[d.k].n + ' ' + r.s.name + ' eingestellt.' : D.staff[d.k].n + ' entlassen.'); U.acts.staffOpen(d); U.render(); };
  // Rechtsanwalt-Fenster: Stufen vergleichen und beauftragen
  U.acts.lawyerOpen = function () {
    var st = U.st, c = U.club(), cur = E.lawyerLvl(c), can = U.can('business');
    var h = '<p class="small">Ein Hausanwalt verbessert die Erfolgsaussicht in Rechtsstreitigkeiten (Vandalismusschäden, Baufirmen, offene Ablösen, Kündigungsklagen, Verbandsstrafen, Sponsoren, Anwohner …), verlangt pro Fall nur ein kleines Honorar und senkt durch Vertragsprüfung das Risiko, überhaupt in Streit zu geraten. Ohne Hausanwalt muss kurzfristig eine teure Kanzlei beauftragt werden.</p><div class="cmp lawyers">' + E.LAWYERS.map(function (L, i) {
      return '<div class="cmp-card' + (cur === i ? ' best' : '') + '"><div>' + U.stars(i, 5) + '</div><b>' + L.n + '</b><div class="small muted" style="min-height:48px">' + L.d + '</div><div class="tv mono">' + (i ? money(E.lawyerWageFor(c, i)) + '/Saison' : '–') + '</div>' +
        (i ? '<table><tr><td>Erfolgsaussicht</td><td>+' + Math.round(L.win * 100) + ' %</td></tr><tr><td>Fallhonorar</td><td>' + Math.round(L.caseF * 100) + ' % Streitwert</td></tr><tr><td>Weniger Streit</td><td>−' + Math.round(L.prev * 100) + ' %</td></tr></table>' : '<table><tr><td>Kurzfristige Kanzlei</td><td>+' + Math.round(E.LAWYER_ADHOC.win * 100) + ' %</td></tr><tr><td>Honorar</td><td>' + Math.round(E.LAWYER_ADHOC.caseF * 100) + ' % Streitwert</td></tr></table>') +
        (cur === i ? '<span class="tag green">' + (i ? esc(c.lawyer.name) : 'aktuell') + '</span>' : can ? '<button class="' + (i ? 'primary' : '') + ' sm" data-act="lawyerSet" data-v="' + i + '">' + (i ? (cur ? 'Wechseln' : 'Beauftragen') : 'Mandat kündigen') + '</button>' : '') + '</div>';
    }).join('') + '</div><p class="muted small" style="margin-top:10px">Bei Wechsel oder Kündigung wird ein Vierteljahreshonorar fällig.</p>';
    U.modal(U.lc('scale', 17) + ' Rechtsanwalt', h, '<button data-act="closeModal">Schließen</button>', true);
  };
  U.acts.lawyerSet = function (d) { var r = E.setLawyer(U.st, U.club(), +d.v); if (r.ok) U.toast(+d.v ? r.s.name + ' vertritt jetzt den Verein.' : 'Mandat gekündigt.'); U.acts.lawyerOpen(); U.render(); };
  U.acts.coachOpen = function () {
    var st = U.st, c = U.club(), own = U.coachName(c) !== c.coach.name;
    var h = '<div class="row" style="gap:16px;flex-wrap:nowrap"><div class="ic-tile ok" style="width:64px;height:64px">' + U.lc('user-round', 32) + '</div><div><h3 style="margin:0">' + esc(U.coachName(c)) + '</h3><div class="muted small">' + (own ? 'Sie stehen selbst an der Seitenlinie.' : 'Cheftrainer') + '</div>' +
      '<table class="t small" style="margin-top:8px"><tr><td>Spielphilosophie</td><td>' + esc(c.coach.profile) + '</td></tr><tr><td>Trainerqualität</td><td>' + U.stars(Math.round(c.coach.quality / 20), 5) + ' (' + c.coach.quality + ')</td></tr><tr><td>Gehalt</td><td>' + money(c.coach.wage) + '/J.</td></tr></table></div></div>' +
      (own ? '<p class="muted small" style="margin-top:10px">Philosophie und Qualität beschreiben das sportliche Know-how Ihres Teams. Mit Co-, Reha- und Fitnesstrainern verbessern Sie es weiter.</p>' : '');
    U.modal('Cheftrainer', h, (st.manager.role === 'gf' ? '<button data-act="coachMarket">Trainer wechseln</button>' : '') + '<button class="primary" data-act="closeModal">Schließen</button>');
  };
  U.acts.coachMarket = function () {
    var st = U.st, c = U.club();
    // Vier Kandidaten in unterschiedlichen Preisklassen: günstig, solide, gut und ein Spitzentrainer (4–5 Sterne)
    var base = 30 + c.tier * 60;
    U.coachOffers = U.coachOffers || [R.randInt(-18, -8), R.randInt(-4, 6), R.randInt(10, 20), null].map(function (dq) {
      return W.genCoach(dq == null ? R.randInt(Math.min(94, Math.max(78, Math.round(base + 15))), 99) : R.clamp(base + dq, 20, 92), c.league);
    }).sort(function (a2, b2) { return a2.quality - b2.quality; });
    var comp = Math.round(c.coach.wage * 0.5);
    U.modal('Trainermarkt', '<p class="small">Abfindung für den aktuellen Trainer: ' + money(comp) + '</p><div class="cmp">' + U.coachOffers.map(function (k, i) { return '<div class="cmp-card"><div class="ic-tile" style="margin:0 auto">' + U.lc('user-round', 22) + '</div><b>' + esc(k.name) + '</b><div class="small muted">' + k.age + ' Jahre · ' + esc(k.profile) + '</div><div>' + U.stars(Math.round(k.quality / 20), 5) + '</div><div class="tv mono">' + money(k.wage) + '/J.</div><button class="sm primary" data-act="hireCoach" data-i="' + i + '">Einstellen</button></div>'; }).join('') + '</div>', '<button data-act="closeModal">Abbrechen</button>', true);
  };
  U.acts.hireCoach = function (d) {
    var st = U.st, c = U.club(), k = U.coachOffers[+d.i], comp = Math.round(c.coach.wage * 0.5);
    c.cash -= comp; E.book(c, 'Abfindungen', -comp);
    c.history.push({ season: st.season, type: 'trainer', text: 'Neuer Trainer: ' + k.name });
    if (R.chance(0.3 * (1 - Math.min(0.6, S.legalPrev(c)))) && c.coach && U.coachName(c) === c.coach.name) S.legalQueue(st, { type: 'kuendigung', owner: c.id, name: c.coach.name, role: 'Cheftrainer', amount: Math.round(c.coach.wage * R.randRange(0.4, 0.8)) });
    S.news(st, c.short + ' präsentiert neuen Trainer', k.name + ' (' + k.profile + ') übernimmt.', 'verein');
    c.coach = k; U.coachOffers = null; U.closeModal(); U.render();
  };

  // ---------- Halle: drei Unterseiten (Halle & Ausbau · Preise · Zuschauer) ----------
  function hallHead(c, title, icon) { return '<h1 class="row" style="gap:10px">' + U.crest(c, 34) + esc(c.stadiumName) + ' <span class="muted" style="font-weight:500">· ' + U.lc(icon, 20) + ' ' + title + '</span></h1>'; }
  function compShort(k) { return { league: 'Liga', cup: 'Pokal', final: 'Pokal', euro: 'Europa', releg: 'Relegation', friendly: 'Test' }[k] || k || ''; }
  U.screens.stadion = function () {
    var st = U.st, c = U.club(), nb = !!(R.stadium && R.stadium.newBuildOptions), tab = U.p.tab || 'plan';
    if (tab === 'neubau' && !nb) tab = 'plan';
    if (R.stadium && c) R.stadium.ensure(c);
    var att = E.attractiveness(c), tcap = E.transportCap(c), cap = E.capacity(c), plan = c.stadium, jobs = (plan && plan.jobs ? plan.jobs.length : 0) + (c.newBuild ? 1 : 0);
    var h = hallHead(c, 'Halle & Ausbau', 'hammer') + U.roleNote('business');
    h += '<div class="grid g4" style="margin-bottom:14px">' + U.ikpi('stadium', 'Kapazität', R.fmtNum(cap)) + U.ikpi('star', 'Attraktivität', att + '/100', '', U.bar(att, 100, '#fbbf24')) + U.ikpi('traffic', 'Verkehrskapazität', R.fmtNum(tcap) + ' Fans', tcap < cap ? 'neg' : '') + U.ikpi('construction', 'Bauprojekte', jobs ? jobs + ' laufend' : 'keine') + '</div>';
    var tabs = [['plan', 'Hallenplan', 'layout-dashboard'], ['stadion', 'Ausstattung', 'sparkles'], ['infra', 'Verkehr', 'bus']];
    if (nb && R.stadium.LOOKS) tabs.push(['bauform', 'Bauform', 'building-2']);
    if (nb) tabs.push(['neubau', 'Neubau', 'hammer']);
    h += '<div class="seg hall-tabs" style="margin:0 0 14px">' + tabs.map(function (x) { return '<button class="' + (tab === x[0] ? 'on' : '') + '" data-act="tab" data-s="stadion" data-tab="' + x[0] + '">' + U.lc(x[2], 15) + ' ' + x[1] + (x[0] === 'neubau' && c.newBuild ? ' <span class="badge">im Bau</span>' : '') + '</button>'; }).join('') + '</div>';
    if (tab === 'plan' || tab === 'stadion') h += '<div style="margin-bottom:14px">' + U.stadiumStage(st, c) + '</div>';
    var effects = { steh: 'Mehr günstige Plätze – mehr Stimmung.', sitz: 'Mehr Sitzplätze: höhere Erlöse, mehr Komfort.', dach: 'Komfort und Attraktivität.', vip: 'Hohe Erlöse pro Platz, Hospitality.', licht: 'Abendspiele und Attraktivität.', video: 'Attraktivität.', rasen: 'Attraktivität und Spielqualität.', sanitaer: 'Zufriedenheit der Zuschauer.', hosp: 'Höherer Umsatz pro Zuschauer.', technik: 'Moderner Komfort.', oepnv: 'Transportiert viele Fans – ersetzt Parkplatzbedarf. Große Projekte mit städtischem Zuschuss.', strasse: 'Begrenzt, wie viele Autos ankommen können.', parken: 'Parkplätze bringen Parkgebühren, benötigen aber eine gute Straße.' };
    if (tab === 'plan') h += U.stadiumPlanPanel(st, c);
    else if (tab === 'stadion' || tab === 'infra') h += '<div class="grid g3">' + D.facilityOrder[tab === 'infra' ? 'infra' : 'stadion'].filter(function (k) { return !(R.stadium && R.stadium.has(c) && E.PLAN_KEYS.indexOf(k) >= 0); }).map(function (k) { return U.facilityCard(k, { effect: effects[k] }); }).join('') + '</div>';
    if (tab === 'infra') h += '<div class="help" style="margin-top:12px">Verkehrskapazität = ÖPNV (' + R.fmtNum(E.level(c, 'oepnv').fans) + ') + min(Parkplätze × 2,6 = ' + R.fmtNum(E.level(c, 'parken').cars * 2.6) + ', Straße = ' + R.fmtNum(E.level(c, 'strasse').fans) + '). Sie müssen nicht alle drei Zweige ausbauen – eine starke S-Bahn ersetzt viele Parkplätze.</div>';
    // Reiter „Neubau“: Inhalt aus dem Neubau-Planer (ui_mgr.js)
    return h;
  };
  U.screens.stadionpreise = function () {
    var st = U.st, c = U.club(); if (R.stadium && c) R.stadium.ensure(c);
    var log = (c.attLog || []).slice(-6).reverse();
    var h = hallHead(c, 'Preise', 'ticket') + U.roleNote('business');
    h += U.ticketPanel(st, c);
    h += '<div class="panel" style="margin-top:14px"><h2>' + U.lc('receipt', 17) + ' Einnahmen der letzten Heimspiele</h2>' + (log.length ? '<table class="t small"><tr><th>Saison · Wo.</th><th>Gegner</th><th class="num">Zuschauer</th><th class="num">Tickets</th><th class="num">Gesamt (mit Gastro & Parken)</th><th class="num">pro Kopf</th></tr>' + log.map(function (g) { var o = st.clubs[g.opp]; return '<tr><td>' + g.s + ' · ' + g.w + '.</td><td>' + (o ? U.crest(o, 16) + ' ' + esc(o.short) : '–') + ' <span class="muted">' + compShort(g.comp) + '</span></td><td class="num">' + R.fmtNum(g.t) + '</td><td class="num">' + money(g.tk) + '</td><td class="num"><b>' + money(g.inc) + '</b></td><td class="num">' + (g.t ? money(Math.round(g.inc / g.t)) : '–') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted small">Die Einnahmen erscheinen hier ab dem nächsten Heimspiel.</p>') + '</div>';
    return h;
  };
  U.screens.stadionzuschauer = function () {
    var st = U.st, c = U.club(); if (R.stadium && c) R.stadium.ensure(c);
    var cap = E.capacity(c), hist = c.attendanceHist || [], avg = hist.length ? R.avg(hist) : 0, log = (c.attLog || []).filter(function (g) { return g.s === st.season; });
    var sold = log.filter(function (g) { return g.cap && g.t >= g.cap * 0.98; }).length, gAvg = log.length ? R.avg(log.map(function (g) { return g.g || 0; })) : 0;
    var h = hallHead(c, 'Zuschauer', 'users');
    h += '<div class="grid g4" style="margin-bottom:14px">' + U.ikpi('fans', 'Ø Zuschauer (Saison)', avg ? R.fmtNum(Math.round(avg)) : '–', '', U.fillBar(avg && cap ? avg / cap * 100 : 0)) + U.ikpi('gauge', 'Ø Auslastung', avg && cap ? Math.round(avg / cap * 100) + ' %' : '–') + U.ikpi('trophy', 'Zuschauerrekord', R.fmtNum(c.records.attendance || 0)) + U.ikpi('ticket', 'Ausverkauft', log.length ? sold + ' von ' + log.length : '–') + '</div>';
    // Balken je Heimspiel der Saison mit Kapazitätslinie
    var bars = '';
    if (hist.length) {
      var W = 640, H = 170, n = hist.length, bw = Math.max(6, Math.min(34, (W - 20) / n - 4)), mx = Math.max(cap, Math.max.apply(null, hist)) * 1.05, y = function (v) { return H - 18 - v / mx * (H - 30); };
      bars = '<svg class="att-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Zuschauer je Heimspiel">' + hist.map(function (v, i) { var x = 10 + i * (bw + 4), f = cap ? v / cap : 0, col = f >= 0.98 ? '#22c55e' : f >= 0.8 ? '#3b82f6' : f >= 0.6 ? '#f5b301' : '#ef4444'; return '<rect x="' + x + '" y="' + y(v) + '" width="' + bw + '" height="' + (H - 18 - y(v)) + '" rx="2" fill="' + col + '"><title>' + (i + 1) + '. Heimspiel: ' + R.fmtNum(v) + '</title></rect>'; }).join('') +
        '<line x1="6" x2="' + (W - 6) + '" y1="' + y(cap) + '" y2="' + y(cap) + '" stroke="#e5e7eb" stroke-dasharray="5 4" stroke-width="1.2"/><text x="' + (W - 8) + '" y="' + (y(cap) - 5) + '" text-anchor="end" font-size="11" fill="#cbd5e1">Kapazität ' + R.fmtNum(cap) + '</text></svg>' +
        '<div class="splan-legend small"><span><i style="background:#22c55e"></i>ausverkauft</span><span><i style="background:#3b82f6"></i>ab 80 %</span><span><i style="background:#f5b301"></i>ab 60 %</span><span><i style="background:#ef4444"></i>unter 60 %</span></div>';
    }
    h += '<div class="panel"><h2>' + U.lc('chart-column', 17) + ' Zuschauer je Heimspiel · Saison ' + st.season + '/' + String(st.season + 1).slice(2) + '</h2>' + (bars || '<p class="muted small">Noch keine Heimspiele in dieser Saison.</p>') + '</div>';
    var rows = (c.attLog || []).slice(-12).reverse();
    h += '<div class="grid g21" style="margin-top:14px"><div class="panel"><h2>Letzte Heimspiele</h2>' + (rows.length ? '<table class="t small"><tr><th>Saison · Wo.</th><th>Gegner</th><th class="num">Zuschauer</th><th class="num">Auslastung</th><th class="num">Gäste</th><th class="num">Zufriedenheit</th></tr>' + rows.map(function (g) { var o = st.clubs[g.opp], f = g.cap ? Math.round(g.t / g.cap * 100) : 0; return '<tr><td>' + g.s + ' · ' + g.w + '.</td><td>' + (o ? U.crest(o, 16) + ' ' + esc(o.short) : '–') + ' <span class="muted">' + compShort(g.comp) + '</span></td><td class="num">' + R.fmtNum(g.t) + '</td><td class="num ' + (f >= 98 ? 'pos' : f < 60 ? 'neg' : '') + '">' + f + ' %</td><td class="num">' + R.fmtNum(g.g || 0) + '</td><td class="num">' + (g.sat != null ? g.sat + '/100' : '–') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted small">Die Liste füllt sich ab dem nächsten Heimspiel.</p>') + '</div>';
    var gs = c.guestStats, seas = (c.attSeasons || []).slice(-8).reverse();
    h += '<div><div class="panel"><h2>Gästefans</h2>' + (gs ? '<div class="row between small"><span>Letztes Heimspiel</span><b>' + R.fmtNum(gs.last || 0) + ' Gäste</b></div><div class="row between small"><span>Nachfrage / Gästeplätze</span><b>' + R.fmtNum(gs.demand || 0) + ' / ' + R.fmtNum(gs.cap || 0) + '</b></div>' + (gs.short ? '<p class="small warn" style="margin-top:6px">Der Gästebereich war zu klein – im Hallenplan lassen sich weitere Gästeblöcke festlegen.</p>' : '') : '<p class="muted small">Noch keine Daten.</p>') + (log.length ? '<div class="row between small" style="margin-top:6px"><span>Ø Gäste diese Saison</span><b>' + R.fmtNum(Math.round(gAvg)) + '</b></div>' : '') + '</div>' +
      '<div class="panel" style="margin-top:14px"><h2>Saisonvergleich</h2>' + (seas.length ? '<table class="t small"><tr><th>Saison</th><th class="num">Ø</th><th class="num">Höchstwert</th><th class="num">Auslastung</th></tr>' + seas.map(function (x) { return '<tr><td>' + x.s + '/' + String(x.s + 1).slice(2) + ' <span class="muted">' + esc(D.leagueNames[x.lg] || '') + '</span></td><td class="num">' + R.fmtNum(x.avg) + '</td><td class="num">' + R.fmtNum(x.max) + '</td><td class="num">' + (x.cap ? Math.round(x.avg / x.cap * 100) + ' %' : '–') + '</td></tr>'; }).join('') + '</table>' : '<p class="muted small">Erscheint nach der ersten abgeschlossenen Saison.' + (c.avgAttendance ? ' Letzte Saison: Ø ' + R.fmtNum(Math.round(c.avgAttendance)) + '.' : '') + '</p>') + '</div></div></div>';
    h += '<p class="muted small" style="margin-top:10px">Ticketpreise und Prognosen für die kommenden Heimspiele findest du unter <a href="#" data-act="nav" data-s="stadionpreise">Halle › Preise</a>.</p>';
    return h;
  };
  U.acts.ticket = function (d, el) { if (!U.can('business')) return; U.club().tickets[d.k] = R.clamp(Math.round(+el.value || 1), 1, 5000); U.render(); };
  U.acts.stadiumPart = function (d) {
    var k = d.k; if (!k || !D.facilities[k]) return;
    if (R.stadium && R.stadium.has(U.club()) && E.PLAN_KEYS.indexOf(k) >= 0) { U.go('stadion', { tab: 'plan' }); return; }
    U.modal(D.facilities[k].name, U.facilityCard(k), '<button data-act="closeModal">Schließen</button>');
  };
  U.acts['nav-stadion'] = function () { U.go('stadion'); };

  // Hallenplan (Tribünenplan, Ausbauvorschau) und Hallenansicht: siehe ui_stadium.js

  // ---------- Vereinsstadt ----------
  U.screens.stadt = function () {
    var st = U.st, c = U.club();
    var keys = ['fanshop', 'restaurant', 'cafe', 'hotel', 'museum', 'eventhalle', 'erlebnis', 'gewerbe', 'solar', 'geschaeft'];
    var rev = 0, up = 0;
    keys.forEach(function (k) { rev += E.buildingRevenue(st, c, k); var l = E.level(c, k); up += l ? l.up : 0; });
    var h = '<h1 class="row" style="gap:10px">' + U.crest(c, 34) + 'Vereinsstadt</h1>' + U.roleNote('business') + '<div class="grid g4" style="margin-bottom:14px">' + U.ikpi('city', 'Einnahmen Betriebe', money(rev) + '/J.') + U.ikpi('debt', 'Betriebskosten', money(up) + '/J.') + U.ikpi('growth', 'Überschuss', money(rev - up) + '/J.', rev - up < 0 ? 'neg' : 'pos') + U.ikpi('energy', 'Energieersparnis', Math.round(E.energySave(c) * 100) + ' %') + '</div>';
    h += U.cityStage(st, c);
    h += '<div class="row" style="margin:12px 0"><label class="row"><input type="checkbox" data-chg="cityAuto"' + (c.cityAutoBuild ? ' checked' : '') + (U.can('business') ? '' : ' disabled') + '> Wirtschaftsbetriebe automatisch verwalten (KI baut rentable Betriebe selbstständig aus)</label>' +
      '<span class="muted small">Preisniveau:</span><div class="seg">' + ['Günstig', 'Normal', 'Gehoben'].map(function (l, i) { return '<button class="sm ' + ((c.cityPrice == null ? 1 : c.cityPrice) === i ? 'on' : '') + '" data-act="cityPrice" data-v="' + i + '"' + (U.can('business') ? '' : ' disabled') + '>' + l + '</button>'; }).join('') + '</div></div>';
    h += '<div class="panel tight" style="margin-bottom:14px">' + U.table('cityT', [
      { k: 'n', l: 'Betrieb', f: function (r) { return esc(r.n); } }, { k: 'lvl', l: 'Stufe', num: true, f: function (r) { return r.lvl + '/' + r.max + (U.isBuilding(c, r.id) ? ' ' + U.buildMark() : ''); } },
      { k: 'rev', l: 'Einnahmen/J.', num: true, f: function (r) { return money(r.rev); } }, { k: 'up', l: 'Kosten/J.', num: true, f: function (r) { return money(r.up); } },
      { k: 'net', l: 'Überschuss', num: true, f: function (r) { return '<span class="' + (r.net < 0 ? 'neg' : 'pos') + '">' + money(r.net) + '</span>'; } },
      { k: 'syn', l: 'Synergie', num: true, f: function (r) { return r.syn ? '+' + Math.round(r.syn * 100) + ' %' : '–'; } }
    ], keys.map(function (k) { var l = E.level(c, k), r = E.buildingRevenue(st, c, k); return { id: k, n: D.facilities[k].name, lvl: c.fac[k] || 0, max: D.facilities[k].levels.length - 1, rev: r, up: l ? l.up : 0, net: r - (l ? l.up : 0), syn: E.synergy(c, k) }; }), { click: 'cityPlotRow' }) + '</div>';
    h += '<h2>Sportliche Einrichtungen in der Vereinsstadt</h2><div class="grid g3">' + ['training', 'jugend', 'medizin'].map(function (k) { return U.facilityCard(k); }).join('') + '</div>';
    h += '<div class="help" style="margin-top:12px">Synergien (gedeckelt auf +30 %): Museum + Fanshop · Hotel + Eventhalle · Restaurant + VIP-Logen · U-Bahn + Museum · Parkhäuser + Eventhalle · Fan-Erlebniswelt + Fanshop. Nicht jede Investition ist automatisch rentabel – Erträge hängen von Fans, Erfolg und Auslastung ab.</div>';
    if (c.fac.museum > 0) h += U.museumPanel(c);
    return h;
  };
  U.acts.cityPlot = function (d) { var k = d.k; U.modal(D.facilities[k].name, U.facilityCard(k, { effect: k === 'museum' ? 'Das Museum dokumentiert automatisch die Vereinsgeschichte.' : '' }), '<button data-act="closeModal">Schließen</button>'); };
  U.acts.cityPlotRow = function (d) { U.acts.cityPlot({ k: d.id }); };
  U.acts.cityAuto = function (d, el) { U.club().cityAutoBuild = el.checked; U.toast(el.checked ? 'Die KI verwaltet jetzt die Wirtschaftsbetriebe.' : 'Automatik aus.'); };
  U.acts.cityPrice = function (d) { U.club().cityPrice = +d.v; U.render(); };
  U.museumPanel = function (c) {
    var h = '<div class="panel" style="margin-top:14px"><h2>🏛️ Vereinsmuseum – Chronik</h2><div class="grid g2"><div>';
    var items = c.history.filter(function (x) { return x.type !== 'saison' && x.type !== 'bau'; }).slice(-14).reverse();
    h += items.length ? items.map(function (x) { return '<div class="mus-item"><b>' + x.season + '</b> – ' + esc(x.text) + '</div>'; }).join('') : '<p class="muted">Die Geschichte wird noch geschrieben …</p>';
    h += '</div><div><h3>Rekorde</h3><table class="t small"><tr><td>Rekordtransfer (Kauf)</td><td>' + (c.records.transferIn ? esc(c.records.transferIn.name) + ' – ' + money(c.records.transferIn.fee) : '–') + '</td></tr><tr><td>Rekordtransfer (Verkauf)</td><td>' + (c.records.transferOut ? esc(c.records.transferOut.name) + ' – ' + money(c.records.transferOut.fee) : '–') + '</td></tr><tr><td>Zuschauerrekord</td><td>' + R.fmtNum(c.records.attendance) + '</td></tr><tr><td>Titel</td><td>' + c.titles.league + '× Meister, ' + c.titles.cup + '× Pokal, ' + c.titles.promo + '× Aufstieg</td></tr></table>';
    h += '<h3 style="margin-top:10px">Vereinslegenden</h3>' + (c.legends.length ? c.legends.slice(-8).map(function (l) { return '<div class="small">⭐ ' + esc(l.name) + ' – ' + l.apps + ' Spiele, ' + l.goals + ' Tore</div>'; }).join('') : '<p class="muted small">Noch keine Legenden.</p>');
    h += '<h3 style="margin-top:10px">Hallengeschichte</h3>' + (c.stadiumHist.length ? c.stadiumHist.slice(-6).map(function (s) { return '<div class="small">' + s.season + ': ' + esc(s.name) + '</div>'; }).join('') : '<p class="muted small">Noch keine Ausbauten.</p>');
    return h + '</div></div></div>';
  };

  // ---------- Bank & Finanzen ----------
  U.screens.bank = function () {
    var st = U.st, c = U.club(), can = U.can('business'), tab = U.p.tab || 'uebersicht';
    if (tab === 'bank') tab = 'kredit';
    var debt = E.debt(c), stocksV = E.portfolioValue(st, c, 'stocks'), cryptoV = E.portfolioValue(st, c, 'crypto'), net = c.cash + c.savings + stocksV + cryptoV - debt + (R.realty ? R.realty.portfolio(st, c).equity : 0);
    var h = '<div class="page-h"><div><h1>Bank &amp; Finanzen</h1><div class="page-sub">Vereinsbank ' + esc(c.city) + ' · Konto von ' + esc(c.name) + '</div></div><div class="row"><span class="pill ' + (net < 0 ? 'bad' : 'ok') + '">' + U.lc('wallet', 13) + 'Nettovermögen ' + money(net) + '</span></div></div>' + U.roleNote('business');
    h += '<div class="seg" style="margin-bottom:16px">' + [['uebersicht', 'Übersicht', 'landmark'], ['kredit', 'Kredite & Tagesgeld', 'piggy-bank'], ['aktien', 'Aktienmarkt', 'chart-line'], ['krypto', 'Kryptowährungen', 'bitcoin'], ['immo', 'Immobilien', 'building-2'], ['bilanz', 'Finanzbericht', 'receipt']].map(function (x) { return '<button class="' + (tab === x[0] ? 'on' : '') + '" data-act="tab" data-s="bank" data-tab="' + x[0] + '">' + U.lc(x[2], 15) + x[1] + '</button>'; }).join('') + '</div>';
    if (tab === 'uebersicht') {
      var lim = E.creditLimit(st, c), rate = E.loanRate(st, c);
      var row = function (ic, l, v, cls, sub, tone) { return '<div class="fin-row"><div class="ic-tile ' + (tone || '') + '">' + U.lc(ic, 19) + '</div><div class="fin-l"><span>' + l + '</span>' + (sub ? '<small>' + sub + '</small>' : '') + '</div><b class="' + (cls || '') + '">' + v + '</b></div>'; };
      // Das BANKDIREKTOR-Schild hängt als Messingschild in 3D an der Fassade (anklickbar, springt nicht mit)
      h += '<div class="bank-hero"><div class="panel tight bank-img">' + (R.s3d ? R.s3d.host('bank', { kind: 'bank', model: R.stadiumModel.build(c), cam: 'bank', labels: [], city: c.city, plaque: st.settings.cheatEnabled ? 'bankSign' : null, interactive: true, ratio: '16/10',
        fallback: '<div class="bank-fb">' + U.lc('landmark', 48) + '<b>Vereinsbank ' + esc(c.city) + '</b>' + (st.settings.cheatEnabled ? '<div class="director-sign static" data-act="bankSign">' + U.lc('landmark', 16) + ' VEREINSBANK</div>' : '') + '</div>' }) : '') + '</div>';
      h += '<div class="panel"><div class="panel-h"><h2>' + U.lc('landmark', 17) + ' Finanzstatus</h2><span class="muted small">' + esc(c.name) + '</span></div>' +
        row('wallet', 'Girokonto', '<span data-cash>' + money(c.cash) + '</span>', c.cash < 0 ? 'neg' : '', c.cash < 0 ? 'Dispozins 12 %' : '', c.cash < 0 ? 'bad' : '') +
        row('piggy-bank', 'Tagesgeld', money(c.savings), '', (st.savingsRate * 100).toFixed(2).replace('.', ',') + ' % Zins', 'ok') +
        row('chart-line', 'Wertpapiervermögen', money(stocksV), '', Object.keys(c.portfolio).filter(function (k) { return D.stocks.some(function (s) { return s.id === k; }); }).length + ' Positionen') +
        row('bitcoin', 'Kryptowährungen', money(cryptoV), '', 'hohe Schwankungen', 'warn') +
        row('credit-card', 'Kreditschulden', debt ? '−' + money(debt) : money(0), debt ? 'neg' : '', c.loans.length ? c.loans.length + ' Kredit(e)' : 'schuldenfrei', debt ? 'bad' : 'neutral') +
        '<div class="fin-total">' + row('gem', 'Nettofinanzvermögen', money(net), net < 0 ? 'neg' : 'pos', 'Konto + Tagesgeld + Depot − Kredite', net < 0 ? 'bad' : 'ok') + '</div>' +
        row('banknote', 'Freier Kreditrahmen', money(lim), '', 'Zinssatz für neue Kredite ' + (rate * 100).toFixed(1).replace('.', ',') + ' %', 'neutral') + '</div></div>';
      h += U.forecastPanel(st, c, false);
      var last = c.fin.season, inc = 0, exp = 0, weeks = Math.max(1, st.week);
      Object.keys(last).forEach(function (k) { if (['Kreditaufnahme', 'Tilgung', 'Kapitalanlagen'].indexOf(k) >= 0) return; if (last[k] > 0) inc += last[k]; else exp += last[k]; });
      h += '<div class="grid g21"><div class="panel"><div class="panel-h"><h2>' + U.lc('chart-line', 17) + ' Kontoverlauf</h2><span class="muted small">letzte ' + Math.min(40, (c.hist || []).length) + ' Wochen</span></div>' + U.lineChart(U.hist(c, 'cash', 40), { h: 130, color: c.cash < 0 ? '#E35E63' : '#18B979', zero: true, fmt: money, empty: 'Verlauf ab dem 2. Spieltag' }) + '</div>' +
        '<div class="panel"><h2>' + U.lc('receipt', 17) + ' Diese Saison</h2><div class="grid">' + U.ikpi('trending-up', 'Einnahmen', money(inc), 'pos') + U.ikpi('trending-down', 'Ausgaben', money(exp), 'neg') + U.ikpi('coins', 'Ø pro Woche', money((inc + exp) / weeks), U.moneyCls(inc + exp)) + '</div></div></div>';
    }
    if (tab === 'kredit') {
      var rate2 = E.loanRate(st, c), lim2 = E.creditLimit(st, c), zins = R.sum(c.loans, function (l) { return l.amount * l.rate; });
      var il = (c.interestLog || []).filter(function (x) { return x.s === st.season; });
      var avgRate = debt ? zins / debt : 0, bon = rate2 <= 0.045 ? ['sehr gut', 'ok'] : rate2 <= 0.065 ? ['solide', 'ok'] : rate2 <= 0.09 ? ['angespannt', 'warn'] : ['kritisch', 'bad'];
      var bank = '<img src="img/bank.jpg" alt="Vereinsbank">';
      h += '<div class="panel kr-hero"><div class="kr-img">' + bank + '</div><div class="kr-txt"><div class="vg-kicker" style="color:#18B979">PARTNER FÜR DEINEN VEREIN</div><h2>Investieren mit Weitblick.</h2><p class="muted">Kader verstärken. Halle und Infrastruktur ausbauen.<br>Den finanziellen Spielraum im Blick behalten.</p><span class="pill ' + bon[1] + '">Bonität: ' + bon[0] + '</span></div></div>';
      h += '<div class="grid g4" style="margin-bottom:16px">' + U.ikpi('wallet', 'Kontostand', money(c.cash), c.cash < 0 ? 'neg' : '', '<div class="small muted">Jederzeit verfügbar</div>') + U.ikpi('credit-card', 'Kreditschulden', money(debt), debt ? 'neg' : '', '<div class="small muted">' + (c.loans.length ? c.loans.length + (c.loans.length === 1 ? ' laufender Kredit' : ' laufende Kredite') : 'schuldenfrei') + '</div>') +
        U.ikpi('landmark', 'Kreditrahmen', money(lim2 + debt), '', '<div class="small muted">Davon frei: ' + money(lim2) + '</div>') + U.ikpi('percent', 'Zinslast / Jahr', money(zins), zins ? 'neg' : '', '<div class="small muted">' + (debt ? 'Gewichteter Zins: ' + (avgRate * 100).toFixed(2).replace('.', ',') + ' %' : 'Neuer Kredit: ' + (rate2 * 100).toFixed(1).replace('.', ',') + ' %') + '</div>') + '</div>';
      h += '<div class="grid g2"><div class="panel fin-card"><div class="panel-h"><h2>' + U.lc('credit-card', 17) + ' Kredite</h2><span class="pill ' + (debt ? 'bad' : 'ok') + '">' + (debt ? 'verschuldet' : 'schuldenfrei') + '</span></div>' +
        '<div class="fc-grid"><div><span>Aktuelle Kreditsumme</span><b class="' + (debt ? 'neg' : '') + '">' + money(debt) + '</b></div><div><span>Zinssatz (neu)</span><b>' + (rate2 * 100).toFixed(1).replace('.', ',') + ' %</b></div><div><span>Freier Kreditrahmen</span><b>' + money(lim2) + '</b></div><div><span>Zinsbelastung</span><b class="' + (zins ? 'neg' : '') + '">' + money(zins) + '<small>/J.</small></b></div></div>' +
        (c.loans.length ? '<table class="t small" style="margin-top:10px"><tr><th>Kredit</th><th class="num">Betrag</th><th class="num">Zins</th><th class="num">seit</th></tr>' + c.loans.map(function (l, i) { return '<tr><td>Kredit ' + (i + 1) + '</td><td class="num">' + money(l.amount) + '</td><td class="num">' + (l.rate * 100).toFixed(1).replace('.', ',') + ' %</td><td class="num">' + l.since + '</td></tr>'; }).join('') + '</table>' : '') +
        (can ? '<div class="fc-act"><label class="f">Gewünschter Betrag (€)<input type="number" id="loanAmt" placeholder="z. B. 250 Tsd." step="100000" data-pad data-mult data-money></label><div class="row"><button class="primary" data-act="loanTake">' + U.lc('plus', 15) + 'Kredit aufnehmen</button><button data-act="loanRepay">Teiltilgung</button><button class="ghost" data-act="loanRepayAll">Vollständig zurückzahlen</button></div></div>' : '') +
        '<p class="muted small">Der Zinssatz hängt von Bonität und Verschuldung ab. Ein negativer Kontostand kostet 12 % Dispozinsen. Hohe Überschuldung führt am Saisonende zu Punktabzug.</p></div>';
      h += '<div class="panel fin-card"><div class="panel-h"><h2>' + U.lc('piggy-bank', 17) + ' Tagesgeld</h2><span class="pill ok">' + (st.savingsRate * 100).toFixed(2).replace('.', ',') + ' % p. a.</span></div>' +
        '<div class="fc-grid"><div><span>Guthaben</span><b>' + money(c.savings) + '</b></div><div><span>Zinssatz (variabel)</span><b>' + (st.savingsRate * 100).toFixed(2).replace('.', ',') + ' %</b></div><div><span>Aufgelaufene Zinsen</span><b class="pos">' + money(c.interestAccrued || 0) + '</b><small>Gutschrift nach dem ' + E.nextInterestWeek(st) + '. Spieltag</small></div><div><span>Zinsen diese Saison</span><b class="pos">' + money(R.sum(il, function (x) { return x.a; })) + '</b><small>ca. ' + money(c.savings * st.savingsRate * E.INTEREST_MONTH / E.WEEKS) + ' pro Monat</small></div></div>' +
        (il.length ? '<table class="t small" style="margin-top:10px"><tr><th>Gutschrift</th><th class="num">Betrag</th></tr>' + il.slice(-5).reverse().map(function (x) { return '<tr><td>nach dem ' + x.w + '. Spieltag</td><td class="num pos">+' + money(x.a) + '</td></tr>'; }).join('') + '</table>' : '') +
        (can ? '<div class="fc-act"><label class="f">Betrag (€)<input type="number" id="savAmt" placeholder="z. B. 500.000" step="100000"></label><div class="row"><button class="primary" data-act="savIn">' + U.lc('plus', 15) + 'Geld einzahlen</button><button data-act="savOut">' + U.lc('minus', 15) + 'Geld auszahlen</button></div></div>' : '') +
        '<p class="muted small">Jederzeit verfügbar. Die Zinsen werden monatlich (alle ' + E.INTEREST_MONTH + ' Spielwochen) dem Girokonto gutgeschrieben.</p></div></div>';
    }
    if (tab === 'aktien' || tab === 'krypto') h += U.marketView(st, c, tab, can);
    if (tab === 'immo' && U.realtyPanel) h += U.realtyPanel(st, c);
    if (tab === 'bilanz') h += U.forecastPanel(st, c, true) + U.financeReport(c);
    return h;
  };
  // Aktien- und Kryptokarten (gleiches Designsystem; Krypto mit Volatilitätshinweis)
  var RANGES = [[26, '6 Mon.'], [52, '1 Jahr'], [104, '2 Jahre']];
  function chgOver(m, weeks) { var h = m.hist, n = Math.min(weeks, h.length - 1); var first = h[h.length - 1 - n]; return first ? (m.price / first - 1) * 100 : 0; }
  function pct(v) { return (v >= 0 ? '+' : '−') + Math.abs(v).toFixed(1).replace('.', ',') + ' %'; }
  U.marketView = function (st, c, tab, can, o) {
    E.ensureMarkets(st); o = o || {}; var ac = o.acts || { buy: 'assetBuy', sell: 'assetSell', detail: 'assetDetail' };
    var defs = tab === 'aktien' ? D.stocks : D.cryptos, mk = tab === 'aktien' ? st.market.stocks : st.market.crypto, range = U.p.range || 52, crypto = tab === 'krypto';
    var depot = 0, cost = 0; defs.forEach(function (sd) { var pf = c.portfolio[sd.id]; if (pf && mk[sd.id]) { depot += pf.qty * mk[sd.id].price; cost += pf.cost; } });
    var h = '<div class="mkt-head"><div class="help" style="margin:0;flex:1">' + U.lc(crypto ? 'triangle-alert' : 'info', 15) + ' ' + (crypto ? 'Fiktive Kryptowährungen – extrem schwankend: Kurssprünge, Crashs und Spekulationsblasen jederzeit möglich. Kein Echtgeld.' : 'Fiktiver Aktienmarkt – Kurse ändern sich wöchentlich, 0,5 % Gebühr pro Kauf/Verkauf. Börsencrashs kommen unregelmäßig und drücken alle Kurse.') + '</div>' +
      '<div class="mkt-depot"><span>Depotwert</span><b>' + money(depot) + '</b><em class="' + (depot - cost >= 0 ? 'pos' : 'neg') + '">' + (cost ? (depot - cost >= 0 ? '+' : '') + money(depot - cost) : '–') + '</em></div>' +
      '<div class="seg">' + RANGES.map(function (x) { return '<button class="sm ' + (range === x[0] ? 'on' : '') + '" data-act="chartRange" data-v="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</div></div><div class="mkt-grid">';
    defs.forEach(function (sd) {
      var m = mk[sd.id]; if (!m) return;
      var pf = c.portfolio[sd.id], hist = m.hist.slice(-range - 1), chg = chgOver(m, range), wk = chgOver(m, 1);
      var val = pf ? pf.qty * m.price : 0, buyIn = pf ? pf.cost / pf.qty : null;
      var bvb = sd.club ? E.bvbClub(st) : null, stake = sd.club ? E.bvbStake(st, c) : 0;
      if (sd.club && (o.noClub || !bvb || bvb.id === c.id)) return;
      var rl = { 26: '6 Monate', 52: '12 Monate', 104: '24 Monate' }[range];
      h += '<div class="panel mkt-card' + (sd.club ? ' club' : '') + '"><div class="mkt-top"><div class="mkt-name">' + (sd.club && bvb ? U.crest(bvb, 28) : '<div class="ic-tile ' + (crypto ? 'warn' : '') + '">' + U.lc(crypto ? 'coins' : 'factory', 18) + '</div>') + '<div><b>' + esc(sd.club && bvb ? bvb.name + ' (Aktie)' : sd.name) + '</b><span>' + sd.id + (crypto ? ' · Volatilität ' + (sd.vol > 0.2 ? 'extrem' : 'hoch') : '') + '</span></div></div>' +
        '<div class="mkt-price"><b>' + U.fmtPrice(m.price) + '</b><span class="' + (wk >= 0 ? 'pos' : 'neg') + '">' + pct(wk) + ' <small>Woche</small></span></div></div>' +
        U.priceChart(m, { range: range, buyIn: buyIn, h: 170 }) +
        '<div class="chart-meta"><span>' + rl + ': <b class="' + (chg >= 0 ? 'pos' : 'neg') + '">' + pct(chg) + '</b></span><span>Tief ' + U.fmtPrice(Math.min.apply(null, hist)) + ' · Hoch ' + U.fmtPrice(Math.max.apply(null, hist)) + '</span></div>' +
        (sd.club && bvb ? '<div style="margin-top:8px"><div class="row between small"><span>Ihr Anteil: <b>' + (stake * 100).toFixed(2).replace('.', ',') + ' %</b></span><span class="muted">Mehrheit ab 50 % · ' + R.fmtNum(sd.shares) + ' Aktien</span></div><div class="stake"><i style="width:' + Math.min(100, stake * 100) + '%"></i></div>' +
          (bvb.takenOverBy === c.id ? '<div class="small pos" style="margin-top:4px">Übernommen – der Verein steigt zum Saisonende ab.</div>' : '<div class="small muted" style="margin-top:4px">Mit der Aktienmehrheit übernehmen Sie alle Spieler und das Vermögen von ' + esc(bvb.short) + ' – der Verein muss zwangsweise absteigen. Große Käufe treiben den Kurs. Mehrheit bei aktuellem Kurs: ca. ' + money(Math.max(0, sd.shares * 0.5001 - (pf ? pf.qty : 0)) * m.price) + '.</div>') + '</div>' : '') +
        '<div class="mkt-hold"><div><span>Bestand</span><b>' + (pf ? R.fmtNum(pf.qty) : '–') + '</b></div><div><span>Depotwert</span><b>' + (pf ? money(val) : '–') + '</b></div><div><span>Gewinn/Verlust</span><b class="' + (pf ? (val - pf.cost >= 0 ? 'pos' : 'neg') : '') + '">' + (pf ? (val - pf.cost >= 0 ? '+' : '') + money(val - pf.cost) : '–') + '</b></div><div><span>Einstieg Ø</span><b>' + (pf ? U.fmtPrice(buyIn) : '–') + '</b></div></div>' +
        (can ? (function () {
          var eur = U.p.tradeMode !== 'qty', maxQ = Math.floor(Math.max(0, c.cash) / (m.price * 1.005));
          return '<div class="mkt-act"><div class="seg seg-xs"><button class="sm ' + (eur ? '' : 'on') + '" data-act="tradeMode" data-v="qty">Stück</button><button class="sm ' + (eur ? 'on' : '') + '" data-act="tradeMode" data-v="eur">€</button></div>' +
            '<input type="number" id="q_' + sd.id + '" placeholder="' + (eur ? 'Betrag in €' : 'Stück') + '" min="1" data-pad data-mult' + (eur ? ' data-money' : '') + '>' +
            '<button class="sm primary" data-act="' + ac.buy + '" data-k="' + sd.id + '">Kaufen</button><button class="sm" data-act="' + ac.sell + '" data-k="' + sd.id + '"' + (pf ? '' : ' disabled') + '>Verkaufen</button><button class="sm ghost" data-act="' + ac.detail + '" data-k="' + sd.id + '" data-t="' + tab + '"' + (o.w ? ' data-w="' + o.w + '"' : '') + '>Details</button>' +
            '<span class="muted small">max. ' + (eur ? money(Math.max(0, c.cash)) : R.fmtNum(maxQ) + ' Stück') + '</span></div>';
        })() : '') + '</div>';
    });
    return h + '</div>';
  };
  // Detailansicht eines Wertpapiers: alle Zeiträume, großer Chart
  U.acts.assetDetail = function (d) {
    var st = U.st, c = d.w === 'pc' && R.pf ? R.pf.wallet(st) : U.club(), crypto = d.t === 'krypto', mk = crypto ? st.market.crypto : st.market.stocks, m = mk[d.k], sd = (crypto ? D.cryptos : D.stocks).filter(function (x) { return x.id === d.k; })[0], pf = c.portfolio[d.k];
    var h = '<div class="mkt-price" style="margin-bottom:10px"><b style="font-size:26px">' + U.fmtPrice(m.price) + '</b></div><div class="pp-kpis">' + RANGES.concat([[1, '1 Woche']]).map(function (x) { var v = chgOver(m, x[0]); return '<div><span>' + x[1] + '</span><b class="' + (v >= 0 ? 'pos' : 'neg') + '">' + pct(v) + '</b></div>'; }).join('') +
      '<div><span>Bestand</span><b>' + (pf ? R.fmtNum(pf.qty) : '–') + '</b></div><div><span>Depotwert</span><b>' + (pf ? money(pf.qty * m.price) : '–') + '</b></div></div><div class="sub-h">Kursverlauf 2 Jahre</div>' + U.priceChart(m, { range: 104, buyIn: pf ? pf.cost / pf.qty : null, h: 220 }) +
      '<p class="muted small">Alle Kurse stammen aus der gespeicherten Marktsimulation und ändern sich nur mit den Spielwochen.</p>';
    U.drawer(esc(sd ? sd.name : d.k) + ' <span class="muted small">' + d.k + '</span>', h, '<button class="ghost" data-act="closeModal">Schließen</button>');
  };
  // Bilanzprognose bis Saisonende (Controlling): Werte aus E.forecast, nachvollziehbare Rechnung
  var FC_IC = { 'Eintrittsgelder': 'ticket', 'TV-Gelder': 'zap', 'Sponsoren': 'handshake', 'Sponsorenboni': 'handshake', 'Hallengastronomie': 'utensils', 'Parkgebühren': 'circle-parking', 'Prämien': 'trophy', 'Zinserträge': 'piggy-bank', 'Spielergehälter': 'shirt', 'Trainer & Personal': 'users', 'Rechtsberatung': 'scale', 'Rechtskosten': 'scale', 'Verwaltung & Budgets': 'briefcase', 'Unterhalt Anlagen': 'hammer', 'Kreditzinsen': 'credit-card', 'Nachwuchsgehälter': 'graduation-cap' };
  U.finIcon = function (k) {
    if (FC_IC[k]) return FC_IC[k];
    if (/stadt|shop|hotel|museum|café|cafe|restaurant|event|gewerbe/i.test(k)) return 'building-2';
    if (/merch/i.test(k)) return 'store'; if (/zins|kredit/i.test(k)) return 'credit-card'; if (/gehalt|lohn/i.test(k)) return 'users'; if (/bau|unterhalt/i.test(k)) return 'hammer'; if (/medizin/i.test(k)) return 'stethoscope'; if (/jugend|nachwuchs/i.test(k)) return 'graduation-cap'; if (/transfer|ablöse/i.test(k)) return 'arrow-left-right';
    return 'circle-dollar-sign';
  };
  U.forecastPanel = function (st, c, full) {
    var f = E.forecast(st, c);
    var pastE = (c.hist || []).filter(function (x) { return x.s === st.season && x.cash != null; });
    var past = pastE.map(function (x) { return x.cash; }), pastW = pastE.map(function (x) { return x.w; });
    if (past.length && Math.abs(past[past.length - 1] - c.cash) > 1) { past.push(c.cash); pastW.push(st.week); }
    var diff = f.endCash - c.cash;
    var h = '<div class="panel forecast" style="margin-bottom:16px"><div class="panel-h"><h2>' + U.lc('chart-line', 17) + ' Bilanzprognose bis Saisonende</h2><span class="muted small">' +
      (f.weeksLeft ? 'noch ' + f.weeksLeft + ' Spielwochen · ' + f.homeGames + ' Heimspiele' : 'Saison beendet') + '</span></div>';
    h += '<div class="grid g4" style="margin-bottom:12px">' +
      U.ikpi('wallet', 'Kontostand heute', money(c.cash), U.moneyCls(c.cash)) +
      U.ikpi('trending-up', 'Erwartete Einnahmen', '+' + money(f.income), 'pos') +
      U.ikpi('trending-down', 'Erwartete Ausgaben', money(f.expense), 'neg') +
      U.ikpi(f.endCash < 0 ? 'triangle-alert' : 'flag', 'Kontostand Saisonende', money(f.endCash), f.endCash < 0 ? 'neg' : '', '<div class="small ' + (diff < 0 ? 'neg' : 'pos') + '">' + (diff >= 0 ? '+' : '') + money(diff) + ' gegenüber heute</div>') + '</div>';
    // Unsicherheit: wächst mit der Wurzel der Restwochen (Schwankung der Spieltagseinnahmen)
    var gate = (f.lines['Eintrittsgelder'] || 0) + (f.lines['Hallengastronomie'] || 0) + (f.lines['Parkgebühren'] || 0), sigma = f.homeGames ? gate / f.homeGames * 0.18 : 0;
    h += U.liqChart(past, pastW, f.path, { h: full ? 230 : 180, from: f.from, sigma: sigma, seasonEnd: f.seasonEnd });
    h += '<div class="fc-eq"><span>Heute <b>' + money(c.cash) + '</b></span><i>+</i><span>Einnahmen <b class="pos">' + money(f.income) + '</b></span><i>−</i><span>Ausgaben <b class="neg">' + money(-f.expense) + '</b></span><i>=</i><span>Saisonende <b class="' + (f.endCash < 0 ? 'neg' : '') + '">' + money(f.endCash) + '</b></span></div>';
    if (f.endCash < 0) h += '<div class="msg-warn small" style="margin-top:8px">' + U.lc('triangle-alert', 15) + ' Ohne Gegenmaßnahmen rutscht das Konto bis Saisonende ins Minus – Dispozinsen (12 %) und am Saisonende Punktabzug drohen.</div>';
    if (full) {
      var keys = Object.keys(f.lines).filter(function (k) { return Math.round(f.lines[k]) !== 0; });
      var inc = keys.filter(function (k) { return f.lines[k] > 0; }).sort(function (a, b) { return f.lines[b] - f.lines[a]; });
      var exp = keys.filter(function (k) { return f.lines[k] < 0; }).sort(function (a, b) { return f.lines[a] - f.lines[b]; });
      var mx = Math.max(f.income, -f.expense) || 1;
      h += '<div class="grid g2" style="margin-top:14px"><div class="fc-col"><div class="fc-col-h"><span>' + U.lc('trending-up', 16) + 'Noch zu erwartende Einnahmen</span><b class="pos">' + money(f.income) + '</b></div>' + U.hbars(inc.map(function (k) { return { k: k, v: f.lines[k] }; }), mx, 'var(--ok)', true) + '</div>' +
        '<div class="fc-col"><div class="fc-col-h"><span>' + U.lc('trending-down', 16) + 'Noch zu erwartende Ausgaben</span><b class="neg">' + money(f.expense) + '</b></div>' + U.hbars(exp.map(function (k) { return { k: k, v: f.lines[k] }; }), mx, 'var(--bad)', true) + '</div></div>';
      // Einmalige Investitionen getrennt von laufenden Kosten
      var once = ['Bauprojekte', 'Transferausgaben', 'Handgelder', 'Abfindungen'].map(function (k) { return [k, (c.fin.season || {})[k] || 0]; }).filter(function (x) { return Math.round(x[1]) !== 0; });
      var jobs = (c.construction || []).length + ((c.stadium && c.stadium.jobs) || []).length;
      h += '<div class="fc-once"><div class="sub-h" style="margin-top:14px">Einmalige Investitionen (bereits gebucht, nicht in der Prognose)</div>' + (once.length ? '<div class="fc-once-row">' + once.map(function (x) { return '<span>' + U.lc(U.finIcon(x[0]), 14) + esc(x[0]) + ' <b class="neg">' + money(x[1]) + '</b></span>'; }).join('') + '</div>' : '<div class="muted small">In dieser Saison noch keine.</div>') +
        (jobs ? '<div class="muted small" style="margin-top:6px">' + jobs + ' laufende Bauprojekt(e): Baukosten wurden beim Baustart bezahlt; höhere laufende Kosten wirken erst nach Fertigstellung.</div>' : '') + '</div>';
      h += '<p class="muted small" style="margin-top:10px">Hochrechnung mit den aktuellen Gehältern, Sponsoren, Eintrittspreisen und Gegnern; Liga-Prämie und Sponsorenboni nach aktuellem Tabellenplatz (' + f.pos + '.). Nicht enthalten: Pokalspiele, Transfers, neue Bauprojekte und Kursänderungen bei Aktien/Krypto. Das Band um die Prognose zeigt die übliche Schwankung der Zuschauereinnahmen.</p>';
    } else h += '<div class="row between small" style="margin-top:8px"><span class="muted">Einnahmen, Ausgaben und Details im Finanzbericht</span><button class="sm" data-act="tab" data-s="bank" data-tab="bilanz">Finanzbericht ' + U.lc('chevron-right', 14) + '</button></div>';
    return h + '</div>';
  };
  U.acts.chartRange = function (d) { U.p.range = +d.v; U.render(); };
  // Kursdiagramm: Fläche, Linie, Achsen, Einstiegslinie, Crash-/Übernahme-Markierungen
  U.priceChart = function (m, o) {
    o = o || {}; var W_ = 560, H = o.h || 170, L = 58, Rr = 10, T = 12, B = 22;
    // Tageskurse (5 je Spielwoche), falls vorhanden – sonst Wochenkurse
    var TK = m.ticks && m.ticks.length === m.hist.length * E.TICKS ? E.TICKS : 1, all = TK > 1 ? m.ticks : m.hist;
    var weeks = Math.min(o.range || 52, m.hist.length), off = Math.max(0, all.length - weeks * TK), hist = all.slice(off);
    if (TK > 1 && Math.abs(hist[hist.length - 1] - m.price) > 1e-9) hist = hist.concat([m.price]); // Kursänderung durch eigene Käufe
    if (hist.length < 2) hist = [hist[0] || m.price, m.price];
    var vals = hist.concat(o.buyIn ? [o.buyIn] : []), mn = Math.min.apply(null, vals), mx = Math.max.apply(null, vals);
    if (mx - mn < mx * 0.02) { mx *= 1.01; mn *= 0.99; }
    var pad = (mx - mn) * 0.08; mn = Math.max(0, mn - pad); mx += pad; // Kurse nie unter 0
    var x = function (i) { return L + (W_ - L - Rr) * i / Math.max(1, hist.length - 1); }, y = function (v) { return T + (H - T - B) * (1 - (v - mn) / (mx - mn)); };
    var up = hist[hist.length - 1] >= hist[0], col = up ? '#18B979' : '#E35E63', id = 'pc' + Math.floor(Math.random() * 1e9);
    var pts = hist.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    var svg = '<svg viewBox="0 0 ' + W_ + ' ' + H + '"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".35"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>';
    for (var g = 0; g <= 3; g++) { var gv = mn + (mx - mn) * g / 3, gy = y(gv); svg += '<line x1="' + L + '" y1="' + gy.toFixed(1) + '" x2="' + (W_ - Rr) + '" y2="' + gy.toFixed(1) + '" stroke="#22365A" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (gy + 4).toFixed(1) + '" font-size="12.5" fill="#9CAFC9" text-anchor="end">' + U.fmtPrice(gv).replace(' €', '') + '</text>'; }
    var n = hist.length; [[0, 'vor ' + weeks + ' Wo.'], [Math.floor((n - 1) / 2), ''], [n - 1, 'heute']].forEach(function (t) { if (t[1]) svg += '<text x="' + x(t[0]).toFixed(1) + '" y="' + (H - 5) + '" font-size="12" fill="#9fb0d0" text-anchor="' + (t[0] === 0 ? 'start' : 'end') + '">' + t[1] + '</text>'; });
    svg += '<polygon points="' + x(0).toFixed(1) + ',' + (H - B) + ' ' + pts + ' ' + x(n - 1).toFixed(1) + ',' + (H - B) + '" fill="url(#' + id + ')"/><polyline points="' + pts + '" fill="none" stroke="' + col + '" stroke-width="' + (TK > 1 ? 1.6 : 2) + '" stroke-linejoin="round"/>';
    if (o.buyIn) { var by = y(o.buyIn); svg += '<line x1="' + L + '" y1="' + by.toFixed(1) + '" x2="' + (W_ - Rr) + '" y2="' + by.toFixed(1) + '" stroke="#fbbf24" stroke-width="1.5" stroke-dasharray="5 4"/><text x="' + (L + 4) + '" y="' + (by - 4).toFixed(1) + '" font-size="12" fill="#fbbf24">Ihr Einstieg ' + U.fmtPrice(o.buyIn) + '</text>'; }
    (m.marks || []).forEach(function (k) { var i = k.i * TK + TK - 1 - off; if (i < 0 || i >= n) return; var mx_ = x(i), my = y(hist[i]); svg += '<circle cx="' + mx_.toFixed(1) + '" cy="' + my.toFixed(1) + '" r="4.5" fill="#ef4444" stroke="#fff" stroke-width="1.5"/><text x="' + mx_.toFixed(1) + '" y="' + Math.min(H - B - 4, my + 16).toFixed(1) + '" font-size="12" font-weight="700" fill="#fca5a5" text-anchor="middle">' + esc(k.t) + '</text>'; });
    svg += '<circle cx="' + x(n - 1).toFixed(1) + '" cy="' + y(hist[n - 1]).toFixed(1) + '" r="4" fill="' + col + '"/>';
    var step = Math.max(1, Math.round(n / 52)), zw = (W_ - L - Rr) / Math.max(1, n - 1) * step;
    for (var ti = 0; ti < n; ti += step) { var wAgo = Math.round((n - 1 - ti) / TK); svg += '<rect class="tipzone" data-tip="' + (wAgo ? 'vor ' + wAgo + ' Wo.' : 'heute') + ': ' + esc(U.fmtPrice(hist[ti])) + '" x="' + (x(ti) - zw / 2).toFixed(1) + '" y="' + T + '" width="' + zw.toFixed(1) + '" height="' + (H - T - B) + '" fill="transparent"/>'; }
    svg += '</svg>';
    return '<div class="chart-box">' + svg + '</div>';
  };
  U.fmtPrice = function (p) { return p >= 100 ? R.fmtNum(p) + ' €' : p >= 1 ? p.toFixed(2).replace('.', ',') + ' €' : p >= 0.001 ? p.toFixed(4).replace('.', ',') + ' €' : p.toPrecision(2).replace('.', ',') + ' €'; };
  U.financeReport = function (c) {
    function block(fin, title) {
      if (!fin) return '<div class="panel"><h2>' + title + '</h2>' + U.empty('receipt', 'Noch keine Daten.') + '</div>';
      var keys = Object.keys(fin).filter(function (k) { return Math.round(fin[k]) !== 0; });
      var inc = keys.filter(function (k) { return fin[k] > 0; }).sort(function (a, b) { return fin[b] - fin[a]; }), exp = keys.filter(function (k) { return fin[k] < 0; }).sort(function (a, b) { return fin[a] - fin[b]; });
      var ti = R.sum(inc, function (k) { return fin[k]; }), te = R.sum(exp, function (k) { return fin[k]; });
      var mx = Math.max(ti, -te) || 1;
      return '<div class="panel"><div class="panel-h"><h2>' + U.lc('receipt', 17) + ' ' + title + '</h2><b class="' + (ti + te < 0 ? 'neg' : 'pos') + '">Saldo ' + money(ti + te) + '</b></div>' +
        '<div class="fin-split"><div style="flex:' + Math.max(1, ti) + ';background:var(--ok)"></div><div style="flex:' + Math.max(1, -te) + ';background:var(--bad)"></div></div>' +
        '<div class="fc-col-h" style="margin-top:12px"><span>' + U.lc('trending-up', 16) + 'Einnahmen</span><b class="pos">' + money(ti) + '</b></div>' + U.hbars(inc.map(function (k) { return { k: k, v: fin[k] }; }), mx, 'var(--ok)', true) +
        '<div class="fc-col-h" style="margin-top:14px"><span>' + U.lc('trending-down', 16) + 'Ausgaben</span><b class="neg">' + money(te) + '</b></div>' + U.hbars(exp.map(function (k) { return { k: k, v: fin[k] }; }), mx, 'var(--bad)', true) + '</div>';
    }
    return '<div class="grid g2">' + block(c.fin.season, 'Laufende Saison') + block(c.fin.last, 'Vorsaison') + '</div>';
  };
  // Spielerkarriere: kleine Beträge, höchstens 200.000 € – und das nur sehr selten
  U.pcCheatAmount = function () {
    var x = Math.random(), r = function (a, b, s) { return Math.round((a + Math.random() * (b - a)) / s) * s; };
    return x < 0.6 ? r(5000, 20000, 500) : x < 0.88 ? r(20000, 50000, 1000) : x < 0.98 ? r(50000, 100000, 5000) : x < 0.996 ? r(100000, 150000, 10000) : 200000;
  };
  U.acts.bankSign = function () {
    // Im Spielermodus landet das Geld auf dem Privatkonto (Pseudo-Verein 'PCW'), sonst beim Verein
    var st = U.st, pcw = st.pc && R.pc && R.pc.active && R.pc.active(st) && R.pf, acct = pcw ? R.pf.wallet(st) : U.club(), r = E.bankCheat(st, acct, undefined, pcw ? U.pcCheatAmount() : 0);
    if (!r) return;
    if (pcw) { st.pc.cash = acct.cash; if (U.autosave) U.autosave(); U.render(); }
    var el = document.querySelector('.director-sign');
    if (el) { el.classList.remove('wobble'); void el.offsetWidth; el.classList.add('wobble'); }
    U.renderTop();
    if (U.cheatSessionSt !== st) {
      // erster Klick dieser Sitzung: Spruch
      U.cheatSessionSt = st;
      U.modal(U.lc('lock', 16) + ' Geheimer Buchhaltungskeller', r.lines.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '<p class="pos"><b>+' + money(r.paid) + '</b> wurden ' + (pcw ? 'deinem Privatkonto' : 'Ihrem Vereinskonto') + ' gutgeschrieben.</p><p class="muted small">Jeder weitere Klick aufs Schild bringt einen zufälligen Betrag ' + (pcw ? 'zwischen 5.000 € und 200.000 € (große Beträge sehr selten).' : 'zwischen 50.000 € und 2,5 Mio. € (je höher, desto seltener).') + (r.first ? ' Dieser Spielstand ist jetzt als „mit Cheat“ markiert. Der Cheat kann in den Einstellungen deaktiviert werden.' : '') + '</p>', '<button class="primary" data-act="closeModal">Danke, Herr Buchungsfehler!</button>');
    } else {
      U.toast(((pcw ? r.paid >= 200000 : r.jackpot) ? '🎰 JACKPOT! ' : r.paid >= 1000000 ? '💰 ' : '') + '+' + money(r.paid) + ' · Kontostand ' + money(acct.cash));
      var k = document.querySelector('#main [data-cash]'); if (k) k.textContent = money(acct.cash);
    }
  };
  function amt(id) { var el = document.getElementById(id); return el ? +el.value || 0 : 0; }
  U.acts.loanTake = function () { var r = E.takeLoan(U.st, U.club(), amt('loanAmt')); U.toast(r.ok ? 'Kredit aufgenommen (' + (r.rate * 100).toFixed(1) + ' %)' : r.why); U.render(); };
  U.acts.loanRepay = function () { var r = E.repayLoan(U.st, U.club(), amt('loanAmt')); U.toast(r.ok ? 'Getilgt: ' + money(r.amount) : r.why); U.render(); };
  U.acts.loanRepayAll = function () { var r = E.repayLoan(U.st, U.club(), 1e15); U.toast(r.ok ? 'Getilgt: ' + money(r.amount) : r.why); U.render(); };
  U.acts.savIn = function () { U.toast(E.deposit(U.club(), amt('savAmt')) ? 'Eingezahlt.' : 'Nicht möglich.'); U.render(); };
  U.acts.savOut = function () { U.toast(E.withdraw(U.club(), amt('savAmt')) ? 'Ausgezahlt.' : 'Nicht möglich.'); U.render(); };
  // Ordergröße: Stückzahl oder Eurobetrag (wird in ganze Stück umgerechnet, inkl. 0,5 % Gebühr beim Kauf)
  function orderQty(st, c, k, sell) {
    var v = amt('q_' + k); if (U.p.tradeMode === 'qty') return v;
    var price = E.price(st, k); if (!price || !v) return 0;
    return Math.floor(v / (price * (sell ? 1 : 1.005)));
  }
  // Wechsel Stück/€: eingetragene Werte bleiben stehen
  U.acts.tradeMode = function (d) {
    var keep = {}; Array.prototype.forEach.call(document.querySelectorAll('#main input[id^="q_"]'), function (el) { if (el.value !== '') keep[el.id] = el.value; });
    U.p.tradeMode = d.v; U.render();
    Object.keys(keep).forEach(function (id) { var el = document.getElementById(id); if (el) el.value = keep[id]; });
  };
  U.acts.assetBuy = function (d) {
    var st = U.st, c = U.club(), q = orderQty(st, c, d.k, false);
    if (U.p.tradeMode !== 'qty' && amt('q_' + d.k) && !q) { U.toast('Betrag reicht nicht für ein Stück'); return; }
    var r = E.buyAsset(st, c, d.k, q); U.toast(r.ok ? 'Gekauft: ' + R.fmtNum(r.qty || q) + ' Stück für ' + money(r.cost) : r.why); U.render();
    var bv = d.k === 'BVB' ? E.bvbClub(st) : null;
    if (r.ok && r.takeover && bv && !bv.takenOverBy) {
      var n = W.squad(st, bv.id).length + W.youthOf(st, bv.id).length;
      U.modal('🟡 Aktienmehrheit erreicht!', '<div class="row" style="gap:16px;flex-wrap:nowrap">' + U.crest(bv, 80) + '<div><p>Sie besitzen jetzt <b>' + (E.bvbStake(st, c) * 100).toFixed(1).replace('.', ',') + ' %</b> der Aktien von <b>' + esc(bv.name) + '</b>.</p><p>Bei einer Übernahme wechseln alle <b>' + n + ' Spieler</b> und das Vereinsvermögen (<b>' + money(Math.max(0, bv.cash + bv.savings)) + '</b>) zu ' + esc(c.name) + '. ' + esc(bv.short) + ' muss zum Saisonende zwangsweise absteigen.</p></div></div>',
        '<button data-act="closeModal">Noch nicht</button><button class="primary" data-act="bvbTakeover">Übernahme durchführen</button>');
    }
  };
  U.acts.bvbTakeover = function () {
    var r = E.takeoverBVB(U.st, U.club()); U.closeModal();
    if (!r.ok) { U.toast(r.why); return; }
    if (U.autosave) U.autosave(); U.render();
    U.modal('Übernahme abgeschlossen', '<p>' + r.players + ' Spieler und ' + money(r.cash) + ' gehören jetzt Ihrem Verein. ' + esc(r.club.short) + ' steigt zum Saisonende zwangsweise ab.</p><p class="muted small">Tipp: Ihr Kader ist jetzt riesig – unter „Mannschaft“ und auf dem Transfermarkt können Sie Spieler verkaufen.</p>', '<button class="primary" data-act="closeModal">Weiter</button>');
  };
  U.acts.assetSell = function (d) {
    var st = U.st, c = U.club(), raw = amt('q_' + d.k), q = orderQty(st, c, d.k, true);
    if (U.p.tradeMode !== 'qty' && raw && !q) { U.toast('Betrag reicht nicht für ein Stück'); return; }
    if (!raw) { var pf = c.portfolio[d.k]; U.confirm('Alles verkaufen?', 'Sie haben keine Menge eingegeben. Die gesamte Position (' + R.fmtNum(pf ? pf.qty : 0) + ' Stück) verkaufen?', function () { sellNow(1e12); }); return; }
    sellNow(q);
    function sellNow(n) { var r = E.sellAsset(st, c, d.k, n); U.toast(r.ok ? 'Verkauft: ' + money(r.revenue) + ' (' + (r.profit >= 0 ? '+' : '') + money(r.profit) + ')' : r.why); U.render(); }
  };
})(RFM);
