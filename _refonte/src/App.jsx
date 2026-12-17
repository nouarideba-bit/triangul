import { useState } from 'react'
import { useLenis } from './hooks/useLenis'
import Cursor from './components/Cursor'
import Nav from './components/Nav'
import Hero from './components/Hero'
import Film from './components/Film'
import LotSelector from './components/LotSelector'
import Temoin from './components/Temoin'
import Manifesto from './components/Manifesto'
import Closing from './components/Closing'

export default function App() {
  useLenis()
  // L'heure choisie dans le hero suit le visiteur jusque dans le sélecteur de lots.
  const [hour, setHour] = useState(19.4)

  return (
    <>
      <Cursor />
      <Nav />
      <main>
        <Hero hour={hour} setHour={setHour} />
        <Film />
        <LotSelector hour={hour} />
        <Temoin />
        <Manifesto />
        <Closing />
      </main>
    </>
  )
}
