import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/smooth'
import { Roll } from './Nav'

const MARQUEE = 'Tirages d’art · Expositions · Commandes · Éditions · '

export default function Footer() {
  const root = useRef()

  useGSAP(() => {
    gsap.fromTo('.ft-char', { yPercent: 100 }, {
      yPercent: 0, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: '.ft-big', start: 'top bottom', end: 'bottom bottom', scrub: 1 },
    })
    gsap.to('.ft-marquee-inner', { xPercent: -50, duration: 28, ease: 'none', repeat: -1 })
    gsap.from('.ft-cta .line > span', {
      yPercent: 110, duration: 1.4, stagger: 0.08, ease: 'expo.out',
      scrollTrigger: { trigger: '.ft-cta', start: 'top 80%' },
    })
  }, { scope: root })

  return (
    <footer className="footer" id="contact" ref={root}>
      <div className="ft-marquee" aria-hidden>
        <div className="ft-marquee-inner">
          {Array.from({ length: 4 }).map((_, i) => <span key={i}>{MARQUEE}</span>)}
        </div>
      </div>

      <div className="ft-cta">
        <span className="mono line"><span>(06) — Contact</span></span>
        <a href="mailto:contact@focale.photo" className="ft-mail">
          <span className="line"><span>Parlons</span></span>
          <span className="line"><span><em>lumière</em> →</span></span>
        </a>
        <div className="ft-links mono">
          <a href="mailto:contact@focale.photo"><Roll>contact@focale.photo</Roll></a>
          <a href="#" target="_blank" rel="noreferrer"><Roll>Instagram</Roll></a>
          <span>Tous droits réservés © {new Date().getFullYear()}</span>
        </div>
      </div>

      <div className="ft-big" aria-label="Focale">
        {'Focale'.split('').map((c, i) => (
          <span className="ft-char-wrap" key={i}><span className={`ft-char${i === 2 ? ' it' : ''}`}>{c}</span></span>
        ))}
      </div>
    </footer>
  )
}
