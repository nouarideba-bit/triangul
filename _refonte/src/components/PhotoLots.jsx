import { useEffect, useMemo, useRef, useState } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { LOTS, LOTS_PER_FLOOR, floorLabel, STATUS_LABEL } from '../lib/lots'
import { href } from '../lib/paths'

// Sélecteur sur la photo hyperréaliste (même image que l'accueil), avec les effets de la maquette 3D :
// chaque logement s'éclaire au survol, les filtres assombrissent les autres, clic = fiche du lot,
// et un relief qui suit la souris.
// Repères relevés sur l'image (repère 1600 × 900) : façade principale de x = 960 à x = 1395,
// limites haute / basse de chaque niveau côté gauche et côté droit (perspective).
const IMG_W = 1600
const IMG_H = 900
const X_LEFT = 960
const X_RIGHT = 1395
const LEVELS = [
  // [haut gauche, bas gauche, haut droite, bas droite] du rez-de-jardin (0) à l'attique (5)
  [657, 760, 647, 760],
  [545, 645, 557, 637],
  [432, 532, 470, 545],
  [320, 420, 380, 457],
  [222, 307, 295, 370],
  [112, 197, 195, 283],
]
const FOCUS_X = 1180 // centre de la façade : reste au milieu du cadre sur mobile

const lerp = (a, b, t) => a + (b - a) * t

function lotPolygon(floor, slot) {
  const [tl, bl, tr, br] = LEVELS[floor]
  const pad = 5 // petit retrait : les zones ne se touchent pas
  const t0 = slot / LOTS_PER_FLOOR
  const t1 = (slot + 1) / LOTS_PER_FLOOR
  const x0 = lerp(X_LEFT, X_RIGHT, t0) + pad
  const x1 = lerp(X_LEFT, X_RIGHT, t1) - pad
  const y = (top, t) => lerp(top ? tl : bl, top ? tr : br, t)
  return [
    [x0, y(true, t0) + pad],
    [x1, y(true, t1) + pad],
    [x1, y(false, t1) - pad],
    [x0, y(false, t0) - pad],
  ]
    .map((p) => p.map((v) => v.toFixed(1)).join(','))
    .join(' ')
}

const STYLE = {
  idle: { fill: '#f6e7cf', op: 0 },
  hover: { fill: '#D29A5C', op: 0.7 },
  selected: { fill: '#A87943', op: 0.72 },
  sold: { fill: '#16140f', op: 0.5 },
  dim: { fill: '#0b0a08', op: 0.72 },
  shade: { fill: '#0b0a08', op: 0.38 }, // effet projecteur : les autres lots reculent au survol
}

function useViewBox(ref) {
  const [box, setBox] = useState(`0 0 ${IMG_W} ${IMG_H}`)
  useEffect(() => {
    if (!ref.current) return
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      if (!width || !height) return
      const a = width / height
      if (a >= IMG_W / IMG_H) {
        const h = IMG_W / a
        setBox(`0 ${((IMG_H - h) / 2).toFixed(1)} ${IMG_W} ${h.toFixed(1)}`)
      } else {
        const w = IMG_H * a
        const x = Math.min(Math.max(FOCUS_X - w / 2, 0), IMG_W - w)
        setBox(`${x.toFixed(1)} 0 ${w.toFixed(1)} ${IMG_H}`)
      }
    })
    ro.observe(ref.current)
    return () => ro.disconnect()
  }, [ref])
  return box
}

export default function PhotoLots({ filter, hoveredKey, selectedKey, onHover, onLeave, onPick }) {
  const root = useRef()
  const viewBox = useViewBox(root)
  const polys = useMemo(() => LOTS.map((l) => ({ lot: l, points: lotPolygon(l.floor, l.slot) })), [])

  // Relief : la photo pivote légèrement et glisse avec la souris (ressort amorti)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const sx = useSpring(mx, { stiffness: 60, damping: 18, mass: 0.6 })
  const sy = useSpring(my, { stiffness: 60, damping: 18, mass: 0.6 })
  const rotateY = useTransform(sx, [-1, 1], [-3.2, 3.2])
  const rotateX = useTransform(sy, [-1, 1], [2.4, -2.4])
  const x = useTransform(sx, [-1, 1], [14, -14])
  const y = useTransform(sy, [-1, 1], [9, -9])
  const isTouch = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches

  return (
    <div
      ref={root}
      className="absolute inset-0 overflow-hidden bg-[#1a1a18] [perspective:1400px]"
      onPointerMove={(e) => {
        if (isTouch) return
        const r = e.currentTarget.getBoundingClientRect()
        mx.set(((e.clientX - r.left) / r.width) * 2 - 1)
        my.set(((e.clientY - r.top) / r.height) * 2 - 1)
      }}
      onPointerLeave={() => { mx.set(0); my.set(0) }}
    >
      <motion.svg
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
        style={{ rotateX, rotateY, x, y, scale: 1.07 }}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 1.2 }}
        role="group"
        aria-label="Façade du Clos des Tanneurs : choisissez un logement"
      >
        <defs>
          <filter id="lotGlow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        <image
          href={href(window.innerWidth < 768 ? 'assets/img/rendus/clos-des-tanneurs-1600.webp' : 'assets/img/rendus/clos-des-tanneurs-2560.webp')}
          x="0" y="0" width={IMG_W} height={IMG_H}
          preserveAspectRatio="none"
        />
        {polys.map(({ lot, points }) => {
          let state = 'idle'
          if (lot.key === selectedKey) state = 'selected'
          else if (lot.key === hoveredKey) state = 'hover'
          else if (!filter(lot)) state = 'dim'
          else if (lot.status === 'vendu') state = 'sold'
          else if (hoveredKey || selectedKey) state = 'shade'
          const s = STYLE[state]
          const active = state === 'hover' || state === 'selected'
          return (
            <polygon
              key={lot.key}
              points={points}
              fill={s.fill}
              fillOpacity={s.op}
              stroke={active ? '#f3d9b1' : 'transparent'}
              strokeWidth={active ? 3 : 0}
              
              style={{ transition: 'fill .45s ease, fill-opacity .45s ease, stroke .3s ease', cursor: 'pointer', outline: 'none' }}
              tabIndex={0}
              role="button"
              aria-label={`Lot ${lot.id}, ${lot.typology}, ${floorLabel(lot.floor)}, ${STATUS_LABEL[lot.status]}`}
              onPointerEnter={() => onHover(lot)}
              onPointerLeave={() => onLeave(lot)}
              onFocus={() => onHover(lot)}
              onBlur={() => onLeave(lot)}
              onClick={(e) => { e.stopPropagation(); onPick(lot) }}
              onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(lot) } }}
            />
          )
        })}
      </motion.svg>
      <p className="pointer-events-none absolute bottom-2 right-5 text-[10px] text-linen/40">Illustration non contractuelle</p>
    </div>
  )
}
