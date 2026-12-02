import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger, MOTION } from '../lib/smooth'
import { series } from '../data/photos'

// Scroll horizontal épinglé : chaque série défile avec un parallaxe interne.
export default function Series() {
  const root = useRef()
  const track = useRef()

  useGSAP(() => {
    const H = () => window.innerHeight
    const W = () => window.innerWidth
    // Nœud capturé une fois : un recalcul tardif (après démontage, rechargement à
    // chaud…) ne peut jamais tomber sur root.current === null.
    const section = root.current
    const inner = section.querySelector('.sr-inner')
    const glide = section.querySelector('.sr-glide')
    const lastCard = () => { const c = section.querySelectorAll('.sr-card'); return c[c.length - 1] }
    // Centre de la dernière photo, dans le repère de la piste (offset* ignore les transforms)
    const lastCX = () => { const c = lastCard(); return c.offsetLeft + c.offsetWidth / 2 }
    const lastCY = () => { const c = lastCard(), f = c.querySelector('.sr-frame'); return c.offsetTop + f.offsetTop + f.offsetHeight / 2 }
    // Course horizontale : elle s'arrête quand le centre de la dernière photo est
    // à W/2 + H/2 ; la sortie le ramène ensuite au centre de l'écran en freinant.
    const dist = () => Math.max(0, lastCX() - W() / 2 - H() / 2)

    // Trois temps, tous pendant l'épinglage (la section ne bouge JAMAIS à la verticale) :
    //   [0, H]            ENTRÉE   — le manifeste se soulève comme un rideau et
    //                                découvre la section, déjà en place dessous
    //   [H, H+dist]       HORIZONTAL, à vitesse constante (1 px par px de scroll)
    //   [H+dist, 2H+dist] SORTIE   — la piste freine jusqu'à centrer la dernière photo
    //                                pendant que le diaphragme se referme dessus
    // La vitesse horizontale est CONTINUE d'un bout à l'autre : 0 → 1 (entrée),
    // 1 (horizontal), 1 → 0 (sortie). Aucun arrêt ni redémarrage brusque.
    // Positions absolues calées sur l'épinglage : un déclencheur « top+=X »
    // sur l'élément épinglé lui-même serait repoussé de toute la durée du pin.
    let pin
    const at = (px) => () => pin.start + px()

    // 1) L'épinglage (créé en premier : il décale les déclencheurs suivants)
    pin = ScrollTrigger.create({
      id: 'series', // utilisé par la nav pour viser la fin du rideau
      trigger: root.current,
      start: 'top top',
      end: () => '+=' + (2 * H() + dist()),
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      // Les deux pins (Séries puis Focus) sont recalculés en premier, dans
      // l'ordre du DOM, même quand Focus est recréé à la rotation de l'iPad.
      refreshPriority: 2,
    })

    // 2) ENTRÉE et SORTIE agissent sur le même calque (.sr-glide) :
    //   entrée  x = +H/2·(1−u²)   → accélère de 0 à la vitesse du défilement
    //   sortie  x = −H/2·(2v−v²)  → freine de la vitesse du défilement à 0
    // Cartes : dévoilement, parallaxe et titre pilotés par leur position RÉELLE
    // à l'écran (piste + glissement d'entrée/sortie), pas par le seul défilement
    // horizontal — sinon la dernière carte, qui finit d'arriver pendant la
    // sortie, resterait à moitié masquée (et invisible sur téléphone).
    const cards = gsap.utils.toArray(root.current.querySelectorAll('.sr-card')).map((card) => ({
      card,
      frame: card.querySelector('.sr-frame'),
      img: card.querySelector('img'),
      meta: gsap.from(card.querySelectorAll('.line > span'), { ...MOTION.lines, paused: true }),
      shown: false,
      clip: '',
    }))
    const clamp = gsap.utils.clamp(0, 1)
    const paint = () => {
      const w = W()
      for (const c of cards) {
        const r = c.card.getBoundingClientRect()
        // masque : s'ouvre pendant que le bord gauche passe de 105 % à 45 % de l'écran
        const k = clamp((1.05 * w - r.left) / (0.6 * w))
        const clip = `inset(0% 0% 0% ${((1 - k) * 100).toFixed(2)}%)`
        if (clip !== c.clip) { c.clip = clip; c.frame.style.clipPath = clip }
        // parallaxe interne de l'image, de l'entrée à la sortie de l'écran
        gsap.set(c.img, { xPercent: -10 + 20 * clamp((w - r.left) / (w + r.width)) })
        if (!c.shown && r.left < 0.7 * w) { c.shown = true; c.meta.play() }
      }
    }

    let u = 0, v = 0
    const glideTo = () => {
      gsap.set(glide, {
        x: (H() / 2) * (1 - u * u) - (H() / 2) * (2 * v - v * v),
        opacity: 0.35 + 0.65 * Math.min(1, u * 1.6),
      })
      paint()
    }
    ScrollTrigger.create({
      start: at(() => 0),
      end: at(H),
      onUpdate: (self) => { u = self.progress; glideTo() },
      onRefresh: (self) => { u = self.progress; glideTo() },
      invalidateOnRefresh: true,
    })

    // 3) HORIZONTAL, linéaire, sans lissage (scrub: true) pour raccorder
    // exactement la vitesse de l'entrée et de la sortie — Lenis lisse déjà la
    // molette, le tactile a son inertie native.
    gsap.to(track.current, {
      x: () => -dist(),
      ease: 'none',
      onUpdate: paint,
      scrollTrigger: {
        start: at(H),
        end: at(() => H() + dist()),
        scrub: true,
        invalidateOnRefresh: true,
        onRefresh: paint,
      },
    })

    // 4) SORTIE : la piste freine (calque .sr-glide) et amène la dernière photo
    // au centre pendant qu'un diaphragme hexagonal (6 lamelles) se referme en
    // tournant SUR elle. Autour : « Faire le point », posée dessous, se découvre.
    const shut = (p) => {
      const w = W(), h = H(), cx = w / 2, cy = lastCY()
      const far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy))
      const R0 = far / Math.cos(Math.PI / 6) + 4 // l'hexagone couvre tout l'écran au départ
      const e = p * p * (3 - 2 * p) // smoothstep
      const r = R0 * (1 - e), rot = (e * 60 * Math.PI) / 180
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = rot + (k * Math.PI) / 3
        return `${(cx + r * Math.cos(a)).toFixed(1)}px ${(cy + r * Math.sin(a)).toFixed(1)}px`
      })
      gsap.set(inner, { clipPath: p <= 0 ? 'none' : `polygon(${pts.join(',')})`, scale: 1 - 0.08 * e })
    }
    ScrollTrigger.create({
      start: at(() => H() + dist()),
      end: at(() => 2 * H() + dist()),
      onUpdate: (self) => { v = self.progress; glideTo(); shut(v) },
      onRefresh: (self) => { v = self.progress; glideTo(); shut(v) },
      invalidateOnRefresh: true,
    })

    gsap.to('.sr-progress i', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: at(H), end: at(() => H() + dist()), scrub: true, invalidateOnRefresh: true },
    })

    // Le titre se révèle quand le rideau a découvert le centre de l'écran
    gsap.from('.sr-intro .line > span', {
      ...MOTION.lines,
      scrollTrigger: { start: at(() => H() * 0.35), invalidateOnRefresh: true },
    })

  }, { scope: root })

  return (
    // .series-wrap remonte d'une hauteur d'écran SOUS le manifeste (z-index
    // inférieur) : la section est déjà en place quand le manifeste se soulève.
    <div className="series-wrap">
    <section className="series" id="series" ref={root} aria-labelledby="series-title">
      <div className="sr-inner">
      <div className="sr-glide">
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
              {/* chargement immédiat : les cartes arrivent par le côté (transform),
                  le lazy-loading de Safari les chargerait trop tard → cadre vide */}
              <img src={s.src} alt={s.title} decoding="async" />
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
      </div>
      <div className="sr-progress"><i /></div>
      </div>
    </section>
    </div>
  )
}
