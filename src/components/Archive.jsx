import { useRef, useState } from 'react'
import { gsap, useGSAP, getLenis } from '../lib/smooth'
import { archive } from '../data/photos'

// Grille en 3 colonnes qui défilent à vitesses différentes,
// + visionneuse plein écran qui s'ouvre depuis la vignette.
export default function Archive() {
  const root = useRef()
  const lb = useRef()
  const [active, setActive] = useState(null) // { index, el }

  const cols = [[], [], []]
  archive.forEach((p, i) => cols[i % 3].push({ ...p, i }))

  useGSAP(() => {
    gsap.from('.ar-head .line > span', {
      yPercent: 110, duration: 1.4, stagger: 0.08, ease: 'expo.out',
      scrollTrigger: { trigger: '.ar-head', start: 'top 80%' },
    })
    const mm = gsap.matchMedia()
    mm.add('(min-width: 768px)', () => {
      gsap.to('.ar-col:nth-child(2)', { yPercent: -14, ease: 'none',
        scrollTrigger: { trigger: '.ar-grid', start: 'top bottom', end: 'bottom top', scrub: true } })
      gsap.to('.ar-col:nth-child(3)', { yPercent: 6, ease: 'none',
        scrollTrigger: { trigger: '.ar-grid', start: 'top bottom', end: 'bottom top', scrub: true } })
    })
    gsap.utils.toArray('.ar-item').forEach((it) => {
      gsap.fromTo(it.querySelector('.ar-frame'), { clipPath: 'inset(100% 0% 0% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)', duration: 1.4, ease: 'expo.out',
        scrollTrigger: { trigger: it, start: 'top 92%' },
      })
      gsap.fromTo(it.querySelector('img'), { scale: 1.4 }, {
        scale: 1, duration: 1.8, ease: 'expo.out',
        scrollTrigger: { trigger: it, start: 'top 92%' },
      })
    })
  }, { scope: root })

  // Animation de la visionneuse : de la vignette vers le plein écran
  useGSAP(() => {
    if (!active) return
    const p = archive[active.index]
    const r = active.el.getBoundingClientRect()
    const maxW = innerWidth * 0.86, maxH = innerHeight * 0.78
    const ratio = p.w / p.h
    let w = maxW, h = w / ratio
    if (h > maxH) { h = maxH; w = h * ratio }
    const tl = gsap.timeline()
    tl.fromTo('.lb-bg', { opacity: 0 }, { opacity: 1, duration: 0.6 })
      .fromTo('.lb-img', { left: r.left, top: r.top, width: r.width, height: r.height },
        { left: (innerWidth - w) / 2, top: (innerHeight - h) / 2 - 20, width: w, height: h, duration: 1.1, ease: 'expo.inOut' }, 0)
      .from('.lb-meta .line > span', { yPercent: 110, stagger: 0.05, duration: 0.9, ease: 'expo.out' }, 0.7)
  }, { scope: lb, dependencies: [active] })

  const open = (i, e) => {
    getLenis().stop()
    setActive({ index: i, el: e.currentTarget.querySelector('.ar-frame') })
  }

  const close = () => {
    const r = active.el.getBoundingClientRect()
    gsap.timeline({ onComplete: () => { setActive(null); getLenis().start() } })
      .to('.lb-meta', { opacity: 0, duration: 0.3 })
      .to('.lb-img', { left: r.left, top: r.top, width: r.width, height: r.height, duration: 0.9, ease: 'expo.inOut' }, 0)
      .to('.lb-bg', { opacity: 0, duration: 0.5 }, 0.4)
  }

  const step = (d) => {
    const n = (active.index + d + archive.length) % archive.length
    const el = root.current.querySelectorAll('.ar-frame')[[...root.current.querySelectorAll('.ar-item')].findIndex((x) => +x.dataset.i === n)]
    gsap.to('.lb-img', { opacity: 0, duration: 0.25, onComplete: () => {
      setActive({ index: n, el })
      gsap.set('.lb-img', { opacity: 1 })
    } })
  }

  const cur = active && archive[active.index]

  return (
    <section className="archive" id="archive" ref={root}>
      <div className="ar-head">
        <span className="mono line"><span>(04) — Archive</span></span>
        <h2>
          <span className="line"><span>Archive</span></span>
          <span className="line"><span><em>choisie</em><sup>{archive.length}</sup></span></span>
        </h2>
      </div>

      <div className="ar-grid">
        {cols.map((col, c) => (
          <div className="ar-col" key={c}>
            {col.map((p) => (
              <figure className="ar-item" key={p.i} data-i={p.i} data-cursor="Voir" onClick={(e) => open(p.i, e)}>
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

      <div className={`lb${cur ? ' is-open' : ''}`} ref={lb}>
        {cur && (
          <>
            <div className="lb-bg" onClick={close} data-cursor="Fermer" />
            <img className="lb-img" src={cur.src} alt={cur.title} onClick={close} data-cursor="Fermer" />
            <div className="lb-meta mono">
              <span className="line"><span>{String(active.index + 1).padStart(3, '0')} / {String(archive.length).padStart(3, '0')}</span></span>
              <span className="line"><span className="lb-title">{cur.title}</span></span>
              <span className="line"><span>{cur.place}, {cur.year} — {cur.exif}</span></span>
              <span className="lb-nav">
                <button onClick={() => step(-1)}>← Préc.</button>
                <button onClick={close}>Fermer</button>
                <button onClick={() => step(1)}>Suiv. →</button>
              </span>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
