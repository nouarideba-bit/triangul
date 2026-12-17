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
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches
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

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed left-0 top-0 z-[100] mix-blend-normal"
      style={{ x: sx, y: sy }}
    >
      <motion.div
        className="flex -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-bronze text-linen shadow-[0_8px_30px_rgba(0,0,0,.18)]"
        animate={{
          width: label ? 132 : 10,
          height: label ? 132 : 10,
          scale: down ? 0.86 : 1,
        }}
        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
      >
        <AnimatePresence mode="wait">
          {label && (
            <motion.span
              key={label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
              className="px-4 text-center font-sans text-[10px] font-semibold uppercase leading-tight tracking-[0.2em]"
            >
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}
