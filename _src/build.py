"""Générateur du site TRIANGUL.

Usage : python3 _src/build.py
Lit les pages sources de _src/pages/*.html (plusieurs pages par fichier,
chacune précédée d'un en-tête <!--PAGE {...}-->) et écrit les pages finales
à la racine du dépôt, avec l'en-tête, le pied de page, le plan du site et
robots.txt. Le dossier _src n'est pas publié par GitHub Pages.

L'adresse de contact affichée sur le site se règle avec la variable
d'environnement TRIANGUL_CONTACT (obligatoire).
"""
import datetime
import html
import json
import os
import re
import subprocess
from pathlib import Path

SRC = Path(__file__).resolve().parent
SITE = SRC.parent

CONFIG = {
    "contact": os.environ.get("TRIANGUL_CONTACT", ""),  # obligatoire : adresse de contact du site
    "base_url": "https://triangul.fr/",      # adresse définitive du site
    "preview": True,                         # bandeau « version de présentation » ; False masque aussi les programmes « exemple »
    # Téléphone commercial affiché partout (lien cliquable). Vide = aucun numéro affiché.
    "tel": os.environ.get("TRIANGUL_TEL", ""),
    # Service qui reçoit les formulaires et les transmet par e-mail (envoi direct depuis le site).
    # Script Google « Formulaires triangul.fr » : les destinataires se règlent dans ce script
    # (script.google.com, compte du dirigeant). Vide = envoi par la messagerie du visiteur.
    "form_endpoint": os.environ.get("TRIANGUL_FORM_ENDPOINT",
        "https://script.google.com/macros/s/AKfycbxGLHTTIRnpIWkUyQbuimBmFAFUKgigf-lDWR5jQTu_iJjdf3qsLE6vJxK-7TcUlwBeJQ/exec"),
    # Mesure d'audience sans cookie (Plausible) : domaine déclaré chez Plausible. Vide = désactivée.
    "plausible": os.environ.get("TRIANGUL_PLAUSIBLE", ""),
}

NAV = [
    ("programmes.html", "Programmes", "programmes"),
    ("savoir-faire.html", "Qui sommes-nous", "savoir-faire"),
    ("realisations.html", "Réalisations", "realisations"),
    ("vendre-votre-terrain.html", "Vendez-nous votre bien", "terrain"),
    ("actualites.html", "Conseils", "actualites"),
]


# Pages faites à la main (hors générateur) à garder dans le plan du site.
EXTRA_PAGES = ["visite-virtuelle.html", "visite-photos.html", "galerie-t4.html"]


def tel_href():
    t = re.sub(r"[^\d+]", "", CONFIG["tel"])
    if t.startswith("0"):
        t = "+33" + t[1:]
    return "tel:" + t


def form_endpoint():
    return CONFIG["form_endpoint"]


PHONE_SVG = ('<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" '
             'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>')


def mobile_cta(meta, root):
    """Barre d'actions fixe en bas d'écran sur mobile, adaptée à la page."""
    if meta.get("espace") or meta.get("no_cta"):
        return ""
    items = []
    if meta.get("cta") == "programme":
        items.append('<a href="#brochure" data-track="cta_brochure">Brochure</a>')
        items.append('<a href="#rdv" data-track="cta_rdv">Rendez-vous</a>')
    elif meta.get("cta") == "vendeur":
        items.append(f'<a href="{root}vendre-votre-terrain.html#etude" data-track="cta_etude">Mon étude gratuite</a>')
    elif meta.get("nav") == "terrain":
        items.append('<a href="#etude" data-track="cta_etude">Mon étude gratuite</a>')
    else:
        items.append(f'<a href="{root}programmes.html">Programmes</a>')
        items.append(f'<a href="{root}contact.html#rdv" data-track="cta_rdv">Rendez-vous</a>')
    if CONFIG["tel"]:
        items.append(f'<a class="main" href="{tel_href()}" data-track="clic_telephone">{PHONE_SVG}Appeler</a>')
    else:
        items.append(f'<a class="main" href="{root}contact.html#ecrire" data-track="cta_ecrire">Nous écrire</a>')
    return f'<nav class="mobile-cta" aria-label="Actions rapides">{"".join(items)}</nav>'

PREVIEW_BAR = ('<div class="preview-bar"><strong>Version de présentation.</strong> '
               'Les programmes affichés sont des exemples fictifs et les visuels des images de synthèse non contractuelles.</div>')


