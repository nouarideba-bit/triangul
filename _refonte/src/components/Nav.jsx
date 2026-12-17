import { motion } from 'framer-motion'
import { scrollToId } from '../hooks/useLenis'

// mix-blend-difference : le menu reste lisible sur fond clair, sombre ou sur la 3D.
export default function Nav() {
  return (
    <motion.header
      initial={{ y: -30, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 1, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`fixed inset-x-0 top-0 z-50 flex items-center justify-between px-5 py-5 text-white mix-blend-difference md:px-10`}
    >
      <a href="#top" onClick={(e) => { e.preventDefault(); scrollToId('top') }} className="flex items-center gap-3" data-cursor="Accueil">
        <svg width="22" height="20" viewBox="0 0 22 20" aria-hidden className="fill-current">
          <path d="M11 0 22 20H0z" />
        </svg>
        <span className="font-sans text-[13px] font-semibold tracking-[0.42em]">TRIANGUL</span>
      </a>
      <nav className="hidden items-center gap-9 md:flex">
        {[['lots', 'Les lots'], ['manifeste', 'Manifeste'], ['dossier', 'Dossier']].map(([id, label]) => (
          <button key={id} onClick={() => scrollToId(id)} className="eyebrow opacity-70 transition-opacity hover:opacity-100">
            {label}
          </button>
        ))}
      </nav>
      <button
        onClick={() => scrollToId('dossier')}
        data-cursor="Visite privée"
        className="rounded-full border border-white/50 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] transition-colors duration-500 hover:bg-white hover:text-black"
      >
        Visite privée
      </button>
    </motion.header>
  )
}
