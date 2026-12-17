import { useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { motion } from 'framer-motion'

gsap.registerPlugin(ScrollTrigger)

const TEXT =
  'Nous ne construisons pas des mètres carrés. Nous dessinons des journées : la lumière qui traverse un séjour à huit heures, l’ombre d’un brise-soleil à midi, une terrasse qui garde la chaleur jusqu’au soir. Chaque matériau est choisi pour durer, chaque logement pour être habité longtemps.'

const PRINCIPLES = [
  ['01', 'Traversant d’abord', 'Plus de la moitié des logements ouvrent sur deux façades : ventilation naturelle, lumière du matin et du soir.'],
  ['02', 'Matière honnête', 'Béton bas carbone, pierre calcaire, menuiseries bois-aluminium, brise-soleil en bronze brossé.'],
  ['03', 'Transparence totale', 'Suivi de chantier, budget des options et performances RE2020 consultables à chaque étape.'],
]

export default function Manifesto() {
  const root = useRef()

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      // Révélation mot à mot, liée au défilement
      gsap.fromTo(
        '.m-word',
        { opacity: 0.12 },
        {
          opacity: 1,
          stagger: 0.08,
          ease: 'none',
          scrollTrigger: { trigger: '.m-text', start: 'top 80%', end: 'bottom 45%', scrub: true },
        },
      )
      // Ligne bronze qui se dessine
      gsap.fromTo('.m-rule', { scaleX: 0 }, {
        scaleX: 1, ease: 'none', transformOrigin: 'left',
        scrollTrigger: { trigger: '.m-text', start: 'top 85%', end: 'top 30%', scrub: true },
      })
    }, root)
    return () => ctx.revert()
  }, [])

  return (
    <section id="manifeste" ref={root} className="grain relative overflow-hidden bg-stone px-5 py-28 md:px-10 md:py-44">
      <div className="mx-auto max-w-[1280px]">
        <p className="eyebrow mb-10 text-bronze-dark">03 — Manifeste</p>
        <div className="m-rule mb-12 h-px w-full bg-bronze" />
        <p className="m-text font-serif text-[9vw] font-light leading-[1.05] tracking-[-0.02em] md:text-[4.4vw]">
          {TEXT.split(' ').map((w, i) => (
            <span key={i} className="m-word inline-block pr-[0.25em]">{w}</span>
          ))}
        </p>

        <div className="mt-24 grid gap-12 md:grid-cols-3 md:gap-10">
          {PRINCIPLES.map(([n, t, d], i) => (
            <motion.div
              key={n}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-80px' }}
              transition={{ duration: 1, delay: i * 0.12, ease: [0.16, 1, 0.3, 1] }}
              className="border-t border-ink/15 pt-6"
            >
              <span className="font-serif text-sm text-bronze-dark">{n}</span>
              <h3 className="mt-3 font-serif text-3xl font-light">{t}</h3>
              <p className="mt-4 max-w-[340px] text-[14px] leading-relaxed text-ink/70">{d}</p>
            </motion.div>
          ))}
        </div>

        <div className="mt-24 flex flex-col justify-between gap-6 border-t border-ink/15 pt-8 md:flex-row md:items-end">
          <p className="max-w-[460px] text-[13px] leading-relaxed text-ink/60">
            Signé par l’agence d’architecture du programme — portrait, manifeste et références à intégrer ici.
          </p>
          <p className="font-serif text-2xl font-light italic">Triangul, promoteur.</p>
        </div>
      </div>
    </section>
  )
}
