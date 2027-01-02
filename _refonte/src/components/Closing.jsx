import { href, SITE_LINKS } from '../lib/paths'
import { motion } from 'framer-motion'

// Conversion douce : on propose quelque chose de désirable avant de demander un contact.
// Les formulaires (e-mail, créneau de visite) s'ouvrent seulement après le clic.
export default function Closing() {
  const items = [
    ['Recevoir le dossier architectural complet', 'Plans, notice descriptive, performances RE2020.', 'Recevoir', href('dossier-architectural.html'), 'assets/img/photos/conception-800.webp'],
    ['Réserver une visite privée en réalité virtuelle', 'Avec un conseiller, chez vous ou à l’espace de vente.', 'Réserver', href('visite-realite-virtuelle.html'), 'assets/img/visite/sejour-midi-hd.jpg'],
    ['Simuler mon financement', 'PTZ, frais de notaire réduits, mensualités — sans e-mail.', 'Calculer', href('financement.html'), 'assets/img/photos/atout-notaire.webp'],
  ]
  return (
    <section id="dossier" className="bg-linen px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1280px]">
        <p className="eyebrow mb-8 text-bronze-dark">04 — Aller plus loin</p>
        <ul>
          {items.map(([t, d, c, url, img], i) => (
            <motion.li
              key={t}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <a
                href={url}
                data-cursor={c}
                className="group flex flex-col gap-2 border-t border-ink/15 py-8 transition-colors md:flex-row md:items-center md:gap-10"
              >
                <span className="relative mb-4 block aspect-[16/10] overflow-hidden rounded-2xl md:mb-0 md:w-[260px] md:shrink-0">
                  <img src={href(img)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-700 ease-expo group-hover:scale-105" />
                  <span className="absolute bottom-2 left-3 text-[11px] text-white" style={{ textShadow: '0 1px 4px rgba(0,0,0,.7)' }}>Image de synthèse</span>
                </span>
                <span className="flex-1 font-serif text-3xl font-light transition-transform duration-700 ease-expo group-hover:translate-x-4 md:text-[2.6rem] md:leading-tight">{t}</span>
                <span className="text-[13px] text-ink/60 md:w-[240px] md:shrink-0 md:text-right">{d}</span>
              </a>
            </motion.li>
          ))}
        </ul>
        <footer className="mt-24 border-t border-ink/15 pt-10">
          <div className="grid gap-10 text-[13px] md:grid-cols-4">
            <div>
              <p className="font-sans text-[13px] font-semibold tracking-[0.42em]">TRIANGUL</p>
              <p className="mt-3 font-serif text-lg italic text-ink/70">Comptes clairs, murs solides.</p>
            </div>
            <nav aria-label="Pied de page" className="flex flex-col gap-2">
              <p className="eyebrow mb-2 text-ink/50">Le site</p>
              {SITE_LINKS.map(([l, p]) => <a key={p} href={href(p)} className="hover:text-bronze-dark">{l}</a>)}
            </nav>
            <div className="flex flex-col gap-2">
              <p className="eyebrow mb-2 text-ink/50">Propriétaires et partenaires</p>
              <a href={href('vendre-votre-terrain.html#diagnostic')} className="hover:text-bronze-dark">Diagnostic foncier express</a>
              <a href={href('savoir-faire.html#collectivites')} className="hover:text-bronze-dark">Collectivités et bailleurs</a>
              <a href={href('espace-partenaires/index.html')} className="hover:text-bronze-dark">Espace partenaires</a>
            </div>
            <div className="flex flex-col gap-2">
              <p className="eyebrow mb-2 text-ink/50">Contact</p>
              <a href="mailto:a.deba@triangul.fr" className="hover:text-bronze-dark">a.deba@triangul.fr</a>
              <a href={href('contact.html')} className="hover:text-bronze-dark">Formulaire de contact</a>
            </div>
          </div>
          <div className="mt-12 flex flex-col justify-between gap-3 text-[11px] text-ink/50 md:flex-row">
            <span>© {new Date().getFullYear()} Triangul SAS — 51 rue de Ponthieu, 75008 Paris · <a href={href('mentions-legales.html')} className="underline">Mentions légales</a></span>
            <span>Version de présentation : programmes, prix et visuels non contractuels.</span>
          </div>
        </footer>
      </div>
    </section>
  )
}
