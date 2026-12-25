// Privatleben 2.0 – Oberfläche: Partnerkarte in „Mein Leben“ (reden, Aktivitäten, Zukunft, Vorhaben, Neuigkeiten),
// gleichbleibendes Porträt aus dem Aussehen der Person, stimmungsabhängige Szenenbilder (Begrüßung, entspannt, romantisch,
// nachdenklich, Meinungsverschiedenheit, Versöhnung, gemeinsamer Erfolg, Abschied). Gemeinsam für beide Sportarten.
(function (R) {
  var U = R.ui, L = R.life, P = L && L.pt, C = R.pc; if (!U || !P) return;
  var esc = R.esc, money = R.fmtMoney;
  function fn(x) { return x ? String(x.name).split(' ')[0] : ''; }
  function tick(st) { return st.tick || 0; }

  if (typeof document !== 'undefined' && !document.getElementById('pt-style')) {
    var css = document.createElement('style'); css.id = 'pt-style';
    css.textContent = [
      '.pt-head{display:flex;gap:12px;align-items:center}.pt-head h3{margin:0}.pt-por{flex:0 0 auto;border-radius:50%;overflow:hidden;background:var(--panel2);border:1px solid var(--line)}.pt-por svg{display:block}',
      '.lf-who .av.pt{padding:0;overflow:hidden}.lf-who .av.pt svg{width:44px;height:44px}',
      '.pt-sec{margin-top:10px}.pt-sec h4{margin:0 0 6px;font-size:13px;color:var(--muted)}',
      '.pt-acts{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px}.pt-acts button{text-align:left;display:flex;flex-direction:column;gap:2px}.pt-acts button span{font-size:11px;opacity:.75}',
      '.pt-feed{list-style:none;padding:0;margin:0}.pt-feed li{padding:4px 0;border-bottom:1px solid var(--line);font-size:13px}.pt-feed li:last-child{border-bottom:0}.pt-feed .w{color:var(--muted);font-size:11px;margin-right:6px}',
      '.pt-know{display:flex;flex-wrap:wrap;gap:4px}.pt-know span{font-size:11px;padding:2px 8px;border-radius:99px;background:var(--panel2);border:1px solid var(--line)}',
      '.pt-mode{display:flex;gap:4px;align-items:center;font-size:12px}',
      '.pt-ph{position:relative;display:block;overflow:hidden;border-radius:50%}.pt-ph svg,.pt-ph img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block}',
      '.lf-pair{display:flex;justify-content:center}.lf-pair img{display:block;width:min(360px,42vh,100%);height:auto;aspect-ratio:1/1;object-fit:contain;border-radius:10px}.lf-pair-cap .cap{position:static!important;background:none!important;color:inherit!important;padding:8px 2px 0!important;display:flex;justify-content:space-between;gap:8px;font-weight:800}.lf-pair-cap .cap span{font-size:12px;font-weight:600;opacity:.7}',
      '.lf-img{position:relative}.pt-inset{position:absolute!important;left:12px;bottom:40px;top:auto!important;width:62px!important;height:62px!important;border-radius:50%;border:3px solid #fff;box-shadow:0 4px 14px rgba(0,0,0,.35);overflow:hidden;background:#cbd5e1;line-height:0;z-index:3}.pt-inset .pt-ph,.pt-inset svg,.pt-inset img{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;object-fit:cover}',
      '.pt-zoomable{cursor:zoom-in}.pt-zoom{position:fixed;inset:0;z-index:9999;background:rgba(2,6,23,.82);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;cursor:zoom-out;padding:16px}.pt-zoom img,.pt-zoom svg{max-width:min(92vw,560px);max-height:78vh;width:auto;height:auto;border-radius:14px;box-shadow:0 12px 40px rgba(0,0,0,.5);background:#1e293b}.pt-zoom svg{width:min(80vw,420px);height:min(80vw,420px)}.pt-zoom .cap{color:#fff;font-weight:600;font-size:15px;text-align:center}',
      '.pt-banner{margin:0 0 10px}.pt-banner img{display:block;width:100%;max-height:260px;object-fit:cover;object-position:center 30%;border-radius:10px;cursor:zoom-in}'
    ].join('');
    document.head.appendChild(css);
  }

  // ---------- Profilbilder per Klick vergrößern ----------
  if (typeof document !== 'undefined' && !U._ptZoom) {
    U._ptZoom = true;
    var ZSEL = '.pt-por, .av.pt, .pt-inset, .lf-pair, .pt-banner, .lf-who .av, .pt-ph';
    document.addEventListener('click', function (ev) {
      var z = document.querySelector('.pt-zoom'); if (z) { z.remove(); ev.stopPropagation(); ev.preventDefault(); return; }
      var t = ev.target; if (!t || !t.closest) return; var el = t.closest(ZSEL); if (!el || t.closest('button, a, [data-act]')) return;
      var img = el.querySelector('img'), svg = el.querySelector('svg'), src = img && img.getAttribute('src'), alt = (img && img.getAttribute('alt')) || el.getAttribute('title') || '';
      if (!src && !svg) return;
      if (!alt) { var who = el.closest('.lf-who, .pt-head, .cx-row'); var b = who && who.querySelector('b, h3'); alt = b ? b.textContent : ''; }
      var box = document.createElement('div'); box.className = 'pt-zoom'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Bild vergrößert');
      box.innerHTML = (src && !(img && img.naturalWidth === 0 && svg) ? '<img src="' + esc(src) + '" alt="' + esc(alt) + '">' : svg.outerHTML) + (alt ? '<div class="cap">' + esc(alt) + '</div>' : '') + '<div class="muted small" style="color:#cbd5e1">Zum Schließen tippen</div>';
      document.body.appendChild(box); ev.stopPropagation(); ev.preventDefault();
    }, true);
    document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { var z = document.querySelector('.pt-zoom'); if (z) z.remove(); } });
  }

  // ---------- Porträt: immer dieselbe Person ----------
  // Jeder Vorname hat ein festes Gesicht (KI-Foto in img/partner/pt_<key>.jpg, sonst gezeichnetes Porträt mit passendem Aussehen).
  // 18 Frauengesichter = 18 Frauennamen der Spielerkarriere (keine Doppelung), 8 Männergesichter; fremde Namen werden fest verteilt.
  // look: s Haut, h Haar, st Frisur (0 lang, 1 kurz, 2 Dutt/Zopf, 3 Locken, 4 Bob/schulterlang), g Brille, e Augen, c Kleidung, f Sommersprossen, m männlich
  var FACES = {
    f01: { n: 'Lena', s: '#f1c7a5', h: '#d9b46a', st: 2, c: '#e8dcc6', f: 1 }, f02: { n: 'Mia', s: '#e8b996', h: '#3a2416', st: 0, c: '#1f1f22' },
    f03: { n: 'Sophie', s: '#e9b892', h: '#8a6440', st: 0, c: '#151515' }, f04: { n: 'Clara', s: '#efc5a2', h: '#2e1f16', st: 2, g: 1, c: '#4a5a44' },
    f05: { n: 'Elif', s: '#d6a27a', h: '#1e1410', st: 0, c: '#f2f2f2' }, f06: { n: 'Hannah', s: '#efc19d', h: '#d8bf86', st: 0, c: '#1f1f22' },
    f07: { n: 'Lea', s: '#efc3a0', h: '#141010', st: 0, c: '#151515', bang: 1 }, f08: { n: 'Nora', s: '#f6d4bc', h: '#b4471f', st: 3, c: '#4c6b3c', f: 1 },
    f09: { n: 'Paula', s: '#ebbd98', h: '#7b3fa8', st: 1, c: '#1f1f22' }, f10: { n: 'Ida', s: '#f3cdb0', h: '#e3cf9c', st: 4, c: '#cdb89a' },
    f11: { n: 'Emma', s: '#e9b892', h: '#c9a768', st: 3, c: '#1f1f22', f: 1 }, f12: { n: 'Jana', s: '#e3ad86', h: '#2a1c14', st: 2, c: '#2a2a2e' },
    f13: { n: 'Selin', s: '#dcae88', h: '#24170f', st: 2, c: '#151515' }, f14: { n: 'Marie', s: '#eec3a0', h: '#5a3a22', st: 2, c: '#1f1f22' },
    f15: { n: 'Lara', s: '#a8724c', h: '#2a1a10', st: 0, c: '#c9c9c9' }, f16: { n: 'Zoe', s: '#e6bf98', h: '#121010', st: 0, c: '#efe8dc' },
    f17: { n: 'Amira', s: '#b07a52', h: '#1c130d', st: 3, c: '#efe8dc' }, f18: { n: 'Frieda', s: '#f3cdb0', h: '#d8bf86', st: 2, c: '#8a3b3b', f: 1 },
    m01: { s: '#efc3a0', h: '#6b4a2e', st: 1, m: 1, c: '#3b4a5e' }, m02: { s: '#d4a07a', h: '#1e1612', st: 1, m: 1, c: '#7d8b6a', beard: 1 },
    m03: { s: '#f2cbb0', h: '#c9a46a', st: 1, m: 1, c: '#2f3d55' }, m04: { s: '#8a5636', h: '#15100c', st: 1, m: 1, c: '#d8d2c4' },
    m05: { s: '#ebbd98', h: '#3a2618', st: 1, m: 1, c: '#8c3b3b', g: 1 }, m06: { s: '#f0c6a6', h: '#9a4b25', st: 1, m: 1, c: '#4b6b5e', beard: 1 },
    m07: { s: '#c49270', h: '#2a1c14', st: 1, m: 1, c: '#5a5f73' }, m08: { s: '#e9bf9c', h: '#7c7468', st: 1, m: 1, c: '#2b2b30', beard: 1 }
  };
  U.PT_FACES = FACES;
  var BYNAME = {}, MALE = { Jonas: 1, Felix: 1, Noah: 1, Lukas: 1, Emil: 1, Ben: 1, Paul: 1, Mats: 1, Leon: 1, Can: 1, Tim: 1, Moritz: 1, Jannik: 1, David: 1, Niklas: 1, Theo: 1, Malik: 1, Ole: 1, Jan: 1, Tobias: 1, Nils: 1, Luca: 1, Henrik: 1 };
  Object.keys(FACES).forEach(function (k) { if (FACES[k].n) BYNAME[FACES[k].n] = k; });
  function hsh(x) { var h = 0; x = String(x); for (var i = 0; i < x.length; i++) h = (h * 31 + x.charCodeAt(i)) >>> 0; return h; }
  U.ptFace = function (name) { if (!name) return null; var f = String(name).split(' ')[0]; if (BYNAME[f]) return BYNAME[f]; var n = hsh(f);
    if (MALE[f] || !isFem(name)) return 'm0' + (1 + n % 8); var k = n % 36; return (k < 18 ? 'f' : 'g') + ('0' + (1 + k % 18)).slice(-2); }; // zwei Frauen-Sätze (f, g) – weniger Doppelungen
  // Fotos werden nur genutzt, wenn sie wirklich da sind (einmalige Prüfung beim Laden)
  var PHOTO = U.PT_PHOTO = { faces: false, scenes: false, pairs: false, rep: false };
  if (typeof Image !== 'undefined') {
    var probe = function (src, k) { var im = new Image(); im.onload = function () { PHOTO[k] = true; try { if (U.st && U.render) U.render(); } catch (e) {} }; im.src = src; };
    probe('img/partner/pt_f01.jpg', 'faces'); probe('img/partner/pair_f01_1.jpg', 'pairs'); probe('img/partner/act_dinner.jpg', 'scenes'); probe('img/partner/rep_f01.jpg', 'rep');
  }
  function svgPortrait(l, z) {
    var id = 'pp' + hsh(JSON.stringify(l)) % 1e6, hair = l.h, skin = l.s, cl = l.c || '#475569', st = l.st % 5;
    var defs = '<defs><radialGradient id="' + id + 'f" cx="45%" cy="40%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></radialGradient>' +
      '<linearGradient id="' + id + 'h" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".25"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient>' +
      '<linearGradient id="' + id + 'b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2e8f0"/><stop offset="1" stop-color="#94a3b8"/></linearGradient></defs>';
    var back = l.m ? '' : ['<path d="M15 30 Q13 10 32 9 Q51 10 49 30 L51 56 Q44 60 40 52 L24 52 Q20 60 13 56 Z" fill="' + hair + '"/>', '',
      '<circle cx="32" cy="8.5" r="6.5" fill="' + hair + '"/>',
      '<g fill="' + hair + '"><circle cx="16" cy="24" r="7.5"/><circle cx="48" cy="24" r="7.5"/><circle cx="14" cy="35" r="7"/><circle cx="50" cy="35" r="7"/><circle cx="17" cy="45" r="6"/><circle cx="47" cy="45" r="6"/></g>',
      '<path d="M14.5 30 Q14 11 32 10 Q50 11 49.5 30 L50 44 Q46 47 42 44 L22 44 Q18 47 14 44 Z" fill="' + hair + '"/>'][st];
    var top = l.m ? '<path d="M18 24 Q19 11 32 11 Q45 11 46 24 Q44 18 38 17 Q32 19 26 17 Q20 18 18 24 Z" fill="' + hair + '"/>' :
      [l.bang ? '<path d="M18 26 Q18 12 32 12 Q46 12 46 26 L44 24 Q38 20 32 22 Q26 20 20 24 Z" fill="' + hair + '"/>' : '<path d="M17 27 Q19 12 32 12 Q45 12 47 27 Q42 18 34 18 Q24 18 17 27 Z" fill="' + hair + '"/>',
        '<path d="M17 25 Q17 11 32 11 Q47 11 47 25 Q45 19 40 18 Q33 21 26 18 Q20 19 17 25 Z" fill="' + hair + '"/>',
        '<path d="M17.5 26 Q19 12.5 32 12.5 Q45 12.5 46.5 26 Q41 17.5 32 17.5 Q23 17.5 17.5 26 Z" fill="' + hair + '"/>',
        '<g fill="' + hair + '"><circle cx="21" cy="17" r="6.5"/><circle cx="32" cy="13.5" r="7.5"/><circle cx="43" cy="17" r="6.5"/><circle cx="26" cy="15" r="5"/><circle cx="38" cy="15" r="5"/></g>',
        l.bang ? '<path d="M17 27 Q17 11.5 32 11.5 Q47 11.5 47 27 L46 25 Q32 20 18 25 Z" fill="' + hair + '"/>' : '<path d="M16.5 27 Q18 12 32 12 Q46 12 47.5 27 L44 22 Q36 17 30 19 Q22 19 19 23 Z" fill="' + hair + '"/>'][st];
    var e = (l.e || 0) % 3, eyes = '<g><ellipse cx="26" cy="31" rx="2.6" ry="' + (e === 1 ? 1.4 : 1.9) + '" fill="#fff"/><ellipse cx="38" cy="31" rx="2.6" ry="' + (e === 1 ? 1.4 : 1.9) + '" fill="#fff"/><circle cx="26.3" cy="31.1" r="1.45" fill="#3b2a1e"/><circle cx="38.3" cy="31.1" r="1.45" fill="#3b2a1e"/><circle cx="26.8" cy="30.6" r=".45" fill="#fff"/><circle cx="38.8" cy="30.6" r=".45" fill="#fff"/></g>';
    var brows = '<path d="M22.5 27.2 Q26 25.4 29.3 26.8 M34.7 26.8 Q38 25.4 41.5 27.2" stroke="' + hair + '" stroke-width="' + (l.m ? 1.5 : 1.1) + '" fill="none" stroke-linecap="round" opacity=".9"/>';
    var lash = l.m ? '' : '<path d="M23.4 29.6 Q26 28.3 28.7 29.6 M35.3 29.6 Q38 28.3 40.6 29.6" stroke="#2b1d14" stroke-width=".9" fill="none"/>';
    var nose = '<path d="M32 32 Q30.6 36.2 31.2 36.8 Q32 37.3 33 36.8" stroke="#000" stroke-opacity=".22" stroke-width="1" fill="none" stroke-linecap="round"/>';
    var lips = l.m ? '<path d="M28.2 40.2 Q32 42 35.8 40.2" stroke="#8a4b3a" stroke-width="1.4" fill="none" stroke-linecap="round"/>' : '<path d="M28 40 Q30 38.9 32 39.6 Q34 38.9 36 40 Q34 42.6 32 42.6 Q30 42.6 28 40 Z" fill="#c2566b" opacity=".85"/>';
    var gl = l.g ? '<g fill="none" stroke="#1f2937" stroke-width="1.2"><rect x="21.4" y="27.8" width="9.2" height="6.6" rx="2.4"/><rect x="33.4" y="27.8" width="9.2" height="6.6" rx="2.4"/><path d="M30.6 30.6 h2.8"/></g>' : '';
    var fr = l.f ? '<g fill="#a0522d" opacity=".35"><circle cx="24" cy="35" r=".5"/><circle cx="26" cy="36" r=".5"/><circle cx="22.5" cy="36.4" r=".45"/><circle cx="40" cy="35" r=".5"/><circle cx="38" cy="36" r=".5"/><circle cx="41.5" cy="36.4" r=".45"/><circle cx="31" cy="34.8" r=".4"/><circle cx="33" cy="34.8" r=".4"/></g>' : '';
    var beard = l.beard ? '<path d="M19.5 34 Q20 46 32 48 Q44 46 44.5 34 Q42 43 32 44 Q22 43 19.5 34 Z" fill="' + hair + '" opacity=".55"/>' : '';
    var ear = l.m ? '' : '<circle cx="18.4" cy="36" r="1" fill="#e5c07b"/><circle cx="45.6" cy="36" r="1" fill="#e5c07b"/>';
    return '<svg viewBox="0 0 64 64" width="' + z + '" height="' + z + '" aria-hidden="true">' + defs + '<rect width="64" height="64" fill="url(#' + id + 'b)"/>' + back +
      '<path d="M10 64 Q12 50 24 48 L40 48 Q52 50 54 64 Z" fill="' + cl + '"/><path d="M26 48 Q32 53 38 48 L37 46 L27 46 Z" fill="' + skin + '"/><rect x="27.5" y="40" width="9" height="8" rx="3" fill="' + skin + '"/><rect x="27.5" y="40" width="9" height="8" rx="3" fill="#000" opacity=".12"/>' +
      '<ellipse cx="18.5" cy="32" rx="2.2" ry="3.4" fill="' + skin + '"/><ellipse cx="45.5" cy="32" rx="2.2" ry="3.4" fill="' + skin + '"/>' +
      '<path d="M18 30 Q18 15 32 15 Q46 15 46 30 Q46 42 38 46 Q32 48.5 26 46 Q18 42 18 30 Z" fill="' + skin + '"/><path d="M18 30 Q18 15 32 15 Q46 15 46 30 Q46 42 38 46 Q32 48.5 26 46 Q18 42 18 30 Z" fill="url(#' + id + 'f)"/>' +
      beard + top + '<path d="M17 27 Q19 12 32 12 Q45 12 47 27" fill="url(#' + id + 'h)" opacity=".6"/>' + brows + eyes + lash + nose + lips + fr + gl + ear +
      '<ellipse cx="23" cy="37" rx="2.6" ry="1.6" fill="#f87171" opacity=".18"/><ellipse cx="41" cy="37" rx="2.6" ry="1.6" fill="#f87171" opacity=".18"/></svg>';
  }
  // Journalistinnen und Journalisten (Spieler- und Managermodus) haben eigene Reporterfotos – auch wenn aus ihnen eine Bekanntschaft wird
  function jrnList(st) { var a = []; try { if (st.mx && st.mx.people && st.mx.people.jrn) a = a.concat(st.mx.people.jrn); } catch (e) {} try { var lf = st.pc && L.life(st); if (lf && lf.jrn) a = a.concat(lf.jrn); } catch (e) {} return a; }
  function isFem(n) { n = String(n || '').replace(/^(Prof\.\s*)?(Dr\.\s*)?/, ''); try { if (L.fem && L.fem(n)) return true; } catch (e) {} try { if (R.mx && R.mx.fem && R.mx.fem(n)) return true; } catch (e) {} return typeof MX !== 'undefined' && MX.fem ? !!MX.fem(n) : false; }
  // Private Bekanntschaft oder Partnerin mit diesem Namen: merkt sich ihr Reporterfoto, damit sie nach einem Vereinswechsel (neue Presserunde) nicht plötzlich anders aussieht
  function holder(st, name) { var ls = [st.mx && st.mx.life, st.pc && st.pc.cx && st.pc.cx.life]; for (var i = 0; i < ls.length; i++) { var l = ls[i]; if (!l) continue; var x = [l.partner].concat(l.cands || []).filter(function (y) { return y && y.name === name; })[0]; if (x) return x; } return null; }
  U.repKey = function (name) { var st = U.st; if (!name || !st) return null; var h = holder(st, name); if (h && h.repFace) return h.repFace; var k = repCalc(st, name); if (h && k) h.repFace = k; return k; };
  function repCalc(st, name) { var js = jrnList(st), seen = {}, list = [];
    js.forEach(function (j) { if (j && j.name && !seen[j.name]) { seen[j.name] = 1; list.push(j.name); } });
    if (!seen[name]) return null; var f = isFem(name), same = list.filter(function (n) { return isFem(n) === f; }), i = same.indexOf(name);
    return (f ? 'f' : 'm') + '0' + (1 + (i >= 0 ? i : hsh(name)) % 4); }
  U.ptPortrait = function (look, size, name) {
    var rk = PHOTO.rep && U.repKey(name), key = U.ptFace(name), z = size || 56, l = (key && FACES[key]) || look || { s: '#e8b996', h: '#5a3a22', st: 1, g: false, e: 0 };
    var svg = svgPortrait(l, z);
    if (rk) return '<span class="pt-ph" style="width:' + z + 'px;height:' + z + 'px">' + svg + '<img src="img/partner/rep_' + rk + '.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>';
    if (!key || !PHOTO.faces) return svg;
    return '<span class="pt-ph" style="width:' + z + 'px;height:' + z + 'px">' + svg + '<img src="img/partner/pt_' + key + '.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>';
  };

  // ---------- Stimmungsbilder für Partnergespräche ----------
  var MOOD = { pt_greet: ['#0f766e', '#5eead4', '👋'], pt_relaxed: ['#1e3a8a', '#60a5fa', '☕'], pt_romantic: ['#881337', '#fb7185', '🌹'], pt_thought: ['#334155', '#94a3b8', '💭'],
    pt_conflict: ['#7f1d1d', '#f97316', '⚡'], pt_reconcile: ['#14532d', '#86efac', '🤝'], pt_success: ['#78350f', '#facc15', '🥂'], pt_farewell: ['#312e81', '#a5b4fc', '🚉'] };
  U.PT_MOOD = MOOD;
  // Aktivitäten mit der Partnerperson: eigenes Szenenbild (Foto ohne erkennbare Gesichter) + eingeblendetes Porträt
  var HBX = !!(R.cx && R.cx.HB);
  var PA = { dinner: ['#7c2d12', '#f59e0b', '🍽️'], cinema: ['#1e1b4b', '#6366f1', '🎬'], walk: ['#14532d', '#4ade80', '🌳'], concert: ['#4c1d95', '#e879f9', '🎵'], sport: ['#0c4a6e', '#38bdf8', '🚴'],
    trip: ['#134e4a', '#2dd4bf', '🧳'], vacation: ['#0369a1', '#fde68a', '🏝️'], friends: ['#7c2d12', '#fb923c', '🫂'], family: ['#78350f', '#fcd34d', '🎂'], match: ['#14532d', '#a3e635', HBX ? '🤾' : '🏟️'],
    dayoff: ['#1e3a8a', '#93c5fd', '☀️'], home: ['#3f3f46', '#a1a1aa', '🛋️'] };
  Object.keys(PA).forEach(function (k) { MOOD['pa_' + k] = PA[k]; L.SCENES['pa_' + k] = { all: [], svg: 'pa_' + k, ptPhoto: 'act_' + k }; });
  (P.IMGS || []).forEach(function (k) { var sc = L.SCENES['pt_' + k]; if (sc) sc.ptPhoto = 'scene_' + k; });
  // Szenenfotos, die tatsächlich vorliegen (weitere Dateien hier eintragen)
  var SCN_OK = { act_dinner: 1, act_cinema: 1, act_walk: 1, act_concert: 1, act_sport: 1, act_vacation: 1, act_home: 1, act_trip: 1, act_friends: 1, act_family: 1, act_dayoff: 1, act_match: !HBX,
    scene_greet: 1, scene_relaxed: 1, scene_romantic: 1, scene_thought: 1, scene_conflict: 1, scene_reconcile: 1, scene_success: 1, scene_farewell: 1 }; // nur Motive ohne erkennbare Gesichter (Stadionbild zeigt Fußball → nicht in ANWURF)
  function scOk(sc) { return !!(PHOTO.scenes && sc && SCN_OK[sc.ptPhoto]); }
  var baseScene = L.sceneImg;
  L.sceneImg = function (scene, state) { var r = baseScene(scene, state), sc = L.SCENES[scene];
    if (sc && sc.ptPhoto) {
      // Paarfoto mit genau dieser Partnerin (zwei Varianten je Person), bei schönen Momenten und Unternehmungen
      var st = U.st, lf = st && L.life(st), p = lf && lf.partner, key = p && U.ptFace(p.name), rkP = p && U.repKey(p.name), noPh = !p || rkP || (key && key[0] === 'm'); // Reporterin/Mann: kein Foto mit fremder Frau
      if (scene === 'pt_romantic' && state === 'closing' && PHOTO.scenes && key && !noPh && /^[fg]/.test(key)) return { svg: sc.svg || r.svg, alt: 'Zweisamkeit', pt: 1, src: 'img/scenes/sc_bed', fmt: ['avif', 'jpg'], id: 'sc_bed' };
      if (PHOTO.pairs && key && !noPh && (!scOk(sc) || /^pt_(romantic|relaxed|success|greet|reconcile)$/.test(scene) || (/^pa_/.test(scene) && state && state !== 'opening')) && /^[fg]/.test(key) && !/^pt_(thought|conflict|farewell)$/.test(scene)) return { svg: sc.svg || r.svg, alt: 'Du und ' + fn(p), pair: 1, pname: p.name, src: 'img/partner/pair_' + key + '_' + (1 + hsh(scene) % 2), fmt: ['jpg'], base: { svg: sc.svg || r.svg, alt: r.alt || scene, pt: 1, src: scOk(sc) ? 'img/partner/' + sc.ptPhoto : r.src, fmt: scOk(sc) ? ['jpg'] : r.fmt, id: r.id } };
      // Szenen- und Aktivitätsfotos zeigen keine Gesichter → auch mit Reporterin als Partnerin passend (nur Paarfotos oben bleiben gesperrt)
      var noScn = !p || (key && key[0] === 'm');
      r = { svg: sc.svg || r.svg, alt: r.alt || scene, pt: 1, src: scOk(sc) && !noScn ? 'img/partner/' + sc.ptPhoto : r.src, fmt: scOk(sc) && !noScn ? ['jpg'] : r.fmt, id: r.id };
    }
    return r; };
  var baseImg = U.lifeImg;
  // Wer gerade im Gespräch ist (Bekanntschaft, Affäre, Reporterin …): deren Porträt wird ins Szenenbild eingeblendet
  // Vereinsfiguren (Arzt, Trainer, Präsident …): Foto nach Rolle – nur wenn das Geschlecht zum Namen passt
  var ROLEIMG = [[/Jugendtrainer|Nachwuchs/, 'jugendtrainer_01', 'm'], [/Co-?Trainer|Torwarttrainer/i, 'co_trainer_01', 'm'], [/Athletik|Fitness|Physio/, 'athletiktrainer_01', 'm'], [/scout/i, 'scout_01', 'm'],
    [/arzt|Ärztin|Mannschaftsmedizin/i, 'arzt', 'x'], [/Präsident/, 'praesident_01', 'm'], [/Aufsichtsrat|Sportvorstand/, 'praesident_02', 'm'], [/Finanzberat/, 'finanzberaterin_01', 'f'], [/^Cheftrainer/, 'trainer_01', 'm']];
  U.roleImg = function (w) { if (!w || !w.role || !w.n || w.pt || w.look) return null; var r = String(w.role), f = isFem(w.n);
    for (var i = 0; i < ROLEIMG.length; i++) { var x = ROLEIMG[i]; if (!x[0].test(r)) continue; if (x[1] === 'arzt') return f ? 'aerztin_01' : 'vereinsarzt_01'; if ((x[2] === 'm' && f) || (x[2] === 'f' && !f)) return null; return x[1]; }
    return null; };
  function roleHtml(w, z) { var k = U.roleImg(w); return k ? '<span class="pt-ph" style="width:' + z + 'px;height:' + z + 'px;background:#cbd5e1"><img src="img/people/' + k + '.jpg" alt="" loading="lazy" decoding="async" onerror="this.remove()"></span>' : null; }
  U.whoName = function (w) { return w && w.n && (w.look || w.pt || U.repKey(w.n)) ? w.n : null; };
  U.whoAv = function (w, size) { var n = U.whoName(w), z = size || 44, rh; if (n) return '<div class="av pt">' + U.ptPortrait(w.look, z, n) + '</div>'; rh = roleHtml(w, z); return rh ? '<div class="av pt">' + rh + '</div>' : null; };
  // Dates: Paarfoto mit genau dieser Person (nur Frauengesichter mit Paarbildern, keine Reporterinnen)
  U.whoPair = function (w, cap, salt) { var n = U.whoName(w), key = n && U.ptFace(n); if (!w || !w.date || !PHOTO.pairs || !key || !/^[fg]/.test(key) || U.repKey(n)) return null;
    return '<div class="lf-pair"><img src="img/partner/pair_' + key + '_' + (1 + hsh(n + (salt || '')) % 2) + '.jpg" alt="' + esc('Date mit ' + n) + '" decoding="async" onerror="this.parentNode.style.display=\'none\'"></div>' + (cap ? '<div class="lf-pair-cap">' + cap + '</div>' : ''); };
  // Das allgemeine Date-Foto (ev_first_date) wird nicht mehr gezeigt: stattdessen ein Paarfoto – mit der Gesprächsperson, sonst mit der Partnerin, sonst ein festes aus dem Vorrat
  // Hat die Person kein eigenes Paarfoto (Reporterin, Mann), kommt null zurück: dann Szenenbild mit ihrem Porträt statt eines Fotos mit einer Fremden
  U.datePair = function (name, salt) { if (!PHOTO.pairs) return null; var key = name && U.ptFace(name), st, lf, p, pk, k;
    if (name && (!/^[fg]/.test(key) || U.repKey(name))) return null;
    if (!key) { st = U.st; lf = st && (st.pc && !st.pc.retired ? L.life && L.life(st) : st.mx && st.mx.life); p = lf && lf.partner; pk = p && p.name && U.ptFace(p.name); // Managerkarriere: Partnerin aus st.mx.life
      if (p && (!/^[fg]/.test(pk) || U.repKey(p.name))) return null;
      if (pk) { key = pk; name = p.name; } else { k = hsh(salt || '') % 36; key = (k < 18 ? 'f' : 'g') + ('0' + (1 + k % 18)).slice(-2); name = ''; } }
    return { src: 'img/partner/pair_' + key + '_' + (1 + hsh((name || '') + (salt || '')) % 2), alt: name ? 'Du und ' + String(name).split(' ')[0] : 'Paarfoto' }; };
  U.datePairHtml = function (name, cap, salt) { var d = U.datePair(name, salt); if (!d) return null;
    return '<div class="lf-pair"><img src="' + esc(d.src + '.jpg') + '" alt="' + esc(d.alt) + '" decoding="async" onerror="this.parentNode.style.display=\'none\'"></div>' + (cap ? '<div class="lf-pair-cap">' + cap + '</div>' : ''); };
  function capSalt(cap) { return String(cap || '').replace(/<[^>]*>/g, ' ').replace(/Runde \d+ von \d+|Abgeschlossen/g, '').trim(); }
  U.dateCapSalt = capSalt;
  // Paarfoto der festen Partnerin: wechselt alle paar Wochen zwischen den beiden Motiven
  U.ptBanner = function (st, pt) { var key = pt && U.ptFace(pt.name); if (!pt || !PHOTO.pairs || !key || !/^[fg]/.test(key) || U.repKey(pt.name)) return '';
    return '<div class="pt-banner"><img src="img/partner/pair_' + key + '_' + (1 + Math.floor(tick(st) / 4) % 2) + '.jpg" alt="' + esc('Du und ' + fn(pt)) + '" loading="lazy" decoding="async" onerror="this.parentNode.remove()"></div>'; };
  U.whoInset = function (h, w) { var n = U.whoName(w), rh = n ? U.ptPortrait(w.look, 58, n) : roleHtml(w, 58); if (!rh || /class="pt-inset"/.test(h)) return h; return h.replace(/<\/div>$/, '<div class="pt-inset">' + rh + '</div></div>'); };
  U.lifeImg = function (img, cls, cap) { var wn = U.whoName(U._dlgWho); if (img && img.pair && wn && wn !== img.pname && img.base) img = img.base;
    if (img && !img.pair && img.src && /ev_first_date/.test(img.src)) { var dp = (!cls || cls === 'lf-img') ? U.datePairHtml(wn, cap, capSalt(cap)) : null; if (dp) return dp;
      var dq = U.datePair(wn, capSalt(cap) || img.alt); img = Object.assign({}, img, dq ? { src: dq.src, fmt: ['jpg'], alt: dq.alt } : { src: null }); }
    var h = baseImg(img, cls, cap); if (img && img.pair) return '<div class="lf-pair"><img src="' + esc(img.src + '.jpg') + '" alt="' + esc(img.alt || '') + '" decoding="async" onerror="this.parentNode.style.display=\'none\'"></div>' + (cap ? '<div class="lf-pair-cap">' + cap + '</div>' : ''); if (!img || !img.pt) return U._dlgWho ? U.whoInset(h, U._dlgWho) : h;
    if (wn) return U.whoInset(h, U._dlgWho);
    var st = U.st, lf = st && L.life(st), p = lf && lf.partner; if (!p) return h;
    return h.replace(/<\/div>$/, '<div class="pt-inset">' + U.ptPortrait(p.look, 58, p.name) + '</div></div>'); };
  var baseSvg = U.lifeSvg;
  U.lifeSvg = function (name) {
    var m = MOOD[name]; if (!m) return baseSvg(name);
    var id = 'p' + Math.floor(Math.random() * 1e6);
    return '<svg viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + m[0] + '"/><stop offset="1" stop-color="' + m[1] + '"/></linearGradient></defs>' +
      '<rect width="320" height="140" fill="url(#' + id + ')"/><circle cx="270" cy="24" r="64" fill="#fff" opacity=".08"/><circle cx="36" cy="132" r="58" fill="#000" opacity=".12"/><rect x="0" y="108" width="320" height="32" fill="#000" opacity=".14"/>' +
      '<g opacity=".9"><circle cx="128" cy="62" r="13" fill="#fff" opacity=".28"/><path d="M106 108 Q110 80 128 80 Q146 80 150 108 Z" fill="#fff" opacity=".22"/><circle cx="192" cy="62" r="13" fill="#fff" opacity=".28"/><path d="M170 108 Q174 80 192 80 Q210 80 214 108 Z" fill="#fff" opacity=".22"/></g>' +
      '<text x="160" y="58" text-anchor="middle" font-size="40">' + m[2] + '</text></svg>';
  };

  // ---------- Partnerkarte ----------
  function know(st, pt) { // Persönlichkeit ist verborgen und zeigt sich mit der Zeit
    var n = Object.keys(pt.used || {}).length, ph = P.phase(st, pt), out = [esc(pt.job), 'mag ' + esc((pt.intr || []).join(', '))];
    if (n >= 3 || ph >= 5) out.push(esc(P.PERS[pt.pers] || ''));
    if (n >= 6 || ph >= 6) out.push(pt.sport >= 62 ? 'fiebert beim Sport mit' : pt.sport < 40 ? 'kann mit Sport wenig anfangen' : 'interessiert sich für deinen Sport');
    if (n >= 9 || ph >= 7) out.push(esc(P.CONFL[pt.confl] || ''));
    if (n >= 12) out.push(pt.pub < 45 ? 'meidet die Öffentlichkeit' : 'hat kein Problem mit Medien');
    if (ph >= 6) out.push('Ziel: ' + esc(pt.goal || ''));
    return '<div class="pt-know">' + out.filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>';
  }
  var TH_TXT = { promo: 'Beförderung feiern', joboffer: 'Jobangebot besprechen', exam: 'Prüfungsphase', examres: 'Prüfungsergebnis', grad: 'Studienabschluss', workstress: 'Stress im Beruf', course: 'Weiterbildung', success: 'Beruflicher Erfolg',
    setback: 'Berufliche Enttäuschung', famduty: 'Familie braucht Unterstützung', ownTrip: 'Eigene Reise', bizplan: 'Idee zur Selbstständigkeit', quarrel: 'Ungeklärter Streit', sunday: 'Versprochener freier Sonntag', promise_eve: 'Versprochener fester Abend',
    coachp: 'Gespräch mit dem Trainer angekündigt', agentp: 'Gespräch mit dem Berater angekündigt', settle: 'Ankommen in der neuen Stadt', newjob: 'Jobsuche in der neuen Stadt', ldlife: 'Fernbeziehung', inj: 'Deine Verletzung', sacrifice: 'Abgelehntes Jobangebot' };
  U.ptCard = function (st, pt) {
    P.ensure(st, pt); var lf = L.life(st), ph = P.phase(st, pt), h = '<div class="lf-card">';
    h += U.ptBanner(st, pt);
    h += '<div class="pt-head"><div class="pt-por" title="' + esc(pt.name) + '">' + U.ptPortrait(pt.look, 72, pt.name) + '</div><div><h3>' + esc(pt.name) + '</h3><div class="muted small">' + esc(P.PHASES[ph] || '') + (L.life(st).open ? ' · <b>🔓 Offene Beziehung</b>' : '') + (pt.ld ? ' · Fernbeziehung' : '') + ' · seit ' + esc(String(pt.sinceS || st.season)) + '</div></div></div>';
    h += '<div class="pt-sec">' + know(st, pt) + '</div>';
    h += '<table class="t small" style="margin-top:8px"><tr><td>Beziehung</td><td style="width:50%">' + U.bar(pt.v, 100, pt.v < 30 ? 'var(--red)' : pt.v > 70 ? 'var(--green)' : '') + '</td><td class="num">' + Math.round(pt.v) + '</td></tr></table>';
    if (pt.neg >= 6) h += '<p class="small neg">' + U.lc('triangle-alert', 14) + ' ' + esc(fn(pt)) + ' wünscht sich mehr gemeinsame Zeit.</p>';
    else if (pt.neg >= 3) h += '<p class="small muted">' + esc(fn(pt)) + ' hat dich in letzter Zeit etwas vermisst.</p>';
    if (lf.preg) h += '<p class="small">' + esc(R.fam && R.fam.pregInfo ? R.fam.pregInfo(st).txt : '🤰 Ihr erwartet ein Kind – noch etwa ' + Math.max(1, lf.preg.due - tick(st)) + ' Wochen.') + '</p>';
    h += '<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><button class="sm primary" data-act="ptTalk">' + U.lc('heart-pulse', 14) + ' Mit ' + esc(fn(pt)) + ' reden</button>' + (L.life(st).open && L.DLG.open_end_me ? '<button class="sm" data-act="dlgStart" data-dlg="open_end_me">🔒 Offene Beziehung beenden</button>' : '');
    var dec = P.decisions(st); dec.forEach(function (t) { h += '<button class="sm" data-act="ptDec" data-id="' + esc(t.id) + '">' + esc(t.ic || '🔭') + ' ' + esc(t.title || 'Zukunft besprechen') + '</button>'; });
    h += '<button class="sm ghost" data-act="ptBreak" style="margin-left:auto">' + U.lc('log-out', 14) + ' ' + (pt.stage >= 6 ? 'Scheidung' : 'Beziehung beenden') + '</button>';
    h += '</div>';
    // Aktivitäten
    h += '<div class="pt-sec"><h4>Gemeinsam etwas unternehmen</h4><div class="pt-acts">' + Object.keys(P.ACTS).map(function (k) {
      var a = P.ACTS[k], na = P.actAvail(st, k), last = pt.acts.slice(0, 3).indexOf(k) >= 0;
      return '<button class="sm" data-act="ptAct" data-k="' + k + '"' + (na ? ' disabled title="' + esc(na) + '"' : '') + '>' + a.ic + ' ' + esc(a.n) + '<span>' + (a.ap ? a.ap + ' Termin' + (a.ap > 1 ? 'e' : '') : 'kein Termin') + (a.cost ? ' · ' + money(a.cost) : '') + (last ? ' · zuletzt gemacht' : '') + '</span></button>';
    }).join('') + '</div></div>';
    // Vorhaben und offene Themen
    var td = P.todos(st), open = Object.keys(pt.th || {}).filter(function (k) { return pt.th[k] && !pt.th[k].done && TH_TXT[k]; });
    if (td.length || open.length) {
      h += '<div class="pt-sec"><h4>Offene Themen</h4><ul class="pt-feed">' + td.map(function (x) { return '<li>📌 ' + esc(x.l) + ' <button class="sm" data-act="ptTodo" data-k="' + esc(x.k) + '">Jetzt</button></li>'; }).join('') +
        open.filter(function (k) { return !td.some(function (x) { return x.k === k; }); }).map(function (k) { return '<li>💬 ' + esc(TH_TXT[k]) + '</li>'; }).join('') + '</ul></div>';
    }
    // Neuigkeiten und Erinnerungen
    var fd = (lf.ptFeed || []).slice(0, 5);
    if (fd.length) h += '<div class="pt-sec"><h4>Zuletzt</h4><ul class="pt-feed">' + fd.map(function (x) { return '<li><span class="w">S' + x.s + ' · W' + (x.w || 0) + '</span>' + esc(x.txt) + '</li>'; }).join('') + '</ul></div>';
    var mm = (pt.hist || []).slice(0, 5);
    if (mm.length) h += '<div class="pt-sec"><h4>Gemeinsame Erinnerungen</h4><div class="pt-know">' + mm.map(function (x) { return '<span>' + esc(x.txt) + ' · ' + x.s + '</span>'; }).join('') + '</div></div>';
    // Ausgehen, weitere Bekanntschaften, heimliche Beziehungen
    var A = P.AFF;
    if (A) {
      var aff = A.list(st), oth = lf.cands.filter(function (x) { return !x.aff; }), sc = lf.scandal && lf.scandal.until > tick(st) ? lf.scandal : null;
      h += '<div class="pt-sec"><h4>Weitere Kontakte</h4>';
      if (sc) h += '<p class="small neg">' + U.lc('triangle-alert', 14) + (sc.press ? ' Skandal in der Presse – das belastet dich noch einige Wochen (Stress, Moral, Form, Trainer).' : ' Der Krach wirkt nach – Stress und Moral leiden noch.') + '</p>';
      h += aff.concat(oth).map(function (x) {
        return '<div class="cx-row" style="margin-bottom:6px;align-items:center"><div class="pt-por">' + U.ptPortrait(x.look, 34, x.name) + '</div><div style="flex:1"><b>' + esc(x.name) + '</b> <span class="muted small">' + (x.aff ? '🤫 heimliche Beziehung' : x.open ? '🔓 offene Beziehung' : x.casual ? '🤝 lockere Affäre (abgesprochen)' : esc(L.STAGES[x.stage] || 'Bekanntschaft')) + ' · ' + esc(x.job) + (L.srcTag ? L.srcTag(x) : '') + '</span>' + U.bar(x.v, 100) + '</div>' +
          (x.stage >= 1 ? '<button class="sm" data-act="dlgStart" data-dlg="date" data-cid="' + esc(x.id) + '" data-ap="1">Date (1 Termin)</button><button class="sm" data-act="dlgStart" data-dlg="cand_chat" data-cid="' + esc(x.id) + '">Schreiben</button>' : '<button class="sm" data-act="dlgStart" data-dlg="meet" data-cid="' + esc(x.id) + '">Ansprechen</button>') +
          (x.aff ? '<button class="sm" data-act="ptAffOff" data-id="' + esc(x.id) + '" title="Die Partnerschaft mit ' + esc(fn(pt)) + ' endet">Offiziell machen</button>' : '') +
          '<button class="sm ghost" data-act="ptAffEnd" data-id="' + esc(x.id) + '">Beenden</button></div>';
      }).join('');
      if (aff.length || A.dating(st).length) h += '<p class="small ' + (A.risk(st) >= 0.06 ? 'neg' : 'muted') + '">Entdeckungsrisiko: <b>' + A.riskTxt(st) + '</b> · Heimlichkeit kostet Nerven (Stress) und Zeit für ' + esc(fn(pt)) + '. Fliegt es auf, drohen Trennung, Schlagzeilen und Folgen auf dem Platz.</p>';
      h += U.flingBox(st);
      h += U.appBox(st);
      h += '<button class="sm" data-act="lfGoOut">Ausgehen (1 Termin, ' + money(60) + ')</button>' + U.appBtn(st) + '</div>';
    }
    var mode = lf.ptMode || 'normal';
    h += '<div class="pt-sec pt-mode"><span class="muted">Privatleben:</span><button class="sm ' + (mode === 'normal' ? 'primary' : '') + '" data-act="ptMode" data-m="normal">Normal</button><button class="sm ' + (mode === 'wenig' ? 'primary' : '') + '" data-act="ptMode" data-m="wenig" title="Kleine Alltagsmomente laufen automatisch, nur wichtige Gespräche erscheinen">Nur Wichtiges</button></div>';
    return h + '</div>';
  };

  // ---------- Aktionen ----------
  // Ergebnisse von Partner-Interaktionen immer als eigenes Pop-up (kein kleines Toast-Feld)
  function pop(st, msg, title, sc) { if (!msg) return; var a = L.active(st); if (a && !a.done) return; U.showResult(title || 'Privatleben', msg, sc || null); }
  function after(st, r) { U.autosave(); if (L.active(st) && !L.active(st).done) { U.showDlg(); U.render(); } else U.render(); return r; }
  U.acts.ptTalk = function () {
    var st = U.st, cur = L.active(st); if (cur && !cur.done) { U.showDlg(); return; }
    var r = P.talk(st); if (r && r.moment) { after(st); pop(st, r.moment, 'Ein kleiner Moment', 'date'); return; } after(st);
  };
  U.acts.ptAct = function (d) {
    var st = U.st, r = P.doAct(st, d.k);
    if (!r.ok) { pop(st, r.why || 'Gerade nicht möglich.', 'Gerade nicht möglich'); return; }
    after(st); if (r.txt) pop(st, r.txt, 'Gemeinsame Zeit', 'pa_' + d.k);
  };
  U.acts.lfGoOut = function () {
    var st = U.st, r = P.AFF ? P.AFF.goOut(st) : { ok: false }; if (!r.ok) { pop(U.st, r.why || 'Gerade nicht möglich.'); return; }
    U.autosave(); if (r.dlg) { U.showDlg(); U.render(); return; } U.render(); U.showResult('Abend in der Stadt', r.txt, 'freunde');
  };
  // Dating-App (einmal pro Woche) – in einer Beziehung als geheimes Profil mit Entdeckungsrisiko
  U.appBtn = function (st) { var A = P.AFF, p = C.player(st); if (!A || !A.openApp || !p || p.age < 18) return ''; return ' <button class="sm" data-act="lfApp"' + (A.appFree(st) ? '' : ' disabled title="Nächste Woche gibt es neue Profile"') + '>💘 Dating-App</button>'; };
  U.appBox = function (st) { var A = P.AFF; if (!A || !A.appOn || !A.appOn(st) || !L.life(st).partner) return '';
    return '<p class="small ' + (A.appRisk(st) >= 0.06 ? 'neg' : 'muted') + '">💘 Dein Dating-Profil ist noch online' + (A.appOn(st).single && !A.appOn(st).pt ? ' (alter Account aus der Single-Zeit)' : ' (unter anderem Namen)') + ' · Entdeckungsrisiko: <b>' + A.appRiskTxt(st) + '</b> <button class="sm ghost" data-act="lfAppDel">Profil löschen</button></p>'; };
  U.acts.lfApp = function () { var st = U.st, r = P.AFF ? P.AFF.openApp(st) : { ok: false }; if (!r.ok) { pop(U.st, r.why || 'Gerade nicht möglich.'); return; } U.autosave(); U.showDlg(); U.render(); };
  U.acts.lfAppDel = function () { var st = U.st; if (!P.AFF) return; P.AFF.appDel(st); pop(U.st, 'Profil gelöscht. Was schon gesehen wurde, kann trotzdem noch herauskommen.'); U.autosave(); U.render(); };
  // Beziehung jederzeit selbst beenden (Kinder bleiben, Scheidung kostet Geld)
  U.acts.ptBreak = function () {
    var st = U.st, lf = L.life(st), pt = lf.partner; if (!pt) return;
    var wed = pt.stage >= 6, kids = (lf.kids || []).length;
    if (typeof confirm === 'function' && !confirm((wed ? 'Die Scheidung von ' : 'Die Beziehung mit ') + pt.name + ' wirklich beenden?' + (wed ? ' Anwalt und Unterhalt kosten Geld.' : '') + (kids ? ' Die Kinder bleiben Teil deines Lebens.' : '') + ' Das belastet dich einige Wochen.')) return;
    L.breakup(st, 'du hast die Beziehung beendet'); if (R.cx && R.cx.eff) R.cx.eff(st, { well: -4, stress: 2 });
    if (L.remember) try { L.remember(st, 'trennung', 'Du hast dich von ' + pt.name + ' getrennt.', pt.name); } catch (e) {}
    pop(U.st, (wed ? 'Geschieden von ' : 'Getrennt von ') + fn(pt) + '.'); U.autosave(); U.render();
  };
  U.flingBox = function (st) {
    var A = P.AFF; if (!A || !A.flingOpen) return ''; var fo = A.flingOpen(st); if (!fo.length) return '';
    return '<div style="margin:6px 0"><b class="small">🍸 Lockere Affären (' + fo.length + ')</b>' + fo.map(function (f) { return '<div class="cx-row small" style="align-items:center;gap:6px;margin-top:4px"><span style="flex:1">' + esc(f.name) + ' <span class="muted">· ' + f.meets + '× getroffen</span></span><button class="sm" data-act="ptFlingMeet" data-n="' + esc(f.name) + '" title="Selbst melden und treffen">Treffen (1 Termin)</button><button class="sm" data-act="ptFlingDate" data-n="' + esc(f.name) + '" title="Fragen, ob sie mehr will – kann eine Beziehung werden">Mehr daraus machen</button><button class="sm ghost" data-act="ptFlingEnd" data-n="' + esc(f.name) + '">Beenden</button></div>'; }).join('') +
      '<p class="small ' + (A.flingRisk(st) >= 0.06 ? 'neg' : 'muted') + '">Entdeckungsrisiko: <b>' + A.flingRiskTxt(st) + '</b> · Jede Affäre kostet pro Woche Stress und Frische. Fliegt es auf (Partnerin, eine der Frauen oder Presse), sinken Ansehen, Frische, Wohlbefinden, Medien, Familie und Fans deutlich.</p></div>';
  };
  U.acts.ptFlingMeet = function (d) { var st = U.st, r = P.AFF.flingMeet(st, d.n); if (!r.ok) { pop(U.st, r.why || 'Gerade nicht möglich.'); return; } U.autosave(); U.showDlg(); U.render(); };
  U.acts.ptFlingDate = function (d) { var st = U.st, r = P.AFF.flingAsk(st, d.n), f = String(d.n).split(' ')[0]; pop(U.st, r.ok ? f + ' will auch mehr – ihr datet jetzt richtig.' : f + ' will es locker halten.'); U.autosave(); U.render(); };
  U.acts.ptFlingEnd = function (d) { var st = U.st; P.AFF.flingEnd(st, d.n); pop(U.st, 'Affäre mit ' + String(d.n).split(' ')[0] + ' beendet.'); U.autosave(); U.render(); };
  U.acts.ptAffEnd = function (d) { var st = U.st, x = P.AFF.get(st, d.id); if (!x) return; P.AFF.end(st, d.id); pop(U.st, 'Kontakt zu ' + fn(x) + ' beendet.'); U.autosave(); U.render(); };
  U.acts.ptAffOff = function (d) {
    var st = U.st, x = P.AFF.get(st, d.id), pt = L.life(st).partner; if (!x) return;
    if (typeof confirm === 'function' && !confirm('Mit ' + x.name + ' offiziell zusammen sein? Die Beziehung mit ' + (pt ? pt.name : '') + ' endet dann.')) return;
    P.AFF.official(st, d.id); P.AFF.scandal(st, st.pc.fame >= 45, 'aff'); pop(U.st, 'Du bist jetzt offiziell mit ' + fn(x) + ' zusammen.'); U.autosave(); U.render();
  };
  U.acts.ptDec = function (d) { var st = U.st; P.start(st, d.id); after(st); };
  U.acts.ptMode = function (d) { var st = U.st; L.life(st).ptMode = d.m === 'wenig' ? 'wenig' : 'normal'; pop(U.st, d.m === 'wenig' ? 'Kleine Momente laufen jetzt automatisch – du siehst nur wichtige Gespräche.' : 'Privatleben wieder in normaler Taktung.'); U.autosave(); U.render(); };
  U.acts.ptTodo = function (d) {
    var st = U.st, x = P.todos(st).filter(function (y) { return y.k === d.k; })[0]; if (!x) return;
    if (x.dlg && L.DLG[x.dlg]) U.acts.dlgStart({ dlg: x.dlg }); else pop(U.st, x.l);
  };
})(RFM);

