import { useEffect, useLayoutEffect, useState } from 'react'
import { getLenis, ScrollTrigger } from './lib/smooth'
import Preloader from './components/Preloader'
import Cursor from './components/Cursor'
import Nav from './components/Nav'
import Hud from './components/Hud'
import Hero from './components/Hero'
import Dive from './components/Dive/Dive'
import Series from './components/Series'
import Focus from './components/Focus'
import Bestiary from './components/Bestiary/Bestiary'
import Flight from './components/Flight/Flight'
import Archive from './components/Archive'
import Lantern from './components/Lantern/Lantern'

export default function App() {
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    getLenis().stop()
  }, [])

  useEffect(() => {
    if (!ready) return
    getLenis().start()
    ScrollTrigger.refresh()
  }, [ready])

  useEffect(() => {
    const refresh = () => ScrollTrigger.refresh()
    window.addEventListener('load', refresh)
    document.fonts?.ready.then(refresh)
    return () => window.removeEventListener('load', refresh)
  }, [])

  return (
    <>
      <Preloader onReveal={() => setReady(true)} />
      <Cursor />
      <div className="grain" aria-hidden />
      <Nav ready={ready} />
      <Hud ready={ready} />
      <main>
        <Hero ready={ready} />
        <Dive />
        <Series />
        <Focus />
        <Bestiary />
        <Flight />
        <Archive />
        <Lantern />
      </main>
    </>
  )
}
