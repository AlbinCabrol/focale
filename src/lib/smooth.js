import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)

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
  lines: { yPercent: 110, duration: 1.3, stagger: 0.08, ease: 'expo.out' },
  // images qui se dévoilent de bas en haut, puis se posent en dézoomant
  image: { duration: 1.4, ease: 'expo.out' },
  imageZoom: { duration: 1.8, ease: 'expo.out' },
}

export const isTouch =() => window.matchMedia('(hover: none)').matches
export const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

let lenis

// Lenis est créé une seule fois, au premier appel (les composants enfants
// peuvent l'utiliser avant que App ne monte complètement).
export function getLenis() {
  if (lenis) return lenis
  // autoRaf: false → Lenis est piloté par le ticker GSAP (une seule boucle rAF,
  // ScrollTrigger et Lenis lisent la même frame). Mouvement réduit : molette native.
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1, autoRaf: false, smoothWheel: !reduceMotion() })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}

export { gsap, ScrollTrigger, SplitText, useGSAP }
