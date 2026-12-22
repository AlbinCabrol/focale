// ─────────────────────────────────────────────────────────────
//  Traversée (Dive), Bestiaire, mur final et clôture (Lantern) — outil de QA (dev uniquement)
//
//    const S = await import('/qa/scenes.js')
//    await S.check()    // couverture de l'écran, mur rangé, continuité des mouvements
//    await S.reading()  // Bestiaire : défilement pendant lequel chaque espèce est entièrement lisible
//    await S.grid()     // Archive : aucune photo seule en bas de la grille
//    await S.fps()      // fluidité réelle (panneau VISIBLE) : durée des images pendant un défilement
//
//  - rideau    : quand les Séries s'épinglent, la dernière photo couvre tout l'écran ; puis son
//                bord accélère sans à-coup (px de scroll par px de scroll)
//  - relais    : la lanterne du recul tombe pile à sa place dans le mur (écart en px)
//  - mur       : toutes les photos entières, entre le menu et le HUD, sans se toucher
//  - clôture   : à la fin de la page, lanterne et « Focale » entières, sans se toucher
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
  const wallY = wall.start + (wall.end - wall.start) * (5.1 / 8.3) // SCENE / (SCENE + CLOSING), Lantern.jsx

  go(series.start)
  const cover = last.getBoundingClientRect()
  // Bord du rideau : vitesse à chaque pas, et plus grand saut de vitesse
  const curtain = $('.dive__stage'), speeds = []
  let edge = null
  for (let y = series.start - 24; y < series.start + H * 0.6; y += 4) {
    go(y)
    const b = curtain.getBoundingClientRect().bottom
    if (edge !== null) speeds.push((edge - b) / 4)
    edge = b
  }
  const curtainJump = Math.max(...speeds.slice(1).map((v, i) => Math.abs(v - speeds[i])))
  const aCoups = { traversee: jerk(last, H * 1.2, series.start + H * 0.9), recul: jerk(plane, wall.start + (wallY - wall.start) * 0.65, wallY), cloture: jerk(plane, wallY, wall.end) }

  go(wallY)
  const p = plane.getBoundingClientRect()
  const tiles = [...document.querySelectorAll('.lantern__tile')].map((t) => t.getBoundingClientRect())
  const all = [p, ...tiles]
  const row = tiles.filter((t) => Math.abs(t.top - p.top) < 2)
  let touching = 0
  all.forEach((a, i) => all.slice(i + 1).forEach((b) => {
    if (a.left < b.right + 3 && b.left < a.right + 3 && a.top < b.bottom + 3 && b.top < a.bottom + 3) touching++
  }))
  const nav = $('.nav-logo').getBoundingClientRect(), hud = $('.hud').getBoundingClientRect()
  const lit = tiles.length && [...document.querySelectorAll('.lantern__tile')].every((t) => +t.style.opacity === 1)

  // Clôture : boîte de l'hexagone (dans le repère de la photo) ramenée à l'écran
  go(wall.end)
  const q = plane.getBoundingClientRect(), scale = q.width / plane.offsetWidth
  const pts = plane.style.clipPath.match(/[-\d.]+px/g).map(parseFloat)
  const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2)
  const hex = { left: q.left + Math.min(...xs) * scale, right: q.left + Math.max(...xs) * scale, top: q.top + Math.min(...ys) * scale, bottom: q.top + Math.max(...ys) * scale }
  const letters = [...document.querySelectorAll('.lantern__letter')].map((l) => l.getBoundingClientRect())
  const wordBox = $('.lantern__word').getBoundingClientRect()

  const res = {
    format: `${W}x${H}`,
    rideauCouvre: cover.left <= 0 && cover.top <= 0 && cover.right >= W && cover.bottom >= H,
    rideauSaut: round(curtainJump, 3),
    relaisLanterne: round(Math.max(Math.abs(p.top - row[0].top), Math.abs(p.height - row[0].height)), 2),
    mur: {
      photos: all.length, seTouchent: touching,
      sousLeMenu: round(Math.min(...all.map((r) => r.top)) - nav.bottom),
      surLeHud: round(hud.top - Math.max(...all.map((r) => r.bottom))),
      margeCote: round(Math.min(...all.map((r) => Math.min(r.left, W - r.right)))),
      eclairees: lit,
    },
    cloture: {
      finDePage: round(document.documentElement.scrollHeight - H - wall.end),
      hexagone: Object.values(hex).map((v) => round(v, 0)),
      sousLeMenu: round(hex.top - nav.bottom), surLeMot: round(wordBox.top - hex.bottom),
      photoCouvreHexagone: q.left <= hex.left + 1 && q.right >= hex.right - 1 && q.top <= hex.top + 1 && q.bottom >= hex.bottom - 1,
      motDansLEcran: Math.min(...letters.map((r) => r.left)) >= 0 && Math.max(...letters.map((r) => r.right)) <= W,
      lettresPosees: [...document.querySelectorAll('.lantern__letter')].every((l) => new DOMMatrix(getComputedStyle(l).transform).f === 0),
    },
    aCoups,
    debordement: document.documentElement.scrollWidth > innerWidth,
  }
  go(0)
  return res
}

