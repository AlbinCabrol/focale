import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger, reduceMotion } from '../../lib/smooth'
import { smallVH } from '../../lib/viewport'
import { lerp, smoothstep, clamp01 } from '../../lib/math'
import { flight } from '../../data/photos'
import './Flight.css'

// Envol : un « filé ». L'œil suit la mésange, qui reste dans le cadre pendant que
// la phrase défile DERRIÈRE elle (oiseau détouré : tools/cutout.mjs). Puis le plan
// s'élargit : l'oiseau se pose à sa place exacte et la photo d'origine se révèle,
// entière, comme un tirage.
//
// Une seule fonction, render(p), calcule tout à partir de la progression : les
// mouvements se fondent l'un dans l'autre sans jamais s'arrêter ni repartir.
export default function Flight() {
  const root = useRef()

  useGSAP(() => {
    const section = root.current
    const $ = (s) => section.querySelector(s)
    const stage = $('.flight__stage'), plane = $('.flight__plane'), photo = $('.flight__photo')
    const track = $('.flight__track'), bird = $('.flight__bird'), label = $('.flight__label')
    const caption = $('.flight__caption'), captionLines = caption.querySelectorAll('.line > span')
    const { left, top, width, height } = flight.cutout
    const calm = reduceMotion()

    // Mesures de mise en page (offset* ignore les transforms), refaites à chaque recalcul
    let m
    const measure = () => {
      const W = stage.clientWidth, S = smallVH()
      const pw = plane.offsetWidth, ph = plane.offsetHeight
      // Tirage final : entre le repère de section et le HUD, légende comprise
      const pad = label.offsetLeft
      const y0 = label.offsetTop + label.offsetHeight + 20
      const y1 = S - pad - 44
      const cap = caption.offsetHeight + 16
      const k = Math.min((W - 2 * pad) / pw, (y1 - y0 - cap) / ph)
      const fw = pw * k, fh = ph * k
      const fx = (W - fw) / 2, fy = y0 + (y1 - y0 - cap - fh) / 2
      gsap.set(caption, { left: fx, top: fy + fh + 16, width: fw })
      m = {
        W, S, pw, ph, k, fx, fy, tw: track.offsetWidth,
        bw: bird.offsetWidth, bh: bird.offsetHeight,
        // place de l'oiseau dans le tirage (centre) et son échelle
        bx: fx + ((left + width / 2) / 100) * fw,
        by: fy + ((top + height / 2) / 100) * fh,
        bs: ((width / 100) * fw) / bird.offsetWidth,
      }
    }

    const set = {
      plane: gsap.quickSetter(plane, 'css'), track: gsap.quickSetter(track, 'css'),
      bird: gsap.quickSetter(bird, 'css'), lines: gsap.quickSetter(captionLines, 'css'),
    }
    const render = (p) => {
      const { W, S, pw, ph } = m
      const land = smoothstep(0.64, 0.93, p) // le plan s'élargit, l'oiseau se pose
      // Fond : panoramique lent vers la gauche, un peu agrandi
      const zoom = 1.22
      const panX = (W - pw * zoom) / 2 + W * (0.09 - 0.2 * p), panY = (S - ph * zoom) / 2
      set.plane({ x: lerp(panX, m.fx, land), y: lerp(panY, m.fy, land), scale: lerp(zoom, m.k, land) })
      // Phrase : vitesse constante, de l'arrivée de la section jusqu'à sa sortie complète
      set.track({ x: lerp(W * 0.95, -m.tw - W * 0.04, clamp01(p / 0.8)) })
      // Oiseau : entre par la gauche, se maintient au centre en ondulant, puis se pose
      const enter = smoothstep(0.1, 0.42, p)
      const wave = Math.sin(p * 11)
      const cx = lerp(-m.bw * 0.6, W * (0.5 + 0.05 * Math.sin(p * 7)), enter)
      const cy = S * (0.5 + 0.1 * (1 - enter) + 0.035 * wave)
      set.bird({
        x: lerp(cx, m.bx, land) - m.bw / 2, y: lerp(cy, m.by, land) - m.bh / 2,
        scale: lerp(1, m.bs, land), rotation: (lerp(-9, 0, enter) + 3 * Math.cos(p * 11)) * (1 - land),
      })
      // Tirage : la vraie photo prend le relais du montage (elles se superposent au pixel)
      const real = clamp01((land - 0.985) / 0.015)
      photo.style.opacity = real
      bird.style.visibility = real === 1 ? 'hidden' : 'visible'
      const cap = smoothstep(0.86, 0.97, p)
      set.lines({ yPercent: 112 * (1 - cap) })
    }

    if (calm) { // mouvement réduit : le tirage, posé
      const still = () => { measure(); render(1) }
      still()
      ScrollTrigger.addEventListener('refresh', still)
      return () => ScrollTrigger.removeEventListener('refresh', still)
    }

    const state = { p: 0 }
    measure(); render(0)
    gsap.to(state, {
      p: 1, ease: 'none', onUpdate: () => render(state.p),
      scrollTrigger: {
        trigger: section, start: 'top bottom', end: 'bottom bottom', scrub: 0.4,
        onRefresh: () => { measure(); render(state.p) },
      },
    })
  }, { scope: root })

  return (
    <section className="flight" id="flight" ref={root} aria-labelledby="flight-title">
      <div className="flight__stage" data-sticky>
        <h2 className="sr-only" id="flight-title">Envol — retenir son souffle</h2>
        <div className="flight__plane">
          <img className="flight__background" src={flight.background} alt="" loading="lazy" decoding="async" />
          <img className="flight__photo" src={flight.src} alt={flight.alt} loading="lazy" decoding="async" />
        </div>
        <div className="flight__track" aria-hidden="true">Retenir son <em>souffle</em></div>
        {/* pas de lazy : l'oiseau attend hors écran à gauche, Safari le chargerait trop tard */}
        <img className="flight__bird" src={flight.cutout.src} alt="" fetchPriority="low" decoding="async" width="987" height="690" />
        <span className="flight__label mono" aria-hidden="true"><span className="idx">(04)</span> — Envol</span>
        <div className="flight__caption">
          <p className="flight__name line"><span>{flight.title}</span></p>
          <p className="flight__latin mono line"><span lang="la">{flight.latin}</span></p>
        </div>
      </div>
    </section>
  )
}