def header(meta, root):
    links = []
    for href, label, key in NAV:
        cur = ' aria-current="page"' if meta.get("nav") == key else ""
        links.append(f'<a href="{root}{href}"{cur}>{label}</a>')
    if CONFIG["tel"]:
        links.append(f'<a class="nav-tel" href="{tel_href()}" data-track="clic_telephone">{PHONE_SVG}{html.escape(CONFIG["tel"])}</a>')
    links.append(f'<a class="btn btn-sage" href="{root}contact.html#ecrire" data-track="cta_ecrire">Écrire aux dirigeants</a>')
    bar = PREVIEW_BAR if CONFIG["preview"] and meta.get("demo") else ""  # seulement sur les pages de démonstration
    return f"""<a class="skip" href="#contenu">Aller au contenu</a>
<header class="site-header">
  {bar}
  <div class="wrap header-in">
    <a class="brand" href="{root}index.html" aria-label="TRIANGUL, retour à l'accueil">
      <img class="mark-dark" src="{root}assets/img/logo-mark.svg" alt="" width="42" height="37">
      <img class="mark-light" src="{root}assets/img/logo-mark-light.svg" alt="" width="42" height="37">
      <span class="brand-name"><strong>TRIANGUL</strong><small>Promoteur immobilier</small></span>
    </a>
    <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="nav" aria-label="Ouvrir le menu"><span></span><span></span><span></span></button>
    <nav id="nav" class="nav" aria-label="Navigation principale">
      {"".join(links)}
    </nav>
  </div>
</header>"""


def footer(root):
    c = CONFIG["contact"]
    return f"""<footer class="site-footer">
  <div class="wrap">
    <div class="footer-grid">
      <div class="footer-brand">
        <a class="brand" href="{root}index.html" aria-label="TRIANGUL, retour à l'accueil">
          <img src="{root}assets/img/logo-mark-light.svg" alt="" width="42" height="37">
          <span class="brand-name"><strong>TRIANGUL</strong><small>Promoteur immobilier</small></span>
        </a>
        <p class="footer-slogan">Comptes clairs, murs solides.</p>
        <p>Logements neufs, programmes mixtes et projets de cœur de ville, en Île-de-France et dans le Bassin parisien.</p>
      </div>
      <div>
        <h3>Acheter</h3>
        <ul>
          <li><a href="{root}programmes.html">Nos programmes</a></li>
          <li><a href="{root}realisations.html">Nos réalisations</a></li>
          <li><a href="{root}savoir-faire.html">Notre savoir-faire</a></li>
          <li><a href="{root}actualites.html">Conseils et actualités</a></li>
        </ul>
      </div>
      <div>
        <h3>Propriétaires et partenaires</h3>
        <ul>
          <li><a href="{root}vendre-votre-terrain.html">Vendre votre terrain</a></li>
          <li><a href="{root}vendre-votre-maison.html">Vendre votre maison</a></li>
          <li><a href="{root}vendre-votre-immeuble.html">Vendre votre immeuble</a></li>
          <li><a href="{root}vendre-bien-herite.html">Vendre un bien hérité</a></li>
          <li><a href="{root}diagnostic-foncier.html">Diagnostic foncier gratuit</a></li>
          <li><a href="{root}savoir-faire.html#collectivites">Collectivités et bailleurs</a></li>
          <li><a href="{root}espace-partenaires/index.html">Espace partenaires</a></li>
        </ul>
      </div>
      <div>
        <h3>Contact</h3>
        <ul>
          <li>TRIANGUL SAS</li>
          <li>51, rue de Ponthieu<br>75008 Paris</li>
          {f'<li><a href="{tel_href()}" data-track="clic_telephone">{html.escape(CONFIG["tel"])}</a></li>' if CONFIG["tel"] else ""}
          <li><a href="mailto:{c}">{c}</a></li>
          <li>Seyhan Selçuk</li>
          <li><a href="mailto:s.selcuk@triangul.fr">s.selcuk@triangul.fr</a></li>
          <li><a href="tel:+33666582003" style="white-space:nowrap">+33 6 66 58 20 03</a></li>
          <li><a href="{root}contact.html#ecrire">Nous écrire</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>© <span data-year>{datetime.date.today().year}</span> TRIANGUL SAS · RCS Paris 942 441 262</span>
      <span><a href="{root}mentions-legales.html">Mentions légales et confidentialité</a> · Visuels : images de synthèse non contractuelles</span>
    </div>
  </div>
</footer>"""


