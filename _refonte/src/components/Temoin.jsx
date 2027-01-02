import { href } from '../lib/paths'
import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

// Appartement témoin déjà réalisé (T4, Les Jardins d'Armance) : rendus photoréalistes
// existants du site, en fondu enchaîné lent (effet film), et liens vers les visites existantes.
const SHOTS = [
  [href('assets/img/rendus/t4-sejour-jour.jpg'), 'Séjour — lumière du matin'],
  [href('assets/img/rendus/t4-cuisine.jpg'), 'Cuisine ouverte'],
  [href('assets/img/rendus/t4-terrasse-ete.jpg'), 'Terrasse sud-ouest — été'],
  [href('assets/img/rendus/t4-suite.jpg'), 'Suite parentale'],
  [href('assets/img/rendus/t4-sejour-nuit.jpg'), 'Séjour — le soir'],
]

const VISITS = [
  ['Visite 360° du T4 témoin', 'De pièce en pièce, comme sur place', href('visite-virtuelle.html'), 'Entrer'],
  ['Visite UHD jour, nuit, saisons', 'Chaque pièce à chaque moment', href('visite-photos.html'), 'Voir'],
  ['Galerie UHD du T4 témoin', 'Séjour, cuisine, suite, terrasse', href('galerie-t4.html'), 'Voir'],
]

const PORTRAIT = typeof window !== 'undefined' && window.matchMedia('(max-aspect-ratio: 3/5)').matches

export default function Temoin() {
  const [i, setI] = useState(0)
  // Le film ne se charge qu'à l'approche de la section.
  const film = useRef()
  const [near, setNear] = useState(false)
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); io.disconnect() } }, { rootMargin: '400px 0px' })
    io.observe(film.current)
    return () => io.disconnect()
  }, [])
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => setI((n) => (n + 1) % SHOTS.length), 4200)
    return () => clearInterval(t)
  }, [])

  return (
    <section id="temoin" className="bg-ink text-linen">
      <a href={href('visite-virtuelle.html')} data-cursor="Entrer en 360°" className="group relative block h-[82svh] overflow-hidden">
        {/* Film de visite de l'appartement témoin F3 (Canva), lu en boucle sans son */}
        <video
          ref={film}
          className="absolute inset-0 h-full w-full object-cover"
          src={near ? href(PORTRAIT ? 'assets/video/f3-temoin-mobile.mp4' : 'assets/video/f3-temoin.mp4') : undefined}
          poster={href('assets/img/rendus/f3-temoin-poster.jpg')}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label="Visite de l'appartement témoin F3 : entrée, séjour, cuisine, chambre, balcon"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-ink/30" />
        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-6 px-5 pb-10 md:flex-row md:items-end md:justify-between md:px-10 md:pb-14">
          <div>
            <p className="eyebrow mb-4 text-bronze-light">Appartement témoin — le film</p>
            <h2 className="max-w-[820px] font-serif text-5xl font-light leading-[0.95] md:text-7xl">
              Entrez dans l’<em className="italic text-bronze-light">appartement</em> témoin.
            </h2>
            <p className="mt-4 text-[13px] text-linen/60">F3 — entrée, séjour traversant, cuisine ouverte, chambre, balcon au couchant · images de synthèse</p>
          </div>
          <div className="hidden">
            <AnimatePresence mode="wait">
              <motion.span key={i} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-[12px] text-linen/70">
                {SHOTS[i][1]}
              </motion.span>
            </AnimatePresence>
            <span className="flex gap-1.5">
              {SHOTS.map((_, n) => (
                <i key={n} className={`h-[2px] w-6 transition-colors duration-500 ${n === i ? 'bg-bronze-light' : 'bg-linen/25'}`} />
              ))}
            </span>
          </div>
        </div>
      </a>
      <ul className="grid border-t border-linen/10 md:grid-cols-3">
        {VISITS.map(([t, d, href, c]) => (
          <li key={t} className="border-b border-linen/10 md:border-b-0 md:border-r last:border-r-0">
            <a href={href} data-cursor={c} className="group flex items-center justify-between gap-6 px-5 py-8 transition-colors hover:bg-linen/5 md:px-10">
              <span>
                <span className="block font-serif text-2xl font-light">{t}</span>
                <span className="mt-1 block text-[12px] text-linen/55">{d}</span>
              </span>
              <span className="text-bronze-light transition-transform duration-500 group-hover:translate-x-2">→</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
