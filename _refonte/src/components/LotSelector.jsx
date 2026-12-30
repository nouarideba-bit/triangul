import { href } from '../lib/paths'
import { Suspense, lazy, useCallback, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { LOTS, floorLabel, formatPrice, STATUS_LABEL } from '../lib/lots'
import { useInView } from './Hero'
import { setCursorLabel } from './Cursor'
import { scrollToId } from '../hooks/useLenis'
import PhotoLots from './PhotoLots'

const BuildingScene = lazy(() => import('./Building'))
const TYPES = ['T2', 'T3', 'T4', 'T5']
const ease = [0.16, 1, 0.3, 1]

const statusDot = {
  disponible: 'bg-sage',
  option: 'bg-bronze-light',
  vendu: 'bg-concrete',
}

function Specs({ lot, compact }) {
  const rows = [
    ['Typologie', lot.typology],
    ['Surface', `${lot.surface} m²`],
    ['Niveau', floorLabel(lot.floor)],
    ['Orientation', lot.orientation],
    ['Extérieur', lot.outdoor],
  ]
  return (
    <dl className={`grid grid-cols-2 ${compact ? 'gap-x-5 gap-y-2' : 'gap-x-8 gap-y-4'}`}>
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="text-[10px] uppercase tracking-[0.22em] text-linen/50">{k}</dt>
          <dd className="font-sans text-[14px]">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function FloatingCard({ lot, pos }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96, y: 8 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.35, ease }}
      className="pointer-events-none absolute z-20 hidden w-[280px] rounded-2xl border border-linen/10 bg-ink/85 p-5 text-linen shadow-2xl backdrop-blur-xl md:block"
      style={{ left: pos.x + 90 + 280 > pos.w ? pos.x - 90 - 280 : pos.x + 90, top: Math.min(Math.max(pos.y - 140, 90), pos.h - 320) }}
    >
      <div className="mb-4 flex items-center justify-between">
        <span className="font-serif text-3xl font-light">{lot.id}</span>
        <span className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em]">
          <i className={`h-2 w-2 rounded-full ${statusDot[lot.status]}`} />
          {STATUS_LABEL[lot.status]}
        </span>
      </div>
      <Specs lot={lot} compact />
      <div className="mt-5 flex items-baseline justify-between border-t border-linen/10 pt-4">
        <span className="text-[10px] uppercase tracking-[0.22em] text-linen/50">Prix</span>
        <span className="font-serif text-2xl font-light">{lot.status === 'vendu' ? '—' : formatPrice(lot.price)}</span>
      </div>
    </motion.div>
  )
}