def org_ld():
    return {
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "TRIANGUL",
        "legalName": "TRIANGUL SAS",
        "url": CONFIG["base_url"],
        "logo": CONFIG["base_url"] + "assets/img/logo-triangul.svg",
        "slogan": "Comptes clairs, murs solides.",
        "address": {"@type": "PostalAddress", "streetAddress": "51, rue de Ponthieu", "postalCode": "75008",
                    "addressLocality": "Paris", "addressCountry": "FR"},
        "email": CONFIG["contact"],
        **({"telephone": tel_href()[4:]} if CONFIG["tel"] else {}),
    }


def structured_data(meta, body, canon):
    """Organisation (accueil), fil d'Ariane et auteur des guides. Rien sur les pages non indexées."""
    if meta.get("noindex"):
        return []
    if meta["out"] == "index.html":
        return [org_ld()]
    text = lambda s: html.unescape(re.sub(r"<[^>]+>", "", s)).strip()
    data = []
    m = re.search(r'<p class="crumbs">(.*?)</p>', body, re.S)
    if m:
        items = []
        for n, part in enumerate(m.group(1).split(" / "), 1):
            href = re.search(r'href="(?:\.\./)*([^"]*)"', part)
            url = CONFIG["base_url"] + href.group(1).replace("index.html", "") if href and href.group(1) else canon
            items.append({"@type": "ListItem", "position": n, "name": text(part), "item": url})
        data.append({"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": items})
    if meta.get("article"):
        org = {"@type": "Organization", "name": "TRIANGUL", "url": CONFIG["base_url"]}
        author = {"@type": "Person", "name": meta["author"], "worksFor": org} if meta.get("author") else org
        data.append({"@context": "https://schema.org", "@type": "Article",
                     "headline": text(re.search(r"<h1.*?</h1>", body, re.S).group(0)),
                     "description": meta["description"],
                     "image": CONFIG["base_url"] + meta.get("image", "assets/img/photos/hero.jpg"),
                     "datePublished": meta["article"], "dateModified": meta.get("modified", meta["article"]),
                     "author": author, "publisher": org, "mainEntityOfPage": canon})
    return data


def light_images(body):
    """Grandes photos : version WebP, et version 800 px sur mobile."""
    def one(m):
        tag, base = m.group(0), m.group(1)
        stem = SITE / re.sub(r"^(\.\./|/)*", "", base)
        if not (Path(f"{stem}.webp").exists() and Path(f"{stem}-800.webp").exists()):
            return tag
        prio = "" if "loading=" in tag else ' fetchpriority="high"'
        return tag.replace(f'src="{base}.jpg"', f'src="{base}.webp" srcset="{base}-800.webp 800w, {base}.webp 1536w" sizes="100vw"{prio}')
    def small(m):
        stem = SITE / re.sub(r"^(\.\./|/)*", "", m.group(1))
        return f'<img src="{m.group(1)}.webp"' if Path(f"{stem}.webp").exists() else m.group(0)
    body = re.sub(r'<img src="([^"]*assets/img/photos/[a-z-]+-800)\.jpg"', small, body)
    return re.sub(r'<img src="([^"]*assets/img/photos/[a-z-]+)\.jpg"[^>]*>', one, body)


def last_modified(name):
    """Date du dernier vrai changement de la page (Google ignore les dates gonflées)."""
    run = lambda *a: subprocess.run(["git", "-C", str(SITE), *a], capture_output=True, text=True).stdout.strip()
    if run("status", "--porcelain", "--", name):
        return datetime.date.today().isoformat()
    return run("log", "-1", "--format=%cs", "--", name) or datetime.date.today().isoformat()


