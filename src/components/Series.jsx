import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger } from '../lib/smooth'
import { series } from '../data/photos'

// Scroll horizontal épinglé : chaque série défile avec un parallaxe interne.
export default function Series() {
  const root = useRef()
  const track = useRef()

  useGSAP(() => {
    const dist = () => track.current.scrollWidth - window.innerWidth
    // Après la fin du défilement horizontal, la section reste épinglée encore
    // une hauteur d'écran : c'est le moment où « Faire le point » vient glisser
    // PAR-DESSUS (voir .focus-wrap, margin-top négatif). Le changement de
    // direction horizontal → vertical devient un recouvrement, sans à-coup,
    // et le lissage du scrub a le temps de finir avant que quoi que ce soit bouge.
    const overlap = () => window.innerHeight

    // 1) L'épinglage (créé en premier : il décale les déclencheurs suivants)
    ScrollTrigger.create({
      trigger: root.current,
      start: 'top top',
      end: () => '+=' + (dist() + overlap()),
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      // Les deux pins (Séries puis Focus) sont recalculés en premier, dans
      // l'ordre du DOM, même quand Focus est recréé à la rotation de l'iPad.
      refreshPriority: 2,
    })

    // 2) Le défilement horizontal, linéaire (requis par containerAnimation)
    const tween = gsap.to(track.current, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: root.current,
        start: 'top top',
        end: () => '+=' + dist(),
        scrub: 0.8,
        invalidateOnRefresh: true,
      },
    })

    // 3) Pendant le recouvrement : les séries reculent et s'assombrissent
    gsap.fromTo('.sr-inner', { scale: 1, opacity: 1 }, {
      scale: 0.92, opacity: 0.25, ease: 'power1.in',
      scrollTrigger: {
        trigger: root.current,
        start: () => 'top+=' + dist() + ' top',
        end: () => 'top+=' + (dist() + overlap()) + ' top',
        scrub: true,
        invalidateOnRefresh: true,
      },
    })

    gsap.to('.sr-progress i', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { trigger: root.current, start: 'top top', end: () => '+=' + dist(), scrub: true },
    })

    gsap.from('.sr-intro .line > span', {
      yPercent: 110, duration: 1.4, stagger: 0.1, ease: 'expo.out',
      scrollTrigger: { trigger: root.current, start: 'top 65%' },
    })

    gsap.utils.toArray('.sr-card').forEach((card) => {
      gsap.fromTo(card.querySelector('img'), { xPercent: -10 }, {
        xPercent: 10, ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
      })
      gsap.fromTo(card.querySelector('.sr-frame'), { clipPath: 'inset(0% 0% 0% 100%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 105%', end: 'left 45%', scrub: true },
      })
      gsap.from(card.querySelectorAll('.line > span'), {
        yPercent: 110, duration: 1.1, stagger: 0.06, ease: 'expo.out',
        scrollTrigger: { trigger: card, containerAnimation: tween, start: 'left 70%' },
      })
    })
  }, { scope: root })

  return (
    <section className="series" id="series" ref={root} aria-labelledby="series-title">
      <div className="sr-inner">
      <div className="sr-track" ref={track}>
        <div className="sr-intro">
          <span className="mono line" aria-hidden="true"><span>(02) — Séries</span></span>
          <h2 id="series-title">
            <span className="sr-only">Séries — cinq regards, un monde.</span>
            <span className="line" aria-hidden="true"><span>Cinq</span></span>
            <span className="line" aria-hidden="true"><span><em>regards,</em></span></span>
            <span className="line" aria-hidden="true"><span>un monde.</span></span>
          </h2>
          <span className="mono line" aria-hidden="true"><span>Faites défiler →</span></span>
        </div>

        {series.map((s, i) => (
          <article className={`sr-card ${s.h > s.w ? 'is-p' : 'is-l'}`} key={i} data-cursor="Découvrir">
            <div className="sr-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</div>
            <div className="sr-frame" style={{ aspectRatio: `${s.w} / ${s.h}` }}>
              <img src={s.src} alt={s.title} loading="lazy" />
            </div>
            <div className="sr-meta">
              <h3 className="line"><span>{s.title}</span></h3>
              <div className="mono">
                <span className="line"><span>{s.place}</span></span>
                <span className="line"><span>{s.year}</span></span>
                <span className="line"><span>{s.count} images</span></span>
              </div>
            </div>
          </article>
        ))}
        <div className="sr-end" />
      </div>
      <div className="sr-progress"><i /></div>
      </div>
    </section>
  )
}
