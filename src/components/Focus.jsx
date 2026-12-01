import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/smooth'
import { focus } from '../data/photos'

const MARKS = ['0.3m', '0.5m', '1m', '2m', '5m', '10m', '∞']

// Section « mise au point » : l'image s'ouvre et passe du flou au net
// pendant que la bague de mise au point défile en bas.
export default function Focus() {
  const root = useRef()

  useGSAP(() => {
    // Paysage : les mots s'écartent à gauche/droite.
    // Portrait (iPad debout, téléphone) : ils s'écartent en haut/en bas.
    const mm = gsap.matchMedia()
    mm.add({ portrait: '(orientation: portrait)', landscape: '(orientation: landscape)' }, (ctx) => {
      const { portrait } = ctx.conditions
      const tl = gsap.timeline({
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=180%', pin: true, scrub: 1 },
      })
      tl.fromTo('.fc-media',
        { clipPath: portrait ? 'inset(34% 22% 34% 22% round 6px)' : 'inset(30% 37% 30% 37% round 6px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 0)
        .fromTo('.fc-media img', { scale: 1.5, filter: 'blur(22px)' },
          { scale: 1, filter: 'blur(0px)', ease: 'power2.inOut', duration: 1 }, 0)
        .to('.fc-l', portrait ? { yPercent: -260, ease: 'power2.in', duration: 0.8 } : { xPercent: -140, ease: 'power2.in', duration: 0.8 }, 0)
        .to('.fc-r', portrait ? { yPercent: 260, ease: 'power2.in', duration: 0.8 } : { xPercent: 140, ease: 'power2.in', duration: 0.8 }, 0)
        .fromTo('.fc-needle', { left: '0%' }, { left: '100%', ease: 'power2.inOut', duration: 1 }, 0)
        .from('.fc-cap > *', { yPercent: 120, opacity: 0, stagger: 0.05, duration: 0.25 }, 0.85)
        .to({}, { duration: 0.3 })
    })
  }, { scope: root })

  return (
    <section className="focus" ref={root}>
      <div className="fc-media">
        <img src={focus.src} alt={`${focus.title}, ${focus.place}`} loading="lazy" />
        <div className="fc-shade" />
      </div>
      <h2 className="fc-l">Faire</h2>
      <h2 className="fc-r"><em>le point</em></h2>

      <div className="fc-cap">
        <span className="mono">(03) — Image</span>
        <p>{focus.title}</p>
        <span className="mono">{focus.place}, {focus.year}</span>
      </div>

      <div className="fc-ring mono" aria-hidden>
        {MARKS.map((m) => <span key={m}>{m}</span>)}
        <i className="fc-needle" />
      </div>
    </section>
  )
}