def render(meta, body):
    out = meta["out"]
    # 404 : chemins absolus, car la page peut être servie à n'importe quelle profondeur
    root = meta.get("abs_root") or "../" * out.count("/")
    body = (body.replace("{{root}}", root).replace("{{contact}}", CONFIG["contact"])
                .replace("{{year}}", str(datetime.date.today().year))
                .replace("{{tel}}", html.escape(CONFIG["tel"])).replace("{{tel_href}}", tel_href()))
    title = meta["title"] if meta.get("title_full") else f'{meta["title"]} | TRIANGUL, promoteur immobilier'
    canon = CONFIG["base_url"] + ("" if out == "index.html" else out)
    robots = '<meta name="robots" content="noindex, nofollow">' if meta.get("noindex") else ""
    ld = "\n".join(f'<script type="application/ld+json">{json.dumps(d, ensure_ascii=False)}</script>'
                   for d in structured_data(meta, body, canon))
    body = light_images(body)
    scripts = [f'<script src="{root}assets/js/programmes-data.js"></script>', f'<script src="{root}assets/js/main.js"></script>']
    if 'id="parcelle-form"' in body:
        scripts.append(f'<script src="{root}assets/js/parcelles.js"></script>')
    if meta.get("espace"):
        scripts += [f'<script src="{root}assets/js/vendor/supabase.js"></script>', f'<script src="{root}assets/js/espace.js"></script>']
    attrs = (f'class="{meta.get("body_class", "")}" data-root="{root}" data-contact="{CONFIG["contact"]}"'
             f' data-endpoint="{html.escape(form_endpoint())}" data-preview="{"1" if CONFIG["preview"] else "0"}"'
             f' data-tel="{html.escape(CONFIG["tel"])}"')
    if meta.get("espace"):
        attrs += f' data-espace="{meta["espace"]}"'
    desc = html.escape(meta["description"], quote=True)
    analytics = ""
    if CONFIG["plausible"] and not meta.get("noindex"):
        analytics = (f'<script defer data-domain="{html.escape(CONFIG["plausible"])}" src="https://plausible.io/js/script.tagged-events.js"></script>\n'
                     '<script>window.plausible=window.plausible||function(){(window.plausible.q=window.plausible.q||[]).push(arguments)}</script>')
    og_img = CONFIG["base_url"] + meta.get("image", "assets/img/photos/hero.jpg")
    m = re.search(r'<img src="([^"]+)" srcset="([^"]+)" sizes="100vw" fetchpriority="high"', body)
    preload = (f'<link rel="preload" as="image" href="{m.group(1)}" imagesrcset="{m.group(2)}" imagesizes="100vw" fetchpriority="high">'
               if m else "")
    return f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{html.escape(title)}</title>
<meta name="description" content="{desc}">
{robots}
<link rel="canonical" href="{canon}">
<meta name="theme-color" content="#2C3E35">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="TRIANGUL">
<meta property="og:title" content="{html.escape(title)}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{og_img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{root}assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="{root}assets/fonts/cormorant-garamond-latin-500-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{root}assets/fonts/inter-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin>
{preload}
<link rel="stylesheet" href="{root}assets/css/style.css?v=20270102">
{ld}
{analytics}
</head>
<body {attrs}>
{header(meta, root)}
<main id="contenu">
{body.strip()}
</main>
{footer(root)}
{mobile_cta(meta, root)}
{chr(10).join(scripts)}
</body>
</html>
"""


def main():
    if not CONFIG["contact"]:
        raise SystemExit("Indiquez l'adresse de contact : TRIANGUL_CONTACT=adresse@triangul.fr python3 _src/build.py")
    pages = []
    for f in sorted((SRC / "pages").glob("*.html")):
        text = f.read_text(encoding="utf-8")
        for m in re.finditer(r"<!--PAGE (\{.*?\})-->(.*?)(?=<!--PAGE |\Z)", text, re.S):
            pages.append((json.loads(m.group(1)), m.group(2)))
    for meta, body in pages:
        dest = SITE / meta["out"]
        dest.parent.mkdir(parents=True, exist_ok=True)
        dest.write_text(render(meta, body), encoding="utf-8")
    names = [m["out"] for m, _ in pages if not m.get("noindex")] + EXTRA_PAGES
    names.sort(key=lambda n: n != "index.html")
    entries = [(CONFIG["base_url"] + ("" if n == "index.html" else n), last_modified(n)) for n in names]
    (SITE / "sitemap.xml").write_text(
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        + "".join(f"  <url><loc>{u}</loc><lastmod>{d}</lastmod></url>\n" for u, d in entries) + "</urlset>\n",
        encoding="utf-8")
    (SITE / "robots.txt").write_text(
        f"User-agent: *\nDisallow: /espace-partenaires/\nSitemap: {CONFIG['base_url']}sitemap.xml\n", encoding="utf-8")
    print(f"{len(pages)} pages générées")


if __name__ == "__main__":
    main()
