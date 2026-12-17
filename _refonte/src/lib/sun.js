
// Modèle solaire simplifié (latitude ~49° N, équinoxe/été) : suffisant pour
// lire l'ensoleillement des façades. Pour du réel : suncalc + coordonnées GPS + date.
// Convention scène : façade principale orientée Sud = +Z ; Est = +X.

const lerp = (a, b, t) => a + (b - a) * t
const clamp01 = (t) => Math.min(1, Math.max(0, t))
const smooth = (a, b, x) => {
  const t = clamp01((x - a) / (b - a))
  return t * t * (3 - 2 * t)
}

const KEYS = [
  // heure, brume/horizon (sky), haut du ciel (top), lumière soleil, intensité
  { h: 5.5, sky: '#3a2e3a', top: '#141826', sun: '#ff9a62', i: 0.0 },
  { h: 7, sky: '#f2cfae', top: '#9fb2c8', sun: '#ffc79a', i: 1.6 },
  { h: 10, sky: '#e9e6dd', top: '#8fb0d4', sun: '#fff3e4', i: 2.8 },
  { h: 14, sky: '#e6ebec', top: '#86aad6', sun: '#ffffff', i: 3.1 },
  { h: 18, sky: '#f0dcc0', top: '#9ab4cf', sun: '#ffd39c', i: 2.6 },
  { h: 20, sky: '#f4c296', top: '#9db3cc', sun: '#ffb070', i: 2.2 },
  { h: 21.3, sky: '#c98a6e', top: '#2b3350', sun: '#ff7a45', i: 0.25 },
  { h: 23, sky: '#1b1d2a', top: '#0b0e18', sun: '#7a8cff', i: 0.0 },
]

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
const mix = (a, b, t) => {
  const A = hex(a), B = hex(b)
  return '#' + A.map((v, i) => Math.round(lerp(v, B[i], t)).toString(16).padStart(2, '0')).join('')
}
const DEG = Math.PI / 180

function sample(hour) {
  for (let k = 0; k < KEYS.length - 1; k++) {
    const a = KEYS[k], b = KEYS[k + 1]
    if (hour >= a.h && hour <= b.h) return { a, b, t: (hour - a.h) / (b.h - a.h) }
  }
  const edge = hour < KEYS[0].h ? KEYS[0] : KEYS[KEYS.length - 1]
  return { a: edge, b: edge, t: 0 }
}

export function getSun(hour) {
  // Azimut : lever à l'est (6h) → sud (13h30) → coucher à l'ouest (21h)
  const dayT = clamp01((hour - 6) / 15)
  const azimuth = lerp(Math.PI * 0.5, -Math.PI * 0.5, dayT) // +X (est) → -X (ouest)
  const elevation = Math.sin(dayT * Math.PI) * 62 * DEG - 0.06

  const R = 60
  const position = [
    Math.sin(azimuth) * Math.cos(elevation) * R,
    Math.max(Math.sin(elevation) * R, 2),
    Math.cos(azimuth) * Math.cos(elevation) * R,
  ]

  const { a, b, t } = sample(hour)
  const sky = mix(a.sky, b.sky, t) // chaînes hexadécimales : pas besoin de three.js ici
  const sunColor = mix(a.sun, b.sun, t)
  const skyTop = mix(a.top, b.top, t)
  const intensity = lerp(a.i, b.i, t)

  // 0 en plein jour → 1 la nuit : pilote l'éclairage intérieur des fenêtres
  const night = 1 - smooth(5.8, 7.2, hour) + smooth(20.2, 21.6, hour)

  // Intérieurs : légèrement visibles le jour, chaleureux en fin de journée et la nuit
  const glow = 0.35 + 0.65 * clamp01(smooth(17, 20.5, hour) + (1 - smooth(6, 8, hour)))

  return {
    position,
    sky,
    skyTop,
    glow,
    sunColor,
    intensity,
    ambient: lerp(0.55, 0.18, clamp01(night)),
    night: clamp01(night),
    isDark: night > 0.5,
  }
}

export function formatHour(h) {
  const hh = Math.floor(h)
  const mm = Math.round((h - hh) * 60)
  return `${String(hh).padStart(2, '0')}h${String(mm === 60 ? 0 : mm).padStart(2, '0')}`
}

export function momentLabel(h) {
  if (h < 7) return 'Aube'
  if (h < 11) return 'Lumière du matin'
  if (h < 16) return 'Plein jour'
  if (h < 19) return 'Fin d’après-midi'
  if (h < 21.2) return 'Golden hour'
  return 'Nuit'
}
