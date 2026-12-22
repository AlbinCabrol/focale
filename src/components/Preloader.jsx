import { useRef } from 'react'
import { gsap, useGSAP, reduceMotion } from '../lib/smooth'
import { preloader } from '../data/photos'

// Intro : les images défilent comme des poses, le mot « Focale » passe
// du flou au net (la mise au point), puis l'obturateur s'ouvre.
export default function Preloader({ onReveal }) {
  const root = useRef()
  const num = useRef()

  useGSAP(
    () => {
      const counter = { v: 0 }
      const tl = gsap.timeline({ delay: 0.2 })

      tl.to(counter, {
        v: 100,
        duration: 2.8,
        ease: 'power2.inOut',
        onUpdate: () => (num.current.textContent = String(Math.round(counter.v)).padStart(3, '0')),
      }, 0)

      tl.fromTo('.pl-word', { filter: 'blur(28px)', opacity: 0.2, scale: 1.15 },
        { filter: 'blur(0px)', opacity: 1, scale: 1, duration: 2.6, ease: 'power3.inOut' }, 0)

      gsap.utils.toArray('.pl-img').forEach((img, i) => {
        tl.fromTo(img, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.3 },
          { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.7, ease: 'expo.out' }, 0.15 + i * 0.4)
      })

      tl.to('.pl-ring', { rotate: 180, transformOrigin: '50% 50%', duration: 2.8, ease: 'power2.inOut' }, 0)

      // L'obturateur ne s'ouvre que lorsque l'image du hero est décodée
      // (sinon on révèle un cadre vide), avec un plafond de 6 s depuis le début.
      let heroOk = false, cap
      const heroImg = document.querySelector('.hero-parallax img')
      const decoded = heroImg?.decode ? heroImg.decode().catch(() => {}) : Promise.resolve()
      Promise.race([decoded, new Promise((r) => { cap = setTimeout(r, 6000) })]).then(() => {
        heroOk = true
        if (tl.paused()) tl.play()
      })
      tl.add(() => { if (!heroOk) tl.pause() }, '+=0.15')

      tl.to('.pl-content', { opacity: 0, duration: 0.5, ease: 'power2.in' }, '>')
      tl.add(() => onReveal?.(), '-=0.1')
      tl.to('.pl-panel.top', { yPercent: -100, duration: 1.2, ease: 'expo.inOut' }, '<')
      tl.to('.pl-panel.bot', { yPercent: 100, duration: 1.2, ease: 'expo.inOut' }, '<')
      tl.set(root.current, { display: 'none' })

      // Mouvement réduit : même séquence, en accéléré.
      if (reduceMotion()) tl.timeScale(2.5)
      return () => clearTimeout(cap)
    },
    { scope: root }
  )

  return (
    <div className="pl" ref={root} aria-hidden>
      <div className="pl-panel top" />
      <div className="pl-panel bot" />
      <div className="pl-content">
        <div className="pl-stack">
          <div className="pl-imgs">
            {preloader.map((p, i) => (
              <img key={i} className="pl-img" src={p.src} alt="" style={{ objectPosition: p.position }} />
            ))}
          </div>
          <svg className="pl-ring" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="48" />
            {Array.from({ length: 36 }).map((_, i) => (
              <line key={i} x1="50" y1="2" x2="50" y2={i % 6 === 0 ? 8 : 5} transform={`rotate(${i * 10} 50 50)`} />
            ))}
          </svg>
        </div>
        <div className="pl-word">Focale</div>
        <div className="pl-foot">
          <span className="mono">Mise au point</span>
          <span className="pl-num" ref={num}>000</span>
        </div>
      </div>
    </div>
  )
}
