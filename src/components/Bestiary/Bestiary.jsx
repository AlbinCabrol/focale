import { useRef } from 'react'
import { gsap, useGSAP, MOTION, revealLines, reduceMotion } from '../../lib/smooth'
import { smallVH } from '../../lib/viewport'
import { bestiary } from '../../data/photos'
import './Bestiary.css'

// Bestiaire : les noms défilent, une photo reste en place et change avec eux.
// Tout est lié au scroll (aucun déclenchement) : la photo suivante recouvre la
// précédente pendant que son nom rejoint la ligne de lecture, dans les deux sens.
// Collage en CSS (position: sticky) : pas d'épinglage à recalculer.
//   paysage  : noms à gauche, photo à droite, ligne de lecture au milieu
//   portrait : photo en haut, les noms passent dessous
export default function Bestiary() {
  const root = useRef()

  useGSAP(() => {
    revealLines(root.current.querySelectorAll('.bestiary__title .line, .bestiary__label'))
  }, { scope: root })

  useGSAP(() => {
    const mm = gsap.matchMedia()
    // Recréé à la rotation : la ligne de lecture et la hauteur des lignes changent
    mm.add({ portrait: '(orientation: portrait)', landscape: '(orientation: landscape)' }, (ctx) => {
      const section = root.current
      const rows = gsap.utils.toArray(section.querySelectorAll('.bestiary__row'))
      const layers = gsap.utils.toArray(section.querySelectorAll('.bestiary__layer'))
      const stage = section.querySelector('.bestiary__stage')
      // Ligne de lecture, comme --focus-line dans le CSS
      const line = () => smallVH() * (ctx.conditions.portrait ? 0.77 : 0.5)
      const calm = reduceMotion()
      const n = rows.length

      // Une SEULE timeline pour toute la liste : 1 unité = 1 hauteur de ligne.
      // (Un déclencheur par ligne se disputait la teinte et les images quand on
      // saute loin d'un coup, par le menu ou un grand geste.)
      // at(i, k) : instant où le nom i est à k lignes sous la ligne de lecture (k < 0 : au-dessus)
      const LEAD = 0.95
      const at = (i, k) => i + LEAD - k
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: rows[0], start: () => `center ${line() + LEAD * rows[0].offsetHeight}px`,
          endTrigger: rows[n - 1], end: () => `center ${line()}px`,
          scrub: 0.4, invalidateOnRefresh: true,
        },
      })
      tl.to({}, { duration: at(n - 1, 0) }, 0) // durée exacte de la course

      rows.forEach((row, i) => {
        const name = row.querySelector('.bestiary__name')
        const note = row.querySelector('.bestiary__note')
        const dimmed = [name, row.querySelector('.bestiary__index')]

        // Le nom s'éclaire en rejoignant la ligne de lecture, puis s'efface (le dernier reste)
        tl.fromTo(dimmed, { opacity: 0.16 }, { opacity: 1, duration: 0.8 }, at(i, 0.95))
          .fromTo(note, { opacity: 0 }, { opacity: 1, duration: 0.5 }, at(i, 0.6))
        if (!calm) tl.fromTo(name, { xPercent: -2.5 }, { xPercent: 0, duration: 0.95, ease: 'power1.out' }, at(i, 0.95))
        if (i < n - 1) tl.to(note, { opacity: 0, duration: 0.5 }, at(i, -0.1)).to(dimmed, { opacity: 0.16, duration: 0.8 }, at(i, -0.15))

        // Teinte de la scène : celle de la photo en cours
        tl.to(stage, { backgroundColor: bestiary[i].tone, duration: 0.7 }, at(i, 0.85))
        if (i === 0) return

        // La photo monte par-dessus la précédente ; les deux images glissent dans
        // leur cadre à des vitesses différentes (profondeur)
        if (calm) {
          tl.fromTo(layers[i], { opacity: 0 }, { opacity: 1, duration: 0.3 }, at(i, 0.6))
          return
        }
        const img = layers[i].querySelector('.bestiary__image')
        const prev = layers[i - 1].querySelector('.bestiary__image')
        const wipe = { duration: 0.73, ease: 'sine.inOut' }
        tl.fromTo(layers[i], { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ...wipe }, at(i, 0.85))
          .fromTo(img, { yPercent: 22, scale: 1.22 }, { yPercent: 0, scale: 1, ...wipe }, at(i, 0.85))
          .to(prev, { yPercent: -10, opacity: 0.45, ...wipe }, at(i, 0.85))
      })
    })
  }, { scope: root })

  // Premier cadre : même dévoilement que les images du reste du site
  useGSAP(() => {
    if (reduceMotion()) return
    const st = { trigger: root.current.querySelector('.bestiary__body'), start: 'top 72%' }
    gsap.fromTo('.bestiary__frame', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', ...MOTION.image, scrollTrigger: st })
  }, { scope: root })

  return (
    <section className="bestiary" id="bestiary" ref={root} aria-labelledby="bestiary-title">
      <div className="bestiary__head">
        <span className="bestiary__label mono line" aria-hidden="true"><span><span className="idx">(03)</span> — Bestiaire</span></span>
        <h2 className="bestiary__title" id="bestiary-title">
          <span className="sr-only">Bestiaire — huit rencontres</span>
          <span className="line" aria-hidden="true"><span>Huit</span></span>
          <span className="line" aria-hidden="true"><span><em>rencontres</em></span></span>
        </h2>
      </div>

      <div className="bestiary__body">
        <div className="bestiary__rail" aria-hidden="true"><div className="bestiary__stage" /></div>
        <div className="bestiary__rail bestiary__rail--front"><div className="bestiary__viewer">
          <div className="bestiary__frame">
            {bestiary.map((p) => (
              <div className="bestiary__layer" key={p.src}>
                {/* pas de lazy : masquée par son volet, l'image ne serait chargée qu'à son
                    ouverture (cadre vide) ; priorité basse, après le hero */}
                <img className="bestiary__image" src={p.src} alt={p.alt} fetchPriority="low" decoding="async" style={{ objectPosition: p.position }} />
              </div>
            ))}
          </div>
        </div></div>
        <ol className="bestiary__list">
          {bestiary.map((p, i) => (
            <li className="bestiary__row" key={p.src}>
              <span className="bestiary__index mono" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="bestiary__name">{p.title}</h3>
              <p className="bestiary__note mono"><i className="bestiary__latin" lang="la">{p.latin}</i> — {p.scene}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
