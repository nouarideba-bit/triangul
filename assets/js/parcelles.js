/* TRIANGUL — localiser la bonne parcelle.
   Le visiteur désigne sa parcelle sur la carte : elle n'est jamais choisie à sa place,
   car le point officiel d'une adresse tombe souvent sur la rue. Aucun prix ici.
   Services publics interrogés : IGN (Géoplateforme, API Carto) et Géorisques. */
(function () {
  "use strict";
  var M_LAT = 110540, M_LON = 111320;
  var mLon = function (lat) { return M_LON * Math.cos(lat * Math.PI / 180); };

  /* ---- Géométrie (longitude, latitude) ---- */
  function carre(lon, lat, m) {
    var dx = m / mLon(lat), dy = m / M_LAT;
    return { type: "Polygon", coordinates: [[[lon - dx, lat - dy], [lon + dx, lat - dy], [lon + dx, lat + dy], [lon - dx, lat + dy], [lon - dx, lat - dy]]] };
  }
  function polys(g) { return !g ? [] : g.type === "MultiPolygon" ? g.coordinates : [g.coordinates]; }
  function dansPoly(poly, p) {
    var dedans = false;
    poly.forEach(function (ring) {
      for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
        var a = ring[i], b = ring[j];
        if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) dedans = !dedans;
      }
    });
    return dedans;
  }
  function contient(g, p) { return polys(g).some(function (poly) { return dansPoly(poly, p); }); }
  /* Milieu du plus large segment intérieur, sur plusieurs horizontales */
  function pointInterieur(g) {
    var best = null, large = -1;
    polys(g).forEach(function (poly) {
      var ys = poly[0].map(function (c) { return c[1]; }), lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
      for (var k = 1; k < 10; k++) {
        var y = lo + (hi - lo) * (k / 10 + 0.0037), xs = [];
        poly.forEach(function (r) {
          for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
            if ((r[i][1] > y) !== (r[j][1] > y)) xs.push((r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]);
          }
        });
        xs.sort(function (a, b) { return a - b; });
        for (var n = 0; n + 1 < xs.length; n += 2) {
          if (xs[n + 1] - xs[n] > large) { large = xs[n + 1] - xs[n]; best = [(xs[n] + xs[n + 1]) / 2, y]; }
        }
      }
    });
    return best;
  }
  function distance(g, p) {
    if (contient(g, p)) return 0;
    var k = mLon(p[1]), min = Infinity;
    polys(g).forEach(function (poly) {
      poly.forEach(function (r) {
        for (var i = 1; i < r.length; i++) {
          var ax = (r[i - 1][0] - p[0]) * k, ay = (r[i - 1][1] - p[1]) * M_LAT, dx = (r[i][0] - p[0]) * k - ax, dy = (r[i][1] - p[1]) * M_LAT - ay;
          var l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l)) : 0;
          min = Math.min(min, Math.hypot(ax + t * dx, ay + t * dy));
        }
      });
    });
    return min;
  }
  function trier(parcelles, p) {
    return parcelles.map(function (f) { return { f: f, d: distance(f.geometry, p) }; })
      .sort(function (a, b) { return a.d - b.d; }).map(function (x) { return x.f; });
  }
  /* null si une surface manque : on n'affiche jamais un total faux */
  function surfaceTotale(parcelles) {
    if (!parcelles.length) return null;
    var t = 0;
    for (var i = 0; i < parcelles.length; i++) { var c = Number(parcelles[i].properties.contenance); if (!c) return null; t += c; }
    return t;
  }

  /* ---- Services publics ---- */
  function getJSON(url) {
    var ctl = window.AbortController ? new AbortController() : null;
    var timer = ctl && setTimeout(function () { ctl.abort(); }, 15000);
    return fetch(url, { headers: { Accept: "application/json" }, signal: ctl ? ctl.signal : undefined }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).finally(function () { clearTimeout(timer); });
  }
  var q = function (g) { return encodeURIComponent(JSON.stringify(g)); };
  function chercher(lon, lat, lire) {
    lire = lire || getJSON;
    var essai = function (m) {
      return lire("https://apicarto.ign.fr/api/cadastre/parcelle?geom=" + q(carre(lon, lat, m)))
        .then(function (r) { return trier((r.features || []).filter(function (f) { return f.geometry; }), [lon, lat]); });
    };
    return essai(40).then(function (l) { return l.length ? l : essai(120); });
  }

  var API = { carre: carre, contient: contient, pointInterieur: pointInterieur, distance: distance, trier: trier, surfaceTotale: surfaceTotale, chercher: chercher };
  if (typeof module !== "undefined" && module.exports) { module.exports = API; return; }

  /* ---- Page ---- */
  var form = document.getElementById("parcelle-form"), out = document.getElementById("diag-out");
  if (!form || !out) return;
  var ROOT = document.body.getAttribute("data-root") || "";
  var num = new Intl.NumberFormat("fr-FR");
  var esc = function (s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var ZONES = {
    U: "Zone urbaine : terrain en principe constructible, selon le règlement de la zone",
    AU: "Zone à urbaniser : ouverture à la construction prévue, souvent sous conditions",
    A: "Zone agricole : constructions très encadrées",
    N: "Zone naturelle : constructions très encadrées"
  };
  var STYLE = { color: "#FFFFFF", weight: 2, fillColor: "#2C3E35", fillOpacity: 0.12 };
  var CHOISI = { color: "#C5A059", weight: 4, fillColor: "#C5A059", fillOpacity: 0.5 };

  var map, couche, connues, choix, depart, tour = 0, demande = 0, remplis = {};

  var leaflet;
  function chargerCarte() {
    if (window.L) return Promise.resolve();
    if (leaflet) return leaflet;
    leaflet = new Promise(function (ok, ko) {
      var css = document.createElement("link"), js = document.createElement("script");
      css.rel = "stylesheet"; css.href = ROOT + "assets/js/vendor/leaflet/leaflet.css";
      js.src = ROOT + "assets/js/vendor/leaflet/leaflet.js";
      js.onload = ok; js.onerror = function () { leaflet = null; ko(new Error("carte")); };
      document.head.appendChild(css); document.head.appendChild(js);
    });
    return leaflet;
  }
  var ref = function (f) { return f.properties.section + " " + f.properties.numero; };
  var m2 = function (n) { return n ? num.format(n) + " m²" : "surface non renseignée"; };
  var liste = function () { return Object.keys(choix).map(function (k) { return choix[k]; }); };
  var dire = function (t) { var e = out.querySelector("[data-etat]"); if (e) e.textContent = t; };
  var attente = function (t) { out.innerHTML = '<div class="diag-loading" role="status"><span class="spinner" aria-hidden="true"></span>' + esc(t) + "</div>"; };
  function montrer() { // sur mobile, la carte est sous le formulaire : on l'amène à l'écran
    var r = out.getBoundingClientRect(), calme = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (r.top < 60 || r.top > innerHeight * 0.35) out.scrollIntoView({ block: "start", behavior: calme ? "auto" : "smooth" });
  }
  function oublier() { // une nouvelle recherche efface ce que nous avions écrit, pas ce que le visiteur a tapé
    Object.keys(remplis).forEach(function (id) { var el = document.getElementById(id); if (el && el.value === remplis[id]) el.value = ""; });
    remplis = {};
  }
  function ecrire(id, v) {
    var el = document.getElementById(id);
    if (!el || !v || (el.value && el.value !== remplis[id])) return;
    el.value = v; remplis[id] = v;
  }
  function panne() {
    if (map) { map.remove(); map = null; }
    out.innerHTML = '<p role="alert"><strong>Le service public ne répond pas pour le moment.</strong> Réessayez dans un instant, ou décrivez votre bien dans le <a href="#etude">formulaire</a> : nous faisons la recherche pour vous.</p>';
  }

  /* d : {pt, zoom, label, precis, message, charger} */
  function ouvrir(d) {
    var t = ++tour;
    depart = d; connues = {}; choix = {};
    oublier();
    attente("Ouverture de la carte et du cadastre…");
    return chargerCarte().then(function () {
      if (t !== tour) return;
      dessiner();
      if (d.charger) return voisines(d.pt);
    }).catch(function () { if (t === tour) panne(); });
  }
  function dessiner() {
    if (map) { map.remove(); map = null; }
    out.innerHTML =
      '<div class="diag-head"><h3 tabindex="-1">Touchez votre parcelle</h3></div>' +
      '<p class="parc-aide">' + esc(depart.message) + "</p>" +
      '<div class="parc-carte" role="region" aria-label="Carte des parcelles"></div>' +
      '<div class="parc-barre"><p class="parc-etat" data-etat role="status"></p><button type="button" class="parc-lien" data-centre>Afficher les parcelles au centre de la carte</button></div>' +
      '<div class="parc-liste" role="group" aria-label="Parcelles les plus proches"></div>' +
      '<div class="parc-choix"><p><strong>Est-ce bien votre terrain ?</strong> <span data-total>Aucune parcelle choisie.</span></p>' +
      '<button type="button" class="btn btn-sage" data-ok disabled>Oui, c\'est ma parcelle</button></div>' +
      '<p class="diag-note">Vous pouvez en choisir plusieurs. Surfaces du cadastre, indicatives. En copropriété, la parcelle est celle de l\'immeuble.</p>';
    var L = window.L;
    map = L.map(out.querySelector(".parc-carte"), { scrollWheelZoom: false, maxZoom: 20 }).setView([depart.pt[1], depart.pt[0]], depart.zoom);
    map.attributionControl.setPrefix(false);
    var fond = function (layer, fmt) {
      return L.tileLayer("https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=" + layer + "&STYLE=normal&TILEMATRIXSET=PM&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image/" + fmt,
        { maxNativeZoom: 19, maxZoom: 20, attribution: "© IGN" });
    };
    var photo = fond("ORTHOIMAGERY.ORTHOPHOTOS", "jpeg"), plan = fond("GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2", "png");
    (depart.zoom >= 17 ? photo : plan).addTo(map);
    L.control.layers({ "Vue aérienne": photo, "Plan": plan }).addTo(map);
    couche = L.geoJSON(null, {
      style: STYLE,
      onEachFeature: function (f, l) {
        l.bindTooltip(esc(ref(f) + " · " + m2(f.properties.contenance)));
        l.on("click", function (e) { L.DomEvent.stopPropagation(e); basculer(f.properties.idu); });
      }
    }).addTo(map);
    if (depart.precis) L.circleMarker([depart.pt[1], depart.pt[0]], { radius: 6, color: "#fff", weight: 2, fillColor: "#9E4B33", fillOpacity: 1, interactive: false }).addTo(map);
    var viser = function (ll) {
      if (map.getZoom() >= 17) return voisines([ll.lng, ll.lat]);
      var z = map.getZoom() < 14 ? 15 : 18; // de loin, un toucher rapproche d'abord
      map.setView(ll, z);
      if (z === 18 && !map.hasLayer(photo)) { map.removeLayer(plan); photo.addTo(map); }
      if (z === 18) voisines([ll.lng, ll.lat]); else dire("Touchez encore votre terrain pour vous en rapprocher.");
    };
    map.on("click", function (e) { viser(e.latlng); });
    out.querySelector("[data-centre]").addEventListener("click", function () { viser(map.getCenter()); });
    out.querySelector("[data-ok]").addEventListener("click", confirmer);
    out.querySelector("h3").focus({ preventScroll: true });
    montrer();
    if (!depart.charger) dire("Rapprochez-vous de votre terrain, puis touchez-le pour afficher les parcelles.");
  }
  function voisines(p) {
    var t = tour, n = ++demande;
    dire("Recherche des parcelles…");
    return chercher(p[0], p[1]).then(function (l) {
      if (t !== tour || n !== demande || !map) return;
      l.forEach(function (f) { if (!connues[f.properties.idu]) { connues[f.properties.idu] = f; couche.addData(f); } });
      peindre();
      lister(l.slice(0, 8));
      dire(l.length ? "Touchez votre parcelle sur la carte ou dans la liste." : "Aucune parcelle trouvée ici. Touchez un autre endroit de la carte.");
    }).catch(function () {
      if (t === tour && n === demande) dire("Le cadastre ne répond pas pour le moment. Touchez la carte pour réessayer, ou utilisez le formulaire plus bas.");
    });
  }
  function lister(l) {
    var box = out.querySelector(".parc-liste"), vus = {};
    box.innerHTML = liste().concat(l).filter(function (f) { var k = f.properties.idu, neuf = !vus[k]; vus[k] = 1; return neuf; }).map(function (f) {
      return '<button type="button" data-idu="' + esc(f.properties.idu) + '" aria-pressed="' + !!choix[f.properties.idu] + '"><strong>' + esc(ref(f)) + "</strong> " + esc(m2(f.properties.contenance)) + "</button>";
    }).join("");
    box.onclick = function (e) { var b = e.target.closest("[data-idu]"); if (b) basculer(b.getAttribute("data-idu")); };
  }
  function basculer(idu) {
    if (choix[idu]) delete choix[idu]; else choix[idu] = connues[idu];
    peindre();
    var box = out.querySelector(".parc-liste");
    if (choix[idu] && !box.querySelector('[data-idu="' + idu + '"]')) {
      var b = document.createElement("button");
      b.type = "button"; b.setAttribute("data-idu", idu);
      b.innerHTML = "<strong>" + esc(ref(connues[idu])) + "</strong> " + esc(m2(connues[idu].properties.contenance));
      box.insertBefore(b, box.firstChild);
    }
    box.querySelectorAll("[data-idu]").forEach(function (x) { x.setAttribute("aria-pressed", !!choix[x.getAttribute("data-idu")]); });
    var l = liste();
    out.querySelector("[data-ok]").disabled = !l.length;
    out.querySelector("[data-ok]").textContent = l.length > 1 ? "Oui, ce sont mes parcelles" : "Oui, c'est ma parcelle";
    out.querySelector("[data-total]").textContent = !l.length ? "Aucune parcelle choisie." :
      (l.length > 1 ? l.length + " parcelles (" + l.map(ref).join(", ") + ")" : "Parcelle " + ref(l[0])) + ", " + m2(surfaceTotale(l)) + ".";
  }
  function peindre() {
    couche.eachLayer(function (l) { var on = !!choix[l.feature.properties.idu]; l.setStyle(on ? CHOISI : STYLE); if (on) l.bringToFront(); });
  }

  /* ---- Après « Oui, c'est ma parcelle » ---- */
  function dessin(l) {
    var o = pointInterieur(l[0].geometry), k = mLon(o[1]), minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    var d = l.map(function (f) {
      return polys(f.geometry).map(function (poly) {
        return poly.map(function (r) {
          return "M" + r.map(function (c) {
            var x = (c[0] - o[0]) * k, y = -(c[1] - o[1]) * M_LAT;
            minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y);
            return x.toFixed(1) + "," + y.toFixed(1);
          }).join("L") + "Z";
        }).join("");
      }).join("");
    }).join("");
    var w = maxx - minx || 1, h = maxy - miny || 1, pad = Math.max(w, h) * 0.12;
    return '<div class="diag-shape"><svg viewBox="' + [minx - pad, miny - pad, w + 2 * pad, h + 2 * pad].join(" ") + '" role="img" aria-label="Contour du terrain choisi"><path d="' + d +
      '" fill="#F2E9D6" fill-rule="evenodd" stroke="#8A6A2B" stroke-width="' + (Math.max(w, h) / 120).toFixed(2) + '" stroke-linejoin="round"/></svg></div>';
  }
  function confirmer() {
    var l = liste(), t = ++tour, d = depart;
    if (!l.length) return;
    var pts = l.map(function (f) { return pointInterieur(f.geometry); });
    var com = l[0].properties;
    var sonAdresse = d.precis && d.label && Math.min.apply(null, l.map(function (f) { return distance(f.geometry, d.pt); })) <= 60;
    var ko = function () { return null; };
    map.remove(); map = null;
    attente("Interrogation du plan local d'urbanisme et des risques…");
    Promise.all([
      Promise.all(pts.map(function (p) { return getJSON("https://apicarto.ign.fr/api/gpu/zone-urba?geom=" + q({ type: "Point", coordinates: p })).catch(ko); })),
      getJSON("https://georisques.gouv.fr/api/v1/gaspar/risques?code_insee=" + encodeURIComponent(com.code_insee)).catch(ko),
      sonAdresse ? d.label : getJSON("https://data.geopf.fr/geocodage/reverse?limit=1&lon=" + pts[0][0] + "&lat=" + pts[0][1]).then(function (r) { return r.features && r.features[0] ? r.features[0].properties.label : null; }).catch(ko)
    ]).then(function (r) { if (t === tour) resultat(l, r[0], r[1], r[2] || com.nom_com, pts[0]); })
      .catch(function () { if (t === tour) panne(); });
  }
  function resultat(l, plu, geor, adresse, pt) {
    var zones = [], types = [], panneplu = plu.some(function (z) { return !z; }), trou = false;
    plu.forEach(function (z) {
      var f = z && z.features && z.features[0];
      if (z && !f) trou = true;
      if (!f) return;
      var nom = f.properties.libelong || f.properties.libelle, ty = String(f.properties.typezone || "");
      ty = ty.indexOf("AU") === 0 ? "AU" : ty.charAt(0) === "A" ? "A" : ty.charAt(0) === "N" ? "N" : ty === "U" ? "U" : "";
      types.push(ty);
      if (!zones.some(function (x) { return x.nom === nom; })) zones.push({ nom: nom, ty: ty });
    });
    var risques = [];
    if (geor && geor.data) geor.data.forEach(function (c) { (c.risques_detail || []).forEach(function (x) { if (risques.indexOf(x.libelle_risque_long) < 0) risques.push(x.libelle_risque_long); }); });
    var surf = surfaceTotale(l), meme = types.length === l.length && types.every(function (x) { return x === types[0]; }) ? types[0] : null;
    var verdict = "Règles d'urbanisme à vérifier", cls = "";
    if (meme === "U" && surf >= 800) { verdict = "Potentiel à étudier en priorité"; cls = "fort"; }
    else if (meme === "U" && surf >= 300) verdict = "Potentiel à confirmer";
    else if (meme === "U" && surf) verdict = "Petite parcelle : à étudier avec les voisins";
    else if (meme === "AU") verdict = "Potentiel à moyen terme";
    else if (meme === "A" || meme === "N") { verdict = "Constructibilité limitée"; cls = "faible"; }
    var txtZone = zones.map(function (z) { return esc(z.nom) + (ZONES[z.ty] ? "<br><small>" + esc(ZONES[z.ty]) + "</small>" : ""); });
    if (panneplu) txtZone.push("Service momentanément indisponible : nous vérifierons la zone pour vous");
    if (trou) txtZone.push("Non publiée sur le Géoportail de l'urbanisme : à vérifier en mairie");
    var txtRisque = !geor || !geor.data ? "Service momentanément indisponible" : risques.length ? esc(risques.slice(0, 5).join(" · ")) : "Aucun risque majeur recensé pour la commune";
    var gpu = "https://www.geoportail-urbanisme.gouv.fr/map/#tile=1&lon=" + pt[0] + "&lat=" + pt[1] + "&zoom=18";
    out.innerHTML =
      '<div class="diag-head"><h3 tabindex="-1">' + esc(adresse) + '</h3><span class="diag-verdict ' + cls + '">' + esc(verdict) + "</span></div>" + dessin(l) +
      '<dl class="diag-rows">' +
      "<div><dt>" + (l.length > 1 ? "Parcelles choisies" : "Parcelle choisie") + "</dt><dd>" + esc(l.map(ref).join(", ")) + " – " + esc(l[0].properties.nom_com) + "</dd></div>" +
      "<div><dt>Surface cadastrale</dt><dd>" + m2(surf) + "</dd></div>" +
      "<div><dt>Zone du PLU</dt><dd>" + txtZone.join("<br>") + "</dd></div>" +
      "<div><dt>Risques de la commune</dt><dd>" + txtRisque + "</dd></div></dl>" +
      '<div class="btn-row"><a class="btn btn-sage" href="#etude">Recevoir l\'étude complète gratuite</a><button type="button" class="btn btn-line" data-modifier>Changer de parcelle</button></div>' +
      '<p class="diag-note">La demande d\'étude reprend votre parcelle. Notre équipe étudie ensuite le prix avec vous. Pré-diagnostic indicatif établi à partir des données publiques de l\'IGN et de Géorisques ; il ne remplace pas une étude de faisabilité. <a href="' + esc(gpu) + '" target="_blank" rel="noopener">Voir le règlement du PLU</a></p>';
    ecrire("t-adresse", adresse);
    ecrire("t-cadastre", l.map(function (f) { return f.properties.idu; }).join(", "));
    ecrire("t-surface", surf ? surf + " m²" : "");
    out.querySelector("h3").focus({ preventScroll: true });
    montrer();
    out.querySelector("[data-modifier]").addEventListener("click", function () {
      var d = depart;
      ouvrir(d.precis ? { pt: d.pt, zoom: 19, label: d.label, precis: true, charger: true, message: "Touchez la bonne parcelle, puis confirmez." }
        : { pt: pt, zoom: 18, precis: false, charger: true, message: "Touchez la bonne parcelle, puis confirmez." });
    });
  }

  /* ---- Trois façons de commencer ---- */
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = form.elements.adresse.value.trim(), t;
    if (v.length < 6) { form.elements.adresse.focus(); return; }
    t = ++tour;
    oublier();
    attente("Recherche de l'adresse…");
    if (map) { map.remove(); map = null; }
    getJSON("https://data.geopf.fr/geocodage/search?limit=1&q=" + encodeURIComponent(v)).then(function (g) {
      if (t !== tour) return;
      var f = g.features && g.features[0];
      if (!f || f.properties.score < 0.4) {
        out.innerHTML = '<p role="alert"><strong>Adresse introuvable.</strong> Vérifiez le numéro, la rue, le code postal et la commune, ou choisissez votre terrain sur la carte.</p>';
        return;
      }
      var p = f.properties, exact = p.type === "housenumber", rue = p.type === "street" || p.type === "locality";
      ouvrir({ pt: f.geometry.coordinates, zoom: exact ? 19 : rue ? 18 : 15, label: exact ? p.label : null, precis: exact, charger: exact || rue,
        message: exact ? p.label + ". Le point rouge marque l'adresse ; votre terrain est à côté ou dessous."
          : "Numéro non reconnu : la carte est centrée sur « " + p.label + " ». Déplacez-la jusqu'à votre terrain et touchez-le." });
    }).catch(function () { if (t === tour) panne(); });
  });
  document.querySelectorAll("[data-carte]").forEach(function (b) {
    b.addEventListener("click", function () {
      ouvrir({ pt: [2.35, 48.85], zoom: 10, charger: false, message: "Zoomez jusqu'à votre commune, puis touchez votre terrain." });
    });
  });
  document.querySelectorAll("[data-gps]").forEach(function (b) {
    var note = document.querySelector("[data-gps-note]");
    if (!navigator.geolocation) { b.hidden = true; return; }
    b.addEventListener("click", function () {
      var t = tour; // une recherche lancée entre-temps l'emporte
      b.disabled = true; note.textContent = "Localisation en cours…";
      navigator.geolocation.getCurrentPosition(function (pos) {
        b.disabled = false; note.textContent = "";
        if (t !== tour) return;
        var c = pos.coords, flou = c.accuracy > 100;
        ouvrir({ pt: [c.longitude, c.latitude], zoom: flou ? 16 : 19, precis: !flou, charger: !flou,
          message: flou ? "Position approximative (à " + num.format(Math.round(c.accuracy)) + " m près). Déplacez la carte jusqu'à votre terrain et touchez-le."
            : "Le point rouge indique votre position, à " + Math.round(c.accuracy) + " m près. Touchez votre terrain : ce n'est pas toujours la parcelle sous le point." });
      }, function (err) {
        b.disabled = false;
        note.textContent = (err.code === 1 ? "Localisation refusée." : "Position introuvable.") + " Tapez votre adresse ou choisissez sur la carte.";
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 });
    });
  });
})();