// Bestiaire : pour chaque espèce, longueur de défilement (px, et en hauteurs d'écran) où le
// nom, la légende et la photo sont entièrement visibles EN MÊME TEMPS
export async function reading({ step = 6 } = {}) {
  await run(500)
  const body = $('.bestiary__body'), H = innerHeight
  const rows = [...document.querySelectorAll('.bestiary__row')], layers = [...document.querySelectorAll('.bestiary__layer')]
  const top = body.getBoundingClientRect().top + scrollY
  const seen = rows.map(() => 0)
  for (let y = top - H * 0.8; y <= top + body.offsetHeight - H; y += step) {
    go(y)
    rows.forEach((row, i) => {
      const name = +getComputedStyle(row.querySelector('.bestiary__name')).opacity
      const note = +getComputedStyle(row.querySelector('.bestiary__note')).opacity
      const open = (l) => { const c = getComputedStyle(l).clipPath; return c === 'none' || parseFloat(c.slice(6)) < 1 }
      const photo = open(layers[i]) && (i === layers.length - 1 || parseFloat(getComputedStyle(layers[i + 1]).clipPath.slice(6)) > 99)
      if (name > 0.97 && note > 0.97 && photo) seen[i] += step
    })
  }
  go(0)
  return { format: `${document.documentElement.clientWidth}x${H}`, px: seen, ecrans: seen.map((s) => round(s / H, 2)) }
}

// Archive : la dernière photo de chaque colonne, telle qu'on la voit quand le bas de la grille
// est au milieu de l'écran (les colonnes glissent, leur écart dépend du défilement).
// partage : part de la photo la plus basse qui a des voisines à côté d'elle, dans CHAQUE
// autre colonne (1 = toute sa hauteur ; 0 = elle est seule)
export async function grid() {
  await run(500)
  const el = $('.ar-grid'), H = innerHeight
  go(el.getBoundingClientRect().bottom + scrollY - H * 0.6)
  const last = [...document.querySelectorAll('.ar-col')].map((c) => c.lastElementChild.querySelector('.ar-frame').getBoundingClientRect())
  const low = last.reduce((a, b) => (b.bottom > a.bottom ? b : a))
  const shared = last.filter((r) => r !== low).map((r) => Math.max(0, Math.min(r.bottom, low.bottom) - Math.max(r.top, low.top)) / low.height)
  const res = {
    format: `${document.documentElement.clientWidth}x${H}`, photos: document.querySelectorAll('.ar-item').length,
    colonnes: last.length, partage: round(Math.min(...shared), 2),
    ecartDesBas: round((Math.max(...last.map((r) => r.bottom)) - Math.min(...last.map((r) => r.bottom))) / H, 2),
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
