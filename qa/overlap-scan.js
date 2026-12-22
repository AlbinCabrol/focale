// ─────────────────────────────────────────────────────────────
//  Scanner de chevauchements — outil de QA (dev uniquement)
//
//  Dans la console du site lancé en local (npm run dev) :
//    const { scan } = await import('/qa/overlap-scan.js')
//    await scan()            // parcourt toute la page au format courant
//
//  Pour chaque position de scroll, les animations sont amenées à leur état
//  « posé » (scrubs terminés, révélations jouées), puis on cherche :
//    - texte ∩ texte        (deux textes visibles qui se superposent)
//    - texte ∩ ligne        (filet, barre de progression, bague…)
//    - texte ∩ UI fixe      (nav / HUD) quand le contenu est À L'ARRÊT (section épinglée)
//    - texte coupé par le bord de l'écran (hors piste horizontale des Séries)
//  Fonctionne même onglet masqué : le ticker GSAP est entraîné à la main.
// ─────────────────────────────────────────────────────────────

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const { gsap, ScrollTrigger } = window

// Fait tourner GSAP en temps réel pendant `ms` (rAF peut être gelé si l'onglet est masqué)
export async function run(ms) {
  const end = performance.now() + ms
  while (performance.now() < end) { gsap.ticker.tick(); await sleep(16) }
}

// Termine les scrubs en cours et les révélations déjà déclenchées
function settle() {
  ScrollTrigger.update()
  for (const st of ScrollTrigger.getAll()) {
    const tw = st.getTween && st.getTween()
    if (tw) tw.progress(1)
    if (!st.vars.scrub && st.animation && st.progress > 0 && st.animation.progress() < 1) st.animation.progress(1)
  }
  gsap.ticker.tick()
}

const visible = (el) => {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n)
    if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity < 0.05) return false
    if (n.classList.contains('sr-only')) return false
  }
  return true
}

// Rectangle réellement visible : intersecté avec les ancêtres overflow/clip-path
function clippedRect(el) {
  let r = el.getBoundingClientRect()
  let box = { l: r.left, t: r.top, r: r.right, b: r.bottom }
  for (let n = el.parentElement; n && n !== document.body; n = n.parentElement) {
    const cs = getComputedStyle(n)
    const clips = cs.overflow !== 'visible' || cs.overflowX !== 'visible' || cs.overflowY !== 'visible'
    const cp = cs.clipPath && cs.clipPath !== 'none'
    if (clips || cp) {
      const pr = n.getBoundingClientRect()
      let c = { l: pr.left, t: pr.top, r: pr.right, b: pr.bottom }
      if (cp && cs.clipPath.startsWith('polygon')) {
        const v = (cs.clipPath.match(/-?[\d.]+px/g) || []).map(parseFloat)
        // coordonnées du polygone = repère local AVANT transform → on applique l'échelle de l'élément
        const sx = pr.width / (n.offsetWidth || pr.width), sy = pr.height / (n.offsetHeight || pr.height)
        const xs = v.filter((_, i) => i % 2 === 0).map((x) => x * sx), ys = v.filter((_, i) => i % 2 === 1).map((y) => y * sy)
        if (xs.length) c = { l: pr.left + Math.min(...xs), t: pr.top + Math.min(...ys), r: pr.left + Math.max(...xs), b: pr.top + Math.max(...ys) }
      } else if (cp && cs.clipPath.startsWith('inset')) {
        const p = cs.clipPath.match(/inset\(([^)]*)\)/)[1].split(/\s+/).filter((s) => !s.startsWith('round')).slice(0, 4)
        const val = (s, size) => (s?.endsWith('%') ? (parseFloat(s) / 100) * size : parseFloat(s) || 0)
        const [t, ri = t, b = t, le = ri] = p
        const w = pr.width, h = pr.height
        c = { l: pr.left + val(le, w), t: pr.top + val(t, h), r: pr.right - val(ri, w), b: pr.bottom - val(b, h) }
      }
      box = { l: Math.max(box.l, c.l), t: Math.max(box.t, c.t), r: Math.min(box.r, c.r), b: Math.min(box.b, c.b) }
    }
  }
  return box.r - box.l > 1 && box.b - box.t > 1 ? box : null
}

