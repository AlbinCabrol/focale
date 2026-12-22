import { useEffect, useRef } from 'react'
import { gsap, useGSAP, reduceMotion } from '../lib/smooth'
import { smallVH } from '../lib/viewport'
import { smoothstep } from '../lib/math'
import { hero } from '../data/photos'

const LETTERS = ['F', 'o', 'c', 'a', 'l', 'e']

// Ouverture : la photo reste en place pendant une hauteur d'écran, on avance DEDANS
// (zoom vers son sujet), le titre passe devant l'objectif, puis elle s'efface sur la
// Traversée, déjà en mouvement dessous (Dive).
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
    gsap.timeline({ delay: 0.25 })
      .to('.hero-media', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.9, ease: 'expo.inOut' })
      .to('.hero-media img', { scale: 1.08, duration: 2.4, ease: 'expo.inOut' }, 0)
      .to('.hero-char', { yPercent: 0, duration: 1.6, stagger: 0.07, ease: 'expo.out' }, 1.1)
      .to('.hero-fade', { opacity: 1, y: 0, duration: 1.2, stagger: 0.1, ease: 'power3.out' }, 1.4)
  }, { scope: root, dependencies: [ready] })

  // Entrée dans la photo, liée au défilement
  useGSAP(() => {
    if (reduceMotion()) return // le hero défile simplement (styles.css)
    const el = root.current
    const title = el.querySelector('.hero-title'), hint = el.querySelector('.hero-hint')
    const zoom = gsap.quickSetter('.hero-parallax', 'scale')
    const state = { u: 0 }
    const render = () => {
      const { u } = state
      zoom(1 + 0.35 * u + 1.25 * u * u)
      title.style.transform = `scale(${(1 + 0.4 * u + 1.8 * u * u).toFixed(4)})`
      title.style.opacity = 1 - smoothstep(0.14, 0.6, u)
      hint.style.opacity = 1 - smoothstep(0, 0.2, u)
      const opacity = 1 - smoothstep(0.42, 0.98, u)
      el.style.opacity = opacity
      el.style.visibility = opacity > 0 ? 'visible' : 'hidden'
    }
    gsap.to(state, {
      u: 1, ease: 'none', onUpdate: render,
      scrollTrigger: { trigger: el.parentElement, start: 'top top', end: () => '+=' + smallVH(), scrub: true },
    })
  }, { scope: root })

  // Collimateur autofocus qui suit la souris
  useEffect(() => {
    const el = root.current
    const xTo = gsap.quickTo(af.current, 'x', { duration: 0.9, ease: 'power3' })
    const yTo = gsap.quickTo(af.current, 'y', { duration: 0.9, ease: 'power3' })
    const img = el.querySelector('.hero-parallax')
    const ix = gsap.quickTo(img, 'x', { duration: 1.4, ease: 'power3' })
    let lock // le collimateur se verrouille quand la souris s'arrête
    const move = (e) => {
      if (e.pointerType !== 'mouse') return // pas d'effet souris au doigt (iPad)
      const r = el.getBoundingClientRect()
      xTo(e.clientX - r.left); yTo(e.clientY - r.top)
      ix((e.clientX / r.width - 0.5) * -30)
      af.current.classList.remove('locked')
      clearTimeout(lock)
      lock = setTimeout(() => af.current?.classList.add('locked'), 450)
    }
    el.addEventListener('pointermove', move)
    gsap.set(af.current, { x: innerWidth / 2, y: innerHeight / 2, xPercent: -50, yPercent: -50 })
    return () => { clearTimeout(lock); el.removeEventListener('pointermove', move) }
  }, [])

  return (
    // id sur l'enveloppe : la section, collée, n'indique plus le haut de la page
    <div className="hero-wrap" id="top">
      <section className="hero" ref={root} aria-labelledby="hero-title">
        <div className="hero-media">
          <div className="hero-parallax" style={{ transformOrigin: hero.position }}>
            <img src={hero.src} alt={hero.alt} style={{ objectPosition: hero.position }} fetchPriority="high" />
          </div>
          <div className="hero-shade" />
        </div>

        <div className="hero-af" ref={af} aria-hidden>
          <i /><i /><i /><i />
          <span className="mono">AF</span>
        </div>

        <h1 className="hero-title" id="hero-title">
          <span className="sr-only">Focale — photographies</span>
          {LETTERS.map((l, i) => (
            <span className="hero-char-wrap" key={i} aria-hidden="true">
              <span className={`hero-char${i === 2 ? ' it' : ''}`}>{l}</span>
            </span>
          ))}
        </h1>

        <div className="hero-hint" aria-hidden="true"><div className="hero-fade hero-scroll"><span /></div></div>
      </section>
    </div>
  )
}