function LotPanel({ lot, onClose }) {
  const sold = lot.status === 'vendu'
  return (
    <motion.aside
      key={lot.key}
      initial={{ y: '100%', opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      exit={{ y: '100%', opacity: 0 }}
      transition={{ duration: 0.7, ease }}
      className="fixed inset-x-0 bottom-0 z-40 rounded-t-3xl border-t border-linen/10 bg-ink p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-linen shadow-[0_-20px_60px_rgba(0,0,0,.4)] md:absolute md:inset-x-auto md:bottom-8 md:right-8 md:w-[380px] md:rounded-3xl md:border"
      role="dialog"
      aria-label={`Lot ${lot.id}`}
    >
      <div className="mb-5 flex items-start justify-between">
        <div>
          <p className="eyebrow mb-2 text-linen/50">{floorLabel(lot.floor)}</p>
          <h3 className="font-serif text-5xl font-light">{lot.id}</h3>
        </div>
        <button onClick={onClose} aria-label="Fermer" className="rounded-full border border-linen/20 p-2 transition-colors hover:bg-linen hover:text-ink">
          <svg width="12" height="12" viewBox="0 0 12 12" className="stroke-current"><path d="M1 1l10 10M11 1 1 11" /></svg>
        </button>
      </div>
      <Specs lot={lot} />
      <div className="my-6 flex items-baseline justify-between border-y border-linen/10 py-4">
        <span className="flex items-center gap-2 text-[11px] uppercase tracking-[0.2em]">
          <i className={`h-2 w-2 rounded-full ${statusDot[lot.status]}`} /> {STATUS_LABEL[lot.status]}
        </span>
        <span className="font-serif text-3xl font-light">{sold ? '—' : formatPrice(lot.price)}</span>
      </div>
      {sold ? (
        <button onClick={() => scrollToId('dossier')} className="w-full rounded-full border border-linen/30 py-4 text-[11px] font-semibold uppercase tracking-[0.2em]">
          Être prévenu d’un lot similaire
        </button>
      ) : (
        <div className="grid gap-3">
          <a
            href={href('contact.html#rdv')}
            data-cursor="Réserver"
            className="block w-full rounded-full bg-bronze py-4 text-center text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors hover:bg-bronze-light"
          >
            Réserver une visite privée en VR
          </a>
          <a
            href={href('programme-exemple.html')}
            data-cursor="Configurer"
            className="block w-full rounded-full border text-center border-linen/25 py-4 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors hover:border-linen"
          >
            Configurer les finitions
          </a>
        </div>
      )}
    </motion.aside>
  )
}

export default function LotSelector({ hour }) {
  const wrap = useRef()
  const inView = useInView(wrap, '200px')
  const [types, setTypes] = useState(new Set())
  const [onlyFree, setOnlyFree] = useState(false)
  const [hovered, setHovered] = useState(null)
  const [selected, setSelected] = useState(null)
  const [pos, setPos] = useState({ x: 0, y: 0, w: 1000, h: 800 })
  // Photo hyperréaliste par défaut (comme l'accueil) ; la maquette 3D reste disponible
  const [view, setView] = useState('photo')

  const filter = useCallback(
    (l) => (types.size === 0 || types.has(l.typology)) && (!onlyFree || l.status === 'disponible'),
    [types, onlyFree],
  )
  const matches = useMemo(() => LOTS.filter(filter), [filter])
  const freeCount = matches.filter((l) => l.status === 'disponible').length

  const toggleType = (t) =>
    setTypes((s) => {
      const n = new Set(s)
      n.has(t) ? n.delete(t) : n.add(t)
      return n
    })

  const onHover = useCallback((lot) => {
    setHovered(lot)
    setCursorLabel(lot.status === 'vendu' ? 'Lot réservé' : 'Explorer le lot')
  }, [])
  const onLeave = useCallback(() => {
    setHovered(null)
    setCursorLabel(null)
  }, [])

  return (
    <section id="lots" className="relative bg-ink text-linen">
      <div className="grid md:grid-cols-[minmax(300px,380px)_1fr]">
        {/* Colonne de filtres */}
        <div className="relative z-10 flex flex-col justify-between gap-10 px-5 py-16 md:px-10 md:py-24">
          <div>
            <p className="eyebrow mb-5 text-bronze-light">02 — Sélecteur spatial</p>
            <h2 className="font-serif text-5xl font-light leading-[0.95] md:text-6xl">
              Choisissez <em className="italic text-bronze-light">votre</em> étage, pas une ligne de tableau.
            </h2>
            <p className="mt-6 max-w-[320px] text-[14px] leading-relaxed text-linen/60">
              Survolez l’immeuble : chaque logement s’éclaire. Touchez-le pour voir surface, orientation, prix et disponibilité.
            </p>
            <p className="mt-6 max-w-[320px] rounded-lg border border-bronze-light/60 bg-bronze/15 px-4 py-3 text-[13px] leading-relaxed text-linen">
              <strong className="font-semibold">Programme d’exemple.</strong> Lots, prix et disponibilités fictifs : aucun logement n’est en vente.
            </p>
          </div>

          <div>
            <p className="eyebrow mb-4 text-linen/50">Typologie</p>
            <div className="mb-6 flex gap-2">
              {TYPES.map((t) => (
                <button
                  key={t}
                  onClick={() => toggleType(t)}
                  aria-pressed={types.has(t)}
                  className={`h-12 w-12 rounded-full border font-serif text-lg transition-colors duration-300 ${
                    types.has(t) ? 'border-bronze bg-bronze text-linen' : 'border-linen/20 hover:border-linen/60'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center gap-3 text-[13px]">
              <span
                className={`relative h-6 w-11 rounded-full transition-colors ${onlyFree ? 'bg-sage' : 'bg-linen/15'}`}
              >
                <motion.span layout className={`absolute top-1 h-4 w-4 rounded-full bg-linen ${onlyFree ? 'right-1' : 'left-1'}`} />
              </span>
              <input type="checkbox" className="sr-only" checked={onlyFree} onChange={(e) => setOnlyFree(e.target.checked)} />
              Disponibles uniquement
            </label>

            <div className="mt-10 flex items-end gap-4 border-t border-linen/10 pt-6">
              <motion.span key={freeCount} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="font-serif text-7xl font-light leading-none">
                {String(freeCount).padStart(2, '0')}
              </motion.span>
              <span className="pb-2 text-[12px] leading-snug text-linen/60">logements disponibles<br />correspondant à vos critères</span>
            </div>

            <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-2 text-[11px] text-linen/60">
              {Object.entries(STATUS_LABEL).map(([k, v]) => (
                <li key={k} className="flex items-center gap-2"><i className={`h-2 w-2 rounded-full ${statusDot[k]}`} />{v}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Maquette interactive */}
        <div
          ref={wrap}
          className="relative h-[72svh] md:h-[100svh]"
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect()
            setPos({ x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height })
          }}
          onPointerLeave={onLeave}
        >
          {view === 'photo' ? (
            <PhotoLots
              filter={filter}
              hoveredKey={hovered?.key}
              selectedKey={selected?.key}
              onHover={onHover}
              onLeave={onLeave}
              onPick={(lot) => setSelected(lot)}
            />
          ) : (
          <Suspense fallback={<div className="h-full w-full bg-[#1a1a18]" />}>
            <BuildingScene
              hour={hour}
              interactive
              active={inView}
              filter={filter}
              hoveredKey={hovered?.key}
              selectedKey={selected?.key}
              onHover={onHover}
              onLeave={onLeave}
              onPick={(lot) => setSelected(lot)}
              cameraPosition={[30, 9, 54]}
            />
          </Suspense>
          )}
          <div className="absolute bottom-5 left-5 z-10 inline-flex rounded-full border border-linen/20 bg-ink/55 p-1 text-[11px] font-semibold uppercase tracking-[0.18em] text-linen backdrop-blur-md md:bottom-8 md:left-8" role="tablist" aria-label="Affichage">
            {[['photo', 'Photo'], ['3d', 'Maquette 3D']].map(([v, l]) => (
              <button
                key={v}
                role="tab"
                aria-selected={view === v}
                onClick={() => { setView(v); onLeave() }}
                className={`rounded-full px-4 py-2 transition-colors ${view === v ? 'bg-bronze text-linen' : 'opacity-70 hover:opacity-100'}`}
              >
                {l}
              </button>
            ))}
          </div>
          <AnimatePresence>{hovered && !selected && <FloatingCard lot={hovered} pos={pos} />}</AnimatePresence>
          <AnimatePresence>{selected && <LotPanel lot={selected} onClose={() => setSelected(null)} />}</AnimatePresence>
        </div>
      </div>

      {/* Alternative accessible et indexable à la 3D */}
      <details className="border-t border-linen/10 px-5 py-6 md:px-10">
        <summary className="eyebrow cursor-pointer text-linen/60">Voir les {matches.length} lots en liste</summary>
        <p className="mt-6 rounded-lg border border-bronze-light/60 bg-bronze/15 px-4 py-3 text-[13px] leading-relaxed text-linen">
          <strong className="font-semibold">Programme d’exemple.</strong> Lots, prix et disponibilités fictifs : aucun logement n’est en vente.
        </p>
        <div className="mt-6 overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-[13px]">
            <thead className="text-[10px] uppercase tracking-[0.2em] text-linen/40">
              <tr>{['Lot', 'Niveau', 'Type', 'Surface', 'Orientation', 'Prix', 'Statut'].map((h) => <th key={h} className="py-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {matches.map((l) => (
                <tr key={l.key} className="cursor-pointer border-t border-linen/5 hover:bg-linen/5" onClick={() => setSelected(l)}>
                  <td className="py-3 font-serif text-base">{l.id}</td>
                  <td>{floorLabel(l.floor)}</td>
                  <td>{l.typology}</td>
                  <td>{l.surface} m²</td>
                  <td>{l.orientation}</td>
                  <td>{l.status === 'vendu' ? '—' : formatPrice(l.price)}</td>
                  <td>{STATUS_LABEL[l.status]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  )
}
