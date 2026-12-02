// ─────────────────────────────────────────────────────────────
//  Mouchard des révélations de TEXTE — outil de QA (dev uniquement)
//
//    const T = await import('/qa/text-reveal.js')
//    T.start()                 // installe l'échantillonneur (à chaque tick GSAP)
//    await T.tour()            // intro + scroll aller-retour + refresh (polices/load)
//    // … éventuellement : resize_window (rotation iPad), puis await T.tour({ intro: false })
//    T.report()                // compteurs par groupe de textes
//
//  Pour chaque élément de texte masqué au départ, on suit son « taux de masquage »
//  h ∈ [0, 1] (1 = caché derrière son masque, 0 = posé) et on compte :
//    - departs   : h quitte l'état caché (une révélation démarre)
//    - rejoue    : h repasse au-dessus de 0,5 APRÈS avoir été posé (double lecture)
//    - recul     : h remonte de > 2 % pendant une révélation (saccade, retour en arrière)
//    - saut      : h baisse de > 60 % en un tick (posé sans animation)
//    - recree    : le nœud DOM a été remplacé (redécoupage, re-rendu React)
//    - horsEcran : la révélation démarre alors que le masque n'est pas dans l'écran
//    - finHorsEcran : … et se termine sans avoir été vue
//  Fonctionne onglet masqué : le ticker GSAP est entraîné à la main (run()).
// ─────────────────────────────────────────────────────────────
import { run } from './overlap-scan.js'

const { gsap, ScrollTrigger } = window
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

// [nom, sélecteur, mesure] — y : yPercent/y (montée derrière un masque),
// c : clip-path inset (haut), o : opacité, n : compteur numérique (textContent)
export const GROUPS = [
  ['hero lettres', '.hero-char', 'y'],
  ['hero fondus', '.hero-fade', 'o'],
  ['nav', '.nav > *', 'y'],
  ['manifeste label', '.mf-label > *', 'y'],
  ['séries titre', '.sr-intro .line > span', 'y'],
  ['séries légendes', '.sr-meta .line > span', 'y'],
  ['archive titre', '.ar-head .line > span', 'y'],
  ['à propos (SplitText)', '.ab-text p > * > *', 'y'],
  ['chiffres', '.ab-stat b', 'n'],
  ['contact', '.ft-cta .line > span', 'y'],
  ['visionneuse', '.lb-meta .line > span', 'y'],
  ['vignettes archive', '.ar-frame', 'c'],
]

let S = null

const finals = new WeakMap()
function hidden(el, kind) {
  if (kind === 'c') { const m = (el.style.clipPath || '').match(/inset\(([\d.]+)%/); return m ? +m[1] / 100 : 0 }
  if (kind === 'o') return 1 - +gsap.getProperty(el, 'opacity')
  if (kind === 'n') {
    const v = parseFloat(el.textContent) || 0
    const f = finals.get(el) ?? +el.dataset.final ?? v
    return f ? 1 - v / f : 0
  }
  const yp = Math.abs(+gsap.getProperty(el, 'yPercent') || 0) / 100
  const h = el.offsetHeight || 1
  const y = Math.abs(+gsap.getProperty(el, 'y') || 0) / h
  return Math.min(1, yp + y)
}

// part du masque (parent) réellement dans l'écran
function onScreen(el) {
  const r = (el.parentElement || el).getBoundingClientRect()
  const vis = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)
  return r.height ? Math.max(0, vis) / r.height : 0
}

function sample() {
  const t = performance.now() - S.t0
  for (const [name, sel, kind] of GROUPS) {
    document.querySelectorAll(sel).forEach((el, i) => {
      const key = `${name}#${el.closest("[data-i]")?.dataset.i ?? i}` // vignettes : index de la photo (elles changent de colonne)
      let s = S.els.get(key)
      const h = hidden(el, kind)
      if (!s) {
        s = { name, key, node: el, h, shown: h < 0.02, revealing: false, ev: [] }
        S.els.set(key, s)
        return
      }
      const ev = (type, extra) => { s.ev.push({ type, t: Math.round(t), y: Math.round(scrollY), ...extra }); S.log.push(`${Math.round(t)}ms y=${Math.round(scrollY)} ${type} ${key} ${(el.textContent || '').trim().slice(0, 16)}`) }
      if (s.node !== el) { ev('recree'); s.node = el }
      const d = h - s.h
      if (s.h >= 0.98 && h < 0.98) { ev('depart', { vu: +onScreen(el).toFixed(2) }); s.revealing = true; s.seen = onScreen(el) > 0.5 }
      if (s.revealing) {
        if (d > 0.02 && h > 0.02) ev('recul', { de: +s.h.toFixed(2), a: +h.toFixed(2) })
        if (onScreen(el) > 0.5) s.seen = true
        if (h < 0.02) { s.revealing = false; if (!s.seen) ev('finHorsEcran') }
      }
      if (-d > 0.6) ev('saut', { de: +s.h.toFixed(2), a: +h.toFixed(2) })
      if (s.shown && h > 0.5) { ev('rejoue'); s.shown = false }
      if (h < 0.02) s.shown = true
      s.h = h
    })
  }
}

