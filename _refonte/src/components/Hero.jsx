import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { PROGRAM, formatPrice, LOTS } from '../lib/lots'
import { formatHour, momentLabel, getSun } from '../lib/sun'
import { scrollToId } from '../hooks/useLenis'

const BuildingScene = lazy(() => import('./Building'))

const ease = [0.16, 1, 0.3, 1]
const HERO_SHIFT = { desktop: [0.2, 0.04], mobile: [0, 0.2] }
const PRESETS = [
  { label: 'Matin', h: 8.5 },
  { label: 'Midi', h: 13.5 },
  { label: 'Golden hour', h: 20.2 },
  { label: 'Nuit', h: 22.4 },
]

function Line({ children, delay }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className="block"
        initial={{ y: '105%' }}
        animate={{ y: 0 }}
        transition={{ duration: 1.3, delay, ease }}
      >
        {children}
      </motion.span>
    </span>
  )
}

export function useInView(ref, margin = '0px') {
  const [inView, setInView] = useState(true)
  useEffect(() => {
    if (!ref.current) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: margin })
    io.observe(ref.current)
    return () => io.disconnect()
  }, [ref, margin])
  return inView
}

export default function Hero({ hour, setHour }) {
  const ref = useRef()
  const inView = useInView(ref)
  const [touched, setTouched] = useState(false)
  const dark = getSun(hour).isDark
  const minPrice = Math.min(...LOTS.map((l) => l.price))
  const tone = dark ? 'text-linen' : 'text-ink'

  return (
    <section id="top" ref={ref} className={`relative h-[100svh] min-h-[640px] w-full overflow-hidden transition-colors duration-700 ${tone}`}>
      {/* Maquette 3D en fond, chargée après le texte */}
      <div
        className="absolute inset-0"
        data-cursor="Faire pivoter"
        onPointerDown={() => setTouched(true)}
      >
        <Suspense fallback={<div className="h-full w-full bg-stone" />}>
          <BuildingScene hour={hour} autoRotate={!touched} active={inView} cameraPosition={[34, 12, 46]} shift={HERO_SHIFT} />
        </Suspense>
      </div>

      {/* Voile de lisibilité côté texte */}
      <div className={`pointer-events-none absolute inset-y-0 left-0 w-full md:w-[55%] ${
        dark ? 'bg-gradient-to-r from-ink/70 to-transparent' : 'bg-gradient-to-r from-linen/80 via-linen/40 to-transparent'
      }`} />

      <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-5 pb-6 pt-28 md:px-10 md:pb-10">
        <div className="max-w-[820px]">
          <motion.p className="eyebrow mb-6 opacity-70" initial={{ opacity: 0 }} animate={{ opacity: 0.7 }} transition={{ delay: 0.2, duration: 1 }}>
            {PROGRAM.place} — Livraison {PROGRAM.delivery}
          </motion.p>
          <h1 className="font-serif text-[14vw] font-light leading-[0.9] tracking-[-0.03em] md:text-[8.6vw]">
            <Line delay={0.3}>Le Clos</Line>
            <Line delay={0.42}><em className="font-light italic text-bronze">des</em> Tanneurs</Line>
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1, duration: 1, ease }}
            className="mt-5 hidden max-w-[420px] font-sans text-[15px] leading-relaxed opacity-80 md:mt-7 md:block"
          >
            24 logements traversants du T2 au T5, dessinés autour de la lumière. Faites tourner le bâtiment, choisissez l’heure : la maquette montre le soleil réel sur les façades et les balcons.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 1, ease }}
          className="pointer-events-auto grid gap-6 md:grid-cols-[minmax(280px,420px)_1fr_auto] md:items-end"
        >
          {/* Heure du jour */}
          <div className={`rounded-2xl p-4 backdrop-blur-md md:p-5 ${dark ? 'bg-ink/40' : 'bg-linen/60'}`}>
            <div className="mb-4 flex items-baseline justify-between">
              <span className="eyebrow opacity-70">Ensoleillement</span>
              <span className="font-serif text-2xl font-light tabular-nums">
                {formatHour(hour)} <span className="ml-1 font-sans text-[11px] uppercase tracking-[0.2em] opacity-60">{momentLabel(hour)}</span>
              </span>
            </div>
            <input
              type="range" min={6} max={23} step={0.05} value={hour}
              onChange={(e) => setHour(parseFloat(e.target.value))}
              className="time-range"
              aria-label="Heure de la journée"
              data-cursor="Changer l’heure"
            />
            <div className="mt-4 flex flex-wrap gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.label}
                  onClick={() => setHour(p.h)}
                  className={`rounded-full border px-3 py-1 text-[11px] tracking-wide transition-colors ${
                    Math.abs(hour - p.h) < 0.3 ? 'border-bronze bg-bronze text-linen' : dark ? 'border-linen/30' : 'border-ink/20'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <dl className="hidden grid-cols-3 gap-8 whitespace-nowrap xl:grid xl:justify-self-center">
            {[['Typologies', 'T2 → T5'], ['Lots', PROGRAM.lotsCount], ['À partir de', formatPrice(minPrice)]].map(([k, v]) => (
              <div key={k}>
                <dt className="eyebrow mb-2 opacity-60">{k}</dt>
                <dd className="font-serif text-2xl font-light">{v}</dd>
              </div>
            ))}
          </dl>

          <button
            onClick={() => scrollToId('lots')}
            data-cursor="Explorer"
            className="group flex items-center gap-4 justify-self-start md:justify-self-end"
          >
            <span className="eyebrow">Explorer les lots</span>
            <span className={`flex h-12 w-12 items-center justify-center rounded-full border transition-transform duration-500 group-hover:translate-y-1 ${dark ? 'border-linen/40' : 'border-ink/30'}`}>
              <svg width="12" height="14" viewBox="0 0 12 14" className="fill-none stroke-current"><path d="M6 0v13M1 8l5 5 5-5" /></svg>
            </span>
          </button>
        </motion.div>
      </div>
      <p className="pointer-events-none absolute bottom-2 right-5 z-10 text-[10px] opacity-40 md:right-10">Illustration non contractuelle</p>
    </section>
  )
}