// Lignes de texte RÉELLES (boîtes de ligne via Range), bornées par les ancêtres qui rognent
// Grands textes (≥ 28 px, interlignage serré) : boîtes d'ENCRE réelles, lettre par
// lettre (jambages/hampes compris), mesurées au canvas → deux lignes dont les
// boîtes se recouvrent mais dont les lettres ne se touchent pas ne sont pas signalées.
const ctx = document.createElement('canvas').getContext('2d')
function inkRects(n, cs) {
  ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`
  const out = [], txt = n.textContent
  for (let i = 0; i < txt.length; i++) {
    if (!txt[i].trim()) continue
    const rg = document.createRange(); rg.setStart(n, i); rg.setEnd(n, i + 1)
    const r = rg.getClientRects()[0]
    if (!r) continue
    const m = ctx.measureText(txt[i])
    const k = r.height / (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent || r.height) // échelle (transforms)
    const base = r.top + m.fontBoundingBoxAscent * k
    out.push({ l: r.left - m.actualBoundingBoxLeft * k, r: r.left + m.actualBoundingBoxRight * k, t: base - m.actualBoundingBoxAscent * k, b: base + m.actualBoundingBoxDescent * k })
  }
  return out
}
function textRects(el) {
  const clip = clippedRect(el)
  if (!clip) return []
  const cs = getComputedStyle(el)
  const big = parseFloat(cs.fontSize) >= 28
  const V = { l: 0, t: 0, r: innerWidth, b: innerHeight }
  const out = []
  for (const n of el.childNodes) {
    if (n.nodeType !== 3 || !n.textContent.trim()) continue
    let rs
    if (big) rs = inkRects(n, cs)
    else { const rg = document.createRange(); rg.selectNodeContents(n); rs = [...rg.getClientRects()].map((r) => ({ l: r.left, t: r.top, r: r.right, b: r.bottom })) }
    for (const r of rs) {
      // borné par les ancêtres qui rognent ET par l'écran
      const b = { l: Math.max(r.l, clip.l, V.l), t: Math.max(r.t, clip.t, V.t), r: Math.min(r.r, clip.r, V.r), b: Math.min(r.b, clip.b, V.b) }
      if (b.r - b.l > 1 && b.b - b.t > 1) out.push(b)
    }
  }
  return out
}

// Un fond opaque (section, image…) recouvre-t-il l'élément en (x, y) ?
const opaque = (n) => n.tagName === 'IMG' || (() => { const c = getComputedStyle(n).backgroundColor.match(/[\d.]+/g); return c && (c.length < 4 || +c[3] > 0.9) && !(c.length >= 4 && +c[3] === 0) })()
function occluded(el, x, y) {
  // UI fixe (toujours au-dessus) ou élément transparent aux pointeurs : non déterminable → visible
  if (el.closest('.nav, .hud') || getComputedStyle(el).pointerEvents === 'none') return false
  for (const n of document.elementsFromPoint(x, y)) {
    if (n === el || el.contains(n)) return false
    if (n.contains(el)) return false
    if (opaque(n)) return true
  }
  return false
}

const label = (el) => {
  const cls = [...el.classList].slice(0, 2).join('.')
  const txt = (el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 24)
  return `${el.tagName.toLowerCase()}${cls ? '.' + cls : ''}${txt ? ` «${txt}»` : ''}`
}

// Atomes de texte : éléments qui portent eux-mêmes du texte visible
function textAtoms() {
  const out = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  const seen = new Set()
  for (let t = walker.nextNode(); t; t = walker.nextNode()) {
    if (!t.textContent.trim()) continue
    const el = t.parentElement
    if (!el || seen.has(el)) continue
    if (el.closest('.pl, .lb, .cursor-ring, .sr-only, script, style, title')) continue
    seen.add(el)
    out.push(el)
  }
  return out
}

// Lignes : filets fins (≤ 2 px) + bordures significatives
function lineAtoms() {
  const out = []
  for (const el of document.querySelectorAll('.sr-progress, .hud-bar, .fc-ring')) {
    const r = el.getBoundingClientRect()
    out.push({ el, name: label(el), fixed: !!el.closest('.hud'), rect: { l: r.left, t: r.top, r: r.right, b: r.top + 1 } })
  }
  return out
}

const inter = (a, b) => {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l)
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t)
  return w > 2 && h > 0.5 ? w * Math.max(h, 1) : 0
}

export async function scan({ steps = 90, warm = 7000 } = {}) {
  const W = innerWidth, H = innerHeight
  window.scrollTo(0, 0)
  await run(warm) // intro + hero
  const max = document.documentElement.scrollHeight - H
  const issues = new Map()
  const add = (kind, a, b, y) => {
    const key = `${kind}|${a}|${b}`
    const it = issues.get(key) || { kind, a, b, first: Math.round(y), count: 0 }
    it.count++; issues.set(key, it)
  }
  const pins = ScrollTrigger.getAll().filter((s) => s.pin)

  for (let i = 0; i <= steps; i++) {
    const y = Math.round((max * i) / steps)
    window.scrollTo(0, y); settle()
    const restPins = pins.filter((p) => p.isActive).map((p) => p.pin)
    // sections collées en CSS (position: sticky) : Envol, La lumière
    const stuck = [...document.querySelectorAll('[data-sticky]')].filter((s) => {
      const r = s.parentElement.getBoundingClientRect()
      return r.top < -1 && r.bottom > H + 1
    })
    const atRest = (el) => [...restPins, ...stuck].some((pin) => pin.contains(el)) || (y < H * 0.05 && !!el.closest('.hero'))
    const texts = textAtoms().filter(visible).map((el) => ({ el, name: label(el), fixed: !!el.closest('.nav, .hud'), rest: false, rects: textRects(el) }))
      .map((a) => ({ ...a, rest: a.fixed || atRest(a.el), rects: a.rects.filter((r) => r.b > 0 && r.t < H && r.r > 0 && r.l < W) }))
      .filter((a) => a.rects.length)
    const lines = lineAtoms().filter((l) => visible(l.el) && l.rect.t > 0 && l.rect.t < H)

    const hit = (A, B, rA, rB) => {
      const w = Math.min(rA.r, rB.r) - Math.max(rA.l, rB.l), h = Math.min(rA.b, rB.b) - Math.max(rA.t, rB.t)
      if (w <= 2 || h <= 1) return false
      const x = (Math.max(rA.l, rB.l) + Math.min(rA.r, rB.r)) / 2, yy = (Math.max(rA.t, rB.t) + Math.min(rA.b, rB.b)) / 2
      return !occluded(A.el, x, yy) && (!B.el || !occluded(B.el, x, yy))
    }
    for (let a = 0; a < texts.length; a++) {
      const A = texts[a]
      // bord de l'écran (la piste horizontale des Séries défile volontairement hors champ)
      if (!A.fixed && !A.el.closest('.sr-track, .fc-l, .fc-r, .flight__track, .hero-title') && (() => { const c = clippedRect(A.el); return c && (c.l < -1 || c.r > W + 1) })()) add('coupé par le bord', A.name, '', y)
      for (let b = a + 1; b < texts.length; b++) {
        const B = texts[b]
        if (A.el.contains(B.el) || B.el.contains(A.el)) continue
        if (A.fixed && B.fixed) continue
        if ((A.fixed || B.fixed) && !(A.rest && B.rest)) continue // le contenu DÉFILE sous la nav/le HUD : normal
        if (A.rects.some((rA) => B.rects.some((rB) => hit(A, B, rA, rB)))) add(A.fixed || B.fixed ? 'texte ∩ UI fixe (à l\x27arrêt)' : 'texte ∩ texte', A.name, B.name, y)
      }
      for (const L of lines) {
        if (A.fixed && L.fixed) continue
        if (L.fixed && !A.rest) continue
        if (L.el.contains(A.el)) continue
        if (A.rects.some((rA) => hit(A, L, rA, L.rect))) add('texte ∩ ligne', A.name, L.name, y)
      }
    }
  }
  window.scrollTo(0, 0); settle()
  return { format: `${W}x${H}`, problemes: [...issues.values()].sort((p, q) => q.count - p.count) }
}