export function start() {
  stop()
  // valeur finale des compteurs : data-final si présent
  // (le from() a déjà écrit 0 : valeurs de src/components/About.jsx en secours)
  document.querySelectorAll('.ab-stat b').forEach((b, i) => finals.set(b, +b.dataset.final || [42, 31, 12][i]))
  S = { t0: performance.now(), els: new Map(), log: [] }
  gsap.ticker.add(sample)
  sample()
  return 'ok'
}
export function stop() { gsap.ticker.remove(sample) }

// Scroll réaliste : `speed` px/s, ticks de 16 ms, pauses d'un écran à l'autre
async function scrollTo(target, speed = 1600) {
  const y0 = scrollY, dist = target - y0, n = Math.max(1, Math.round(Math.abs(dist) / (speed / 60)))
  for (let i = 1; i <= n; i++) {
    window.scrollTo(0, y0 + (dist * i) / n)
    ScrollTrigger.update(); gsap.ticker.tick(); await sleep(16)
  }
}

export async function tour({ intro = true, introMs = 7000, refreshes = true, pause = 900 } = {}) {
  if (intro) await run(introMs)
  const H = innerHeight
  const max = () => document.documentElement.scrollHeight - H
  // descente écran par écran (avec un refresh « polices / load » au milieu de la page)
  let k = 0
  for (let y = 0; y < max(); y += H * 0.8) {
    await scrollTo(Math.min(max(), y + H * 0.8))
    await run(pause)
    if (refreshes && ++k % 4 === 0) { ScrollTrigger.refresh(); await run(300) }
  }
  await run(2500)
  // remontée rapide puis redescente : rien ne doit se rejouer
  await scrollTo(0, 6000); await run(600)
  if (refreshes) { ScrollTrigger.refresh(); await run(300) }
  await scrollTo(max(), 6000); await run(2500)
  return report()
}

export function report() {
  const by = {}
  for (const s of S.els.values()) {
    const g = (by[s.name] ||= { elements: 0, departs: 0, rejoue: 0, recul: 0, saut: 0, recree: 0, horsEcran: 0, finHorsEcran: 0, encoreCache: 0 })
    g.elements++
    for (const e of s.ev) {
      if (e.type === 'depart') { g.departs++; if (e.vu < 0.5) g.horsEcran++ } else g[e.type]++
    }
    if (s.h > 0.5 && !s.name.startsWith('visionneuse')) g.encoreCache++
  }
  return { format: `${innerWidth}x${innerHeight}`, groupes: by, journal: S.log.filter((l) => !/ depart /.test(l)).slice(0, 60) }
}

// Détail des événements d'un groupe :  T.detail('séries titre')
export function detail(name) {
  return [...S.els.values()].filter((s) => s.name === name).map((s) => ({ key: s.key, h: +s.h.toFixed(2), ev: s.ev }))
}

// rAF gelé (panneau de prévisualisation masqué) ?
const hiddenPane = () => new Promise((r) => { let f = 0; parent.requestAnimationFrame(() => (f = 1)); setTimeout(() => r(!f), 100) }) // rAF natif (le harnais le remplace dans l'iframe)

