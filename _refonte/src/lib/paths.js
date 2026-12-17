// Préfixe vers les pages et fichiers du site existant.
// '../' pour l'aperçu publié dans /refonte/, '' quand la page devient l'accueil (index.html à la racine).
export const ROOT = import.meta.env.VITE_ROOT ?? '../'
export const href = (path) => `${ROOT}${path}`

export const SITE_LINKS = [
  ['Programmes', 'programmes.html'],
  ['Qui sommes-nous', 'savoir-faire.html'],
  ['Réalisations', 'realisations.html'],
  ['Vendez-nous votre bien', 'vendre-votre-terrain.html'],
  ['Conseils', 'actualites.html'],
]
