import { useRef } from 'react'
import { gsap, useGSAP, isTouch, reduceMotion } from '../../lib/smooth'
import { smallVH } from '../../lib/viewport'
import { smoothstep, lerp } from '../../lib/math'
import { curtainLift } from '../../lib/curtain'
import { dive } from '../../data/photos'
import './Dive.css'

// Traversée : on entre dans la photo du hero (Hero.jsx, posé par-dessus) et on avance
// entre des photos suspendues en profondeur. La dernière grandit au bout du chemin
// jusqu'à remplir l'écran, puis se lève comme un rideau sur les Séries (Series.jsx).
//
// Vraie perspective : chaque photo a une profondeur fixe, seule la « caméra » avance.
// Taille à l'écran = 1 / distance ; la caméra ralentit en continu, sans jamais
// s'arrêter avant la fin du rideau. Que du transform et de l'opacité.
// Pas de lissage (scrub: true) : le rideau suit le défilement à la lettre, un retard ici
// le ferait partir alors que la photo n'a pas encore rempli l'écran (photo « coupée »).
const TRAVEL = 9 // distance parcourue ; 1 = distance où une photo est à sa taille naturelle
const camera = (q) => TRAVEL * (2 * q - q * q)

export default function Dive() {
  const root = useRef()

  useGSAP(() => {
    if (reduceMotion()) return // mouvement réduit : la dernière photo, plein écran (Dive.css)
    const section = root.current
    const stage = section.querySelector('.dive__stage')
    const last = section.querySelector('.dive__photo--last')
    const items = [...section.querySelectorAll('.dive__photo:not(.dive__photo--last)')]

    let m
    const measure = () => {
      const W = stage.clientWidth, H = smallVH(), length = section.offsetHeight - H // jusqu'à la fin du rideau
      const first = H / length // le hero s'est effacé
      const full = 1 - H / length // la dernière photo remplit l'écran, le rideau se lève
      const portrait = H > W
      m = {
        W, H, full,
        depth: items.map((_, i) => 1 + camera(lerp(first + 0.035, full - 0.15, i / (items.length - 1)))),
        lastDepth: 1 + camera(full - 0.025), // un peu avant : l'écran est couvert quand le rideau part
        spread: portrait ? [0.74, 1.25] : [1, 1], // écran debout : on s'écarte plus en hauteur qu'en largeur
      }
    }

    const state = { q: 0 }, look = { x: 0, y: 0 }
    // light : la photo sort de la pénombre en approchant. Le cadre, lui, reste opaque (fond
    // sombre) : une photo proche cache celles de derrière, jamais de transparence entre elles.
    // C'est un voile posé dessus qui s'éclaircit, pas l'image qui devient opaque : Firefox ne
    // recadre plus (object-fit) une image semi-transparente, elle débordait de son cadre.
    const show = (el, light, opacity, transform) => {
      const seen = light > 0.004 && opacity > 0.004
      el.style.visibility = seen ? 'visible' : 'hidden'
      if (!seen) return
      el.lastElementChild.style.opacity = 1 - light
      el.style.opacity = opacity
      el.style.transform = transform
    }
    const render = () => {
      const at = camera(state.q)
      items.forEach((el, i) => {
        const distance = m.depth[i] - at
        const s = distance > 0.3 ? 1 / distance : 4 // 4 : dépassée
        const x = (dive.photos[i].spot[0] * m.spread[0] - look.x * 0.05) * m.W * s
        const y = (dive.photos[i].spot[1] * m.spread[1] - look.y * 0.05) * m.H * s
        show(el, smoothstep(0.16, 0.55, s), 1 - smoothstep(1.7, 2.9, s), // s'efface en frôlant l'objectif
          `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) translate(-50%, -50%) scale(${s.toFixed(4)})`)
      })
      const s = 1 / (m.lastDepth - at)
      // Pendant le rideau, l'image monte moins vite que son bord : elle est découpée en
      // douceur au lieu de partir d'un bloc
      const held = 0.35 * curtainLift(Math.max(0, (state.q - m.full) / (1 - m.full))) * m.H
      show(last, smoothstep(0.12, 0.5, s), 1, `translate3d(0, ${held.toFixed(2)}px, 0) scale(${s.toFixed(4)})`)
    }

    measure(); render()
    const tween = gsap.to(state, {
      q: 1, ease: 'none', onUpdate: render,
      scrollTrigger: {
        // du haut de page à la fin du rideau
        trigger: section, start: 'top top', end: () => '+=' + (section.offsetHeight - smallVH()), scrub: true,
        onRefresh: () => { measure(); render() },
      },
    })

    // Souris : la caméra se penche légèrement, les photos proches bougent plus que les lointaines
    if (isTouch()) return
    const lean = (e) => {
      if (e.pointerType !== 'mouse' || !tween.scrollTrigger.isActive) return
      gsap.to(look, { x: e.clientX / m.W - 0.5, y: e.clientY / m.H - 0.5, duration: 1.4, ease: 'power3.out', overwrite: true, onUpdate: render })
    }
    window.addEventListener('pointermove', lean)
    return () => window.removeEventListener('pointermove', lean)
  }, { scope: root })

  return (
    <section className="dive" ref={root} aria-labelledby="dive-title">
      <div className="dive__stage" data-sticky>
        <h2 className="sr-only" id="dive-title">Traversée</h2>
        {/* pas de lazy : les photos sont toutes au centre de l'écran, cachées par le hero */}
        <div className="dive__photo dive__photo--last">
          <img className="dive__image" src={dive.last.src} alt={dive.last.alt} fetchPriority="low" decoding="async" style={{ objectPosition: dive.last.position }} />
          <div className="dive__veil" />
        </div>
        {dive.photos.map((p, i) => (
          <div
            className={`dive__photo${p.h > p.w ? ' dive__photo--upright' : ''}`} key={p.src}
            style={{ aspectRatio: `${p.w} / ${p.h}`, zIndex: dive.photos.length - i }}
          >
            <img className="dive__image" src={p.src} alt={p.alt} fetchPriority="low" decoding="async" />
            <div className="dive__veil" />
          </div>
        ))}
      </div>
    </section>
  )
}
