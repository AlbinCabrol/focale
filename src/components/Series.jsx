import { useRef } from 'react'
import { gsap, useGSAP, ScrollTrigger, MOTION } from '../lib/smooth'
import { smallVH } from '../lib/viewport'
import { curtainLift } from '../lib/curtain'
import { series } from '../data/photos'

// Scroll horizontal épinglé : chaque série défile avec un parallaxe interne.
export default function Series() {
  const root = useRef()
  const track = useRef()

  useGSAP(() => {
    // H : petite fenêtre (100svh), comme les marges négatives du CSS (.series-wrap,
    // .focus-wrap) — pas innerHeight, qui varie avec les barres de Safari.
    const H = smallVH
    const W = () => window.innerWidth
    // Nœud capturé une fois : un recalcul tardif (après démontage, rechargement à
    // chaud…) ne peut jamais tomber sur root.current === null.
    const section = root.current
    const inner = section.querySelector('.sr-inner')
    const glide = section.querySelector('.sr-glide')
    const lastCard = () => { const c = section.querySelectorAll('.sr-card'); return c[c.length - 1] }
    // Centre de la dernière photo, dans le repère de la piste (offset* ignore les transforms)
    const lastCX = () => { const c = lastCard(); return c.offsetLeft + c.offsetWidth / 2 }
    // Point focal de la dernière photo (l'œil du lièvre), là où le diaphragme se
    // referme : décalage horizontal par rapport au centre de la carte (image à 120 %
    // du cadre, parallaxe nulle quand la carte est centrée) et position verticale.
    const [eyeX, eyeY] = series[series.length - 1].focal.map((v) => v / 100)
    const eyeDX = () => lastCard().querySelector('.sr-frame').offsetWidth * 1.2 * (eyeX - 0.5)
    const lastCY = () => { const c = lastCard(), f = c.querySelector('.sr-frame'); return c.offsetTop + f.offsetTop + f.offsetHeight * eyeY }
    // Glissements d'entrée/sortie proportionnés à la LARGEUR (pas à la hauteur :
    // en iPad portrait H/2 > W/2, le contenu arrivait/restait hors écran).
    //   DI : décalage d'entrée (le titre arrive presque en place)
    //   DO : course de freinage en sortie (la dernière photo arrive entière)
    const DI = () => Math.min(H() / 2, W() * 0.15)
    const DO = () => Math.min(H() / 2, W() * 0.3)
    // Le diaphragme ne commence qu'une fois la dernière photo entière à l'écran :
    // tablette / tactile → 80 % du freinage (photo quasi centrée) ; ordinateur
    // (souris, écran large où la photo est entière plus tôt) → dès 50 %.
    const desktop = window.matchMedia('(hover: hover) and (pointer: fine)').matches
    const IRIS_AT = () => 2 * DO() * (desktop ? 0.5 : 0.8)
    const exitLen = () => IRIS_AT() + H()
    // Les mêmes mesures, gardées d'un recalcul à l'autre (resetLift les oublie) : les relire à
    // chaque image, juste après avoir écrit des styles, obligeait le navigateur à refaire sa
    // mise en page plusieurs fois par image.
    let kept = null
    const geo = () => (kept ??= {
      w: W(), h: H(), di: DI(), dout: DO(), irisAt: IRIS_AT(), exit: exitLen(),
      stage: inner.offsetHeight, // hauteur RÉELLE du calque (grande fenêtre)
      cx: W() / 2 + eyeDX(), cy: lastCY(),
    })
    // Course horizontale : elle s'arrête quand le centre de la dernière photo est
    // à W/2 + DO ; la sortie le ramène ensuite au centre de l'écran en freinant.
    const dist = () => Math.max(0, lastCX() - W() / 2 - DO())

    // Trois temps, tous pendant l'épinglage (la section ne bouge JAMAIS à la verticale) :
    //   [0, H]                    ENTRÉE   — la Traversée se soulève comme un rideau
    //                                        et découvre la section, déjà en place dessous
    //   [H, H+dist]               HORIZONTAL, à vitesse constante (1 px par px de scroll)
    //   [H+dist, H+dist+exitLen]  SORTIE   — la piste freine jusqu'à centrer la dernière
    //                                        photo, PUIS le diaphragme se referme dessus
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
      end: () => '+=' + (H() + dist() + exitLen()),
      pin: true,
      anticipatePin: 1,
      invalidateOnRefresh: true,
      // Les deux pins (Séries puis Focus) sont recalculés en premier, dans
      // l'ordre du DOM, même quand Focus est recréé à la rotation de l'iPad.
      refreshPriority: 2,
    })

    // 2) ENTRÉE et SORTIE agissent sur le même calque (.sr-glide) :
    //   entrée  x = +DI·(1−a²), a sur les 2·DI derniers px → accélère de 0 à 1 px/px
    //   sortie  x = −DO·(2b−b²), b sur les 2·DO premiers px → freine de 1 px/px à 0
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
      // toutes les lectures d'abord, les écritures ensuite : une seule mise en page par image
      const rects = cards.map((c) => c.card.getBoundingClientRect())
      cards.forEach((c, i) => {
        const r = rects[i]
        // masque : s'ouvre pendant que le bord gauche passe de 105 % à 45 % de l'écran
        const k = clamp((1.05 * w - r.left) / (0.6 * w))
        const clip = k === 1 ? 'none' : `inset(0% 0% 0% ${((1 - k) * 100).toFixed(2)}%)`
        if (clip !== c.clip) { c.clip = clip; c.frame.style.clipPath = clip }
        // parallaxe interne de l'image, de l'entrée à la sortie de l'écran
        gsap.set(c.img, { xPercent: -10 + 20 * clamp((w - r.left) / (w + r.width)) })
        if (!c.shown && r.left < 0.7 * w) { c.shown = true; c.meta.play() }
      })
    }

    // Rideau : la scène de la Traversée (collée, posée au-dessus) se lève un peu plus vite
    // que le défilement, départ en douceur (lib/curtain.js) → le centre de l'écran est
    // découvert vers u ≈ 0,39 au lieu de 0,5 ; son bas est le bord du rideau.
    const curtain = document.querySelector('.dive__stage')
    const lift = (u) => curtain && gsap.set(curtain, { y: -geo().h * curtainLift(u) })
    // Avant chaque recalcul, la Traversée revient à sa place (ses propres
    // déclencheurs se mesurent sans ce décalage) ; il est réappliqué ensuite.
    const resetLift = () => { kept = null; if (curtain) gsap.set(curtain, { y: 0 }) }
    ScrollTrigger.addEventListener('refreshInit', resetLift)

    let u = 0, s = 0 // s : px parcourus dans la sortie
    const glideTo = () => {
      const { h, di, dout } = geo()
      const a = clamp((u * h - (h - 2 * di)) / (2 * di))
      const b = clamp(s / (2 * dout))
      gsap.set(glide, {
        x: di * (1 - a * a) - dout * (2 * b - b * b),
        opacity: 0.35 + 0.65 * Math.min(1, u * 2.2),
      })
      paint()
    }
    ScrollTrigger.create({
      start: at(() => 0),
      end: at(H),
      onUpdate: (self) => { u = self.progress; lift(u); glideTo() },
      onRefresh: (self) => { u = self.progress; lift(u); glideTo() },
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
    // au centre, puis un diaphragme hexagonal (6 lamelles) se referme en
    // tournant SUR elle. Autour : « Faire le point », posée dessous, se découvre.
    const shut = (p) => {
      // h : hauteur du calque → au départ l'hexagone couvre aussi la bande sous la barre de Safari
      const { w, stage: h, cx, cy } = geo()
      const far = Math.max(Math.hypot(cx, cy), Math.hypot(w - cx, cy), Math.hypot(cx, h - cy), Math.hypot(w - cx, h - cy))
      const R0 = far / Math.cos(Math.PI / 6) + 4 // l'hexagone couvre tout l'écran au départ
      const e = p * p * (3 - 2 * p) // smoothstep
      const r = R0 * (1 - e), rot = (e * 60 * Math.PI) / 180
      const pts = Array.from({ length: 6 }, (_, k) => {
        const a = rot + (k * Math.PI) / 3
        return `${(cx + r * Math.cos(a)).toFixed(1)}px ${(cy + r * Math.sin(a)).toFixed(1)}px`
      })
      // Fermé : plus rien à voir, le calque n'est plus dessiné (opacity et non visibility : le
      // texte des Séries reste lu par les lecteurs d'écran) pendant que « Faire le point » s'ouvre.
      gsap.set(inner, { clipPath: p <= 0 ? 'none' : `polygon(${pts.join(',')})`, scale: 1 - 0.08 * e, opacity: p < 1 ? 1 : 0 })
    }
    const exit = (self) => {
      const { exit: length, irisAt, h } = geo()
      s = self.progress * length
      glideTo()
      shut(clamp((s - irisAt) / h))
    }
    ScrollTrigger.create({
      start: at(() => H() + dist()),
      end: at(() => H() + dist() + exitLen()),
      onUpdate: exit,
      onRefresh: exit,
      invalidateOnRefresh: true,
    })

    gsap.to('.sr-progress i', {
      scaleX: 1, ease: 'none',
      scrollTrigger: { start: at(H), end: at(() => H() + dist()), scrub: true, invalidateOnRefresh: true },
    })

    // Titre : chaque ligne ne s'anime qu'une fois ENTIÈREMENT découverte par le
    // rideau (bord de la Traversée au-dessus de la ligne) — jamais à moitié cachée.
    // Les lignes apparaissent donc une à une, au rythme de l'ouverture.
    const introLines = [...section.querySelectorAll('.sr-intro .line')].map((mask, i) => ({
      mask,
      tw: gsap.from(mask.firstElementChild, { yPercent: MOTION.lines.yPercent, duration: MOTION.lines.duration, ease: MOTION.lines.ease, lazy: false, delay: i === 0 ? 0 : 0.04, paused: true }),
    }))
    const revealIntro = () => {
      if (!curtain || introLines.every((l) => l.tw.isActive() || l.tw.progress() > 0)) return
      const edge = curtain.getBoundingClientRect().bottom
      for (const l of introLines) {
        if (l.tw.progress() === 0 && !l.tw.isActive() && edge <= l.mask.getBoundingClientRect().top - 6) l.tw.play()
      }
    }
    ScrollTrigger.create({
      start: at(() => 0),
      end: at(H),
      onUpdate: revealIntro,
      onLeave: () => introLines.forEach((l) => l.tw.progress() === 0 && l.tw.play()),
    })

    return () => { ScrollTrigger.removeEventListener('refreshInit', resetLift); resetLift() }
  }, { scope: root })

  return (
    // .series-wrap remonte d'une hauteur d'écran SOUS la Traversée (z-index
    // inférieur) : la section est déjà en place quand le rideau se soulève.
    <div className="series-wrap">
    <section className="series" id="series" ref={root} aria-labelledby="series-title">
      <div className="sr-inner">
      <div className="sr-glide">
      <div className="sr-track" ref={track}>
        <div className="sr-intro">
          <span className="mono line" aria-hidden="true"><span><span className="idx">(01)</span> — Séries</span></span>
          <h2 id="series-title">
            <span className="sr-only">Séries — cinq regards, un monde.</span>
            <span className="line" aria-hidden="true"><span>Cinq</span></span>
            <span className="line" aria-hidden="true"><span><em>regards,</em></span></span>
            <span className="line" aria-hidden="true"><span>un monde.</span></span>
          </h2>
        </div>

        {series.map((s, i) => (
          <article className={`sr-card ${s.h > s.w ? 'is-p' : 'is-l'}`} key={i}>
            <div className="sr-num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</div>
            <div className="sr-frame" style={{ aspectRatio: `${s.w} / ${s.h}` }}>
              {/* chargement immédiat : les cartes arrivent par le côté (transform),
                  le lazy-loading de Safari les chargerait trop tard → cadre vide */}
              <img src={s.src} alt={s.alt} decoding="async" style={{ objectPosition: s.position }} />
            </div>
            <div className="sr-meta">
              <h3 className="line"><span>{s.title}</span></h3>
              <div className="mono">
                <span className="line"><span>{s.subjects}</span></span>
                <span className="line"><span>{s.count} photographies</span></span>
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
