# TRIANGUL – site internet triangul.fr

Site de TRIANGUL SAS, promoteur immobilier. Slogan : **« Bâtir sur des bases solides. »**

Site statique (HTML, CSS, JavaScript sans framework) publié avec GitHub Pages.
Aperçu : https://nouarideba-bit.github.io/triangul/

## Contenu

| Page | Fichier |
|---|---|
| Accueil (vidéo, recherche, engagements, chiffres clés) | `index.html` |
| Programmes (filtres, simulateur, alertes) | `programmes.html` |
| Fiche programme (exemple) | `programme-exemple.html` |
| Réalisations | `realisations.html` |
| Savoir-faire, collectivités et bailleurs | `savoir-faire.html` |
| Vendre votre terrain + diagnostic foncier express | `vendre-votre-terrain.html` |
| Conseils et actualités (3 guides) | `actualites.html`, `actualites/` |
| Contact, mentions légales | `contact.html`, `mentions-legales.html` |
| Espace partenaires (connexion sécurisée) | `espace-partenaires/` |

## Modifier le site

Les pages sont générées à partir des sources de `_src/pages/` :

```bash
TRIANGUL_CONTACT=adresse@triangul.fr python3 _src/build.py   # régénère toutes les pages avec l'adresse de contact
```

- **Téléphone, formulaires, mesure d'audience** : `CONFIG` dans `_src/build.py` (ou variables `TRIANGUL_TEL`,
  `TRIANGUL_FORM_ENDPOINT`, `TRIANGUL_PLAUSIBLE`). Les formulaires sont envoyés directement par FormSubmit vers l'adresse
  de contact ; **le tout premier envoi déclenche un e-mail d'activation** à cliquer dans la boîte de réception.
  Événements suivis : `demande_envoyee`, `clic_telephone`, `cta_rdv`, `cta_brochure`, `clic_lot`, `sim_programmes`, `sim_rappel`.
- **Mise en ligne définitive** : passer `CONFIG["preview"]` à `False` ; les programmes `exemple: true` ne sont alors plus affichés.
- **Programmes** : modifier `assets/js/programmes-data.js` (un bloc par programme ; `exemple: true` affiche le badge « Exemple »).
- **Bandeau « version de présentation »** : `CONFIG["preview"]` dans `_src/build.py`.
- **Logo** : `assets/img/logo-triangul.svg` (complet), `logo-mark.svg` (pictogramme), `favicon.svg`.

Visuels : images de synthèse générées pour le site ; vidéo d'accueil montée à partir de ces images.
Polices Cormorant Garamond et Inter (licence SIL OFL), hébergées sur le site.

## Diagnostic foncier express

Sur `vendre-votre-terrain.html#diagnostic` : à partir d'une adresse, le navigateur interroge directement
les services publics (Géoplateforme IGN pour l'adresse, API Carto pour le cadastre et le PLU, Géorisques).
Aucune donnée n'est stockée par TRIANGUL.

## Espace partenaires (Supabase)

Projet Supabase `triangul` (région Paris). Les partenaires ont un accès en lecture seule à leurs opérations.

Pour ouvrir un accès (tableau de bord Supabase) :

1. Table `acces_autorises` : ajouter l'adresse e-mail (en minuscules), le nom et la société.
2. Authentication > Users > Add user : créer l'utilisateur avec cette adresse et un mot de passe (cocher « Auto Confirm User »).
3. Table `operations` : créer l'opération ; table `operation_membres` : rattacher l'adresse à l'opération.
4. Storage > `documents-partenaires` : déposer les fichiers dans un dossier nommé avec l'`id` de l'opération,
   puis les déclarer dans la table `documents` (`chemin` = `<id de l'opération>/<nom du fichier>`).
5. Table `actualites_operation` : publier les étapes d'avancement.

Une adresse absente de `acces_autorises` ne peut pas créer de compte.
Pour que « Mot de passe oublié » fonctionne : Authentication > URL Configuration, renseigner l'adresse du site
comme Site URL et ajouter `…/espace-partenaires/nouveau-mot-de-passe.html` aux Redirect URLs.

## Domaine triangul.fr

Cette branche (`domaine-triangul-fr`) prépare la bascule : fichier `CNAME` (triangul.fr) et page 404 adaptée à la racine du domaine.
**Ne la fusionner qu'après les réglages DNS chez OVH**, sinon l'adresse github.io redirigerait vers un domaine qui n'affiche pas encore le site.

Zone DNS triangul.fr chez OVH (compte qui gère le domaine) :

| Type | Sous-domaine | Cible | Action |
|---|---|---|---|
| A | (vide) | 213.186.33.5 | supprimer |
| A | www | 213.186.33.5 | supprimer |
| A | (vide) | 185.199.108.153 | ajouter |
| A | (vide) | 185.199.109.153 | ajouter |
| A | (vide) | 185.199.110.153 | ajouter |
| A | (vide) | 185.199.111.153 | ajouter |
| AAAA | (vide) | 2606:50c0:8000::153, 8001::153, 8002::153, 8003::153 | ajouter (4 lignes) |
| CNAME | www | nouarideba-bit.github.io. | ajouter |

Supprimer aussi la redirection web OVH (onglet « Redirection » du domaine, enregistrement TXT `1|www.triangul.fr`).
Ne pas toucher aux enregistrements e-mail : MX `smtp.google.com`, SPF, DKIM, DMARC, `google-site-verification`.

Ensuite : fusionner cette branche, vérifier dans Settings > Pages que le domaine est validé, puis cocher « Enforce HTTPS ».
Côté Supabase (espace partenaires) : Authentication > URL Configuration, Site URL `https://triangul.fr` et Redirect URL
`https://triangul.fr/espace-partenaires/nouveau-mot-de-passe.html`.
