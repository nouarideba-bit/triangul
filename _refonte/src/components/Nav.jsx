import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { scrollToId } from '../hooks/useLenis'
import { href, SITE_LINKS } from '../lib/paths'

// Transparent sur la première photo (mix-blend-difference), puis fond sombre : le contenu ne passe plus à travers.
export default function Nav() {
  const [open, setOpen] = useState(false)
  const [solid, setSolid] = useState(false)
  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 60)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return (
    <>
      <motion.header
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
        className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 transition-[padding,background-color] duration-300 md:px-10 ${solid ? 'bg-ink py-3 text-linen' : 'py-5 text-white mix-blend-difference'}`}
      >
        <a href={href('index.html')} className="flex items-center gap-3" data-cursor="Accueil" aria-label="TRIANGUL, accueil">
          <svg width="22" height="20" viewBox="0 0 22 20" aria-hidden className="fill-current"><path d="M11 0 22 20H0z" /></svg>
          <span className="font-sans text-[13px] font-semibold tracking-[0.42em]">TRIANGUL</span>
        </a>
        <nav className="ml-16 mr-8 hidden items-center gap-8 2xl:flex" aria-label="Navigation principale">
          {SITE_LINKS.map(([label, path]) => (
            <a key={path} href={href(path)} className="eyebrow opacity-75 transition-opacity hover:opacity-100">{label}</a>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <a
            href={href('contact.html#rdv')}
            data-cursor="Visite privée"
            className="hidden rounded-full border border-white/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500 hover:bg-white hover:text-black sm:block"
          >
            Prendre rendez-vous
          </a>
          <button
            onClick={() => setOpen(true)}
            className="flex h-10 w-10 flex-col items-center justify-center gap-[5px] 2xl:hidden"
            aria-label="Ouvrir le menu"
            aria-expanded={open}
          >
            <i className="h-px w-6 bg-current" /><i className="h-px w-6 bg-current" />
          </button>
        </div>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            animate={{ clipPath: 'inset(0 0 0% 0)' }}
            exit={{ clipPath: 'inset(0 0 100% 0)' }}
            transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[60] flex flex-col bg-ink px-5 pb-10 pt-6 text-linen"
            role="dialog"
            aria-label="Menu"
          >
            <div className="flex justify-end">
              <button onClick={() => setOpen(false)} className="eyebrow py-3" aria-label="Fermer le menu">Fermer</button>
            </div>
            <nav className="mt-8 flex flex-col gap-5">
              {[...SITE_LINKS, ['Contact', 'contact.html']].map(([label, path]) => (
                <a key={path} href={href(path)} className="font-serif text-4xl font-light">{label}</a>
              ))}
              <button onClick={() => { setOpen(false); scrollToId('lots') }} className="text-left font-serif text-4xl font-light italic text-bronze-light">
                Explorer les lots
              </button>
            </nav>
            <a href={href('contact.html#rdv')} className="mt-auto rounded-full bg-bronze py-4 text-center text-[11px] font-semibold uppercase tracking-[0.2em]">
              Prendre rendez-vous
            </a>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
