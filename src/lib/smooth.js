import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, useGSAP)

// Sur iPad / iPhone, la barre d'adresse qui apparaît/disparaît ne doit pas
// recalculer toutes les animations (sinon saccades).
ScrollTrigger.config({ ignoreMobileResize: true })

// Débogage (dev uniquement, retiré de la build) : piloter/mesurer les animations depuis la console
if (import.meta.env.DEV) Object.assign(window, { gsap, ScrollTrigger })

// ── Langage de mouvement commun ──────────────────────────────
// Toutes les révélations du site partagent les mêmes amplitudes, durées et
// courbes : le rythme est identique d'une section à l'autre.
export const MOTION = {
  // lignes de texte qui montent derrière leur masque (.line > span, SplitText)
  // lazy: false → l'état caché d'un from() est posé DÈS la création. Par défaut
  // GSAP le diffère ; au montage initial (avant le 1er tick) ce rendu différé
  // était perdu pour certains titres (Séries, Archive) : texte visible, qui
  // disparaissait d'un coup puis remontait au déclenchement (« joué deux fois »).
  lines: { yPercent: 110, duration: 1.3, stagger: 0.08, ease: 'expo.out', lazy: false },
  // images qui se dévoilent de bas en haut, puis se posent en dézoomant
  image: { duration: 1.4, ease: 'expo.out' },
  imageZoom: { duration: 1.8, ease: 'expo.out' },
}

export const isTouch = () => window.matchMedia('(hover: none)').matches
export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// ── Révélation des lignes de texte (masques) ─────────────────
// Même règle partout que pour le titre des Séries : une ligne ne monte qu'une
// fois son masque ENTIÈREMENT à l'écran — jamais de révélation jouée hors champ
// ou à moitié sous le bas de l'écran. Les lignes qui entrent ensemble se suivent
// (stagger, dans l'ordre de lecture). Une ligne déjà à l'écran ou dépassée au
// moment de la création (redécoupage SplitText après une rotation…) est laissée
// posée : rien ne se rejoue. Mouvement réduit : fondu court, sans déplacement.
// masks : masques (.line, masques SplitText…) ; inner(m) : ce qui monte dedans.
// Chaque masque a son tween, créé ICI (en pause, dans le contexte du composant
// appelant) et rattaché à son déclencheur (animation) : le rappel ne fait que le
// lancer. Un tween créé DANS un rappel de ScrollTrigger pouvait être rangé dans le
// contexte d'un autre composant (rappel déclenché pendant un refresh de l'Archive)
// et annulé avec lui → texte re-caché après une rotation.
// isDone(m) : masque à laisser posé (défaut : déjà entièrement à l'écran ou dépassé) ;
// onReveal(m) : appelé quand sa révélation part.
// Renvoie { kill } (à appeler si les masques sont remplacés : redécoupage).
const onScreenOrPassed = (m) => m.getBoundingClientRect().bottom <= window.innerHeight
// Lignes qui entrent dans la même frame : décalées d'un stagger, dans l'ordre de création.
let entryFrame = -1, entryRank = 0
const entryDelay = (step) => {
  if (gsap.ticker.frame !== entryFrame) { entryFrame = gsap.ticker.frame; entryRank = 0 }
  return entryRank++ * step
}
export function revealLines(masks, { inner = (m) => m.children, isDone = onScreenOrPassed, onReveal } = {}) {
  const calm = reduceMotion()
  const { yPercent, duration, ease, stagger } = MOTION.lines
  const items = gsap.utils.toArray(masks).filter((m) => !isDone(m)).map((m) => {
    const tw = calm
      ? gsap.fromTo(inner(m), { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'power1.out', stagger: 0.04, paused: true, lazy: false })
      : gsap.fromTo(inner(m), { yPercent }, { yPercent: 0, duration, ease, stagger, paused: true, lazy: false })
    const st = ScrollTrigger.create({
      trigger: m,
      start: 'bottom bottom', // masque entièrement à l'écran
      animation: tw,
      toggleActions: 'none none none none', // lancé une seule fois, ci-dessous
      onEnter: () => {
        if (tw.progress() > 0 || tw.isActive()) return
        tw.delay(entryDelay(calm ? 0.04 : stagger)).restart(true)
        onReveal?.(m)
      },
    })
    return [st, tw]
  })
  return { kill: () => items.forEach(([st, tw]) => { st.kill(); tw.kill() }) }
}

// Largeur de la barre de défilement (0 si elle flotte au-dessus de la page : iPad, Mac)
function scrollbarWidth() {
  const probe = document.createElement('div')
  probe.style.cssText = 'position:absolute;top:-99px;width:50px;height:50px;overflow:scroll;visibility:hidden'
  document.body.appendChild(probe)
  const width = probe.offsetWidth - probe.clientWidth
  probe.remove()
  return width
}

let lenis
const raf = (t) => lenis.raf(t * 1000)

// Lenis est créé une seule fois, au premier appel (les composants enfants
// peuvent l'utiliser avant que App ne monte complètement).
export function getLenis() {
  if (lenis) return lenis
  // autoRaf: false → Lenis est piloté par le ticker GSAP (une seule boucle rAF,
  // ScrollTrigger et Lenis lisent la même frame). Mouvement réduit : molette native.
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, autoRaf: false, smoothWheel: !reduceMotion() })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)
  // place gardée à la barre de défilement quand Lenis est arrêté (styles.css)
  document.documentElement.style.setProperty('--scrollbar', `${scrollbarWidth()}px`)
  return lenis
}

// Dev : si ce fichier est rechargé à chaud, l'instance de la version précédente est
// retirée (sinon deux Lenis se disputent la molette). Pas hot.dispose() : Vite ne
// l'appelle que pour les fichiers qui s'acceptent eux-mêmes.
if (import.meta.hot) {
  import.meta.hot.data.retire?.()
  import.meta.hot.data.retire = () => { gsap.ticker.remove(raf); lenis?.destroy() }
}

export { gsap, ScrollTrigger, useGSAP }
