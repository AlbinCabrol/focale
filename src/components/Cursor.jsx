import { useEffect, useRef } from 'react'
import { gsap } from '../lib/smooth'

// Curseur custom : un point + un anneau. Sur un élément [data-cursor="Voir"],
// l'anneau grossit et affiche le libellé.
export default function Cursor() {
  const dot = useRef()
  const ring = useRef()
  const label = useRef()

  useEffect(() => {
    if (window.matchMedia('(hover: none)').matches) return
    gsap.set([dot.current, ring.current], { xPercent: -50, yPercent: -50, opacity: 0 })
    const dx = gsap.quickTo(dot.current, 'x', { duration: 0.12, ease: 'power3' })
    const dy = gsap.quickTo(dot.current, 'y', { duration: 0.12, ease: 'power3' })
    const rx = gsap.quickTo(ring.current, 'x', { duration: 0.55, ease: 'power3' })
    const ry = gsap.quickTo(ring.current, 'y', { duration: 0.55, ease: 'power3' })
    let current = null
    let shown = false // n'anime l'apparition qu'une fois (pas un tween par mouvement de souris)

    // Écran tactile d'un ordinateur hybride : le doigt ne déplace pas le curseur
    // (il resterait posé sur la photo touchée), il le masque.
    const touch = (e) => e.pointerType === 'touch'
    const move = (e) => {
      if (touch(e)) return
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY)
      if (!shown) { shown = true; gsap.to([dot.current, ring.current], { opacity: 1, duration: 0.3, overwrite: 'auto' }) }
    }
    // Libellé : à chaque changement d'élément sous la souris — y compris quand c'est la
    // page qui bouge dessous (défilement, visionneuse qui se ferme) et pas la souris.
    const over = (e) => {
      if (touch(e)) return
      const t = e.target.closest?.('[data-cursor], a, button')
      const text = t?.dataset?.cursor ?? (t ? '' : null)
      if (text === current) return
      current = text
      label.current.textContent = text || ''
      ring.current.classList.toggle('is-label', !!text)
      ring.current.classList.toggle('is-link', text === '')
    }
    const leave = () => { shown = false; gsap.to([dot.current, ring.current], { opacity: 0, duration: 0.3, overwrite: 'auto' }) }
    const down = (e) => { if (touch(e) && shown) leave() }
    window.addEventListener('pointermove', move)
    document.addEventListener('pointerover', over)
    document.addEventListener('pointerdown', down)
    document.addEventListener('pointerleave', leave)
    return () => {
      window.removeEventListener('pointermove', move)
      document.removeEventListener('pointerover', over)
      document.removeEventListener('pointerdown', down)
      document.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <>
      <div className="cursor-ring" ref={ring} aria-hidden="true"><span ref={label} /></div>
      <div className="cursor-dot" ref={dot} aria-hidden="true" />
    </>
  )
}
