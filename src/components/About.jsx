import { useRef } from 'react'
import { gsap, useGSAP, SplitText, MOTION, revealLines } from '../lib/smooth'
import { portrait } from '../data/photos'

const STATS = [
  [42, 'ans derrière l’objectif'],
  [31, 'pays traversés'],
  [12, 'expositions'],
]

export default function About() {
  const root = useRef()

  useGSAP(() => {
    gsap.fromTo('.ab-frame', { clipPath: 'inset(100% 0% 0% 0%)' }, {
      clipPath: 'inset(0% 0% 0% 0%)', ...MOTION.image,
      scrollTrigger: { trigger: '.ab-frame', start: 'top 80%' },
    })
    gsap.fromTo('.ab-frame img', { scale: 1.5 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: '.ab-frame', start: 'top bottom', end: 'bottom top', scrub: true },
    })

    // Lignes recalculées quand les polices arrivent ou que la largeur change
    // (rotation) : les anciens déclencheurs sont retirés et le texte déjà révélé
    // (compté en caractères par paragraphe, indépendant du découpage) reste posé :
    // rien ne se rejoue, la suite se révèle normalement.
    let reveal
    const shown = new Map() // paragraphe → nb de caractères déjà révélés
    const span = (m) => { // [début, fin] du masque dans le texte de son paragraphe
      const p = m.parentElement
      let start = 0
      for (const x of p.children) { if (x === m) break; start += x.textContent.length }
      return [p, start, start + m.textContent.length]
    }
    SplitText.create(root.current.querySelectorAll('.ab-text p'), {
      type: 'lines', mask: 'lines', autoSplit: true,
      onSplit: (self) => {
        reveal?.kill()
        reveal = revealLines(self.masks, {
          isDone: (m) => { const [p, start, end] = span(m); return (start + end) / 2 < (shown.get(p) || 0) },
          onReveal: (m) => { const [p, , end] = span(m); shown.set(p, Math.max(shown.get(p) || 0, end)) },
        })
      },
    })

    gsap.utils.toArray('.ab-stat b').forEach((el) => {
      gsap.from(el, {
        textContent: 0, snap: { textContent: 1 }, duration: 2.2, ease: 'power3.out', lazy: false,
        // chiffre entièrement à l'écran avant de compter (même règle que les lignes)
        scrollTrigger: { trigger: el, start: 'bottom bottom' },
      })
    })
  }, { scope: root })

  return (
    <section className="about" id="about" ref={root} aria-labelledby="about-title">
      <h2 className="sr-only" id="about-title">Le photographe</h2>
      <div className="ab-left">
        <span className="mono" aria-hidden="true"><span className="idx">(05)</span> — Le photographe</span>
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
