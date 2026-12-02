import { useRef } from 'react'
import { gsap, useGSAP, SplitText } from '../lib/smooth'
import { portrait } from '../data/photos'

const STATS = [
  [42, 'ans derrière l’objectif'],
  [31, 'pays traversés'],
  [12, 'expositions'],
]

export default function About() {
  const root = useRef()

  useGSAP(() => {
    gsap.fromTo('.ab-frame', { clipPath: 'inset(0% 0% 100% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'expo.inOut',
      scrollTrigger: { trigger: '.ab-frame', start: 'top 80%' },
    })
    gsap.fromTo('.ab-frame img', { scale: 1.5 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.ab-frame', start: 'top bottom', end: 'bottom top', scrub: true },
    })

    SplitText.create('.ab-text p', {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => gsap.from(self.lines, {
        yPercent: 105, duration: 1.2, stagger: 0.07, ease: 'expo.out',
        scrollTrigger: { trigger: '.ab-text', start: 'top 75%' },
      }),
    })

    gsap.utils.toArray('.ab-stat b').forEach((el) => {
      gsap.from(el, {
        textContent: 0, snap: { textContent: 1 }, duration: 2.2, ease: 'power3.out',
        scrollTrigger: { trigger: el, start: 'top 90%' },
      })
    })
  }, { scope: root })

  return (
    <section className="about" id="about" ref={root} aria-labelledby="about-title">
      <h2 className="sr-only" id="about-title">Le photographe</h2>
      <div className="ab-left">
        <span className="mono" aria-hidden="true">(05) — Le photographe</span>
        <div className="ab-frame">
          <img src={portrait.src} alt="Portrait du photographe" loading="lazy" />
        </div>
      </div>
      <div className="ab-text">
        <p className="ab-big">
          J’ai acheté mon premier boîtier à dix-sept ans, un reflex d’occasion et trois pellicules. Je ne me suis jamais arrêté.
        </p>
        <p>
          Paysages du Nord, rues à l’aube, visages croisés&nbsp;: je photographie ce qui ne reviendra pas. Argentique ou numérique,
          peu importe l’outil&nbsp;— seule compte la patience d’attendre que la lumière dise oui.
        </p>
        <div className="ab-stats">
          {STATS.map(([n, l]) => (
            <div className="ab-stat" key={l}>
              <b>{n}</b>
              <span className="mono">{l}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
