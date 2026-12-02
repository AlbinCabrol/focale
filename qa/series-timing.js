// ─────────────────────────────────────────────────────────────
//  Mesure du rythme de la séquence Séries (dev uniquement)
//    const { timing } = await import('/qa/series-timing.js'); await timing()
//  - rideau : à quelle fraction de l'entrée le centre du titre est découvert,
//    et à quelle distance de sa place il se trouve à cet instant
//  - diaphragme : la dernière photo et son numéro sont-ils entiers à l'écran
//    quand il commence à se fermer ?
//  - continuité de la vitesse horizontale sur toute la séquence
//  - passage de relais à « Faire le point »
// ─────────────────────────────────────────────────────────────
import { run } from './overlap-scan.js'

const { ScrollTrigger, gsap } = window
const settle = () => {
  ScrollTrigger.update()
  for (const st of ScrollTrigger.getAll()) { const tw = st.getTween && st.getTween(); tw && tw.progress(1) }
  gsap.ticker.tick()
}
const inView = (r) => r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight

export async function timing() {
  await run(3000)
  const sp = ScrollTrigger.getById('series'), fp = ScrollTrigger.getById('focus')
  const H = innerHeight, W = innerWidth
  const manifesto = document.querySelector('.manifesto'), h2 = document.querySelector('.sr-intro h2')
  const cards = document.querySelectorAll('.sr-card'), last = cards[cards.length - 1]
  const frame = last.querySelector('.sr-frame'), num = last.querySelector('.sr-num'), inner = document.querySelector('.sr-inner')

  // Rideau
  let revealU = null, offsetAtReveal = null
  for (let u = 0; u <= 1; u += 0.01) {
    window.scrollTo(0, sp.start + u * H); settle()
    const t = h2.getBoundingClientRect(), mb = manifesto.getBoundingClientRect().bottom
    if (mb < (t.top + t.bottom) / 2) { revealU = +u.toFixed(2); break }
  }
  window.scrollTo(0, sp.start + H); settle()
  const restX = h2.getBoundingClientRect().left
  window.scrollTo(0, sp.start + revealU * H); settle()
  offsetAtReveal = Math.round(h2.getBoundingClientRect().left - restX)

  // Vitesse + début du diaphragme
  const v = []; let px = null, irisStart = null
  for (let s = 0; s <= sp.end - sp.start; s += 6) {
    window.scrollTo(0, sp.start + s); settle()
    const x = last.getBoundingClientRect().left
    if (px !== null) v.push((px - x) / 6)
    px = x
    if (irisStart === null && inner.style.clipPath.startsWith('polygon')) irisStart = sp.start + s
  }
  let jump = 0; for (let i = 1; i < v.length; i++) jump = Math.max(jump, Math.abs(v[i] - v[i - 1]))
  window.scrollTo(0, irisStart); settle()
  const fr = frame.getBoundingClientRect(), nr = num.getBoundingClientRect()
  window.scrollTo(0, sp.end - 1); settle()
  const end = frame.getBoundingClientRect()
  window.scrollTo(0, 0); settle()
  return {
    format: `${W}x${H}`,
    rideau: { centreDuTitreDecouvertA: revealU, decalageDuTitreAlors: offsetAtReveal },
    diaphragme: {
      photoEntiereAuDebut: inView(fr), numeroEntierAuDebut: inView(nr),
      ecartAuCentreAuDebut: Math.round((fr.left + fr.right) / 2 - W / 2),
      centreeALaFin: Math.round((end.left + end.right) / 2 - W / 2),
    },
    vitesse: { min: +Math.min(...v).toFixed(3), max: +Math.max(...v).toFixed(3), sautMax: +jump.toFixed(3) },
    focusAuDebutDuDiaphragme: Math.abs(fp.start - irisStart) <= 6,
  }
}
