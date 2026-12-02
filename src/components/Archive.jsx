import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, getLenis, ScrollTrigger, MOTION, revealLines } from '../lib/smooth'
import { archive } from '../data/photos'

// Grille en 3 colonnes qui défilent à vitesses différentes,
// + visionneuse plein écran qui s'ouvre depuis la vignette.
export default function Archive() {
  const root = useRef()
  const lb = useRef()
  const [active, setActive] = useState(null) // { index, el }

  // 3 colonnes en paysage large, 2 en portrait (iPad debout, téléphone)
  const query = '(orientation: landscape) and (min-width: 900px)'
  const [ncols, setNcols] = useState(() => (window.matchMedia(query).matches ? 3 : 2))
  useEffect(() => {
    const mq = window.matchMedia(query)
    const on = () => setNcols(mq.matches ? 3 : 2)
    // 'change' + resize/orientationchange en filet de sécurité (certains
    // navigateurs n'émettent pas 'change' de façon fiable à la rotation)
    mq.addEventListener('change', on)
    window.addEventListener('resize', on)
    window.addEventListener('orientationchange', on)
    return () => {
      mq.removeEventListener('change', on)
      window.removeEventListener('resize', on)
      window.removeEventListener('orientationchange', on)
    }
  }, [])

  const gridBuilt = useRef(false)
  const cols = Array.from({ length: ncols }, () => [])
  archive.forEach((p, i) => cols[i % ncols].push({ ...p, i }))

  // Titre : contexte à part, créé UNE fois. Dans le contexte de la grille (recréé
  // quand ncols change, rotation iPad), il se rejouait à chaque rotation.
  useGSAP(() => {
    revealLines(root.current.querySelectorAll('.ar-head .line'))
  }, { scope: root })

  // Vignettes déjà dévoilées (par index de photo) : après une rotation, la grille
  // est reconstruite sans rejouer leur apparition.
  const revealed = useRef(new Set())

  useGSAP(() => {
    gsap.to('.ar-col:nth-child(2)', { yPercent: ncols === 3 ? -14 : -8, ease: 'none',
      scrollTrigger: { trigger: '.ar-grid', start: 'top bottom', end: 'bottom top', scrub: true } })
    if (ncols === 3) gsap.to('.ar-col:nth-child(3)', { yPercent: 6, ease: 'none',
      scrollTrigger: { trigger: '.ar-grid', start: 'top bottom', end: 'bottom top', scrub: true } })
    gsap.utils.toArray('.ar-item').forEach((it) => {
      const i = +it.dataset.i
      if (revealed.current.has(i)) return
      gsap.fromTo(it.querySelector('.ar-frame'), { clipPath: 'inset(100% 0% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', ...MOTION.image,
        scrollTrigger: { trigger: it, start: 'top 92%', onEnter: () => revealed.current.add(i) },
      })
      gsap.fromTo(it.querySelector('img'), { scale: 1.4 }, {
        scale: 1, ...MOTION.imageZoom,
        scrollTrigger: { trigger: it, start: 'top 92%' },
      })
    })
    // Rotation iPad : la grille passe de 3 à 2 colonnes (hauteur différente) →
    // les déclencheurs situés plus bas (À propos, pied de page) doivent être recalculés.
    if (gridBuilt.current) ScrollTrigger.refresh()
    gridBuilt.current = true
  }, { scope: root, dependencies: [ncols], revertOnUpdate: true })

  // Position finale de l'image dans la visionneuse (s'adapte à l'orientation)
  const target = (p) => {
    // Taille de la visionneuse elle-même (position: fixed; inset: 0), là où sa
    // légende est ancrée — sur iPhone, innerHeight peut différer (barres de Safari).
    const vw = lb.current?.clientWidth || innerWidth, vh = lb.current?.clientHeight || innerHeight
    const portrait = vh > vw
    const metaH = vw < 700 ? 150 : 110
    const maxW = vw * (portrait ? 0.92 : 0.86)
    const maxH = vh - metaH - 70
    const ratio = p.w / p.h
    let w = maxW, h = w / ratio
    if (h > maxH) { h = maxH; w = h * ratio }
    return { left: (vw - w) / 2, top: 70 + (maxH - h) / 2, width: w, height: h }
  }

  // Technique FLIP : l'image est posée une fois à sa taille finale, puis on
  // n'anime que transform (x/y/scale) → composité GPU, aucun reflow par frame.
  // flip(r, t) = transform qui ramène la boîte finale t sur le rectangle r.
  const flip = (r, t) => ({
    x: r.left - t.left, y: r.top - t.top, scaleX: r.width / t.width, scaleY: r.height / t.height,
  })
  const IDENTITY = { x: 0, y: 0, scaleX: 1, scaleY: 1 }

  // Animation de la visionneuse : de la vignette vers le plein écran
  useGSAP(() => {
    if (!active) return
    const p = archive[active.index]
    const r = active.el.getBoundingClientRect()
    const t = target(p)
    gsap.set('.lb-img', { ...t, transformOrigin: '0 0' })
    const tl = gsap.timeline()
    if (active.step) {
      // Navigation suivante/précédente : fondu + léger glissement
      tl.fromTo('.lb-img', { ...IDENTITY, opacity: 0, x: active.step * 40 },
        { opacity: 1, x: 0, duration: 0.7, ease: 'expo.out' })
        .from('.lb-meta .line > span', { yPercent: 110, stagger: 0.04, duration: 0.7, ease: 'expo.out' }, 0.1)
    } else tl.fromTo('.lb-bg', { opacity: 0 }, { opacity: 1, duration: 0.6 })
      .fromTo('.lb-img', flip(r, t), { ...IDENTITY, duration: 1.1, ease: 'expo.inOut' }, 0)
      .from('.lb-meta .line > span', { yPercent: 110, stagger: 0.05, duration: 0.9, ease: 'expo.out' }, 0.7)
  }, { scope: lb, dependencies: [active] })

  // Écouteurs de la visionneuse (recréés à chaque image affichée)
  useEffect(() => {
    if (!active) return
    const p = archive[active.index]
    // Rotation de l'iPad / redimensionnement : on recadre sans animation
    const onResize = () => gsap.set('.lb-img', { ...target(p), ...IDENTITY })
    // Clavier
    const onKey = (e) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
    }
    // Swipe au doigt + blocage du scroll de la page derrière (iOS)
    let x0 = null, y0 = null
    const el = lb.current
    const ts = (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY }
    const tm = (e) => e.preventDefault()
    const te = (e) => {
      if (x0 === null) return
      const dx = e.changedTouches[0].clientX - x0
      const dy = e.changedTouches[0].clientY - y0
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) step(dx < 0 ? 1 : -1)
      else if (dy > 90) close()
      x0 = null
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('keydown', onKey)
    el.addEventListener('touchstart', ts, { passive: true })
    el.addEventListener('touchmove', tm, { passive: false })
    el.addEventListener('touchend', te)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('touchstart', ts)
      el.removeEventListener('touchmove', tm)
      el.removeEventListener('touchend', te)
    }
  }, [active])

  // Accessibilité : le focus entre dans la visionneuse à l'ouverture
  // et revient sur la vignette d'origine à la fermeture.
  const isOpen = !!active
  const returnFocus = useRef(null)
  useEffect(() => {
    if (!isOpen) return
    returnFocus.current = document.activeElement
    lb.current?.focus({ preventScroll: true })
    return () => returnFocus.current?.focus?.({ preventScroll: true })
  }, [isOpen])

  const open = (i, e) => {
    getLenis().stop()
    setActive({ index: i, el: e.currentTarget.querySelector('.ar-frame') })
  }

  const closing = useRef(false)
  const close = () => {
    if (closing.current || !active) return
    closing.current = true
    const r = active.el.getBoundingClientRect()
    // La boîte (left/top/width/height) est déjà la cible : on repart du
    // transform courant (fermeture possible en pleine ouverture, sans saut).
    const t = target(archive[active.index])
    gsap.killTweensOf('.lb-img')
    gsap.timeline({ onComplete: () => { closing.current = false; setActive(null); getLenis().start() } })
      .to('.lb-meta', { opacity: 0, duration: 0.3 })
      .to('.lb-img', { ...flip(r, t), duration: 0.9, ease: 'expo.inOut' }, 0)
      .to('.lb-bg', { opacity: 0, duration: 0.5 }, 0.4)
  }

  const step = (d) => {
    const n = (active.index + d + archive.length) % archive.length
    const el = root.current.querySelectorAll('.ar-frame')[[...root.current.querySelectorAll('.ar-item')].findIndex((x) => +x.dataset.i === n)]
    gsap.to('.lb-img', { opacity: 0, x: -d * 40, duration: 0.25, ease: 'power2.in',
      onComplete: () => setActive({ index: n, el, step: d }) })
  }

  const cur = active && archive[active.index]

  return (
    <section className="archive" id="archive" ref={root} aria-labelledby="archive-title">
      <div className="ar-head">
        <span className="mono line" aria-hidden="true"><span><span className="idx">(04)</span> — Archive</span></span>
        <h2 id="archive-title">
          <span className="sr-only">Archive choisie — {archive.length} photographies</span>
          <span className="line" aria-hidden="true"><span>Archive</span></span>
          <span className="line" aria-hidden="true"><span><em>choisie</em><sup>{archive.length}</sup></span></span>
        </h2>
      </div>

      <div className="ar-grid" style={{ gridTemplateColumns: `repeat(${ncols}, 1fr)` }}>
        {cols.map((col, c) => (
          <div className="ar-col" key={c}>
            {col.map((p) => (
              <figure
                className="ar-item" key={p.i} data-i={p.i} data-cursor="Voir"
                role="button" tabIndex={0} aria-haspopup="dialog"
                aria-label={`Voir « ${p.title} » (${p.year}) en grand`}
                onClick={(e) => open(p.i, e)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(p.i, e) }
                }}
              >
                <div className="ar-frame" style={{ aspectRatio: `${p.w} / ${p.h}` }}>
                  <img src={p.src} alt={p.title} loading="lazy" />
                </div>
                <figcaption className="mono">
                  <span>{String(p.i + 1).padStart(3, '0')}</span>
                  <span>{p.title}</span>
                  <span>{p.year}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        ))}
      </div>

      <div
        className={`lb${cur ? ' is-open' : ''}`} ref={lb} tabIndex={-1}
        role={cur ? 'dialog' : undefined}
        aria-modal={cur ? 'true' : undefined}
        aria-labelledby={cur ? 'lb-title' : undefined}
      >
        {cur && (
          <>
            <div className="lb-bg" onClick={close} data-cursor="Fermer" />
            <img className="lb-img" src={cur.src} alt={cur.title} onClick={close} data-cursor="Fermer" />
            <div className="lb-meta mono" key={active.index}>
              <span className="line"><span><span className="idx">{String(active.index + 1).padStart(3, '0')}</span> / {String(archive.length).padStart(3, '0')}</span></span>
              <span className="line"><span className="lb-title" id="lb-title">{cur.title}</span></span>
              <span className="line"><span>{cur.place}, {cur.year}&nbsp;— {cur.exif}</span></span>
              <span className="lb-nav">
                <button type="button" aria-label="Photo précédente" onClick={() => step(-1)}>← Préc.</button>
                <button type="button" onClick={close}>Fermer</button>
                <button type="button" aria-label="Photo suivante" onClick={() => step(1)}>Suiv. →</button>
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
