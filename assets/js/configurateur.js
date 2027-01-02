/* Configurateur « Le prêt-à-loger » (démonstration).
   Pour ajouter un choix : une ligne dans ETAPES + deux images dans assets/img/configurateur/ (nom.webp et nom-v.webp). */
(function () {
  "use strict";
  var IMG = "assets/img/configurateur/";

  var ETAPES = [
    { id: "sol", onglet: "Sol", piece: "Séjour", titre: "Le sol du séjour", aide: "Bois chaleureux ou carrelage facile à vivre.", choix: [
      { id: "sol-chene", nom: "Parquet chêne clair", note: "Pose en bâtons rompus" },
      { id: "sol-fume", nom: "Parquet chêne fumé", note: "Lames larges, pose droite" },
      { id: "sol-pierre", nom: "Carrelage effet pierre", note: "Grand format, entretien simple" } ] },
    { id: "mur", onglet: "Peinture", piece: "Chambre", titre: "La peinture de la chambre", aide: "Une couleur sur le mur de la tête de lit.", choix: [
      { id: "mur-blanc", nom: "Blanc chaud", note: "Lumineux et neutre" },
      { id: "mur-sauge", nom: "Vert sauge", note: "Doux et apaisant" },
      { id: "mur-argile", nom: "Terre d'argile", note: "Chaleureux" },
      { id: "mur-nuit", nom: "Bleu nuit", note: "Profond et enveloppant" } ] },
    { id: "cuisine", onglet: "Cuisine", piece: "Cuisine", titre: "Les façades de la cuisine", aide: "Le plan de travail en pierre claire ne change pas.", choix: [
      { id: "cui-blanc", nom: "Blanc mat", note: "Discret, agrandit la pièce" },
      { id: "cui-sauge", nom: "Vert sauge mat", note: "Une touche de couleur" },
      { id: "cui-noyer", nom: "Noyer", note: "Bois naturel veiné" } ] },
    { id: "bain", onglet: "Salle de bains", piece: "Salle de bains", titre: "Le carrelage de la salle de bains", aide: "Meuble en chêne et robinetterie laiton dans les trois versions.", choix: [
      { id: "bain-pierre", nom: "Pierre claire", note: "Sol et murs assortis" },
      { id: "bain-anthracite", nom: "Pierre anthracite", note: "Sol et murs foncés" },
      { id: "bain-vert", nom: "Carreaux verts émaillés", note: "Aux murs, sol en pierre claire" } ] },
    { id: "parking", onglet: "Parking", piece: "Stationnement", titre: "Votre stationnement", aide: "En sous-sol, en extérieur, ou à vélo.", choix: [
      { id: "pk-soussol", nom: "Place en sous-sol", note: "Abritée et fermée" },
      { id: "pk-aerien", nom: "Place aérienne", note: "En extérieur, au pied de l'immeuble" },
      { id: "pk-velo", nom: "Sans voiture", note: "Accès au local à vélos" } ] },
    { id: "plus", onglet: "Options", piece: "Options", titre: "Vos options", aide: "Cochez tout ce qui vous serait utile.", image: "opt-rangements", multiple: [
      { id: "placards", nom: "Placards sur mesure", note: "Entrée et chambres" },
      { id: "bureau", nom: "Coin bureau intégré", note: "Pour télétravailler" },
      { id: "volets", nom: "Volets connectés", note: "Commande au mur ou à distance" },
      { id: "douche", nom: "Douche sécurisée", note: "Siège et barre d'appui" },
      { id: "cave", nom: "Cave", note: "En sous-sol" } ] },
    { id: "bilan", onglet: "Bilan", piece: "Votre logement", titre: "Votre logement sur mesure" }
  ];

  /* Logements d'exemple : mêmes règles que _refonte/src/lib/lots.js */
  var TYPES = [["T4", "T2", "T3", "T4"], ["T4", "T2", "T3", "T4"], ["T3", "T2", "T3", "T4"], ["T4", "T2", "T3", "T4"], ["T4", "T3", "T2", "T4"], ["T5", "T3", "T3", "T5"]];
  var SURFACE = { T2: 44, T3: 64, T4: 82, T5: 104 };
  function lireLot() {
    var m = /^A([0-5])0([1-4])$/.exec(new URLSearchParams(location.search).get("lot") || "");
    if (!m) return null;
    var e = +m[1], t = TYPES[e][m[2] - 1];
    return { id: m[0], texte: "Logement " + m[0] + ", " + t + " de " + SURFACE[t] + " m², " + (e === 0 ? "rez-de-jardin" : e === 5 ? "attique" : e === 1 ? "1er étage" : e + "e étage") };
  }

  var lot = lireLot();
  var CLE = "triangul-pret-a-loger-" + (lot ? lot.id : "exemple");
  var $ = function (id) { return document.getElementById(id); };
  var courante = 0;
  var choix = { borne: false, plus: [] };
  ETAPES.forEach(function (e) { if (e.choix) choix[e.id] = e.choix[0].id; });

  /* Reprise de la sélection sur cet appareil (facultatif : peut être bloqué par le navigateur) */
  try {
    var s = JSON.parse(localStorage.getItem(CLE) || "null");
    if (s) {
      ETAPES.forEach(function (e) { if (e.choix && e.choix.some(function (c) { return c.id === s[e.id]; })) choix[e.id] = s[e.id]; });
      choix.borne = s.borne === true;
      choix.plus = ETAPES[5].multiple.map(function (o) { return o.id; }).filter(function (o) { return Array.isArray(s.plus) && s.plus.indexOf(o) >= 0; });
    }
  } catch (err) { /* sans reprise */ }
  function garder() { try { localStorage.setItem(CLE, JSON.stringify(choix)); } catch (err) { /* sans reprise */ } }

  function trouve(e) { return e.choix.filter(function (c) { return c.id === choix[e.id]; })[0]; }
  function avecBorne() { return choix.borne && choix.parking !== "pk-velo"; }
  function image(e) {
    if (e.id === "parking") return choix.parking + (avecBorne() ? "-borne" : "");
    if (e.choix) return choix[e.id];
    return e.image || choix.sol;
  }
  function libelle(e) {
    if (e.id === "plus") return e.multiple.filter(function (o) { return choix.plus.indexOf(o.id) >= 0; }).map(function (o) { return o.nom; }).join(", ") || "Aucune option";
    if (e.id === "parking") return trouve(e).nom + (choix.parking === "pk-velo" ? "" : avecBorne() ? ", avec borne de recharge" : ", sans borne de recharge");
    return e.choix ? trouve(e).nom : lot ? lot.id : "Logement d'exemple";
  }

  /* Photo : la nouvelle s'affiche par-dessus dès qu'elle est chargée */
  var demandee = "";
  function montrer(nom, alt) {
    if (nom === demandee) return;
    demandee = nom;
    var i = new Image();
    i.alt = alt;
    /* la borne est à droite des photos de stationnement : on la garde dans le cadre */
    i.style.objectPosition = nom.indexOf("pk-soussol") === 0 ? "100% 50%" : nom.indexOf("pk-aerien") === 0 ? "75% 50%" : "";
    i.onload = function () {
      if (nom !== demandee) return;
      $("photos").appendChild(i);
      i.getBoundingClientRect();
      i.className = "on";
      setTimeout(function () {
        if (nom !== demandee) return;
        Array.prototype.slice.call($("photos").children).forEach(function (x) { if (x !== i) x.remove(); });
      }, 800);
    };
    i.src = IMG + nom + ".webp";
  }
  function precharger(e) {
    (e && e.choix || []).forEach(function (c) { new Image().src = IMG + c.id + ".webp"; });
  }

  function carte(type, nom, c, coche, vignette) {
    return '<label class="carte' + (vignette ? "" : " case") + '"><input type="' + type + '" name="' + nom + '" value="' + c.id + '"' + (coche ? " checked" : "") + ">" +
      (vignette ? '<img src="' + IMG + c.id + '-v.webp" alt="" width="152" height="120">' : "") +
      "<span><strong>" + c.nom + "</strong><small>" + c.note + "</small></span><i></i></label>";
  }
  function borneHtml() {
    if (choix.parking === "pk-velo") return "";
    return '<div class="sous">' + carte("checkbox", "borne", { id: "oui", nom: "Ajouter une borne de recharge", note: "Pour voiture électrique ou hybride rechargeable" }, choix.borne) + "</div>";
  }
  function message() {
    return ["Bonjour,", "", "Voici ma sélection « prêt-à-loger » (programme d'exemple)" + (lot ? " – " + lot.texte : "") + " :"]
      .concat(ETAPES.slice(0, 6).map(function (e) { return "- " + e.piece + " : " + libelle(e); }))
      .concat(["", "J'aimerais être recontacté pour un projet de ce type."]).join("\n");
  }
  function bilanHtml() {
    var h = "<h2>" + ETAPES[6].titre + '</h2><ul class="recap">';
    ETAPES.slice(0, 6).forEach(function (e, n) {
      h += '<li><img src="' + IMG + image(e) + '-v.webp" alt="" width="152" height="120"><span><small>' + e.piece + "</small><strong>" + libelle(e) + '</strong></span><button type="button" data-aller="' + n + '" aria-label="Modifier : ' + e.piece + '">Modifier</button></li>';
    });
    return h + '</ul><a class="b b-plein envoi" href="contact.html?objet=' + encodeURIComponent("L'achat d'un logement") + "&message=" + encodeURIComponent(message()) + '#ecrire">Envoyer ma sélection à TRIANGUL</a>';
  }

  function legende() {
    var e = ETAPES[courante];
    $("leg-piece").textContent = e.piece;
    $("leg-choix").textContent = libelle(e);
    montrer(image(e), e.piece + " : " + libelle(e));
  }

  function afficher(deplacer) {
    var e = ETAPES[courante];
    $("etapes").innerHTML = ETAPES.map(function (x, n) {
      return "<li" + (n < courante ? ' class="fait"' : "") + '><button type="button" data-aller="' + n + '"' + (n === courante ? ' aria-current="step"' : "") + ">" + x.onglet + "</button></li>";
    }).join("");
    if (e.id === "bilan") $("etape").innerHTML = bilanHtml();
    else {
      $("etape").innerHTML = "<fieldset><legend>" + e.titre + '</legend><p class="aide">' + e.aide + '</p><div class="choix">' +
        (e.choix ? e.choix.map(function (c) { return carte("radio", e.id, c, choix[e.id] === c.id, true); })
                 : e.multiple.map(function (c) { return carte("checkbox", "plus", c, choix.plus.indexOf(c.id) >= 0); })).join("") +
        '</div></fieldset><div id="borne">' + (e.id === "parking" ? borneHtml() : "") + "</div>";
    }
    $("prec").hidden = courante === 0;
    $("suiv").hidden = courante === ETAPES.length - 1;
    $("suiv").textContent = courante === ETAPES.length - 2 ? "Voir mon bilan" : "Suivant";
    legende();
    precharger(e);
    precharger(ETAPES[courante + 1]);
    if (deplacer) {
      $("etape").focus({ preventScroll: true });
      if (matchMedia("(max-width: 900px)").matches) $("etape").scrollIntoView({ block: "start" });
      var actif = $("etapes").querySelector("[aria-current]");
      $("etapes").scrollLeft = actif.parentNode.offsetLeft - $("etapes").offsetLeft - 18;
    }
  }

  $("etape").addEventListener("change", function (ev) {
    var t = ev.target;
    if (t.name === "borne") choix.borne = t.checked;
    else if (t.name === "plus") {
      choix.plus = choix.plus.filter(function (x) { return x !== t.value; });
      if (t.checked) choix.plus.push(t.value);
    } else {
      choix[t.name] = t.value;
      if (t.name === "parking") $("borne").innerHTML = borneHtml();
    }
    garder();
    legende();
  });
  $("etape").addEventListener("submit", function (ev) { ev.preventDefault(); });
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest("[data-aller]");
    if (b) { courante = +b.getAttribute("data-aller"); afficher(true); }
  });
  $("prec").addEventListener("click", function () { courante--; afficher(true); });
  $("suiv").addEventListener("click", function () { courante++; afficher(true); });

  $("lot").textContent = lot ? lot.texte : "Logement d'exemple";
  afficher(false);
})();
