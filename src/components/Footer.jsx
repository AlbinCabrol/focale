import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger, MOTION } from '../lib/smooth'
import { Roll } from './Nav'

const MARQUEE = 'Tirages d’art · Expositions · Commandes · Éditions · '

export default function Footer() {
  const root = useRef()

  useGSAP(() => {
    gsap.fromTo('.ft-char', { yPercent: 100 }, {
      yPercent: 0, stagger: 0.05, ease: 'none',
      scrollTrigger: { trigger: '.ft-big', start: 'top bottom', end: 'bottom bottom', scrub: 1 },
    })
    // Le bandeau ne tourne que lorsqu'il est visible (pas de tween inutile
    // pendant tout le reste de la page, économie de batterie sur iPad).
    const marquee = gsap.to('.ft-marquee-inner', { xPercent: -50, duration: 28, ease: 'none', repeat: -1, paused: true })
    ScrollTrigger.create({
      trigger: '.ft-marquee', start: 'top bottom', end: 'bottom top',
      onToggle: (self) => (self.isActive ? marquee.play() : marquee.pause()),
    })
    gsap.from('.ft-cta .line > span', {
      ...MOTION.lines,
      scrollTrigger: { trigger: '.ft-cta', start: 'top 80%' },
    })
  }, { scope: root })

  return (
    <footer className="footer" id="contact" ref={root} aria-labelledby="contact-title">
      <h2 className="sr-only" id="contact-title">Contact</h2>
      <div className="ft-marquee" aria-hidden>
        <div className="ft-marquee-inner">
          {Array.from({ length: 4 }).map((_, i) => <span key={i}>{MARQUEE}</span>)}
        </div>
      </div>

      <div className="ft-cta">
        <span className="mono line" aria-hidden="true"><span><span className="idx">(06)</span> — Contact</span></span>
        <a href="mailto:contact@focale.photo" className="ft-mail" aria-label="Parlons lumière : écrire à contact@focale.photo">
          <span className="line"><span>Parlons</span></span>
          <span className="line"><span><em>lumière</em> <span className="ft-arrow">→</span></span></span>
        </a>
        <div className="ft-links mono">
          <a href="mailto:contact@focale.photo"><Roll>contact@focale.photo</Roll></a>
          <a href="#" target="_blank" rel="noreferrer"><Roll>Instagram</Roll></a>
          <span>Tous droits réservés © {new Date().getFullYear()}</span>
        </div>
      </div>

      <div className="ft-big" aria-hidden="true">
        {'Focale'.split('').map((c, i) => (
          <span className="ft-char-wrap" key={i}><span className={`ft-char${i === 2 ? ' it' : ''}`}>{c}</span></span>
        ))}
      </div>
    </footer>
  )
}
