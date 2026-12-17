// Données d'exemple — Le Clos des Tanneurs (24 lots, R+5, 4 lots par niveau).
// À remplacer par l'API de commercialisation (stock en temps réel).

export const PROGRAM = {
  name: 'Le Clos des Tanneurs',
  place: "Val-d'Oise (95)",
  delivery: '2e trimestre 2027',
  lotsCount: 24,
}

export const FLOORS = 6 // RDC + 5 étages
export const LOTS_PER_FLOOR = 4

const TYPOLOGY_BY_SLOT = [
  // [coin gauche, centre gauche, centre droit, coin droit]
  ['T4', 'T2', 'T3', 'T4'], // RDC (jardins privatifs)
  ['T4', 'T2', 'T3', 'T4'],
  ['T3', 'T2', 'T3', 'T4'],
  ['T4', 'T2', 'T3', 'T4'],
  ['T4', 'T3', 'T2', 'T4'],
  ['T5', 'T3', 'T3', 'T5'], // attique
]

const SURFACE = { T2: 44, T3: 64, T4: 82, T5: 104 }
const ORIENTATION = ['Sud-Est · traversant', 'Sud', 'Sud', 'Sud-Ouest · traversant']
const OUTDOOR = ['Jardin', 'Balcon', 'Loggia', 'Terrasse']

// Statuts fixes pour la démo (vendu / option / disponible)
const SOLD = new Set(['0-1', '1-2', '2-1', '3-0', '4-2', '5-3', '2-3'])
const OPTION = new Set(['1-1', '3-2', '4-0'])

const BASE_PRICE_M2 = 6030

function priceFor(floor, slot, typology) {
  const corner = slot === 0 || slot === 3 ? 1.04 : 1
  const height = 1 + floor * 0.022
  const raw = SURFACE[typology] * BASE_PRICE_M2 * corner * height
  return Math.round(raw / 1000) * 1000
}

export const LOTS = Array.from({ length: FLOORS }, (_, floor) =>
  Array.from({ length: LOTS_PER_FLOOR }, (_, slot) => {
    const typology = TYPOLOGY_BY_SLOT[floor][slot]
    const key = `${floor}-${slot}`
    return {
      id: `A${floor}0${slot + 1}`,
      key,
      floor,
      slot,
      typology,
      surface: SURFACE[typology],
      outdoor: floor === 0 ? 'Jardin' : floor === FLOORS - 1 ? 'Terrasse' : OUTDOOR[1 + (slot % 3)],
      orientation: ORIENTATION[slot],
      price: priceFor(floor, slot, typology),
      status: SOLD.has(key) ? 'vendu' : OPTION.has(key) ? 'option' : 'disponible',
    }
  }),
).flat()

export const floorLabel = (f) => (f === 0 ? 'Rez-de-jardin' : f === FLOORS - 1 ? 'Attique' : `${f}ᵉ étage`)

export const formatPrice = (n) =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n)

export const STATUS_LABEL = { disponible: 'Disponible', option: 'Sous option', vendu: 'Réservé' }