// Rotation / redimensionnement en pleine page (harnais qa/realtime.html uniquement :
// c'est l'iframe qui change de taille). Pour chaque section `at` (sélecteur), on s'y
// place, on enchaîne les formats `sizes`, puis on redescend : rien ne doit se rejouer.
export async function rotate({ sizes = [[820, 1180], [1180, 820]], at = ['.series', '.archive', '.about', '.footer'] } = {}) {
  if (!parent.resize) throw new Error('ouvrir /qa/realtime.html')
  const hidden0 = hiddenPane()
  for (const sel of at) {
    const sec = document.querySelector(sel)
    const y = sel === '.series' ? ScrollTrigger.getById('series').start + innerHeight * 1.3 : sec.getBoundingClientRect().top + scrollY + innerHeight * 0.2
    await scrollTo(y, 6000); await run(1800)
    for (const [w, h] of sizes) {
      parent.resize(w, h)
      // panneau masqué : le navigateur n'émet ni resize, ni change (matchMedia), ni
      // ResizeObserver → on les simule (SplitText redécoupe sur loadingdone comme sur RO)
      if (await hidden0) { dispatchEvent(new Event('resize')); dispatchEvent(new Event('orientationchange')); document.fonts.dispatchEvent(new Event('loadingdone')) }
      await run(1600)
    }
  }
  const max = () => document.documentElement.scrollHeight - innerHeight
  await scrollTo(0, 6000); await run(400)
  await scrollTo(max(), 4000); await run(2000)
  return report()
}

// Polices qui finissent de charger (Google Fonts, display=swap) pendant la visite :
// SplitText (autoSplit) redécoupe à chaque 'loadingdone'. Simulé à deux moments :
// À propos déjà révélé, puis en pleine révélation.
export async function fontsLate() {
  const about = document.querySelector('.about')
  const top = about.getBoundingClientRect().top + scrollY
  await scrollTo(top - innerHeight * 0.1, 6000); await run(2500)
  document.fonts.dispatchEvent(new Event('loadingdone')); await run(1500)
  await scrollTo(top - innerHeight * 1.5, 8000); await run(300)
  ScrollTrigger.refresh(); await run(300)
  return report()
}

// Masques qui rognent les glyphes UNE FOIS le texte posé (jambages, hampes, débord
// des italiques serif) :  await T.clipCheck()   → px d'encre coupés par masque.
// Toutes les révélations sont d'abord amenées à leur fin.
export async function clipCheck() {
  for (const t of gsap.globalTimeline.getChildren(true, true, false)) if (!t.scrollTrigger?.vars.scrub && t.progress() < 1 && !t.vars.repeat) t.progress(1)
  gsap.ticker.tick()
  const cv = document.createElement('canvas').getContext('2d')
  const masks = new Set()
  for (const sel of ['.line', '.hero-char-wrap', '.ft-char-wrap', '.mf-label', '.ab-text p > *']) document.querySelectorAll(sel).forEach((m) => masks.add(m))
  const out = []
  for (const m of masks) {
    const cp = getComputedStyle(m).clipPath !== 'none' // masques en clip-path : seul le bord bas coupe (cf. styles.css)
    if ((getComputedStyle(m).overflow === 'visible' && !cp) || m.closest('.sr-only, .lb')) continue
    const mr = m.getBoundingClientRect()
    let cut = { haut: 0, bas: 0, gauche: 0, droite: 0 }
    const walker = document.createTreeWalker(m, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const cs = getComputedStyle(n.parentElement)
      cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
      const txt = n.textContent
      for (let i = 0; i < txt.length; i++) {
        if (!txt[i].trim()) continue
        const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1)
        const r = rg.getClientRects()[0]; if (!r) continue
        const k = cv.measureText(txt[i])
        const base = r.top + k.fontBoundingBoxAscent * (r.height / (k.fontBoundingBoxAscent + k.fontBoundingBoxDescent))
        const ink = { t: base - k.actualBoundingBoxAscent, b: base + k.actualBoundingBoxDescent, l: r.left - k.actualBoundingBoxLeft, r: r.left + k.actualBoundingBoxRight }
        cut = { haut: Math.max(cut.haut, mr.top - ink.t), bas: Math.max(cut.bas, ink.b - mr.bottom), gauche: Math.max(cut.gauche, mr.left - ink.l), droite: Math.max(cut.droite, ink.r - mr.right) }
      }
    }
    if (cp) cut = { haut: 0, bas: cut.bas, gauche: 0, droite: 0 }
    const worst = Math.max(...Object.values(cut))
    if (worst > 0.5) out.push({ masque: (m.className || m.parentElement.className) + ' «' + m.textContent.trim().slice(0, 22) + '»', ...Object.fromEntries(Object.entries(cut).map(([a, v]) => [a, Math.max(0, Math.round(v * 10) / 10)])) })
  }
  return { format: `${innerWidth}x${innerHeight}`, rognes: out }
}
