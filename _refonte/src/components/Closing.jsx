import { motion } from 'framer-motion'

// Conversion douce : on propose quelque chose de désirable avant de demander un contact.
// Les formulaires (e-mail, créneau de visite) s'ouvrent seulement après le clic.
export default function Closing() {
  const items = [
    ['Recevoir le dossier architectural complet', 'Plans, notice descriptive, performances RE2020.', 'Recevoir', '../contact.html'],
    ['Réserver une visite privée en réalité virtuelle', 'Avec un conseiller, chez vous ou à l’espace de vente.', 'Réserver', '../contact.html#rdv'],
    ['Simuler mon financement', 'PTZ, frais de notaire réduits, mensualités — sans e-mail.', 'Calculer', '../programmes.html'],
  ]
  return (
    <section id="dossier" className="bg-linen px-5 py-24 md:px-10 md:py-36">
      <div className="mx-auto max-w-[1280px]">
        <p className="eyebrow mb-8 text-bronze-dark">04 — Aller plus loin</p>
        <ul>
          {items.map(([t, d, c, href], i) => (
            <motion.li
              key={t}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.9, delay: i * 0.1, ease: [0.16, 1, 0.3, 1] }}
            >
              <a
                href={href}
                data-cursor={c}
                className="group flex flex-col gap-2 border-t border-ink/15 py-8 transition-colors md:flex-row md:items-center md:justify-between"
              >
                <span className="font-serif text-3xl font-light transition-transform duration-700 ease-expo group-hover:translate-x-4 md:text-5xl">{t}</span>
                <span className="text-[13px] text-ink/60 md:max-w-[300px] md:text-right">{d}</span>
              </a>
            </motion.li>
          ))}
        </ul>
        <footer className="mt-24 flex flex-col justify-between gap-4 border-t border-ink/15 pt-8 text-[11px] text-ink/50 md:flex-row">
          <span>© {new Date().getFullYear()} Triangul SAS — 51 rue de Ponthieu, 75008 Paris</span>
          <span>Illustrations et prix non contractuels — données de démonstration.</span>
        </footer>
      </div>
    </section>
  )
}
