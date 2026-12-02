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
      const ring = root.current.querySelector('.fc-ring')
      const l = root.current.querySelector('.fc-l')
      const r = root.current.querySelector('.fc-r')
      const OUT = 60 // marge de sortie en px (au-delà du bord de l'écran)
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: root.current, start: 'top top', end: '+=180%', pin: true, scrub: 1,
          anticipatePin: 1, invalidateOnRefresh: true,
          // recréé à chaque rotation (matchMedia) : priorité pour être recalculé
          // avant les déclencheurs situés plus bas (Archive, À propos…), après Séries.
          refreshPriority: 1,
        },
      })
      tl.fromTo('.fc-media',
        { clipPath: portrait ? 'inset(34% 22% 34% 22% round 6px)' : 'inset(30% 37% 30% 37% round 6px)' },
        { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 0)
        // Flou → net sans animer filter (très coûteux en plein écran sur iPad) :
        // une copie floutée une fois pour toutes s'efface en fondu (opacity,
        // composité GPU) pendant que l'ensemble dézoome (transform).
        .fromTo('.fc-zoom', { scale: 1.5 }, { scale: 1, ease: 'power2.inOut', duration: 1 }, 0)
        .fromTo('.fc-blur', { opacity: 1 }, { opacity: 0, ease: 'power2.inOut', duration: 0.9 }, 0)
        // Sortie mesurée en pixels depuis la mise en page (offset* ignore les
        // transforms) : le mot quitte TOUJOURS entièrement l'écran, quelle que
        // soit sa largeur réelle (police, format, orientation). Recalculé à chaque refresh.
        .to('.fc-l', portrait
          ? { y: () => -(l.offsetTop + l.offsetHeight + OUT), ease: 'power2.in', duration: 0.8 }
          : { x: () => -(l.offsetLeft + l.offsetWidth + OUT), ease: 'power2.in', duration: 0.8 }, 0)
        .to('.fc-r', portrait
          ? { y: () => root.current.clientHeight - r.offsetTop + OUT, ease: 'power2.in', duration: 0.8 }
          : { x: () => root.current.clientWidth - r.offsetLeft + OUT, ease: 'power2.in', duration: 0.8 }, 0)
        .fromTo('.fc-needle', { x: 0 }, { x: () => ring.clientWidth, ease: 'power2.inOut', duration: 1 }, 0)
        .from('.fc-cap > *', { yPercent: 120, opacity: 0, stagger: 0.05, duration: 0.25 }, 0.85)
        .to({}, { duration: 0.3 })
    })
  }, { scope: root })

  return (
    // .focus-wrap remonte d'une hauteur d'écran pour glisser par-dessus la fin
    // (épinglée) des Séries ; GSAP crée son pin-spacer À L'INTÉRIEUR de ce wrapper.
    <div className="focus-wrap">
    <section className="focus" ref={root} aria-labelledby="focus-title">
      <h2 className="sr-only" id="focus-title">Faire le point</h2>
      <div className="fc-media">
        <div className="fc-zoom">
          <img src={focus.src} alt={`${focus.title}, ${focus.place}`} loading="lazy" />
          <img className="fc-blur" src={focus.src} alt="" aria-hidden="true" loading="lazy" />
        </div>
        <div className="fc-shade" />
      </div>
      <div className="fc-l" aria-hidden="true">Faire</div>
      <div className="fc-r" aria-hidden="true"><em>le point</em></div>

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
    </div>
  )
}
