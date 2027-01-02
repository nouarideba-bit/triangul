"""Plan du site et index de recherche. À relancer après chaque ajout ou changement de page :
python3 _src/plan.py   (écrit _src/pages/09-plan.html et assets/js/recherche-index.json)"""
import html, json, pathlib, re
R = pathlib.Path(__file__).resolve().parent.parent
G = [
 ("Vendre votre bien", "Terrain, maison, immeuble ou bien hérité", [
  ("vendre-votre-terrain.html", "Vendre votre terrain"), ("vendre-votre-maison.html", "Vendre votre maison"),
  ("vendre-votre-immeuble.html", "Vendre votre immeuble"), ("vendre-bien-herite.html", "Vendre un bien hérité"),
  ("diagnostic-foncier.html", "Diagnostic foncier gratuit")]),
 ("Guides du propriétaire", "Comprendre avant de signer", [
  ("guides/combien-vaut-mon-terrain-pour-un-promoteur.html", "Combien vaut mon terrain ?"),
  ("guides/un-promoteur-veut-acheter-mon-terrain.html", "Un promoteur vous contacte : 7 questions"),
  ("guides/risques-vendre-a-un-promoteur.html", "Les 8 risques et vos protections"),
  ("guides/vendre-sa-maison-ou-diviser-son-jardin.html", "Vendre sa maison ou diviser son jardin"),
  ("actualites/vendre-son-terrain-a-un-promoteur.html", "Étapes, délais et promesse de vente")]),
 ("Vendre dans votre commune", "Règles, prix du neuf et transports", [
  ("communes/vendre-terrain-champigny-sur-marne.html", "Champigny-sur-Marne"), ("communes/vendre-terrain-villiers-sur-marne.html", "Villiers-sur-Marne"),
  ("communes/vendre-terrain-vitry-sur-seine.html", "Vitry-sur-Seine"), ("communes/vendre-terrain-noisy-le-grand.html", "Noisy-le-Grand"),
  ("communes/vendre-terrain-massy.html", "Massy")]),
 ("Acheter un logement neuf", "Préparer votre achat", [
  ("programmes.html", "Futurs programmes"), ("financement.html", "Financement et prêt à taux zéro"),
  ("dossier-architectural.html", "Lire un dossier architectural"), ("actualites/acheter-sur-plan-vefa.html", "Acheter sur plan (VEFA)"),
  ("actualites/re2020-logement-neuf.html", "Comprendre la RE2020"), ("visite-realite-virtuelle.html", "Réserver une visite virtuelle")]),
 ("Explorer un exemple", "Programmes fictifs, aucun logement en vente", [
  ("demonstration.html", "Le Clos des Tanneurs (exemple)"), ("configurateur.html", "Configurer les finitions"),
  ("programme-exemple.html", "Une fiche programme (exemple)"), ("visite-virtuelle.html", "Visite à 360°"),
  ("visite-photos.html", "Visite jour, nuit et saisons"), ("galerie-t4.html", "Galerie du T4 témoin")]),
 ("TRIANGUL", "L'équipe et les informations pratiques", [
  ("index.html", "Accueil"), ("savoir-faire.html", "Qui sommes-nous"), ("realisations.html", "Réalisations"),
  ("actualites.html", "Conseils et actualités"), ("contact.html", "Contact et rendez-vous"),
  ("espace-partenaires/index.html", "Espace partenaires"), ("mentions-legales.html", "Mentions légales et confidentialité")]),
]
SUP = {"guides/combien-vaut-mon-terrain-pour-un-promoteur.html": "prix valeur estimation combien terrain",
       "demonstration.html": "logements lots appartement T2 T3 T4 T5 balcon terrasse façade Val-d'Oise",
       "configurateur.html": "sol parquet carrelage peinture cuisine salle de bains parking sous-sol extérieur borne de recharge chargeur options prêt-à-loger finitions",
       "financement.html": "PTZ crédit mensualité emprunt banque courtier", "contact.html": "téléphone e-mail adresse rendez-vous",
       "vendre-bien-herite.html": "héritage succession indivision héritiers", "diagnostic-foncier.html": "estimation PLU cadastre parcelle"}
def texte(t):
    t = re.sub(r'<p class="crumbs">.*?</p>', " ", t, flags=re.S)
    t = re.sub(r"<(script|style|svg|nav|form)\b.*?</\1>", " ", t, flags=re.S)
    t = html.unescape(re.sub(r"<[^>]+>", " ", t)).replace("Image de synthèse", " ")
    t = re.sub(r"\s+", " ", re.sub(r"\S+@\S+", " ", t)).strip()
    return re.sub(r" +([.,)])", r"\1", t)
idx, out = [], []
for g, sous, pages in G:
    li = ""
    for u, nom in pages:
        t = (R / u).read_text(encoding="utf-8")
        d = re.search(r'<meta name="description" content="(.*?)"', t, re.S)
        m = re.search(r"<main.*?</main>", t, re.S)
        h = [texte(x) for x in re.findall(r"<h[1-3][^>]*>(.*?)</h[1-3]>", m.group(0) if m else "", re.S)]
        idx.append({"u": u, "n": "Vendre un terrain à " + nom if u.startswith("communes/") else nom, "g": g, "d": html.unescape(d.group(1)) if d else "", "h": " · ".join(h), "t": texte(m.group(0) if m else ""), "s": SUP.get(u, "")})
        li += f'          <li><a href="{{{{root}}}}{u}">{html.escape(nom, quote=False)}</a></li>\n'
    out.append(f'      <section class="plan-bloc"><h2>{g}</h2><p>{sous}</p>\n        <ul>\n{li}        </ul>\n      </section>\n')
(R / "assets/js/recherche-index.json").write_text(json.dumps(idx, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
(R / "_src/pages/09-plan.html").write_text('''<!--PAGE {"title_full": true, "out": "plan-du-site.html", "title": "Plan du site et recherche | TRIANGUL", "description": "Toutes les pages de TRIANGUL : vendre un terrain, une maison ou un immeuble, guides, communes, logements neufs et contact. Recherche par mot-clé.", "nav": ""}-->
<section class="page-hero">
  <div class="wrap">
    <p class="crumbs"><a href="{{root}}index.html">Accueil</a> / Plan du site</p>
    <h1>Que cherchez-vous ?</h1>
    <p class="lead">Tapez un mot, ou parcourez toutes les pages du site.</p>
    <div data-recherche></div>
  </div>
</section>
<section class="section">
  <div class="wrap">
    <div class="plan-grille">
''' + "".join(out) + '''    </div>
  </div>
</section>
''', encoding="utf-8")
print(len(idx), "pages indexées")
