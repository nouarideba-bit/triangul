# Refonte « Editorial & Spatial Luxury » — page d'accueil

Sources React de la page publiée dans `refonte/` (aperçu : https://nouarideba-bit.github.io/triangul/refonte/).
Le site actuel (`index.html` et les autres pages) n'est pas modifié.

Pile : React 18, Vite, Tailwind CSS, React Three Fiber (three.js), Framer Motion, GSAP ScrollTrigger, Lenis.

## Sections
- **Hero immersif** : maquette 3D procédurale, rotation à la souris ou au doigt, curseur d'heure (aube → nuit) qui déplace le soleil et allume les fenêtres.
- **Sélecteur spatial** : survol / toucher d'un lot sur la maquette → carte (typologie, surface, orientation, prix, statut) ; filtres T2–T5 et « disponibles » ; liste accessible en repli.
- **Manifeste** : révélation mot à mot liée au défilement (GSAP), trois principes.
- **Conversion douce** : dossier architectural, visite privée, simulation — liens vers `contact.html` et `programmes.html`.

## Modifier puis republier
```bash
cd _refonte
npm install
npm run dev          # aperçu local
npm run build        # génère dist/
rm -rf ../refonte && cp -r dist ../refonte
```

## À brancher avant la mise en ligne
- Données des lots : `src/lib/lots.js` contient des **données de démonstration** (prix, statuts) → à relier au stock réel.
- Maquette : remplacer la 3D procédurale par le GLB de l'architecte (Draco/KTX2), un mesh par lot nommé A101, A102…
- Ensoleillement : modèle simplifié ; pour l'exact, suncalc + coordonnées GPS du terrain + date.
- Retirer `<meta name="robots" content="noindex">` de `index.html` le jour où cette page remplace l'accueil.