// Managerkarriere nach dem Spielerende: Lehrjahr im eigenen Verein sichtbar machen
(function (R) {
  var U = R.ui; if (!U || !U.screens || !U.screens.karriere) return;
  var base = U.screens.karriere;
  U.screens.karriere = function () {
    var h = base.apply(this, arguments), st = U.st, it = st && st.manager && st.manager.interim, c = it && st.clubs[it.clubId];
    if (!it || !c || !st.manager.unemployed) return h;
    var role = it.role === 'jugend' ? 'Jugendtrainer' : 'Geschäftsstelle';
    return h.replace(/<h2>Vereinslos<\/h2><p>Entlassungsgrund: <b>[^<]*<\/b><\/p>/, '<h2>' + U.esc(role) + ' bei ' + U.esc(c.name) + '</h2><p>Dein Lehrjahr nach der Spielerkarriere. Zum Saisonwechsel bietet dir ' + U.esc(c.short) + ' den Posten als Cheftrainer an. Angebote anderer Vereine kannst du trotzdem annehmen.</p>').replace('<td>Aktuelle Rolle</td><td class="num">vereinslos</td>', '<td>Aktuelle Rolle</td><td class="num">' + U.esc(role) + ' bei ' + U.esc(c.short) + '</td>');
  };
})(RFM);
