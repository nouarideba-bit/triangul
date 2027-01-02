/* Simulateur de la page financement.html. Tout est calculé dans la page : rien n'est enregistré ni envoyé.
   Barème du PTZ (logement neuf) : service-public.gouv.fr, fiche F10871, vérifiée le 1er janvier 2027. À revoir à chaque changement. */
(function () {
  "use strict";
  var form = document.getElementById("simu");
  if (!form) return;

  var PLAFOND = { A: [49000, 73500, 88200, 102900, 117600, 132300, 147000, 161700], B1: [34500, 51750, 62100, 72450, 82800, 93150, 103500, 113850], B2: [31500, 47250, 56700, 66150, 75600, 85050, 94500, 103950], C: [28500, 42750, 51300, 59850, 68400, 76950, 85500, 94050] };
  var COUT = { A: [150000, 225000, 270000, 315000, 360000], B1: [135000, 202500, 243000, 283500, 324000], B2: [110000, 165000, 198000, 231000, 264000], C: [100000, 150000, 180000, 210000, 240000] };
  var TRANCHE = { A: [25000, 31000, 37000, 49000], B1: [21500, 26000, 30000, 34500], B2: [18000, 22500, 27000, 31500], C: [15000, 19500, 24000, 28500] };
  var COEF = [1, 1.5, 1.8, 2.1, 2.4];
  var PART = { appartement: [0.5, 0.4, 0.4, 0.2], maison: [0.3, 0.2, 0.2, 0.1] };
  var DUREE = [[25, 10], [20, 8], [15, 2], [10, 0]]; /* durée totale, années sans remboursement */

  function ptz(d, besoin) {
    if (!d.primo) return { montant: 0, motif: "Cochez la case sur votre résidence principale pour estimer un prêt à taux zéro." };
    if (!d.rfr) return { montant: 0, motif: "Indiquez votre revenu fiscal de référence pour estimer un prêt à taux zéro." };
    var ressources = Math.max(d.rfr, d.prix / 9);
    if (ressources > PLAFOND[d.zone][Math.min(d.pers, 8) - 1]) return { montant: 0, motif: "Vos ressources dépassent le plafond du prêt à taux zéro pour cette zone." };
    var n = Math.min(d.pers, 5) - 1, q = ressources / COEF[n], t = 0;
    while (t < 3 && q > TRANCHE[d.zone][t]) t++;
    var m = PART[d.type][t] * Math.min(d.prix, COUT[d.zone][n]);
    /* le PTZ ne peut pas dépasser l'autre prêt (ou 125 % de l'autre prêt en tranche 1) */
    m = Math.min(m, t === 0 ? besoin * 1.25 / 2.25 : besoin / 2);
    return { montant: Math.floor(m), duree: DUREE[t][0], differe: DUREE[t][1], tranche: t + 1 };
  }
  function mensualite(capital, ans, taux) {
    var n = ans * 12, r = taux / 1200;
    return r ? capital * r / (1 - Math.pow(1 + r, -n)) : capital / n;
  }
  function estimer(d) {
    var frais = d.prix * 0.025, besoin = Math.max(d.prix + frais - d.apport, 0), z = ptz(d, besoin);
    var principal = mensualite(besoin - z.montant, d.duree, d.taux);
    var zero = z.montant ? z.montant / ((z.duree - z.differe) * 12) : 0;
    return { frais: frais, besoin: besoin, ptz: z, debut: z.differe ? principal : principal + zero, ensuite: principal + zero, sans: mensualite(besoin, d.duree, d.taux) };
  }
  window.triangulFinancement = estimer; /* utilisé par les tests */

  var eur = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
  var $ = function (id) { return document.getElementById(id); };
  function ligne(a, b) { return "<li><span>" + a + "</span><strong>" + b + "</strong></li>"; }

  function calculer() {
    var e = form.elements, v = function (n) { return Math.max(parseFloat(String(e[n].value).replace(",", ".")) || 0, 0); };
    var d = { prix: v("prix"), apport: v("apport"), revenu: v("revenu"), duree: v("duree") || 25, taux: v("taux"), primo: e.primo.checked, pers: Math.max(Math.round(v("pers")), 1), zone: e.zone.value, type: e.type.value, rfr: v("rfr") };
    var r = estimer(d), z = r.ptz, h = "";
    $("simu-ptz").hidden = !d.primo;
    $("simu-titre").textContent = z.montant && z.differe ? "Par mois, les " + z.differe + " premières années" : "Par mois";
    $("simu-mois").textContent = eur.format(r.debut);
    h += ligne("Frais de notaire estimés (2,5 %)", eur.format(r.frais));
    h += ligne("Total à emprunter", eur.format(r.besoin));
    if (z.montant) {
      h += ligne("Dont prêt à taux zéro", eur.format(z.montant));
      if (z.differe) h += ligne("Mensualité quand vous remboursez aussi le PTZ", eur.format(r.ensuite));
      h += ligne("Sans prêt à taux zéro", eur.format(r.sans) + " par mois");
    }
    var haut = Math.max(r.debut, r.ensuite);
    if (d.revenu) h += ligne("Part de vos revenus, au plus haut", Math.round(haut / d.revenu * 100) + " %");
    $("simu-detail").innerHTML = h;
    var a = [];
    if (!z.montant) a.push(z.motif);
    if (d.revenu && haut / d.revenu > 0.35) a.push("Au-delà de 35 % de vos revenus, la plupart des banques refusent : augmentez l'apport ou la durée, ou visez un prix plus bas.");
    $("simu-avis").textContent = a.join(" ");
    $("simu-envoi").href = "contact.html?objet=" + encodeURIComponent("Étudier mon financement") + "&message=" +
      encodeURIComponent("Projet d'achat d'environ " + eur.format(d.prix) + ", apport de " + eur.format(d.apport) + ", sur " + d.duree + " ans.") + "#ecrire";
  }
  form.addEventListener("input", calculer);
  form.addEventListener("submit", function (ev) { ev.preventDefault(); calculer(); });
  calculer();
})();
