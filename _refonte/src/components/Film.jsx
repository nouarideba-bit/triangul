import { href } from '../lib/paths'
import { useEffect, useRef, useState } from 'react'
import { motion, useScroll, useTransform } from 'framer-motion'

// Film du site (original : assets/video/triangul-accueil.mp4), en version allégée, recadrée pour un téléphone tenu droit.
// Elle s'ouvre en plein écran au défilement et ne se charge qu'à l'approche de la section.
const PORTRAIT = typeof window !== 'undefined' && window.matchMedia('(max-aspect-ratio: 3/5)').matches
const VIDEO = href(PORTRAIT ? 'assets/video/triangul-accueil-mobile.mp4' : 'assets/video/triangul-accueil-hd.mp4')
const POSTER = href('assets/img/photos/hero.webp')

export default function Film() {
  const section = useRef()
  const video = useRef()
  const [load, setLoad] = useState(false)
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

  const { scrollYProgress } = useScroll({ target: section, offset: ['start end', 'end start'] })
  const inset = useTransform(scrollYProgress, [0, 0.4], reduced ? ['0%', '0%'] : ['14%', '0%'])
  const radius = useTransform(scrollYProgress, [0, 0.4], reduced ? [0, 0] : [28, 0])
  const clip = useTransform([inset, radius], ([i, r]) => `inset(${i} ${i} ${i} ${i} round ${r}px)`)
  const textY = useTransform(scrollYProgress, [0.2, 0.6], ['40px', '0px'])

  useEffect(() => {
    const el = section.current
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) setLoad(true)
        const v = video.current
        if (!v) return
        if (e.isIntersecting && !reduced) v.play().catch(() => {})
        else v.pause()
      },
      { rootMargin: '300px 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [load, reduced])

  return (
    <section ref={section} className="relative h-[110svh] bg-linen" aria-label="Film">
      <div className="sticky top-0 h-[100svh] overflow-hidden">
        <motion.div className="absolute inset-0 bg-ink" style={{ clipPath: clip }}>
          {load && (
            <video
              ref={video}
              className="h-full w-full object-cover"
              src={VIDEO}
              poster={POSTER}
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden
            />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-ink/20" />
          <motion.div style={{ y: textY }} className="absolute bottom-0 left-0 px-5 pb-10 text-linen md:px-10 md:pb-14">
            <p className="eyebrow mb-4 text-linen/70">01 — Le film</p>
            <p className="max-w-[760px] font-serif text-4xl font-light leading-[1.02] md:text-6xl">
              Bâtir sur des bases <em className="italic text-bronze-light">solides</em>.
            </p>
          </motion.div>
        </motion.div>
      </div>
    </section>
  )
}
