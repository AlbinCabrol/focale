import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger, revealLines, reduceMotion } from '../../lib/smooth'
import { smallVH } from '../../lib/viewport'
import { smoothstep, lerp } from '../../lib/math'
import { lantern, wall } from '../../data/photos'
import { layoutWall } from './wallLayout'
import './Lantern.css'

const others = wall.landscape.flat().filter((p) => p !== lantern)

// Final. La scène est presque noire, la lanterne s'allume, sa lumière gagne le mur ;
// puis on recule : la photo n'était qu'un tirage parmi les autres, et sa lumière les
// découvre un à un, du plus proche au plus lointain.
//
// Trois tirages de la lanterne superposés (sombre, halo, entier) dont seule l'opacité
// change. Le recul est un vrai zoom arrière : le mur et la lanterne suivent la même
// caméra, autour d'un même point fixe (transform uniquement).
export default function Lantern() {
  const root = useRef()

  useGSAP(() => {
    const section = root.current
    const $ = (s) => section.querySelector(s)
    const stage = $('.lantern__stage'), plane = $('.lantern__plane'), wallEl = $('.lantern__wall')
    const halo = $('.lantern__image--halo'), lit = $('.lantern__image--lit'), glow = $('.lantern__glow')
    const label = $('.lantern__label'), title = $('.lantern__title'), key = $('.lantern__key')
    const shade = $('.lantern__shade'), caption = $('.lantern__caption')
    const captionLines = caption.querySelectorAll('.line > span')
    const tiles = [...section.querySelectorAll('.lantern__tile')]
    const lamp = lantern.focal.map((v) => v / 100)
    const setLines = gsap.quickSetter(captionLines, 'yPercent')

    let m
    const measure = () => {
      const W = stage.clientWidth, S = smallVH(), pad = label.offsetLeft
      const top = label.offsetTop, gap = Math.max(6, W * 0.01)
      const places = layoutWall(wall[S > W ? 'portrait' : 'landscape'],
        { left: pad, top, width: W - 2 * pad, height: S - pad - 40 - top }, gap)
      const home = places.get(lantern)
      const start = { left: plane.offsetLeft, top: plane.offsetTop, width: plane.offsetWidth, height: plane.offsetHeight }
      const K = start.width / home.width // agrandissement du mur quand la lanterne remplit l'écran
      // Point fixe du recul : celui qui ne bouge pas entre « lanterne plein écran » et « mur entier »
      const fix = (a, b) => (a - K * b) / (1 - K)
      m = { start, home, K, fx: fix(start.left, home.left), fy: fix(start.top, home.top) }
      // Tuiles, et distance de chacune à la lanterne (0 = la plus proche, 1 = la plus lointaine)
      const center = (r) => [r.left + r.width / 2, r.top + r.height / 2]
      const [cx, cy] = center(home)
      const far = others.map((p) => { const [x, y] = center(places.get(p)); return Math.hypot(x - cx, y - cy) })
      const near = Math.min(...far), span = Math.max(...far) - near
      m.rank = far.map((d) => (d - near) / span)
      tiles.forEach((tile, i) => {
        const { left, top, width, height } = places.get(others[i])
        Object.assign(tile.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` })
      })
    }

    const render = (p) => {
      const spark = smoothstep(0.1, 0.27, p) // la lanterne s'allume
      const spread = smoothstep(0.19, 0.42, p) // la lumière gagne la scène
      const back = smoothstep(0.5, 0.94, p) // on recule
      const text = 1 - smoothstep(0.49, 0.6, p)
      halo.style.opacity = spark
      lit.style.opacity = spread
      glow.style.opacity = spark * (1 - 0.55 * spread) * (1 - back)
      key.style.opacity = lerp(0.14, 1, spark)
      setLines(112 * (1 - smoothstep(0.35, 0.44, p)))
      title.style.opacity = label.style.opacity = caption.style.opacity = shade.style.opacity = text

      // Zoom arrière à vitesse perçue constante (progression géométrique)
      const { start, home, K, fx, fy } = m
      const k = K ** (1 - back)
      const drift = lerp(1.14, 1, smoothstep(0, 0.62, p)) // avant le recul, l'image se pose lentement
      const s = (k / K) * drift
      const x = fx + k * (home.left - fx) + lamp[0] * start.width * (k / K) * (1 - drift) - start.left
      const y = fy + k * (home.top - fy) + lamp[1] * start.height * (k / K) * (1 - drift) - start.top
      plane.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${s.toFixed(5)})`
      wallEl.style.visibility = back > 0 ? 'visible' : 'hidden'
      wallEl.style.transform = back < 1 ? `translate3d(${(fx * (1 - k)).toFixed(2)}px, ${(fy * (1 - k)).toFixed(2)}px, 0) scale(${k.toFixed(5)})` : 'none'
      tiles.forEach((tile, i) => { tile.style.opacity = smoothstep(0.6 + 0.16 * m.rank[i], 0.76 + 0.2 * m.rank[i], p) })
    }

    if (reduceMotion()) { // mouvement réduit : le mur, éclairé
      const still = () => { measure(); render(1) }
      still()
      ScrollTrigger.addEventListener('refresh', still)
      return () => ScrollTrigger.removeEventListener('refresh', still)
    }

    revealLines(section.querySelectorAll('.lantern__label, .lantern__title .line'))
    const state = { p: 0 }
    measure(); render(0)
    gsap.to(state, {
      p: 1, ease: 'none', onUpdate: () => render(state.p),
      scrollTrigger: {
        trigger: section, start: 'top 70%', end: 'bottom bottom', scrub: 0.4,
        onRefresh: () => { measure(); render(state.p) },
      },
    })
  }, { scope: root })

  // Centre de la lanterne dans la photo (point focal) : le halo et le zoom partent de là
  const position = { '--lamp-x': `${lantern.focal[0]}%`, '--lamp-y': `${lantern.focal[1]}%` }

  return (
    <section className="lantern" id="light" ref={root} aria-labelledby="light-title">
      <div className="lantern__stage" style={position} data-sticky>
        {/* les mêmes photos sont décrites et consultables dans l'archive */}
        <div className="lantern__wall" aria-hidden="true">
          {others.map((p) => <img className="lantern__tile" key={p.src} src={p.src} alt="" loading="lazy" decoding="async" />)}
        </div>
        <div className="lantern__plane">
          <img className="lantern__image lantern__image--dark" src={lantern.src} alt="" loading="lazy" decoding="async" />
          <img className="lantern__image lantern__image--halo" src={lantern.src} alt="" loading="lazy" decoding="async" />
          <img className="lantern__image lantern__image--lit" src={lantern.src} alt={lantern.alt} loading="lazy" decoding="async" />
          <div className="lantern__glow" />
        </div>
        <div className="lantern__shade" />
        <span className="lantern__label mono line" aria-hidden="true"><span><span className="idx">(06)</span> — La lumière</span></span>
        <h2 className="lantern__title" id="light-title">
          <span className="sr-only">Attendre la lumière</span>
          <span className="line" aria-hidden="true"><span>Attendre</span></span>
          <span className="line" aria-hidden="true"><span><em className="lantern__key">la lumière</em></span></span>
        </h2>
        <div className="lantern__caption mono">
          <span className="line"><span>{lantern.title}</span></span>
        </div>
      </div>
    </section>
  )
}
