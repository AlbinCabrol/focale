// ─────────────────────────────────────────────────────────────
//  Visionneuse de l'archive — outil de QA (dev uniquement)
//
//    const L = await import('/qa/lightbox.js')
//    await L.check()                 // tous les scénarios ; chaque ligne doit être ok: true
//
//  Rotation (à faire en deux temps, avec un redimensionnement entre les deux) :
//    await L.openAt(5)  →  tourner / redimensionner la fenêtre  →  await L.closeAndMeasure()
//
//  Fonctionne onglet masqué : le ticker GSAP est entraîné à la main (run()).
// ─────────────────────────────────────────────────────────────
import { run } from './overlap-scan.js'

const $ = (s) => document.querySelector(s)
const buttons = () => [...document.querySelectorAll('.lb-nav button')] // Préc., Fermer, Suiv.
const key = (k, more = {}) => (document.activeElement || window).dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more }))
const isOpen = () => $('.lb').classList.contains('is-open')
const stopped = () => document.documentElement.classList.contains('lenis-stopped')
const current = () => (isOpen() ? +$('.lb-meta .idx').textContent - 1 : null)
const frameOf = (i) => $(`.ar-item[data-i="${i}"] .ar-frame`)
const rect = (el) => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round) }
const near = (a, b, tol = 3) => a.every((v, k) => Math.abs(v - b[k]) <= tol)

export async function openAt(i) {
  const f = frameOf(i)
  window.scrollTo(0, scrollY + f.getBoundingClientRect().top - innerHeight * 0.3)
  window.ScrollTrigger.update()
  await run(1900) // apparition de la vignette
  f.closest('.ar-item').focus({ preventScroll: true })
  f.closest('.ar-item').click()
  await run(1400)
}

// Ferme et suit l'image jusqu'à sa disparition : où s'est-elle posée ?
export async function closeAndMeasure() {
  const i = current()
  buttons()[1].click()
  let last = null
  const end = performance.now() + 2500
  while (isOpen() && performance.now() < end) {
    const img = $('.lb-img')
    if (img) last = rect(img)
    await run(16)
  }
  const thumb = rect(frameOf(i))
  await run(60)
  return {
    photo: i, imagePoseeEn: last, vignette: thumb,
    poseeSurLaVignette: near(last, thumb, 12),
    vignetteAlEcran: thumb[1] < innerHeight && thumb[1] + thumb[3] > 0,
    fermee: !isOpen(), defilementActif: !stopped(),
    focusSurSaVignette: document.activeElement === frameOf(i).closest('.ar-item'),
  }
}

const reset = async () => { if (isOpen()) { buttons()[1].click(); await run(1300) } }

export async function check() {
  const out = []
  const test = (nom, ok, detail) => out.push({ nom, ok: !!ok, detail })
  await run(500)

  // Deux clics rapides sur « Suivant » : on avance de deux photos, l'image finit posée
  await openAt(0)
  buttons()[2].click(); await run(60); buttons()[2].click()
  await run(1800)
  const cs = getComputedStyle($('.lb-img'))
  test('deux « Suivant » rapides', current() === 2 && cs.opacity === '1' && /none|matrix\(1, 0, 0, 1, 0, 0\)/.test(cs.transform), { photo: current(), opacity: cs.opacity, transform: cs.transform })

  // Le focus reste sur le bouton utilisé
  buttons()[2].focus(); buttons()[2].click(); await run(1200)
  test('focus conservé après « Suivant »', document.activeElement === buttons()[2], document.activeElement?.tagName)

  // Tabulation : elle tourne à l'intérieur de la visionneuse
  buttons()[2].focus(); key('Tab')
  const wrapped = document.activeElement === buttons()[0]
  key('Tab', { shiftKey: true })
  test('tabulation prisonnière de la visionneuse', wrapped && document.activeElement === buttons()[2], document.activeElement?.textContent)
  await reset()

  // Fermer juste après « Suivant » : la visionneuse se ferme pour de bon, image opaque
  await openAt(1)
  buttons()[2].click(); await run(120); buttons()[1].click(); await run(350)
  const op = $('.lb-img') && +getComputedStyle($('.lb-img')).opacity
  await run(1500)
  test('« Suivant » puis « Fermer »', !isOpen() && !stopped() && op > 0.95, { ouverte: isOpen(), arretee: stopped(), opacitePendantLaFermeture: op })
  await reset()

  // Flèche clavier en fin de fermeture : ne rouvre rien
  await openAt(1)
  buttons()[1].click(); await run(780); key('ArrowRight'); await run(1500)
  test('flèche pendant la fermeture', !isOpen() && !stopped(), { ouverte: isOpen(), arretee: stopped() })
  await reset()

  // Fermer en pleine ouverture
  const f = frameOf(1); f.closest('.ar-item').click(); await run(250); key('Escape'); await run(1500)
  test('« Échap » pendant l’ouverture', !isOpen() && !stopped(), { ouverte: isOpen(), arretee: stopped() })
  await reset()

  // Pincement à deux doigts : ni photo suivante, ni fermeture
  await openAt(1)
  const touch = (type, touches, changed) => { const e = new Event(type, { bubbles: true, cancelable: true }); Object.assign(e, { touches, changedTouches: changed }); $('.lb').dispatchEvent(e) }
  const a = { identifier: 0, clientX: 300, clientY: 300 }, b = { identifier: 1, clientX: 420, clientY: 300 }
  touch('touchstart', [a], [a]); touch('touchstart', [a, b], [b])
  touch('touchend', [{ ...a, clientX: 200 }], [{ ...b, clientX: 560 }]); touch('touchend', [], [{ ...a, clientX: 200 }])
  await run(1300)
  test('pincement à deux doigts ignoré', current() === 1, { photo: current() })
  // … mais un vrai glissement à un doigt change de photo
  touch('touchstart', [a], [a]); touch('touchend', [], [{ ...a, clientX: 200 }]); await run(1300)
  test('glissement à un doigt', current() === 2, { photo: current() })
  await reset()

  // Fermer après plusieurs « Suivant » : l'image se pose sur SA vignette, à l'écran
  await openAt(0)
  for (let k = 0; k < 9; k++) { buttons()[2].click(); await run(420) }
  const m = await closeAndMeasure()
  test('fermeture loin de la vignette de départ', m.poseeSurLaVignette && m.vignetteAlEcran && m.focusSurSaVignette && m.fermee && m.defilementActif, m)

  window.scrollTo(0, 0); window.ScrollTrigger.update()
  return { format: `${innerWidth}x${innerHeight}`, ok: out.every((t) => t.ok), scenarios: out }
}
