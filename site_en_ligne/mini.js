  /* Ce fichier est collé dans games.js (à la place de « @MINI@ ») : il partage ses outils (jget, jset, hub, reduce, Confetti, Gates…).
     Mini-jeux (page #/mini-jeux) : onze petits jeux repris du compte à rebours d'Anne (30 novembre au 12 décembre), pour l'avion et les files d'attente.
     Rien ne sort du téléphone : seuls « terminé », le résultat et le nombre de parties sont gardés (clé carnet.mini). */
  var Mini = (function () {
    var KEY = "carnet.mini";
    var data = jget(KEY, null) || {};
    if (typeof data !== "object" || data instanceof Array) data = {};
    function save() { jset(KEY, data); }

    /* ───── petits outils ───── */
    function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function shuf(a, r) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function pl(n, s, p) { return n + " " + (n > 1 ? (p || s + "s") : s); }
    function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
    function qa(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
    /* espace insécable avant : ; ? ! » et après « (les textes des jeux sont écrits ici, pas dans la page) */
    function tp(s) { return String(s).replace(/ ([:;?!»])/g, " $1").replace(/(«) /g, "$1 "); }
    function put(root, html) { root.innerHTML = tp(html); }
    function gmsg(root, t) { var m = root.querySelector(".gmsg"); if (m) m.textContent = tp(t); }
    function img(k) { return "img/doudou_" + k + ".webp"; }

    var MORDER = ["aftonsparv", "boop", "minou", "moomoo"];
    var MASC = {
      aftonsparv: { name: "Aftonsparv", bg: "#F7D294" },
      boop: { name: "Boop Boops", bg: "#CCD9F4" },
      minou: { name: "Minou", bg: "#F5E6E9" },
      moomoo: { name: "Moomoo", bg: "#FCE9C5" }
    };

    /* ───── liste des jeux : identifiant, titre, sous-titre, partie, résumé du résultat ───── */
    var LIST = [];
    var GAMES = {};
    function gdef(id, title, sub, run, sum) { LIST.push(id); GAMES[id] = { title: title, sub: sub, run: run, sum: sum }; }

    /* ───── modèles réutilisables ───── */
    function mcq(root, C, cfg) {
      var qs = cfg.qs.map(function (q) {
        var idx = q.opts.map(function (_, i) { return i; }), sh = cfg.fixed ? idx : shuf(idx, C.rnd);
        return { q: q.q, opts: sh.map(function (i) { return q.opts[i]; }), ok: sh.indexOf(q.ok), why: q.why };
      });
      var i = 0, score = 0, answered = false;
      put(root, '<h3 class="qq">' + cfg.title + '</h3>' + (cfg.intro ? '<p class="soft">' + cfg.intro + '</p>' : '') + '<p class="gstat">Question <b class="gq">1</b> / ' + qs.length + ' · Bonnes réponses : <b class="gs">0</b></p><div class="mq"></div>');
      var box = root.querySelector(".mq"), gq = root.querySelector(".gq"), gs = root.querySelector(".gs");
      function show() {
        var q = qs[i]; answered = false; gq.textContent = i + 1;
        put(box, '<p class="stmt">' + q.q + '</p><div class="opts3' + (cfg.cols2 ? " tfbtns" : "") + '">' + q.opts.map(function (o, k) { return '<button class="opt" type="button" data-g="o" data-i="' + k + '">' + o + '</button>'; }).join("") + '</div><div class="fb" aria-live="polite"></div>');
      }
      C.on(function (e) {
        var b = e.target.closest("[data-g]"); if (!b) return; var g = b.getAttribute("data-g");
        if (g === "o" && !answered) {
          answered = true; var k = +b.getAttribute("data-i"), q = qs[i], ok = k === q.ok; if (ok) { score++; gs.textContent = score; }
          qa(".opt", box).forEach(function (x, n) { x.disabled = true; if (n === q.ok) x.classList.add("good"); else if (n === k) x.classList.add("bad"); });
          put(box.querySelector(".fb"), '<p class="why"><b>' + (ok ? "Bravo !" : "Pas tout à fait.") + "</b> " + q.why + '</p><button class="btn" type="button" data-g="next">' + (i + 1 < qs.length ? "Question suivante" : "Voir mon score") + "</button>");
          return;
        }
        if (g === "next" && answered) {
          if (i + 1 < qs.length) { i++; show(); }
          else { box.innerHTML = ""; C.fin(score, cfg.end(score, qs.length), true); }
        }
      });
      show();
    }

    function memoryGame(root, C, faces, cols, title, help, finMsg) {
      var n = faces.length, deck = shuf(faces.map(function (_, i) { return i; }).concat(faces.map(function (_, i) { return i; })), C.rnd), open = [], lock = false, moves = 0, found = 0;
      put(root, '<h3 class="qq">' + title + '</h3><p class="soft">' + help + '</p><p class="gstat">Coups : <b class="gmv">0</b></p><div class="mgrid2" style="--cols:' + cols + '">' +
        deck.map(function (k, i) { return '<button class="mc" type="button" data-g="c" data-i="' + i + '" aria-label="Carte ' + (i + 1) + ', face cachée"><span class="mb"></span><span class="mf"' + (faces[k].bg ? ' style="background:' + faces[k].bg + '"' : "") + ">" + faces[k].h + "</span></button>"; }).join("") + "</div>");
      var cards = qa(".mc", root), cnt = root.querySelector(".gmv");
      C.on(function (e) {
        var b = e.target.closest('[data-g="c"]'); if (!b || lock) return;
        var i = +b.getAttribute("data-i"); if (b.classList.contains("up") || b.classList.contains("ok")) return;
        b.classList.add("up"); b.setAttribute("aria-label", "Carte " + (i + 1) + " : " + faces[deck[i]].n); open.push(i);
        if (open.length < 2) return;
        moves++; cnt.textContent = moves;
        var a = open[0], c = open[1]; open = [];
        if (deck[a] === deck[c]) {
          [a, c].forEach(function (k) { cards[k].classList.remove("up"); cards[k].classList.add("ok"); }); found++;
          if (found === n) C.fin(moves, finMsg(moves));
        } else {
          lock = true;
          setTimeout(function () { if (!C.alive()) return; [a, c].forEach(function (k) { cards[k].classList.remove("up"); cards[k].setAttribute("aria-label", "Carte " + (k + 1) + ", face cachée"); }); lock = false; }, 700);
        }
      });
    }

    function wordSearch(root, C, words, dirs, title, help, finMsg) {
      var N = 8, g, pos;
      for (var at = 0; at < 80; at++) {
        g = []; for (var r = 0; r < N; r++) { g.push([]); for (var c = 0; c < N; c++) g[r].push(""); }
        pos = {}; var okAll = true;
        words.slice().sort(function (a, b) { return b.length - a.length; }).forEach(function (w) {
          for (var t = 0; t < 300 && !pos[w]; t++) {
            var d = dirs[Math.floor(C.rnd() * dirs.length)], dr = d[0], dc = d[1], r0 = Math.floor(C.rnd() * N), c0 = Math.floor(C.rnd() * N), r1 = r0 + dr * (w.length - 1), c1 = c0 + dc * (w.length - 1);
            if (r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
            var ok = true; for (var k = 0; k < w.length; k++) { var ch = g[r0 + dr * k][c0 + dc * k]; if (ch && ch !== w.charAt(k)) { ok = false; break; } }
            if (!ok) continue;
            for (k = 0; k < w.length; k++) g[r0 + dr * k][c0 + dc * k] = w.charAt(k);
            pos[w] = [r0, c0, dr, dc];
          }
          if (!pos[w]) okAll = false;
        });
        if (okAll) break;
      }
      var fill = "AAEEIIOOUUBCDLMNPRSTV";
      for (var r2 = 0; r2 < N; r2++) for (var c2 = 0; c2 < N; c2++) if (!g[r2][c2]) g[r2][c2] = fill.charAt(Math.floor(C.rnd() * fill.length));
      var cells = "";
      for (r2 = 0; r2 < N; r2++) for (c2 = 0; c2 < N; c2++) cells += '<button class="wc" type="button" data-g="w" data-r="' + r2 + '" data-c="' + c2 + '" aria-label="Ligne ' + (r2 + 1) + ", colonne " + (c2 + 1) + " : " + g[r2][c2] + '">' + g[r2][c2] + "</button>";
      put(root, '<h3 class="qq">' + title + '</h3><p class="soft">' + help + '</p><div class="wl">' + words.map(function (w) { return '<span data-w="' + w + '">' + w + "</span>"; }).join("") + '</div><div class="wg" style="--n:' + N + '">' + cells + "</div>");
      var wg = root.querySelector(".wg"), btn = qa(".wc", wg), sel = null, found = {}, nf = 0, t0 = performance.now();
      function at2(r, c) { return btn[r * N + c]; }
      C.on(function (e) {
        var b = e.target.closest('[data-g="w"]'); if (!b) return;
        var r = +b.getAttribute("data-r"), c = +b.getAttribute("data-c");
        if (!sel) { sel = [r, c]; b.classList.add("s"); return; }
        var r0 = sel[0], c0 = sel[1]; at2(r0, c0).classList.remove("s"); sel = null;
        if (r0 === r && c0 === c) return;
        var dr = r - r0, dc = c - c0;
        if (!(dr === 0 || dc === 0 || Math.abs(dr) === Math.abs(dc))) { wg.classList.remove("shake"); void wg.offsetWidth; wg.classList.add("shake"); return; }
        var len = Math.max(Math.abs(dr), Math.abs(dc)) + 1, sr = dr < 0 ? -1 : dr > 0 ? 1 : 0, sc = dc < 0 ? -1 : dc > 0 ? 1 : 0, s = "", cs = [];
        for (var k = 0; k < len; k++) { s += g[r0 + sr * k][c0 + sc * k]; cs.push(at2(r0 + sr * k, c0 + sc * k)); }
        var rv = s.split("").reverse().join(""), w = words.filter(function (x) { return !found[x] && (x === s || x === rv); })[0];
        if (w) {
          found[w] = 1; nf++; cs.forEach(function (x) { x.classList.add("f"); });
          var sp = root.querySelector('.wl [data-w="' + w + '"]'); if (sp) sp.classList.add("f");
          if (nf === words.length) C.fin(Math.round((performance.now() - t0) / 1000), finMsg);
        } else { wg.classList.remove("shake"); void wg.offsetWidth; wg.classList.add("shake"); }
      });
    }

    function wordle(root, C, word, title, help) {
      var L = word.length, TR = 6, row = 0, cur = "", keys = {}, rows = "";
      for (var i = 0; i < TR; i++) { rows += '<div class="wr" style="--l:' + L + '">'; for (var j = 0; j < L; j++) rows += '<div class="wt"></div>'; rows += "</div>"; }
      function kb(s) { return s.split("").map(function (c) { return '<button type="button" data-g="k" data-k="' + c + '">' + c + "</button>"; }).join(""); }
      put(root, '<h3 class="qq">' + title + '</h3><p class="soft">' + help + '</p><p class="gmsg" aria-live="polite"></p><div class="wd">' + rows + '</div><div class="kb"><div class="kr">' + kb("AZERTYUIOP") + '</div><div class="kr">' + kb("QSDFGHJKLM") + '</div><div class="kr"><button type="button" class="w" data-g="k" data-k="ENTER" aria-label="Valider">↵</button>' + kb("WXCVBN") + '<button type="button" class="w" data-g="k" data-k="DEL" aria-label="Effacer">⌫</button></div></div>');
      var rowEls = qa(".wr", root), kbtn = {}; qa("[data-k]", root).forEach(function (b) { kbtn[b.getAttribute("data-k")] = b; });
      function paint() { var ts = qa(".wt", rowEls[row]); ts.forEach(function (t, k) { t.textContent = cur.charAt(k); }); }
      function evalG(g) {
        var res = [], cnt = {}, i;
        for (i = 0; i < L; i++) if (g.charAt(i) !== word.charAt(i)) cnt[word.charAt(i)] = (cnt[word.charAt(i)] || 0) + 1;
        for (i = 0; i < L; i++) res[i] = g.charAt(i) === word.charAt(i) ? "g" : "";
        for (i = 0; i < L; i++) if (!res[i]) { if (cnt[g.charAt(i)] > 0) { res[i] = "y"; cnt[g.charAt(i)]--; } else res[i] = "n"; }
        return res;
      }
      var LAB = { g: "bien placée", y: "mal placée", n: "absente" }, RANK = { n: 1, y: 2, g: 3 };
      C.on(function (e) {
        var b = e.target.closest('[data-g="k"]'); if (!b) return; var k = b.getAttribute("data-k");
        if (k === "DEL") { cur = cur.slice(0, -1); paint(); gmsg(root, ""); return; }
        if (k === "ENTER") {
          if (cur.length < L) { gmsg(root, "Il faut " + L + " lettres."); return; }
          var res = evalG(cur), ts = qa(".wt", rowEls[row]);
          ts.forEach(function (t, n) {
            t.classList.add(res[n]); t.setAttribute("aria-label", cur.charAt(n) + ", " + LAB[res[n]]);
            var kk = kbtn[cur.charAt(n)]; if (kk && (!keys[cur.charAt(n)] || RANK[res[n]] > RANK[keys[cur.charAt(n)]])) { keys[cur.charAt(n)] = res[n]; kk.classList.remove("g", "y", "n"); kk.classList.add(res[n]); }
          });
          var win = cur === word; row++; cur = ""; gmsg(root, "");
          if (win) C.fin(row, "Bravo ! Trouvé en " + pl(row, "essai") + ".");
          else if (row === TR) C.fin(0, "C’était « " + word + " ». Ce sera pour la prochaine fois.", false);
          return;
        }
        if (cur.length < L) { cur += k; paint(); }
      });
    }

    /* ───── 1 · 30 nov. : retrouve les paires ───── */
    gdef("paires", "Retrouve les paires", "Un memory avec les mascottes", function (root, C) {
      var faces = MORDER.map(function (m) { return { n: MASC[m].name.split(" ")[0], bg: MASC[m].bg, h: '<img src="' + img(m) + '" alt="">' }; });
      memoryGame(root, C, faces, 4, "Retrouve les paires", "Retourne deux cartes à la fois. Quand elles sont identiques, elles restent.", function (m) { return "Bravo ! Les quatre mascottes sont retrouvées en " + pl(m, "coup") + "."; });
    }, function (r) { return "Les quatre paires retrouvées en " + pl(r, "coup") + "."; });

    /* ───── 2 · 1er déc. : vrai ou faux ───── */
    function scoreSum(r) { return pl(r, "bonne réponse", "bonnes réponses") + " sur 5."; }
    function scoreEnd(s, n) { return (s === n ? "Sans faute !" : "Bien joué !") + " " + pl(s, "bonne réponse", "bonnes réponses") + " sur " + n + "."; }
    gdef("vrai-faux", "Vrai ou faux ?", "Cinq affirmations sur la Thaïlande", function (root, C) {
      mcq(root, C, { title: "Vrai ou faux ?", fixed: true, cols2: true, qs: [
        { q: "En Thaïlande, on salue en joignant les mains devant soi : c’est le « wai ».", opts: ["Vrai", "Faux"], ok: 0, why: "Oui : mains jointes et petite inclinaison de la tête." },
        { q: "On y roule à droite, comme en France.", opts: ["Vrai", "Faux"], ok: 1, why: "Faux : on roule à gauche, comme au Royaume-Uni. En traversant, regarde à droite d’abord !" },
        { q: "Le thaï s’écrit avec l’alphabet latin, comme le français.", opts: ["Vrai", "Faux"], ok: 1, why: "Faux : il a son propre alphabet, avec 44 consonnes. C’est pour ça que ton carnet écrit les mots en lettres latines." },
        { q: "On enlève ses chaussures avant d’entrer dans un temple.", opts: ["Vrai", "Faux"], ok: 0, why: "Oui, et aussi chez les gens. Prends des chaussures faciles à enlever." },
        { q: "Un tuk-tuk a trois roues.", opts: ["Vrai", "Faux"], ok: 0, why: "Oui : une à l’avant, deux à l’arrière. Et on négocie le prix avant de monter." }
      ], end: scoreEnd });
    }, scoreSum);

    /* ───── 3 · 2 déc. : taquin ───── */
    gdef("taquin", "Remets l’image en place", "Un taquin avec Boop", function (root, C) {
      var pos = [0, 1, 2, 3, 4, 5, 6, 7, 8], gap = 8, moves = 0;
      function nb(g) { var r = Math.floor(g / 3), c = g % 3, o = []; if (r > 0) o.push(g - 3); if (r < 2) o.push(g + 3); if (c > 0) o.push(g - 1); if (c < 2) o.push(g + 1); return o; }
      function solved() { return pos.every(function (t, i) { return t === i; }); }
      do {
        pos = [0, 1, 2, 3, 4, 5, 6, 7, 8]; gap = 8; var last = -1;
        for (var k = 0; k < 90; k++) {
          var o = nb(gap).filter(function (x) { return x !== last; }), t = o[Math.floor(C.rnd() * o.length)], tile = pos[t];
          pos[gap] = tile; pos[t] = 8; last = gap; gap = t;
        }
      } while (solved());
      put(root, '<h3 class="qq">Remets l’image en place</h3><p class="soft">Touche une pièce à côté du trou pour la faire glisser.</p><p class="gstat">Coups : <b class="gmv">0</b></p><div class="sl">' +
        pos.map(function (_, t) { return '<button type="button" data-g="t" data-t="' + t + '"' + (t === 8 ? ' class="gap" tabindex="-1" aria-hidden="true"' : "") + ' aria-label="Pièce ' + (t + 1) + '" style="background-image:url(' + img("boop") + ');background-position:' + (t % 3 * 50) + "% " + (Math.floor(t / 3) * 50) + '%"><small>' + (t + 1) + "</small></button>"; }).join("") + "</div>");
      var sl = root.querySelector(".sl"), tiles = qa("button", sl), cnt = root.querySelector(".gmv");
      function place() { pos.forEach(function (t, c) { var b = tiles[t]; b.style.left = (c % 3 * 33.3333) + "%"; b.style.top = (Math.floor(c / 3) * 33.3333) + "%"; }); }
      place();
      C.on(function (e) {
        var b = e.target.closest('[data-g="t"]'); if (!b) return;
        var t = +b.getAttribute("data-t"); if (t === 8) return;
        var c = pos.indexOf(t); if (nb(gap).indexOf(c) < 0) return;
        pos[gap] = t; pos[c] = 8; gap = c; moves++; cnt.textContent = moves; place();
        if (solved()) { sl.classList.add("win"); C.fin(moves, "Bravo ! L’image est reconstituée en " + pl(moves, "coup") + "."); }
      });
    }, function (r) { return "Image reconstituée en " + pl(r, "coup") + "."; });

    /* ───── 4 · 3 déc. : mots mêlés express ───── */
    var EASY = [[0, 1], [1, 0], [1, 1]];
    gdef("mots", "Mots mêlés express", "Cinq mots cachés", function (root, C) {
      wordSearch(root, C, ["MANGUE", "TEMPLE", "PLAGE", "BATEAU", "SOLEIL"], EASY, "Mots mêlés express", "Cinq mots sont cachés, en ligne, en colonne ou en diagonale. Touche la première lettre, puis la dernière.", "Bravo ! Les cinq mots sont trouvés.");
    }, function (r) { return "Cinq mots trouvés en " + r + " s."; });

    /* ───── 5 · 4 déc. : mots thaïs et chiffres ───── */
    gdef("chiffres", "Mots thaïs et chiffres", "Relie chaque mot à son chiffre", function (root, C) {
      var NUM = [[1, "หนึ่ง", "nueng"], [2, "สอง", "song"], [3, "สาม", "sam"], [4, "สี่", "si"], [5, "ห้า", "ha"], [6, "หก", "hok"]], errs = 0, found = 0, sel = null;
      var L = shuf(NUM, C.rnd), R = shuf(NUM, C.rnd);
      put(root, '<h3 class="qq">Relie chaque mot à son chiffre</h3><p class="soft">Touche un mot thaï, puis le chiffre qui lui correspond.</p><div class="mjmt"><div>' +
        L.map(function (n) { return '<button type="button" data-g="m" data-s="l" data-v="' + n[0] + '" lang="th"><span class="th">' + n[1] + "</span> <small>" + n[2] + "</small></button>"; }).join("") + "</div><div>" +
        R.map(function (n) { return '<button type="button" data-g="m" data-s="r" data-v="' + n[0] + '">' + n[0] + "</button>"; }).join("") + "</div></div>");
      C.on(function (e) {
        var b = e.target.closest('[data-g="m"]'); if (!b || b.classList.contains("ok")) return;
        var side = b.getAttribute("data-s");
        if (!sel || sel.getAttribute("data-s") === side) { if (sel) sel.classList.remove("sel"); sel = b; b.classList.add("sel"); return; }
        var a = sel; sel = null; a.classList.remove("sel");
        if (a.getAttribute("data-v") === b.getAttribute("data-v")) { a.classList.add("ok"); b.classList.add("ok"); a.disabled = b.disabled = true; found++; if (found === 6) C.fin(errs, errs ? "Bravo ! Six paires, avec " + pl(errs, "erreur") + "." : "Bravo ! Six paires sans la moindre erreur."); }
        else { errs++; a.classList.add("bad"); b.classList.add("bad"); setTimeout(function () { a.classList.remove("bad"); b.classList.remove("bad"); }, 450); }
      });
    }, function (r) { return r ? "Six paires, " + pl(r, "erreur") + "." : "Six paires, sans erreur."; });

    /* ───── 6 · 5 déc. : regarde, puis répète ───── */
    gdef("simon", "Regarde, puis répète", "Une suite de mascottes à retenir", function (root, C) {
      var GOAL = 6, seq = [], pos = 0, errs = 0, tok = 0, st = { busy: true };
      put(root, '<h3 class="qq">Regarde, puis répète</h3><p class="gstat">Tour <b class="gr">1</b> / ' + GOAL + '</p><p class="gmsg" aria-live="polite">Regarde bien…</p><div class="spads">' +
        MORDER.map(function (m, i) { return '<button type="button" class="sp2" data-g="p" data-i="' + i + '" style="background:' + MASC[m].bg + '" aria-label="' + esc(MASC[m].name.split(" ")[0]) + '"><img src="' + img(m) + '" alt=""></button>'; }).join("") + "</div>");
      var pads = qa(".sp2", root), gr = root.querySelector(".gr");
      function lit(i, on) { pads[i].classList.toggle("lit", on); }
      function show() {
        st.busy = true; var my = ++tok, k = 0; gmsg(root, "Regarde bien…");
        (function step() {
          if (!C.alive() || my !== tok) return;
          if (k >= seq.length) { st.busy = false; pos = 0; gmsg(root, "À toi !"); return; }
          var i = seq[k++]; lit(i, true); setTimeout(function () { lit(i, false); setTimeout(step, 260); }, 520);
        })();
      }
      function add() { seq.push(Math.floor(C.rnd() * 4)); gr.textContent = seq.length; }
      add(); setTimeout(function () { if (C.alive()) show(); }, 600);
      C.on(function (e) {
        var b = e.target.closest('[data-g="p"]'); if (!b || st.busy) return;
        var i = +b.getAttribute("data-i"); lit(i, true); setTimeout(function () { lit(i, false); }, 180);
        if (i !== seq[pos]) { errs++; st.busy = true; gmsg(root, "Raté ! On regarde encore une fois."); setTimeout(function () { if (C.alive()) show(); }, 1100); return; }
        pos++;
        if (pos === seq.length) {
          if (seq.length === GOAL) { st.busy = true; C.fin(errs, errs ? "Bravo ! Six tours, avec " + pl(errs, "erreur") + "." : "Bravo ! Six tours sans la moindre erreur."); return; }
          st.busy = true; gmsg(root, "Bien ! Un de plus…"); add(); setTimeout(function () { if (C.alive()) show(); }, 900);
        }
      });
    }, function (r) { return r ? "Six tours, " + pl(r, "erreur") + "." : "Six tours, sans erreur."; });

    /* ───── 7 · 6 déc. : relie les points ───── */
    gdef("points", "Relie les points", "Dix-huit points à relier dans l’ordre", function (root, C) {
      var P = [[50, 6], [55, 14], [56, 34], [92, 56], [92, 64], [56, 54], [56, 78], [69, 86], [69, 96], [50, 90], [31, 96], [31, 86], [44, 78], [44, 54], [8, 64], [8, 56], [44, 34], [45, 14]], next = 0, mis = 0, lines = "", dots = "";
      P.forEach(function (p, i) {
        var ux = p[0] - 50, uy = p[1] - 50, n = Math.sqrt(ux * ux + uy * uy) || 1, lx = p[0] + ux / n * 5.6, ly = p[1] + uy / n * 5.6 + 1.5;
        dots += '<circle class="dt" cx="' + p[0] + '" cy="' + p[1] + '" r="2.1"/><text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="middle">' + (i + 1) + "</text>";
      });
      put(root, '<h3 class="qq">Relie les points dans l’ordre</h3><p class="soft">Touche le 1, puis le 2, puis le 3… jusqu’au dernier.</p><p class="gmsg" aria-live="polite"></p><div class="mjdots"><svg viewBox="-8 -8 116 116" role="img" aria-label="Dix-huit points numérotés à relier"><polygon class="fp" points="" fill="none"/><g class="ln"></g>' + dots + '<circle class="nx" r="5" fill="none" stroke="#F2A71B" stroke-width="1.6"/></svg></div>');
      var svg = root.querySelector("svg"), ln = root.querySelector(".ln"), nx = root.querySelector(".nx"), poly = root.querySelector(".fp"), dts = qa(".dt", svg);
      function ring() { var p = P[next]; nx.setAttribute("cx", p[0]); nx.setAttribute("cy", p[1]); }
      ring();
      C.on(function (e) {
        var b = svg.getBoundingClientRect(); if (!b.width) return;
        var x = (e.clientX - b.left) / b.width * 116 - 8, y = (e.clientY - b.top) / b.height * 116 - 8;
        var p = P[next], d = Math.sqrt((x - p[0]) * (x - p[0]) + (y - p[1]) * (y - p[1]));
        if (d <= 10) {
          dts[next].classList.add("on");
          if (next > 0) lines += '<line x1="' + P[next - 1][0] + '" y1="' + P[next - 1][1] + '" x2="' + p[0] + '" y2="' + p[1] + '"/>';
          ln.innerHTML = lines; next++; gmsg(root, "");
          if (next === P.length) {
            ln.innerHTML = lines + '<line x1="' + p[0] + '" y1="' + p[1] + '" x2="' + P[0][0] + '" y2="' + P[0][1] + '"/>';
            poly.setAttribute("points", P.map(function (q) { return q.join(","); }).join(" ")); poly.classList.add("on"); nx.setAttribute("r", 0);
            C.fin(mis, "Bravo ! Un avion, prêt pour le grand départ.");
          } else ring();
        } else {
          var near = P.some(function (q, i) { return i !== next && Math.sqrt((x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1])) < 6; });
          if (near) { mis++; gmsg(root, "Pas celui-là : cherche le " + (next + 1) + "."); }
        }
      });
    }, function (r) { return "Les dix-huit points reliés" + (r ? ", avec " + pl(r, "faux pas", "faux pas") : "") + "."; });

    /* ───── 8 · 8 déc. : devine le mot (un autre mot que dans le compte à rebours) ───── */
    gdef("devine", "Devine le mot", "Cinq lettres, six essais", function (root, C) {
      wordle(root, C, "LAGON", "Devine le mot", "Un mot de cinq lettres, en rapport avec les vacances. Six essais. Vert : bien placée. Jaune : mal placée. Gris : absente.");
    }, function (r) { return r ? "Mot trouvé en " + pl(r, "essai") + "." : "Mot non trouvé : c’était LAGON."; });

    /* ───── 9 · 10 déc. : attrape les mangues ───── */
    var MANGO = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M9 28c0-12 10-19 21-17 8 2 11 8 9 16-2 9-11 14-19 12-7-2-11-5-11-11z" fill="#F2A71B"/><path d="M13 31c2-8 9-13 18-14" fill="none" stroke="#F7CB62" stroke-width="3" stroke-linecap="round"/><path d="M30 11c1-4 5-6 10-5-1 4-5 7-10 5z" fill="#2E7D5B"/></svg>';
    var CHILI = '<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M13 14c5-4 12-2 16 4 5 7 9 15 6 22-7 0-14-6-19-13-3-5-6-9-3-13z" fill="#D62839"/><path d="M13 14c-2-3-2-7 2-9" fill="none" stroke="#2E7D5B" stroke-width="3.5" stroke-linecap="round"/></svg>';
    gdef("mangues", "Attrape les mangues", "Vingt secondes, attention aux piments", function (root, C) {
      var DUR = 20000, score = 0, up = {}, t0 = 0, nextAt = 0, started = false;
      var holes = ""; for (var i = 0; i < 9; i++) holes += '<button type="button" class="hole" data-g="h" data-i="' + i + '" aria-label="Trou ' + (i + 1) + '"></button>';
      put(root, '<h3 class="qq">Attrape les mangues</h3><p class="soft">Touche les mangues avant qu’elles ne rentrent sous terre. Attention aux piments : ils font perdre deux points. Tu as vingt secondes.</p><p class="gstat">Mangues : <b class="gsc">0</b> · Temps : <b class="gt">20</b> s</p><div class="holes">' + holes + '</div><div class="gstart"><button class="btn" type="button" data-g="go">C’est parti</button></div>');
      var hs = qa(".hole", root), gsc = root.querySelector(".gsc"), gt = root.querySelector(".gt");
      function show(i, kind) { up[i] = { kind: kind, until: performance.now() + 850 + C.rnd() * 500 }; hs[i].innerHTML = kind === "m" ? MANGO : CHILI; }
      function hide(i) { delete up[i]; hs[i].innerHTML = ""; }
      function tick() {
        if (!C.alive()) return;
        var now = performance.now(), left = DUR - (now - t0);
        Object.keys(up).forEach(function (i) { if (up[i].until <= now) hide(i); });
        if (left <= 0) { Object.keys(up).forEach(hide); gt.textContent = 0; C.fin(score, "Temps écoulé : " + pl(score, "mangue") + " ! " + (score >= 14 ? "Une vraie cueilleuse." : score >= 8 ? "Belle récolte." : "C’est un bon début.")); return; }
        gt.textContent = Math.ceil(left / 1000);
        if (now >= nextAt) {
          var free = []; for (var i = 0; i < 9; i++) if (!up[i]) free.push(i);
          if (free.length) show(free[Math.floor(C.rnd() * free.length)], C.rnd() < 0.2 ? "p" : "m");
          nextAt = now + 420 + C.rnd() * 330;
        }
        setTimeout(tick, 80);
      }
      C.on(function (e) {
        var b = e.target.closest("[data-g]"); if (!b) return; var g = b.getAttribute("data-g");
        if (g === "go" && !started) { started = true; b.parentNode.removeChild(b); t0 = performance.now(); nextAt = t0 + 300; tick(); return; }
        if (g === "h" && started) {
          var i = +b.getAttribute("data-i"); if (!up[i]) return;
          score = Math.max(0, score + (up[i].kind === "m" ? 1 : -2)); gsc.textContent = score; hide(i);
        }
      });
    }, function (r) { return pl(r, "mangue") + " attrapée" + (r > 1 ? "s" : "") + " en vingt secondes."; });

    /* ───── 10 · 11 déc. : le pendu ───── */
    gdef("pendu", "Le pendu", "Un lieu du voyage, sept erreurs permises", function (root, C) {
      var W = "AYUTTHAYA", lives = 7, guessed = {};
      function kb(s) { return s.split("").map(function (c) { return '<button type="button" data-g="k" data-k="' + c + '">' + c + "</button>"; }).join(""); }
      var lv = ""; for (var i = 0; i < lives; i++) lv += "<i></i>";
      put(root, '<h3 class="qq">Le pendu</h3><p class="soft">Devine le mot : une ancienne capitale du royaume de Siam, dont les temples en ruine se visitent encore. Sept erreurs permises.</p><div class="lives" role="img" aria-label="Vies restantes : 7">' + lv + '</div><p class="hw" role="img"></p><div class="kb"><div class="kr">' + kb("AZERTYUIOP") + '</div><div class="kr">' + kb("QSDFGHJKLM") + '</div><div class="kr">' + kb("WXCVBN") + "</div></div>");
      var hw = root.querySelector(".hw"), dots = qa(".lives i", root), lvEl = root.querySelector(".lives");
      function draw() {
        hw.innerHTML = W.split("").map(function (c) { return "<i>" + (guessed[c] ? c : "") + "</i>"; }).join(""); hw.setAttribute("aria-label", "Mot : " + W.split("").map(function (c) { return guessed[c] ? c : "lettre cachée"; }).join(", "));
        dots.forEach(function (d, k) { d.classList.toggle("off", k >= lives); }); lvEl.setAttribute("aria-label", "Vies restantes : " + lives);
      }
      draw();
      C.on(function (e) {
        var b = e.target.closest('[data-g="k"]'); if (!b || b.disabled) return;
        var k = b.getAttribute("data-k"); b.disabled = true; guessed[k] = 1;
        if (W.indexOf(k) >= 0) { b.classList.add("g"); draw(); if (W.split("").every(function (c) { return guessed[c]; })) C.fin(lives, "Bravo ! C’est bien AYUTTHAYA, l’ancienne capitale du Siam."); }
        else { b.classList.add("n"); lives--; draw(); if (lives <= 0) { W.split("").forEach(function (c) { guessed[c] = 1; }); draw(); C.fin(0, "C’était « AYUTTHAYA ». Ce sera pour la prochaine fois.", false); } }
      });
    }, function (r) { return r ? "Mot trouvé avec " + pl(r, "vie", "vies") + " de reste." : "Mot non trouvé : c’était AYUTTHAYA."; });

    /* ───── 11 · 12 déc. : le pad thaï dans l'ordre ───── */
    gdef("pad-thai", "Le pad thaï dans l’ordre", "Remets les étapes de la recette", function (root, C) {
      var S = ["Faire tremper les nouilles de riz dans l’eau tiède.", "Chauffer l’huile dans un wok bien chaud.", "Saisir l’ail et les crevettes.", "Casser l’œuf dans le wok et le brouiller.", "Ajouter les nouilles égouttées et la sauce (tamarin, sauce de poisson, sucre).", "Finir avec les germes de soja, les cacahuètes et un trait de citron vert."],
        nx = 0, errs = 0, order = shuf(S.map(function (_, i) { return i; }), C.rnd);
      put(root, '<h3 class="qq">Remets les étapes du pad thaï dans l’ordre</h3><p class="soft">Touche l’étape qui vient en premier, puis la suivante, et ainsi de suite.</p><ol class="done2"></ol><p class="gmsg" aria-live="polite"></p><div class="steps2">' +
        order.map(function (i) { return '<button type="button" data-g="s" data-i="' + i + '">' + S[i] + "</button>"; }).join("") + "</div>");
      var ol = root.querySelector(".done2");
      C.on(function (e) {
        var b = e.target.closest('[data-g="s"]'); if (!b || b.disabled) return;
        var i = +b.getAttribute("data-i");
        if (i === nx) {
          var li = document.createElement("li"); li.textContent = tp(S[i]); ol.appendChild(li); b.parentNode.removeChild(b); nx++; gmsg(root, "");
          if (nx === S.length) C.fin(errs, errs ? "Bravo ! Le pad thaï est prêt, avec " + pl(errs, "hésitation") + "." : "Bravo ! Le pad thaï est prêt, sans la moindre hésitation.");
        } else { errs++; gmsg(root, "Ce n’est pas encore le moment pour celle-là."); b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); }
      });
    }, function (r) { return r ? "Pad thaï remis en ordre, " + pl(r, "hésitation") + "." : "Pad thaï remis en ordre, sans hésitation."; });

    /* ───── la page : liste des jeux, puis le jeu choisi (#/mini-jeux/<jeu>) ───── */
    var runTok = 0, curId = null, curGame = null;
    function viewEl() { return $("#v-mini"); }
    function nDone() { return LIST.filter(function (id) { return data[id] && data[id].d; }).length; }
    function hubText() { var n = nDone(); return n ? n + " sur " + LIST.length + " terminés" : ""; }

    function run(id) {
      var root = $("#mn-game"), g = GAMES[id], token = ++runTok;
      root.innerHTML = ""; root.onclick = null;
      var C = { id: id, rnd: mulberry((Date.now() ^ Math.floor(Math.random() * 1e9)) >>> 0), over: false };
      C.alive = function () { var v = viewEl(); return token === runTok && !C.over && root.isConnected && v && !v.hidden; };
      C.on = function (fn) {
        root.onclick = function (e) {
          if (e.target.closest('[data-g="again"]')) { run(id); return; }
          if (!C.over) fn(e);
        };
      };
      C.on(function () {});
      C.fin = function (r, msg, win) {
        if (C.over) return; C.over = true;
        var s = data[id] = data[id] || {}; s.d = 1; s.r = r; s.n = (s.n || 0) + 1; save();
        if (win !== false) Confetti.burst(null, null, 70);
        var e = document.createElement("div"); e.className = "gend";
        e.innerHTML = '<p class="why"><b>' + esc(tp(msg)) + '</b></p><div class="acts"><button class="btn" type="button" data-g="again">Rejouer</button><a class="btn alt" href="#/mini-jeux">Les autres jeux</a></div>';
        root.appendChild(e);
        try { e.scrollIntoView({ block: "nearest", behavior: reduce ? "auto" : "smooth" }); } catch (x) {}
        hub("mini", hubText());
      };
      curGame = C;
      g.run(root, C);
    }

    function paintList() {
      qa("#mn-grid .mn-tile").forEach(function (a) {
        var id = a.getAttribute("data-id"), d = !!(data[id] && data[id].d);
        a.classList.toggle("done", d);
        var ck = $(".ck", a); if (ck) ck.hidden = !d;
        a.setAttribute("aria-label", GAMES[id].title + (d ? " : terminé" : ""));
      });
      var c = $("#mn-count"); if (c) { var n = nDone(); c.textContent = tp(n ? n + " sur " + LIST.length + " terminés. Les résultats restent sur ce téléphone." : "Aucun jeu terminé pour l’instant : lance-toi !"); }
    }

    function leave() { runTok++; curId = null; curGame = null; }

    function enter() {
      var parts = (location.hash || "").replace(/^#\/?/, "").split("/");
      var id = GAMES[parts[1]] ? parts[1] : null;
      var list = $("#mn-list"), stage = $("#mn-stage");
      if (!list || !stage) return;
      if (id) {
        list.hidden = true; stage.hidden = false;
        if (curId !== id || !curGame) { curId = id; run(id); }     /* le même jeu déjà affiché n'est pas relancé (retour dans l'appli) */
        var t = $("#mn-title"); if (t) t.textContent = GAMES[id].title;
        document.title = GAMES[id].title + " · Mini-jeux · Carnet Thaïlande";
        var h = $("#v-mini h1"); if (h) { h.setAttribute("tabindex", "-1"); }
      } else {
        leave(); stage.hidden = true; list.hidden = false; paintList();
      }
    }

    hub("mini", hubText());
    return { enter: enter, leave: leave };
  })();
