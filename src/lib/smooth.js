import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP)

// Sur iPad / iPhone, la barre d'adresse qui apparaît/disparaît ne doit pas
// recalculer toutes les animations (sinon saccades).
ScrollTrigger.config({ ignoreMobileResize: true })

export const isTouch = () => window.matchMedia('(hover: none)').matches

let lenis

// Lenis est créé une seule fois, au premier appel (les composants enfants
// peuvent l'utiliser avant que App ne monte complètement).
export function getLenis() {
  if (lenis) return lenis
  lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 1 })
  lenis.on('scroll', ScrollTrigger.update)
  gsap.ticker.add((t) => lenis.raf(t * 1000))
  gsap.ticker.lagSmoothing(0)
  return lenis
}

export { gsap, ScrollTrigger, SplitText, useGSAP }
