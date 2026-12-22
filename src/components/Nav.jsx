import { useRef } from 'react'
import { gsap, useGSAP, getLenis, ScrollTrigger } from '../lib/smooth'
import { smallVH } from '../lib/viewport'

const links = [
  ['Séries', '#series'],
  ['Bestiaire', '#bestiary'],
  ['Archive', '#archive'],
]

function Roll({ children }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden>{children}</span>
    </span>
  )
}

export default function Nav({ ready }) {
  const root = useRef()

  useGSAP(() => {
    gsap.set('.nav > *', { yPercent: -120, opacity: 0 })
  }, { scope: root })

  useGSAP(() => {
    if (!ready) return
    gsap.to('.nav > *', { yPercent: 0, opacity: 1, duration: 1.2, stagger: 0.08, ease: 'expo.out', delay: 0.8 })
  }, { scope: root, dependencies: [ready] })

  const go = (e, href) => {
    e.preventDefault()
    const section = document.querySelector(href)
    // Séries : la section est posée sous la Traversée (rideau) → on vise
    // l'instant où le rideau est levé et la piste en place, pas le haut caché.
    const series = href === '#series' && ScrollTrigger.getById('series')
    const target = series ? series.start + smallVH() : href // durée du rideau (Series.jsx)
    getLenis().scrollTo(target, {
      duration: 1.8, easing: (t) => 1 - Math.pow(1 - t, 4),
      // Clavier, lecteur d'écran : la suite de la lecture part de la section atteinte,
      // pas du menu. (Pas appelé si l'utilisateur reprend la main en route.)
      onComplete: () => {
        section.tabIndex = -1
        section.focus({ preventScroll: true })
      },
    })
  }

  return (
    <header ref={root}>
      <nav className="nav" aria-label="Navigation principale">
        <a href="#top" className="nav-logo" aria-label="Focale — retour en haut de page" onClick={(e) => go(e, '#top')}>
          Focale<sup>®</sup>
        </a>
        <ul className="nav-links">
          {links.map(([label, href]) => (
            <li key={href}>
              <a href={href} onClick={(e) => go(e, href)}><Roll>{label}</Roll></a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  )
}
