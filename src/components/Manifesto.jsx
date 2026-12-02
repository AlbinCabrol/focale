import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/smooth'
import { manifestoImages } from '../data/photos'

// Texte : *mot* = italique serif, [n] = petite image en ligne
const TEXT =
  'Une photographie, c’est une fraction de seconde [0] arrachée au *temps.* Depuis quarante ans, je cherche la *lumière* juste, le silence entre deux gestes, [1] la ligne d’horizon qui tient le monde en *équilibre.* [2]'

export default function Manifesto() {
  const root = useRef()

  useGSAP(() => {
    gsap.fromTo('.mf-w', { opacity: 0.1 }, {
      opacity: 1, stagger: 0.1, ease: 'none',
      scrollTrigger: { trigger: '.mf-text', start: 'top 80%', end: 'bottom 45%', scrub: true },
    })
    // Les pastilles gardent leur largeur finale (aucun reflow du texte, donc
    // aucune dérive des sections épinglées plus bas) : on ouvre un masque
    // depuis le centre et l'image se pose en dézoomant.
    gsap.utils.toArray('.mf-img').forEach((el) => {
      const st = { trigger: el, start: 'top 85%', end: 'top 55%', scrub: true }
      gsap.fromTo(el, { clipPath: 'inset(0% 50% 0% 50% round 999px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 999px)', ease: 'power2.out', scrollTrigger: st })
      gsap.fromTo(el.querySelector('img'), { scale: 1.5 }, { scale: 1, ease: 'power2.out', scrollTrigger: st })
    })
    gsap.from('.mf-label > *', {
      yPercent: 100, duration: 1, stagger: 0.1, ease: 'expo.out',
      scrollTrigger: { trigger: root.current, start: 'top 75%' },
    })
  }, { scope: root })

  const tokens = TEXT.split(' ')

  return (
    <section className="manifesto" ref={root} aria-labelledby="manifeste-title">
      <h2 className="sr-only" id="manifeste-title">Manifeste</h2>
      <div className="mf-label mono" aria-hidden="true">
        <span>(01)</span><span>Manifeste</span>
      </div>
      <p className="mf-text">
        {tokens.map((t, i) => {
          const m = t.match(/^\[(\d)\]$/)
          if (m) {
            const img = manifestoImages[+m[1]]
            return (
              <span key={i}>
                <span className="mf-img"><img src={img.src} alt="" loading="lazy" /></span>{' '}
              </span>
            )
          }
          const it = t.startsWith('*')
          const word = t.replaceAll('*', '')
          return (
            <span key={i}>
              <span className={`mf-w${it ? ' it' : ''}`}>{word}</span>{' '}
            </span>
          )
        })}
      </p>
    </section>
  )
}
