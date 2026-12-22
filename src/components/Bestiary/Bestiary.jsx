import { useRef } from 'react'
import { gsap, useGSAP, MOTION, revealLines, reduceMotion } from '../../lib/smooth'
import { smallVH } from '../../lib/viewport'
import { smoothstep, clamp01 } from '../../lib/math'
import { bestiary } from '../../data/photos'
import './Bestiary.css'

// Bestiaire : les noms défilent, une photo reste en place et change avec eux.
// Tout est lié au scroll (aucun déclenchement) : la photo suivante recouvre la
// précédente pendant que son nom rejoint la ligne de lecture, dans les deux sens.
// Collage en CSS (position: sticky) : pas d'épinglage à recalculer.
//   paysage  : noms à gauche, photo à droite, ligne de lecture au milieu
//   portrait : photo en haut, les noms passent dessous
//
// La liste ne suit PAS le défilement : c'est lui qui la fait avancer, d'un nom à l'autre.
// Chaque espèce occupe STEP écran de défilement : d'abord un temps de lecture (nom, légende
// et photo en place, à peine en mouvement), puis le glissement vers la suivante.
const STEP = 0.9 // hauteur d'écran de défilement par espèce (cf. --step, Bestiary.css)
const READ = 0.45 // part de ce défilement laissée à la lecture
const DRIFT = 0.1 // la liste ne s'arrête jamais tout à fait (en lignes par espèce)
const ENTER = 0.75 // le premier nom arrive pendant que la scène monte (en écrans)
const LEAD = 0.95 // … d'une ligne plus bas

// Position de la liste (0 = premier nom sur la ligne de lecture) après `t` espèces de
// défilement ; t < 0 : arrivée de la scène. Vitesse continue partout.
const listAt = (t, enter) => {
  if (t < 0) return -LEAD * (1 - smoothstep(0, 1, 1 + t / enter))
  const i = Math.floor(t), f = t - i
  return i + DRIFT * f + (1 - DRIFT) * smoothstep(READ, 1, f)
}

export default function Bestiary() {
  const root = useRef()

  useGSAP(() => {
    revealLines(root.current.querySelectorAll('.bestiary__title .line, .bestiary__label'))
  }, { scope: root })

  useGSAP(() => {
    const mm = gsap.matchMedia()
    // Recréé à la rotation : la ligne de lecture et la hauteur des lignes changent
    mm.add({
      portrait: '(orientation: portrait)', landscape: '(orientation: landscape)',
      short: '(orientation: landscape) and (max-height: 560px)', // téléphone couché (cf. Bestiary.css)
    }, (ctx) => {
      const section = root.current
      const rows = gsap.utils.toArray(section.querySelectorAll('.bestiary__row'))
      const layers = gsap.utils.toArray(section.querySelectorAll('.bestiary__layer'))
      const stage = section.querySelector('.bestiary__stage')
      const list = section.querySelector('.bestiary__list')
      const { portrait, short } = ctx.conditions
      // Noms voisins : en veilleuse au-dessus et au-dessous de la ligne de lecture s'il y a la
      // place ; sinon éteints avant de passer sur la photo, le menu ou le HUD.
      // [apparition, veilleuse atteinte] en lignes sous la ligne de lecture
      const [appear, waiting] = short ? [0.75, 0.6] : portrait ? [1.12, 0.95] : [1.6, 1.1]
      const lit = Math.min(waiting, 0.95) // d'ici à 0,15 : le nom s'éclaire
      const calm = reduceMotion()
      const n = rows.length

      // Une SEULE timeline pour toute la liste : 1 unité = 1 ligne parcourue par la liste.
      // (Un déclencheur par ligne se disputait la teinte et les images quand on
      // saute loin d'un coup, par le menu ou un grand geste.)
      // at(i, k) : instant où le nom i est à k lignes sous la ligne de lecture (k < 0 : au-dessus)
      const at = (i, k) => i + LEAD - k
      const tl = gsap.timeline({ defaults: { ease: 'none' }, paused: true })
      tl.to({}, { duration: at(n - 1, -DRIFT) }, 0) // durée exacte de la course

      rows.forEach((row, i) => {
        const name = row.querySelector('.bestiary__name')
        const note = row.querySelector('.bestiary__note')
        const dimmed = [name, row.querySelector('.bestiary__index')]

        // Le nom apparaît plus bas, en veilleuse, s'éclaire en rejoignant la ligne de lecture,
        // puis s'efface (le dernier reste)
        const veiled = i > 0 || short
        if (veiled) tl.fromTo(dimmed, { opacity: 0 }, { opacity: 0.16, duration: appear - waiting }, at(i, appear))
        tl.fromTo(dimmed, { opacity: 0.16 }, { opacity: 1, duration: lit - 0.15, immediateRender: !veiled }, at(i, lit))
          .fromTo(note, { opacity: 0 }, { opacity: 1, duration: 0.5 }, at(i, 0.6))
        if (!calm) tl.fromTo(name, { xPercent: -2.5 }, { xPercent: 0, duration: 0.95, ease: 'power1.out' }, at(i, 0.95))
        if (i < n - 1) {
          tl.to(note, { opacity: 0, duration: 0.45 }, at(i, -0.15))
          if (portrait || short) tl.to(dimmed, { opacity: 0, duration: 0.5 }, at(i, -0.2))
          else tl.to(dimmed, { opacity: 0.16, duration: 0.75 }, at(i, -0.2)).to(dimmed, { opacity: 0, duration: 0.5 }, at(i, -1.15))
        }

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

      // Le défilement fait avancer la liste ; tout le reste (noms, photos, teinte) en découle
      const last = n - 1 + READ // après le dernier temps de lecture, la scène repart
      const state = { p: 0 }
      let row = 0
      const measure = () => { row = rows[0].offsetHeight }
      const render = () => {
        const enter = ENTER / STEP
        const pos = listAt(clamp01(state.p) * (enter + last) - enter, enter)
        list.style.transform = `translate3d(0, ${(-pos * row).toFixed(2)}px, 0)`
        tl.time(pos + LEAD)
        // Seules la photo en cours et ses voisines sont dessinées ; les autres sont recouvertes ou
        // pas encore ouvertes. (opacity et non visibility : leurs textes restent lus par les
        // lecteurs d'écran. Mouvement réduit : l'opacité sert déjà au fondu.)
        if (!calm) layers.forEach((layer, i) => { layer.style.opacity = Math.abs(i - Math.round(pos)) > 1 ? 0 : 1 })
      }
      measure(); render()
      gsap.to(state, {
        p: 1, ease: 'none', onUpdate: render,
        scrollTrigger: {
          trigger: section.querySelector('.bestiary__body'), start: () => `top ${ENTER * smallVH()}px`, end: 'bottom bottom',
          scrub: 0.6, onRefresh: () => { measure(); render() },
        },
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

      <div className="bestiary__body" style={{ '--count': bestiary.length }}>
        <div className="bestiary__stage" data-sticky>
          <div className="bestiary__frame">
            {bestiary.map((p) => (
              <div className="bestiary__layer" key={p.src}>
                {/* pas de lazy : masquée par son volet, l'image ne serait chargée qu'à son
                    ouverture (cadre vide) ; priorité basse, après le hero */}
                <img className="bestiary__image" src={p.src} alt={p.alt} fetchPriority="low" decoding="async" style={{ objectPosition: p.position }} />
              </div>
            ))}
          </div>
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
      </div>
    </section>
  )
}
