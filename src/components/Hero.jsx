import { useEffect, useRef } from 'react'
import { gsap, useGSAP } from '../lib/smooth'
import { hero } from '../data/photos'

const LETTERS = ['F', 'o', 'c', 'a', 'l', 'e']

export default function Hero({ ready }) {
  const root = useRef()
  const af = useRef()

  useGSAP(() => {
    gsap.set('.hero-char', { yPercent: 115 })
    gsap.set('.hero-media', { clipPath: 'inset(22% 36% 22% 36%)' })
    gsap.set('.hero-media img', { scale: 1.6 })
    gsap.set('.hero-fade', { opacity: 0, y: 24 })
  }, { scope: root })

  useGSAP(() => {
    if (!ready) return
    const tl = gsap.timeline({ delay: 0.25 })
    tl.to('.hero-media', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.9, ease: 'expo.inOut' })
      .to('.hero-media img', { scale: 1.08, duration: 2.4, ease: 'expo.inOut' }, 0)
      .to('.hero-char', { yPercent: 0, duration: 1.6, stagger: 0.07, ease: 'expo.out' }, 1.1)
      .to('.hero-fade', { opacity: 1, y: 0, duration: 1.2, stagger: 0.1, ease: 'power3.out' }, 1.4)

    const st = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: true }
    gsap.to('.hero-parallax', { yPercent: 22, ease: 'none', scrollTrigger: st })
    gsap.to('.hero-title', { yPercent: -35, ease: 'none', scrollTrigger: st })
    gsap.to('.hero-top', { opacity: 0, y: -60, ease: 'none', scrollTrigger: { ...st, end: '40% top' } })
    gsap.to('.hero-shade', { opacity: 0.7, ease: 'none', scrollTrigger: st })
  }, { scope: root, dependencies: [ready] })

  // Collimateur autofocus qui suit la souris
  useEffect(() => {
    const el = root.current
    const xTo = gsap.quickTo(af.current, 'x', { duration: 0.9, ease: 'power3' })
    const yTo = gsap.quickTo(af.current, 'y', { duration: 0.9, ease: 'power3' })
    const img = el.querySelector('.hero-parallax')
    const ix = gsap.quickTo(img, 'x', { duration: 1.4, ease: 'power3' })
    const move = (e) => {
      if (e.pointerType !== 'mouse') return // pas d'effet souris au doigt (iPad)
      const r = el.getBoundingClientRect()
      xTo(e.clientX - r.left); yTo(e.clientY - r.top)
      ix((e.clientX / r.width - 0.5) * -30)
      af.current.classList.remove('locked')
      clearTimeout(af.current._t)
      af.current._t = setTimeout(() => af.current?.classList.add('locked'), 450)
    }
    el.addEventListener('pointermove', move)
    gsap.set(af.current, { x: innerWidth / 2, y: innerHeight / 2, xPercent: -50, yPercent: -50 })
    return () => el.removeEventListener('pointermove', move)
  }, [])

  return (
    <section className="hero" id="top" ref={root} aria-labelledby="hero-title">
      <div className="hero-media">
        <div className="hero-parallax">
          <img src={hero.src} alt={`${hero.title}, ${hero.place}`} />
        </div>
        <div className="hero-shade" />
      </div>

      <div className="hero-af" ref={af} aria-hidden>
        <i /><i /><i /><i />
        <span className="mono">AF</span>
      </div>

      <div className="hero-top">
        <p className="hero-fade mono">Photographies<br />argentiques &amp; numériques</p>
        <p className="hero-fade hero-lede">
          Faire le point sur ce qui <em>passe</em>&nbsp;— et le garder.
        </p>
        <p className="hero-fade mono right">{hero.title}, {hero.place}<br />{hero.year}</p>
      </div>

      <h1 className="hero-title" id="hero-title">
        <span className="sr-only">Focale — photographies argentiques et numériques</span>
        {LETTERS.map((l, i) => (
          <span className="hero-char-wrap" key={i} aria-hidden="true">
            <span className={`hero-char${i === 2 ? ' it' : ''}`}>{l}</span>
          </span>
        ))}
      </h1>

      <div className="hero-fade hero-scroll mono" aria-hidden="true">Défiler <span /></div>
    </section>
  )
}
