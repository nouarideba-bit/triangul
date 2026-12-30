import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { PROGRAM, formatPrice, LOTS } from '../lib/lots'
import { formatHour, momentLabel, getSun } from '../lib/sun'
import { scrollToId } from '../hooks/useLenis'
import { href } from '../lib/paths'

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
  // Photo hyperréaliste par défaut ; la maquette 3D ne se charge que si le visiteur la demande
  const [mode, setMode] = useState('photo')
  const dark = mode === '3d' && getSun(hour).isDark
  const minPrice = Math.min(...LOTS.map((l) => l.price))
  const tone = dark ? 'text-linen' : 'text-ink'

  return (
    <section id="top" ref={ref} className={`relative h-[100svh] min-h-[640px] w-full overflow-hidden transition-colors duration-700 ${tone}`}>
      {/* Fond : photo hyperréaliste (par défaut) ou maquette 3D interactive */}
      {mode === 'photo' ? (
        <motion.img
          key="photo"
          src={href('assets/img/rendus/clos-des-tanneurs-2560.jpg')}
          srcSet={`${href('assets/img/rendus/clos-des-tanneurs-1600.jpg')} 1600w, ${href('assets/img/rendus/clos-des-tanneurs-2560.jpg')} 2560w`}
          sizes="100vw"
          alt="Le Clos des Tanneurs à la golden hour — image de synthèse"
          className="absolute inset-0 h-full w-full object-cover object-[70%_50%]"
          initial={{ scale: 1.08, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ scale: { duration: 9, ease: 'easeOut' }, opacity: { duration: 1.2 } }}
          fetchpriority="high"
        />
      ) : (
        <div className="absolute inset-0" data-cursor="Faire pivoter" onPointerDown={() => setTouched(true)}>
          <Suspense fallback={<div className="h-full w-full bg-stone" />}>
            <BuildingScene hour={hour} active={inView} cameraPosition={[31, 5.5, 46]} shift={HERO_SHIFT} />
          </Suspense>
        </div>
      )}

      {/* Voile de lisibilité côté texte */}
      <div className={`pointer-events-none absolute inset-y-0 left-0 w-full md:w-[62%] ${
        dark ? 'bg-gradient-to-r from-ink/70 to-transparent' : 'bg-gradient-to-r from-linen/90 via-linen/65 to-transparent'
      }`} />

      <div className="pointer-events-none relative z-10 flex h-full flex-col justify-between px-5 pb-6 pt-28 md:px-10 md:pb-10">
        <div className="max-w-[820px]">
          <p className="mb-5 inline-block rounded-full bg-bronze-dark px-4 py-2 font-sans text-[12px] font-semibold uppercase tracking-[0.14em] text-linen">
            Programme d’exemple
          </p>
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
            24 logements du T2 au T5, pensés pour la lumière : séjours traversants, loggias plein sud et attiques ouverts sur le ciel.
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.2, duration: 1, ease }}
          className="pointer-events-auto grid gap-6 md:grid-cols-[minmax(280px,420px)_1fr_auto] md:items-end"
        >
          {/* Photo / Maquette 3D, puis heure du jour en mode 3D */}
          <div className={`rounded-2xl p-4 backdrop-blur-md md:p-5 ${dark ? 'bg-ink/40' : 'bg-linen/70'}`}>
            <div className="mb-4 inline-flex rounded-full border border-current/20 p-1 text-[11px] font-semibold uppercase tracking-[0.18em]" role="tablist" aria-label="Affichage">
              {[['photo', 'Photo'], ['3d', 'Maquette 3D']].map(([m, l]) => (
                <button
                  key={m}
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => setMode(m)}
                  className={`rounded-full px-4 py-2 transition-colors ${mode === m ? 'bg-bronze text-linen' : 'opacity-70 hover:opacity-100'}`}
                >
                  {l}
                </button>
              ))}
            </div>
            {mode === 'photo' ? (
              <p className="max-w-[340px] text-[13px] leading-relaxed opacity-80">
                Passez en maquette 3D pour faire tourner le bâtiment et voir le soleil sur les façades, de l’aube à la nuit.
              </p>
            ) : (
              <>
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
              </>
            )}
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
            className="group flex items-center gap-4 justify-self-start rounded-full bg-linen/75 py-1.5 pl-5 pr-1.5 text-ink backdrop-blur-md md:justify-self-end"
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
