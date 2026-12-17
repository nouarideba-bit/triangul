import { useEffect, useState } from 'react'
import { motion, useMotionValue, useSpring, AnimatePresence } from 'framer-motion'

// Curseur contextuel : un point bronze qui devient une pastille avec un libellé
// (« Explorer le lot », « Voir en 3D », « Calculer »...).
// Libellé lu sur l'attribut data-cursor de l'élément survolé,
// ou envoyé par la scène 3D via l'événement window « cursor:label ».
export function setCursorLabel(label) {
  window.dispatchEvent(new CustomEvent('cursor:label', { detail: label }))
}

export default function Cursor() {
  const [enabled, setEnabled] = useState(false)
  const [domLabel, setDomLabel] = useState(null)
  const [sceneLabel, setSceneLabel] = useState(null)
  const [down, setDown] = useState(false)
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 520, damping: 42, mass: 0.6 })
  const sy = useSpring(y, { stiffness: 520, damping: 42, mass: 0.6 })

  useEffect(() => {
    // Curseur personnalisé désactivé : flèche classique de l'ordinateur (déc. 2026)
    const fine = false
    if (!fine) return
    setEnabled(true)
    document.body.classList.add('has-custom-cursor')

    const move = (e) => {
      x.set(e.clientX); y.set(e.clientY)
      const el = e.target.closest?.('[data-cursor]')
      setDomLabel(el ? el.getAttribute('data-cursor') : null)
    }
    const onLabel = (e) => setSceneLabel(e.detail)
    const onDown = () => setDown(true)
    const onUp = () => setDown(false)
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('cursor:label', onLabel)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    return () => {
      document.body.classList.remove('has-custom-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('cursor:label', onLabel)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [x, y])

  if (!enabled) return null
  const label = sceneLabel || domLabel

  const rotate = label === 'Faire pivoter'

  return (
    <motion.div aria-hidden className="pointer-events-none fixed left-0 top-0 z-[100]" style={{ x: sx, y: sy }}>
      {/* Point bronze ; devient une petite pastille avec une flèche de rotation au-dessus de la maquette */}
      <motion.div
        className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-bronze text-linen shadow-[0_4px_14px_rgba(0,0,0,.2)]"
        animate={{ width: rotate ? 30 : 10, height: rotate ? 30 : 10, scale: down ? 0.85 : 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 30 }}
      >
        {rotate && (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 12a9 9 0 0 1 15.5-6.2L21 8" /><path d="M21 3v5h-5" />
            <path d="M21 12a9 9 0 0 1-15.5 6.2L3 16" /><path d="M3 21v-5h5" />
          </svg>
        )}
      </motion.div>
      {/* Autres libellés : petite étiquette discrète à côté du point */}
      <AnimatePresence>
        {label && !rotate && (
          <motion.span
            key={label}
            initial={{ opacity: 0, x: 4 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute left-3 top-0 -translate-y-1/2 whitespace-nowrap rounded-full bg-ink/85 px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-[0.16em] text-linen"
          >
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
