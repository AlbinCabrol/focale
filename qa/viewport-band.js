// ─────────────────────────────────────────────────────────────
//  Bande sous les barres de Safari — outil de QA (dev uniquement)
//
//    const { band } = await import('/qa/viewport-band.js')
//    await band()                       // petite fenêtre = 89 % de la fenêtre
//    await band({ small: 759 })         // ex. iPhone 393×852 : svh ≈ 759
//    await band({ legacy: true })       // reproduit l'ancien CSS (sections en 100svh)
//
//  Safari iOS dessine la page SOUS ses barres translucides / flottantes : la zone
//  visible fait 100lvh alors que 100svh (« petite fenêtre ») s'arrête au-dessus
//  de la barre du bas. Le navigateur de bureau ne sait pas le reproduire
//  (svh = lvh = innerHeight) : on force donc --svh / --lvh (styles.css) à
//  « petite » / « grande » fenêtre, la fenêtre réelle jouant la grande.
//
//  Puis, de l'entrée des Séries à la fin de « Faire le point », à chaque pas de
//  scroll, on regarde ce qui est PEINT dans la bande [small, innerHeight] :
//  pendant un épinglage, ce doit être la section épinglée (ou la Traversée
//  pendant le rideau) — jamais le fond de page ni le contenu suivant qui défile.
// ─────────────────────────────────────────────────────────────
import { run } from './overlap-scan.js'

const { gsap, ScrollTrigger } = window

const settle = () => {
  ScrollTrigger.update()
  for (const st of ScrollTrigger.getAll()) { const tw = st.getTween && st.getTween(); tw && tw.progress(1) }
  gsap.ticker.tick()
}

// Premier élément qui peint réellement au point (les calques transparents,
// comme .series pendant le diaphragme, laissent voir ce qui est dessous)
const painter = (x, y) => {
  for (const el of document.elementsFromPoint(x, y)) {
    if (el.tagName === 'IMG' || el.tagName === 'svg') return el
    const cs = getComputedStyle(el)
    const bg = cs.backgroundColor
    if (cs.backgroundImage !== 'none') return el
    if (bg && bg !== 'transparent' && !/rgba\([^)]*,\s*0\)$/.test(bg)) return el
  }
  return document.documentElement
}
const label = (el) => {
  const sec = el.closest('.series, .focus, .dive, .bestiary, .flight, .archive, .lantern, .hero')
  return (sec ? sec.classList[0] : el.tagName.toLowerCase()) + (sec && sec !== el ? ' > ' + (el.className || el.tagName.toLowerCase()) : '')
}

export async function band({ small = Math.round(innerHeight * 0.89), legacy = false, step = 8 } = {}) {
  const L = innerHeight, W = document.documentElement.clientWidth // hors barre de défilement (bureau)
  if (small > L - 4) throw new Error(`petite fenêtre (${small}) ≥ fenêtre (${L}) : aucune bande à vérifier`)
  const css = document.createElement('style')
  css.textContent = `:root { --svh: ${small}px !important; --lvh: ${L}px !important; }` + (legacy
    ? `.series, .focus { height: ${small}px !important; } .series-wrap { margin-top: -${2 * small}px !important; } .focus-wrap { margin-top: -${2 * small}px !important; }`
    : '')
  document.head.appendChild(css)
  try {
    ScrollTrigger.refresh(); await run(600)
    const sp = ScrollTrigger.getById('series'), fp = ScrollTrigger.getById('focus')
    const leaks = {}, samples = []
    let checked = 0
    for (let y = sp.start; y <= fp.end; y += step) {
      window.scrollTo(0, y); settle()
      const seriesPinned = y >= sp.start && y <= sp.end, focusPinned = y >= fp.start && y <= fp.end
      if (!seriesPinned && !focusPinned) continue
      for (const by of [small + 2, (small + L) / 2, L - 2]) {
        for (const bx of [4, W / 2, W - 4]) {
          checked++
          const el = painter(bx, by)
          const ok = (seriesPinned && el.closest('.series')) || (focusPinned && el.closest('.focus')) ||
            (seriesPinned && y < sp.start + small && el.closest('.dive')) // rideau
          if (ok) continue
          const k = label(el)
          leaks[k] = (leaks[k] || 0) + 1
          if (samples.length < 8) samples.push({ scroll: Math.round(y - sp.start), y: Math.round(by), x: Math.round(bx), voit: k })
        }
      }
    }
    // Cohérence JS ↔ CSS : Focus doit s'épingler au début du diaphragme
    const inner = document.querySelector('.sr-inner')
    let irisStart = null
    for (let y = sp.start; y <= sp.end; y += 4) {
      window.scrollTo(0, y); settle()
      if (inner.style.clipPath.startsWith('polygon')) { irisStart = y; break }
    }
    const series = document.querySelector('.series').getBoundingClientRect()
    const focus = document.querySelector('.focus').getBoundingClientRect()
    window.scrollTo(0, 0); settle()
    return {
      format: `${W}x${L}`, petiteFenetre: small, legacy,
      hauteurs: { series: Math.round(series.height), focus: Math.round(focus.height) },
      pointsVerifies: checked,
      fuites: Object.values(leaks).reduce((a, b) => a + b, 0), parElement: leaks, exemples: samples,
      focusEpingleAuDebutDuDiaphragme: irisStart !== null && Math.abs(fp.start - irisStart) <= 6,
      ecartFocusDiaphragme: irisStart === null ? null : Math.round(fp.start - irisStart),
    }
  } finally {
    css.remove(); ScrollTrigger.refresh()
  }
}
