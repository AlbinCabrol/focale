import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger, revealLines, reduceMotion } from '../../lib/smooth'
import { smallVH } from '../../lib/viewport'
import { smoothstep, lerp, clamp01 } from '../../lib/math'
import { lantern, wall } from '../../data/photos'
import { layoutWall } from './wallLayout'
import './Lantern.css'

const others = wall.landscape.flat().filter((p) => p !== lantern)
const WORD = ['F', 'o', 'c', 'a', 'l', 'e']

// Durée des deux temps, en hauteurs d'écran de défilement (cf. la hauteur de .lantern)
const SCENE = 5.1 // la lanterne, le recul, le mur
const CLOSING = 3.2 // la clôture

// Final. La scène est presque noire, la lanterne s'allume, sa lumière gagne le mur ;
// puis on recule : la photo n'était qu'un tirage parmi les autres, et sa lumière les
// découvre un à un, du plus proche au plus lointain.
//
// Clôture. Les tirages s'éteignent en sens inverse, on revient vers la lanterne et un
// diaphragme (le même hexagone qu'à la fin des Séries) se referme sur elle : elle reste
// allumée dans le noir pendant que « Focale » remonte, comme à l'ouverture du site.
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
    const word = $('.lantern__word'), letters = [...section.querySelectorAll('.lantern__letter')]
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
      // Clôture : place de la lampe dans le mur (from), puis au centre de la zone libre au-dessus
      // de « Focale » (to) ; rayon du diaphragme et agrandissement de la photo à la fin
      const free = word.offsetTop - word.offsetHeight * 0.08 - top // lettres : un peu plus hautes que leur boîte
      const radius = Math.min(free / 2 / 0.9, W * 0.36)
      m.from = [home.left + lamp[0] * home.width, home.top + lamp[1] * home.height]
      m.to = [W / 2, top + free / 2]
      m.radius = radius
      // la lanterne entière tient dans l'hexagone, et la photo le remplit jusqu'à ses pointes
      const side = Math.min(lamp[0], 1 - lamp[0]) * home.width, flat = Math.min(lamp[1], 1 - lamp[1]) * home.height
      m.grow = Math.max(1, (radius * 2.35) / home.height, (radius + 2) / side, (radius * Math.cos(Math.PI / 6) + 2) / flat)
      // départ du diaphragme : l'hexagone contient tout le tirage
      m.open = Math.hypot(Math.max(lamp[0], 1 - lamp[0]) * home.width, Math.max(lamp[1], 1 - lamp[1]) * home.height) / Math.cos(Math.PI / 6) + 2
      tiles.forEach((tile, i) => {
        const { left, top, width, height } = places.get(others[i])
        Object.assign(tile.style, { left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` })
      })
    }

    // Diaphragme sur la lanterne, dans le repère de la photo (avant son transform)
    const iris = (r, turn) => {
      const cx = lamp[0] * m.start.width, cy = lamp[1] * m.start.height
      return `polygon(${Array.from({ length: 6 }, (_, i) => {
        const a = turn + (i * Math.PI) / 3
        return `${(cx + r * Math.cos(a)).toFixed(1)}px ${(cy + r * Math.sin(a)).toFixed(1)}px`
      }).join(',')})`
    }

    // p : 0 → 1, la scène jusqu'au mur ; e : 0 → 1, la clôture
    const render = (p, e = 0) => {
      const spark = smoothstep(0.1, 0.27, p) // la lanterne s'allume
      const spread = smoothstep(0.19, 0.42, p) // la lumière gagne la scène
      const back = smoothstep(0.5, 0.94, p) // on recule
      const text = 1 - smoothstep(0.49, 0.6, p)
      halo.style.opacity = spread < 1 ? spark : 0 // recouvert par la photo éclairée : plus dessiné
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
      // Clôture : même caméra pour le mur et la lanterne, qui avance vers la lampe. Elle
      // repart très lentement (le mur se contemple) et ne s'arrête qu'à la toute fin.
      const near = smoothstep(0, 0.86, e) ** 1.5
      const g = m.grow ** near
      const ax = lerp(m.from[0], m.to[0], near), ay = lerp(m.from[1], m.to[1], near)
      const dx = ax - g * m.from[0], dy = ay - g * m.from[1]
      const move = (el, tx, ty, scale) => { el.style.transform = `translate3d(${tx.toFixed(2)}px, ${ty.toFixed(2)}px, 0) scale(${scale.toFixed(5)})` }
      move(plane, dx + g * (x + start.left) - start.left, dy + g * (y + start.top) - start.top, g * s)
      move(wallEl, dx + g * fx * (1 - k), dy + g * fy * (1 - k), g * k)
      wallEl.style.visibility = back > 0 && e < 0.7 ? 'visible' : 'hidden'
      tiles.forEach((tile, i) => {
        const on = smoothstep(0.6 + 0.16 * m.rank[i], 0.76 + 0.2 * m.rank[i], p)
        const off = smoothstep(0.38 - 0.2 * m.rank[i], 0.62 - 0.22 * m.rank[i], e) // les plus lointaines d'abord
        tile.style.opacity = on * (1 - off)
      })

      const shut = smoothstep(0.3, 0.86, e)
      plane.style.clipPath = shut > 0 ? iris(lerp(m.open * g, m.radius, shut) / (g * s), (shut * Math.PI) / 3) : 'none'
      stage.classList.toggle('is-closing', e > 0.3) // la flamme vacille
      word.style.visibility = e > 0.5 ? 'visible' : 'hidden'
      letters.forEach((letter, i) => {
        const up = 1 - (1 - clamp01((e - 0.52 - 0.045 * i) / 0.24)) ** 3
        letter.style.transform = `translate3d(0, ${(115 * (1 - up)).toFixed(2)}%, 0)`
      })
    }

    if (reduceMotion()) { // mouvement réduit : le mur, éclairé
      const still = () => { measure(); render(1) }
      still()
      ScrollTrigger.addEventListener('refresh', still)
      return () => ScrollTrigger.removeEventListener('refresh', still)
    }

    revealLines(section.querySelectorAll('.lantern__label, .lantern__title .line'))
    const state = { t: 0 } // hauteurs d'écran parcourues dans la section
    const update = () => render(clamp01(state.t / SCENE), clamp01((state.t - SCENE) / CLOSING))
    measure(); update()
    gsap.to(state, {
      t: SCENE + CLOSING, ease: 'none', onUpdate: update,
      scrollTrigger: {
        trigger: section, start: 'top 70%', end: 'bottom bottom', scrub: 0.4,
        onRefresh: () => { measure(); update() },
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
          <div className="lantern__flame" />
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
        <div className="lantern__word" aria-hidden="true">
          {WORD.map((l, i) => (
            <span className="lantern__mask" key={i}><span className={`lantern__letter${i === 2 ? ' it' : ''}`}>{l}</span></span>
          ))}
        </div>
      </div>
    </section>
  )
}
