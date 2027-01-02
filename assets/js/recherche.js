/* TRIANGUL — recherche dans le site. Tout se passe dans le navigateur : rien n'est envoyé ni enregistré. */
(function () {
  "use strict";
  var ROOT = document.body.getAttribute("data-root") || "", V = "1";
  var LOUPE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/></svg>';
  var IDEES = ["Prix de mon terrain", "Maison héritée", "Permis refusé", "Prêt à taux zéro", "Rendez-vous"];
  var VIDES = " a au aux avec ce ces comment d dans de des du en est et il je l la le les ma mes mon ne nous on ou par pas pour qu que qui quoi s sa se ses son sur un une vos votre vous y ".split(" ");
  var index = null, attente = null, n = 0;
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* même longueur que l'original, pour pouvoir surligner au bon endroit */
  function plat(s) { return Array.from(String(s)).map(function (c) { var x = c.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); return c === "’" || c === "'" ? " " : x.length === c.length ? x : c; }).join(""); }
  function charger() {
    if (!attente) attente = fetch(ROOT + "assets/js/recherche-index.json?v=" + V).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (l) {
      index = l.map(function (p) { return { p: p, n: " " + plat(p.n), h: " " + plat(p.h), d: " " + plat(p.d), s: " " + plat(p.s), t: " " + plat(p.t) }; });
    }).catch(function (e) { attente = null; throw e; });
    return attente;
  }
  function racine(m) { return m.length > 4 ? m.replace(/(es|s|x|ees|ee|er)$/, "") : m; }
  function mots(q) { var l = plat(q).split(/[^a-z0-9œ]+/).filter(Boolean), u = l.filter(function (m) { return VIDES.indexOf(m) < 0; }); return (u.length ? u : l).map(racine); }
  function debut(s, m) { var i = s.search(new RegExp("[^a-z0-9œ]" + m)); return i < 0 ? -1 : i; }
  function chercher(q) {
    var M = mots(q), res = [];
    if (!M.length) return res;
    index.forEach(function (x) {
      var pts = 0, ok = 0;
      M.forEach(function (m) { var s = (debut(x.n, m) >= 0 ? 12 : 0) + (debut(x.h, m) >= 0 ? 5 : 0) + (debut(x.d, m) >= 0 ? 4 : 0) + (debut(x.s, m) >= 0 ? 8 : 0) + (debut(x.t, m) >= 0 ? 1 : 0); if (s) ok++; pts += s; });
      if (ok === M.length) res.push([pts + 100, x]); else if (ok && M.length > 1 && ok >= M.length / 2) res.push([pts, x]);
    });
    res.sort(function (a, b) { return b[0] - a[0]; });
    return res.slice(0, 8).map(function (r) { return r[1]; });
  }
  function surligner(s, M) {
    var p = " " + plat(s), z = [];
    M.forEach(function (m) { var re = new RegExp("[^a-z0-9œ](" + m + "[a-z0-9œ]*)", "g"), r; while ((r = re.exec(p))) { z.push([r.index, r.index + r[1].length]); re.lastIndex = r.index + 1; } });
    z.sort(function (a, b) { return a[0] - b[0]; });
    var o = "", k = 0; z.forEach(function (c) { if (c[0] < k) return; o += esc(s.slice(k, c[0])) + "<mark>" + esc(s.slice(c[0], c[1])) + "</mark>"; k = c[1]; });
    return o + esc(s.slice(k));
  }
  function extrait(x, M) {
    var i = -1; M.some(function (m) { if (debut(" " + plat(x.p.d), m) >= 0) { i = -2; return true; } return false; });
    if (i === -2) return x.p.d;
    M.some(function (m) { i = debut(x.t, m); return i >= 0; });
    if (i < 0) return x.p.d;
    var a = Math.max(0, i - 60), s = x.p.t; if (a) a = s.indexOf(" ", a) + 1; var b = a + 170; if (b < s.length) b = s.lastIndexOf(" ", b);
    return (a ? "… " : "") + s.slice(a, b) + (b < s.length ? " …" : "");
  }
  function monter(hote, fermer) {
    var id = "rech-" + (++n), d = document.createElement("div"); d.className = "rech"; d.setAttribute("role", "search");
    d.innerHTML = '<div class="rech-tete"><div class="rech-champ">' + LOUPE + '<input id="' + id + '" type="search" autocomplete="off" enterkeyhint="search" aria-label="Rechercher dans le site" placeholder="Terrain, succession, financement…"></div>' + (fermer ? '<button type="button" class="rech-fermer">Fermer</button>' : "") + '</div><div class="rech-idees">' + IDEES.map(function (t) { return '<button type="button">' + t + "</button>"; }).join("") + '</div><p class="rech-etat" role="status"></p><ul class="rech-liste"></ul>';
    hote.appendChild(d);
    var champ = d.querySelector("input"), etat = d.querySelector(".rech-etat"), liste = d.querySelector("ul"), idees = d.querySelector(".rech-idees");
    function maj() {
      var q = champ.value.trim(); idees.hidden = !!q; idees.style.display = q ? "none" : "";
      if (q.length < 2) { etat.textContent = ""; liste.innerHTML = ""; return; }
      charger().then(function () {
        if (q !== champ.value.trim()) return;
        var r = chercher(q), M = mots(q);
        etat.textContent = r.length ? (r.length === 8 ? "Les 8 pages les plus proches" : r.length + (r.length > 1 ? " pages trouvées" : " page trouvée")) : "Aucune page pour « " + q + " ». Essayez un mot plus simple, ou écrivez-nous.";
        liste.innerHTML = r.map(function (x) { return '<li><a href="' + ROOT + x.p.u + '"><small>' + esc(x.p.g) + "</small><strong>" + surligner(x.p.n, M) + "</strong><span>" + surligner(extrait(x, M), M) + "</span></a></li>"; }).join("") || '<li><a href="' + ROOT + 'contact.html#ecrire"><strong>Poser ma question à TRIANGUL</strong><span>Nous vous répondons sous 5 jours ouvrés.</span></a></li>';
        liste.scrollTop = 0;
      }).catch(function () { etat.textContent = "La recherche ne répond pas. Consultez le plan du site."; liste.innerHTML = '<li><a href="' + ROOT + 'plan-du-site.html"><strong>Plan du site</strong></a></li>'; });
    }
    champ.addEventListener("input", maj);
    champ.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === "ArrowDown") { var a = liste.querySelector("a"); if (a) { e.preventDefault(); if (e.key === "Enter") a.click(); else a.focus(); } } });
    liste.addEventListener("keydown", function (e) { if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; var li = e.target.closest("li"), c = e.key === "ArrowDown" ? li.nextElementSibling : li.previousElementSibling; e.preventDefault(); if (c) c.firstChild.focus(); else if (e.key === "ArrowUp") champ.focus(); });
    idees.addEventListener("click", function (e) { if (e.target.tagName === "BUTTON") { champ.value = e.target.textContent; maj(); champ.focus(); } });
    if (fermer) d.querySelector(".rech-fermer").addEventListener("click", fermer);
    return champ;
  }
  var css = document.createElement("link"); css.rel = "stylesheet"; css.href = ROOT + "assets/css/recherche.css?v=" + V;
  css.onload = function () {
    var barre = document.querySelector(".header-in"); if (!barre || !window.HTMLDialogElement) return;
    var b = document.createElement("button"); b.type = "button"; b.className = "rech-btn"; b.setAttribute("aria-label", "Rechercher dans le site"); b.innerHTML = LOUPE;
    if (window.matchMedia("(max-width: 1060px)").matches) barre.insertBefore(b, barre.querySelector(".nav-toggle")); else barre.appendChild(b);
    var dlg = null, champ;
    b.addEventListener("click", function () {
      if (!dlg) { dlg = document.createElement("dialog"); dlg.className = "rech-dialog"; dlg.setAttribute("aria-label", "Recherche"); document.body.appendChild(dlg); champ = monter(dlg, function () { dlg.close(); }); dlg.addEventListener("click", function (e) { if (e.target === dlg) dlg.close(); }); }
      charger().catch(function () {}); dlg.showModal(); champ.focus(); champ.select();
    });
  };
  document.head.appendChild(css);
  var h = document.querySelector("[data-recherche]"); if (h) monter(h);
})();
