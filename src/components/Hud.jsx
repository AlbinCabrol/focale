import { useEffect, useRef } from 'react'
import { gsap, getLenis } from '../lib/smooth'

// Viseur d'appareil photo : les réglages bougent avec le scroll.
// Focale 24→200mm selon la progression, vitesse selon la vélocité,
// et le numéro de pose sur une pellicule de 36.
const SPEEDS = ['1/60', '1/125', '1/250', '1/500', '1/1000', '1/2000', '1/4000', '1/8000']
const APERTURES = ['f/1.8', 'f/2.8', 'f/4', 'f/5.6', 'f/8', 'f/11']

export default function Hud({ ready }) {
  const root = useRef()
  const mm = useRef(), sp = useRef(), ap = useRef(), pose = useRef(), bar = useRef()

  useEffect(() => {
    const lenis = getLenis()
    // N'écrit dans le DOM que ce qui change (le texte change rarement, la barre souvent)
    const set = (el, v) => { if (el.textContent !== v) el.textContent = v }
    const update = ({ progress, velocity }) => {
      const p = progress || 0
      set(mm.current, `${Math.round(24 + p * 176)}mm`)
      set(sp.current, SPEEDS[Math.min(SPEEDS.length - 1, Math.floor(Math.abs(velocity) / 6))])
      set(ap.current, APERTURES[Math.min(APERTURES.length - 1, Math.floor(p * APERTURES.length))])
      set(pose.current, String(1 + Math.floor(p * 35)).padStart(2, '0'))
      bar.current.style.transform = `scaleX(${p})`
    }
    lenis.on('scroll', update)
    return () => lenis.off('scroll', update)
  }, [])

  useEffect(() => {
    if (ready) gsap.fromTo(root.current, { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1.2, delay: 1.4, ease: 'expo.out' })
  }, [ready])

  return (
    <div className="hud mono" ref={root} style={{ opacity: 0 }} aria-hidden="true">
      <div className="hud-l">
        <span className="hud-rec" /> <span ref={mm}>24mm</span>
        <span ref={ap}>f/1.8</span>
        <span ref={sp}>1/60</span>
        <span>ISO 200</span>
      </div>
      <div className="hud-bar"><i ref={bar} /></div>
      <div className="hud-r">
        Pose <span ref={pose}>01</span>/36
      </div>
    </div>
  )
}
