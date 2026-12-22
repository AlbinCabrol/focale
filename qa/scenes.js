// ─────────────────────────────────────────────────────────────
//  Traversée (Dive) et mur final (Lantern) — outil de QA (dev uniquement)
//
//    const S = await import('/qa/scenes.js')
//    await S.check()    // couverture de l'écran, mur rangé, continuité des mouvements
//    await S.fps()      // fluidité réelle (panneau VISIBLE) : durée des images pendant un défilement
//
//  - rideau    : quand les Séries s'épinglent, la dernière photo couvre tout l'écran
//  - relais    : la lanterne du recul tombe pile à sa place dans le mur (écart en px)
//  - mur       : toutes les photos entières, entre le menu et le HUD, sans se toucher
//  - à-coups   : plus grand changement de vitesse entre deux pas de scroll (en % de taille)
// ─────────────────────────────────────────────────────────────
import { run } from './overlap-scan.js'

const { gsap, ScrollTrigger } = window
const settle = () => {
  ScrollTrigger.update()
  for (const st of ScrollTrigger.getAll()) { const tw = st.getTween && st.getTween(); tw && tw.progress(1) }
  gsap.ticker.tick()
}
const go = (y) => { window.scrollTo(0, y); settle() }
const $ = (s) => document.querySelector(s)
const round = (v, n = 1) => +v.toFixed(n)

// Plus grande variation de vitesse (seconde différence du log de l'échelle) sur un trajet
function jerk(el, from, to, step = 8) {
  const k = []
  for (let y = from; y <= to; y += step) { go(y); k.push(Math.log(el.getBoundingClientRect().width || 1)) }
  let worst = 0
  for (let i = 2; i < k.length; i++) worst = Math.max(worst, Math.abs(k[i] - 2 * k[i - 1] + k[i - 2]))
  return round(worst * 100, 3)
}

export async function check() {
  await run(500)
  const W = document.documentElement.clientWidth, H = innerHeight
  const series = ScrollTrigger.getById('series')
  const last = $('.dive__photo--last'), plane = $('.lantern__plane')
  const wall = ScrollTrigger.getAll().find((s) => s.trigger === $('.lantern'))

  go(series.start)
  const cover = last.getBoundingClientRect()
  const aCoups = { traversee: jerk(last, H * 1.2, series.start + H * 0.9), recul: jerk(plane, wall.start + (wall.end - wall.start) * 0.4, wall.end) }

  go(wall.end)
  const p = plane.getBoundingClientRect()
  const tiles = [...document.querySelectorAll('.lantern__tile')].map((t) => t.getBoundingClientRect())
  const all = [p, ...tiles]
  const row = tiles.filter((t) => Math.abs(t.top - p.top) < 2)
  let touching = 0
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    if (a.left < b.right + 3 && b.left < a.right + 3 && a.top < b.bottom + 3 && b.top < a.bottom + 3) touching++
  }))
  const nav = $('.nav-logo').getBoundingClientRect(), hud = $('.hud').getBoundingClientRect()
  const res = {
    format: `${W}x${H}`,
    rideauCouvre: cover.left <= 0 && cover.top <= 0 && cover.right >= W && cover.bottom >= H,
    relaisLanterne: round(Math.max(Math.abs(p.top - row[0].top), Math.abs(p.height - row[0].height)), 2),
    mur: {
      photos: all.length, seTouchent: touching,
      sousLeMenu: round(Math.min(...all.map((r) => r.top)) - nav.bottom),
      surLeHud: round(hud.top - Math.max(...all.map((r) => r.bottom))),
      margeCote: round(Math.min(...all.map((r) => Math.min(r.left, W - r.right)))),
      eclairees: [...document.querySelectorAll('.lantern__tile')].every((t) => +t.style.opacity === 1),
    },
    aCoups,
    debordement: document.documentElement.scrollWidth > innerWidth,
  }
  go(0)
  return res
}

// Défilement continu à vitesse constante, une mesure par image affichée
export async function fps({ from = 0, to = document.documentElement.scrollHeight - innerHeight, speed = 1400 } = {}) {
  const frames = []
  await new Promise((done) => {
    let y = from, t0 = null
    const tick = (t) => {
      if (t0 !== null) { const dt = t - t0; frames.push([dt, Math.round(y)]); y += (speed * dt) / 1000 }
      t0 = t
      window.scrollTo(0, y)
      if (y < to) requestAnimationFrame(tick); else done()
    }
    requestAnimationFrame(tick)
  })
  const d = frames.map((f) => f[0]).sort((a, b) => a - b)
  return {
    images: d.length, mediane: round(d[d.length >> 1]), p95: round(d[Math.floor(d.length * 0.95)]), max: round(d[d.length - 1]),
    lentes: frames.filter((f) => f[0] > 34).map((f) => ({ ms: round(f[0]), y: f[1] })).slice(0, 12),
  }
}
