import { useEffect, useRef, useState } from 'react'
import { gsap, useGSAP, getLenis, ScrollTrigger, MOTION, revealLines } from '../lib/smooth'
import { archive } from '../data/photos'

// Grille en 3 colonnes qui défilent à vitesses différentes,
// + visionneuse plein écran qui s'ouvre depuis la vignette.
export default function Archive() {
  const root = useRef()
  const lb = useRef()
  const [active, setActive] = useState(null) // { index, step } — step : sens de navigation (±1)
  const wanted = useRef(0) // photo demandée (en avance sur `active` pendant un changement)
  const leaving = useRef(false) // l'image affichée est en train de s'effacer (Suivant / Précédent)
  const closing = useRef(null) // timeline de fermeture en cours
  const openedAt = useRef(0)

  // Vignette d'une photo, cherchée dans la grille au moment où on en a besoin : après
  // une rotation de l'iPad la grille est reconstruite, un nœud gardé en mémoire serait mort.
  const thumb = (i) => root.current?.querySelector(`.ar-item[data-i="${i}"]`)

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
    // les déclencheurs situés plus bas (La lumière) doivent être recalculés.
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
    const t = target(p)
    gsap.set('.lb-img', { ...t, transformOrigin: '0 0' })
    const tl = gsap.timeline()
    // fromTo + overwrite : les mêmes lignes resservent d'une photo à l'autre, même si
    // l'on change de photo avant la fin de leur montée.
    const meta = [{ yPercent: 110 }, { yPercent: 0, ease: 'expo.out', overwrite: true }]
    if (active.step) {
      // Navigation suivante/précédente : fondu + léger glissement
      tl.fromTo('.lb-img', { ...IDENTITY, opacity: 0, x: active.step * 40 },
        { opacity: 1, x: 0, duration: 0.7, ease: 'expo.out' })
        .fromTo('.lb-meta .line > span', meta[0], { ...meta[1], stagger: 0.04, duration: 0.7 }, 0.1)
    } else tl.fromTo('.lb-bg', { opacity: 0 }, { opacity: 1, duration: 0.6 })
      .fromTo('.lb-img', flip(thumb(active.index).querySelector('.ar-frame').getBoundingClientRect(), t),
        { ...IDENTITY, duration: 1.1, ease: 'expo.inOut' }, 0)
      .fromTo('.lb-meta .line > span', meta[0], { ...meta[1], stagger: 0.05, duration: 0.9 }, 0.7)
  }, { scope: lb, dependencies: [active] })

  // Écouteurs de la visionneuse (recréés à chaque image affichée)
  useEffect(() => {
    if (!active) return
    const p = archive[active.index]
    // Photos voisines chargées d'avance : leur vignette (loading="lazy") ne l'est
    // peut-être pas encore, « Suivant » ferait apparaître un cadre vide.
    for (const d of [1, -1]) new Image().src = archive[(active.index + d + archive.length) % archive.length].src
    // Rotation de l'iPad / redimensionnement : on recadre sans animation
    // (pendant la fermeture : on la termine, la vignette visée a changé de place)
    const onResize = () => {
      if (closing.current) closing.current.progress(1)
      else gsap.set('.lb-img', { ...target(p), ...IDENTITY })
    }
    // Clavier
    const onKey = (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return // raccourcis du navigateur (Alt + ← : page précédente)
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') step(1)
      if (e.key === 'ArrowLeft') step(-1)
      if (e.key === 'Tab') {
        // La tabulation tourne entre les boutons, sans passer dans la page derrière
        e.preventDefault()
        const buttons = [...lb.current.querySelectorAll('button')]
        const at = buttons.indexOf(document.activeElement)
        const next = at < 0 ? (e.shiftKey ? -1 : 0) : at + (e.shiftKey ? -1 : 1)
        buttons.at(next % buttons.length).focus()
      }
    }
    // Swipe au doigt + blocage du scroll de la page derrière (iOS)
    let x0 = null, y0 = null
    const el = lb.current
    // Un seul doigt : un pincement à deux doigts n'est pas un glissement
    const ts = (e) => {
      if (e.touches.length > 1) { x0 = null; return }
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY
    }
    const tc = () => { x0 = null }
    const tm = (e) => { if (e.cancelable) e.preventDefault() }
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
    el.addEventListener('touchcancel', tc)
    return () => {
      window.removeEventListener('resize', onResize)
      window.removeEventListener('keydown', onKey)
      el.removeEventListener('touchstart', ts)
      el.removeEventListener('touchmove', tm)
      el.removeEventListener('touchend', te)
      el.removeEventListener('touchcancel', tc)
    }
  }, [active])

  // Défilement de la page bloqué et focus dans la visionneuse tant qu'elle est ouverte.
  // À la fermeture (ou au démontage) : défilement rendu, focus sur la vignette de la
  // dernière photo vue.
  const isOpen = !!active
  useEffect(() => {
    if (!isOpen) return
    getLenis().stop()
    lb.current?.focus({ preventScroll: true })
    return () => {
      getLenis().start()
      thumb(wanted.current)?.focus({ preventScroll: true })
    }
  }, [isOpen])

  const open = (i) => {
    getLenis().stop() // avant la mesure de la vignette
    wanted.current = i
    leaving.current = false
    openedAt.current = performance.now()
    setActive({ index: i })
  }

  // Place de la vignette d'une photo à l'écran. Si elle en est sortie (plusieurs
  // « Suivant », rotation), la page s'y rend d'abord, cachée par le fond de la
  // visionneuse. Deux passes : la colonne se décale en défilant (parallaxe).
  const landing = (i) => {
    const frame = thumb(i).querySelector('.ar-frame')
    const vh = window.innerHeight
    let r = frame.getBoundingClientRect()
    const inView = Math.min(r.bottom, vh) - Math.max(r.top, 0) >= r.height / 4
    for (let pass = 0; pass < 2 && !inView; pass++) {
      getLenis().scrollTo(window.scrollY + r.top + r.height / 2 - vh / 2, { immediate: true, force: true })
      r = frame.getBoundingClientRect()
    }
    // Vignette jamais vue (encore masquée) : posée tout de suite, l'image vient dessus
    gsap.getTweensOf([frame, frame.querySelector('img')]).forEach((tw) => tw.progress(1))
    return r
  }

  const close = () => {
    if (closing.current || !active) return
    wanted.current = active.index
    leaving.current = false
    // La boîte (left/top/width/height) est déjà la cible : on repart du
    // transform courant (fermeture possible en pleine ouverture, sans saut).
    const r = landing(active.index)
    const t = target(archive[active.index])
    gsap.killTweensOf('.lb-img')
    closing.current = gsap.timeline({ onComplete: () => { closing.current = null; setActive(null) } })
      .to('.lb-meta', { opacity: 0, duration: 0.3 })
      .to('.lb-img', { ...flip(r, t), duration: 0.9, ease: 'expo.inOut' }, 0)
      .to('.lb-img', { opacity: 1, duration: 0.2 }, 0) // fermée en plein changement de photo
      .to('.lb-bg', { opacity: 0, duration: 0.5 }, 0.4)
  }

  // Clic sur le fond ou l'image. Le second appui d'un double-clic sur une vignette tombe
  // ici : ignoré, sinon la visionneuse se refermerait aussitôt.
  const dismiss = () => { if (performance.now() - openedAt.current > 500) close() }

  // Clics rapides : ils s'additionnent pendant l'effacement de l'image affichée,
  // puis on passe directement à la dernière photo demandée.
  const step = (d) => {
    if (closing.current || !active) return
    wanted.current = (wanted.current + d + archive.length) % archive.length
    if (leaving.current) return
    leaving.current = true
    gsap.to('.lb-img', { opacity: 0, x: d > 0 ? '-=40' : '+=40', duration: 0.25, ease: 'power2.in', overwrite: true,
      onComplete: () => { leaving.current = false; setActive({ index: wanted.current, step: d }) } })
  }

  const cur = active && archive[active.index]

  return (
    <section className="archive" id="archive" ref={root} aria-labelledby="archive-title">
      <div className="ar-head">
        <span className="mono line" aria-hidden="true"><span><span className="idx">(05)</span> — Archive</span></span>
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
                aria-label={`Voir « ${p.title} » en grand`}
                onClick={() => open(p.i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(p.i) }
                }}
              >
                <div className="ar-frame" style={{ aspectRatio: `${p.w} / ${p.h}` }}>
                  <img src={p.src} alt={p.alt} loading="lazy" />
                </div>
                <figcaption className="mono">
                  <span>{String(p.i + 1).padStart(3, '0')}</span>
                  <span>{p.title}</span>
                  <span>{p.series}</span>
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
            <div className="lb-bg" onClick={dismiss} data-cursor="Fermer" />
            <img className="lb-img" src={cur.src} alt={cur.alt} onClick={dismiss} data-cursor="Fermer" />
            <div className="lb-meta mono" aria-live="polite">
              <span className="line"><span><span className="idx">{String(active.index + 1).padStart(3, '0')}</span> / {String(archive.length).padStart(3, '0')}</span></span>
              <span className="line"><span className="lb-title" id="lb-title">{cur.title}</span></span>
              <span className="line"><span>{cur.latin && <><span lang="la">{cur.latin}</span>&nbsp;— </>}{cur.series}</span></span>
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
