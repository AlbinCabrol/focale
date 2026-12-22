import { useRef } from 'react'
import { gsap, useGSAP } from '../lib/smooth'
import { smallVH } from '../lib/viewport'
import { focus } from '../data/photos'

const MARKS = ['0.3m', '0.5m', '1m', '2m', '5m', '10m', '∞']

// Section « mise au point » : l'image s'ouvre et passe du flou au net
// pendant que la bague de mise au point défile en bas.
export default function Focus() {
  const root = useRef()

  useGSAP(() => {
    // Paysage : les mots s'écartent à gauche/droite.
    // Portrait (iPad debout, téléphone) : ils s'écartent en haut/en bas.
    const mm = gsap.matchMedia()
    mm.add({ portrait: '(orientation: portrait)', landscape: '(orientation: landscape)' }, (ctx) => {
      const { portrait } = ctx.conditions
      const sec = root.current // capturé : jamais null lors d'un recalcul tardif
      const ring = sec.querySelector('.fc-ring')
      const l = sec.querySelector('.fc-l')
      const r = sec.querySelector('.fc-r')
      const ZOOM = 1.8
      const [fx, fy] = focus.focal.map((v) => v / 100)
      const OUT = 60 // marge de sortie en px (au-delà du bord de l'écran)
      // La section est épinglée DÈS le début du diaphragme des Séries (elle est
      // posée dessous, cf. .focus-wrap) : pendant cette première hauteur d'écran
      // elle reste immobile et se fait découvrir autour de l'hexagone qui se
      // referme. Ensuite seulement l'image s'ouvre. LEAD = 1 écran sur 2,8.
      const LEAD = 0.72
      // Unité = petite fenêtre (100svh), comme la marge de .focus-wrap et la durée
      // du diaphragme (Series.jsx) ; la section, elle, couvre la grande fenêtre
      // (bande sous la barre de Safari) : le contenu se place dans les S px du haut.
      const S = smallVH
      // Cadre de départ de l'image, en px dans la petite fenêtre (centré comme avant)
      const frame = (v, h) => () => {
        const s = S(), under = sec.clientHeight - s
        return `inset(${(v * s).toFixed(1)}px ${h}% ${(v * s + under).toFixed(1)}px ${h}% round 6px)`
      }
      const tl = gsap.timeline({
        scrollTrigger: {
          id: 'focus',
          trigger: sec, start: 'top top', end: () => '+=' + 2.8 * S(), pin: true, scrub: 0.5,
          anticipatePin: 1, invalidateOnRefresh: true,
          // recréé à chaque rotation (matchMedia) : priorité pour être recalculé
          // avant les déclencheurs situés plus bas (Archive…), après Séries.
          refreshPriority: 1,
        },
      })
      tl.addLabel('open', LEAD)
      // Les mots et la bague n'apparaissent qu'à la fin du diaphragme, quand
      // l'hexagone est plus petit que l'espace entre « Faire » et « le point » :
      // jamais un mot à moitié recouvert par les lamelles.
      tl.fromTo(['.fc-l', '.fc-r', '.fc-ring'], { autoAlpha: 0 }, { autoAlpha: 1, ease: 'none', duration: LEAD * 0.18 }, LEAD * 0.8)
      tl.fromTo('.fc-media',
        { clipPath: portrait ? frame(0.34, 22) : frame(0.3, 37) },
        { clipPath: 'inset(0px 0% 0px 0% round 0px)', ease: 'power2.inOut', duration: 1 }, 'open')
        // Flou → net sans animer filter (très coûteux en plein écran sur iPad) :
        // une copie floutée une fois pour toutes s'efface en fondu (opacity,
        // composité GPU) pendant que l'ensemble dézoome (transform).
        // Au départ le sujet (point focal de la photo) est au centre du cadre, encore
        // flou ; il rejoint sa place dans la photo pendant que l'image s'ouvre.
        .fromTo('.fc-zoom', {
          scale: ZOOM,
          x: () => -ZOOM * (fx - 0.5) * sec.clientWidth,
          y: () => (S() - sec.clientHeight) / 2 - ZOOM * (fy - 0.5) * sec.clientHeight,
        }, { scale: 1, x: 0, y: 0, ease: 'power2.inOut', duration: 1 }, 'open')
        .fromTo('.fc-blur', { opacity: 1 }, { opacity: 0, ease: 'power2.inOut', duration: 0.9 }, 'open')
        // Sortie mesurée en pixels depuis la mise en page (offset* ignore les
        // transforms) : le mot quitte TOUJOURS entièrement l'écran, quelle que
        // soit sa largeur réelle (police, format, orientation). Recalculé à chaque refresh.
        // Portrait : sortir par le haut/bas ferait traverser la nav, la bague et le
        // HUD → les mots s'écartent dans l'espace RÉELLEMENT libre (mesuré : sous la
        // nav / au-dessus de la bague) en s'effaçant plus vite qu'ils ne bougent.
        .to('.fc-l', portrait
          ? { y: () => -Math.max(0, Math.min(S() * 0.12, l.offsetTop - 96)), ease: 'power2.in', duration: 0.6 }
          : { x: () => -(l.offsetLeft + l.offsetWidth + OUT), ease: 'power2.in', duration: 0.8 }, 'open')
        .to('.fc-r', portrait
          ? { y: () => Math.max(0, Math.min(S() * 0.12, ring.offsetTop - r.offsetTop - r.offsetHeight - 16)), ease: 'power2.in', duration: 0.6 }
          : { x: () => sec.clientWidth - r.offsetLeft + OUT, ease: 'power2.in', duration: 0.8 }, 'open')
      if (portrait) tl.to(['.fc-l', '.fc-r'], { autoAlpha: 0, ease: 'power1.out', duration: 0.4 }, 'open')
      tl
        .fromTo('.fc-needle', { x: 0 }, { x: () => ring.clientWidth, ease: 'power2.inOut', duration: 1 }, 'open')
        .from('.fc-cap > *', { yPercent: 120, opacity: 0, stagger: 0.05, duration: 0.25 }, 'open+=0.85')
        .to({}, { duration: 0.3 })
    })
  }, { scope: root })

  return (
    // Arrive sur le noir laissé par le diaphragme de sortie des Séries
    // (même fond var(--bg) : aucune couture visible).
    <div className="focus-wrap">
    <section className="focus" ref={root} aria-labelledby="focus-title">
      <h2 className="sr-only" id="focus-title">Faire le point</h2>
      <div className="fc-media">
        <div className="fc-zoom">
          <img src={focus.src} alt={focus.alt} loading="lazy" style={{ objectPosition: focus.position }} />
          <img className="fc-blur" src={focus.src} alt="" aria-hidden="true" loading="lazy" style={{ objectPosition: focus.position }} />
        </div>
        <div className="fc-shade" />
      </div>
      <div className="fc-l" aria-hidden="true">Faire</div>
      <div className="fc-r" aria-hidden="true"><em>le point</em></div>

      <div className="fc-cap">
        <span className="mono"><span className="idx">(02)</span> — Faire le point</span>
        <p>{focus.title}</p>
        <span className="mono" lang="la">{focus.latin}</span>
      </div>

      <div className="fc-ring mono" aria-hidden>
        {MARKS.map((m) => <span key={m}>{m}</span>)}
        <i className="fc-needle" />
      </div>
    </section>
    </div>
  )
}
