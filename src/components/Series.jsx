import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/smooth'
import { series } from '../data/photos'

// Scroll horizontal épinglé : chaque série défile avec un parallaxe interne.
export default function Series() {
  const root = useRef()
  const track = useRef()

  useGSAP(() => {
    const dist = () => track.current.scrollWidth - window.innerWidth
    const tween = gsap.to(track.current, {
      x: () => -dist(),
      ease: 'none',
      scrollTrigger: {
        trigger: root.current,
        start: 'top top',
        end: () => '+=' + dist(),
        pin: true,
        scrub: 1,
        invalidateOnRefresh: true,
        anticipatePin: 1,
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
    <section className="series" id="series" ref={root}>
      <div className="sr-track" ref={track}>
        <div className="sr-intro">
          <span className="mono line"><span>(02) — Séries</span></span>
          <h2>
            <span className="line"><span>Cinq</span></span>
            <span className="line"><span><em>regards,</em></span></span>
            <span className="line"><span>un monde.</span></span>
          </h2>
          <span className="mono line"><span>Faites défiler →</span></span>
        </div>

        {series.map((s, i) => (
          <article className={`sr-card ${s.h > s.w ? 'is-p' : 'is-l'}`} key={i} data-cursor="Découvrir">
            <div className="sr-num">{String(i + 1).padStart(2, '0')}</div>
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
    </section>
  )
}
