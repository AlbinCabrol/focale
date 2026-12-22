// Dev : chaque ligne du titre des Séries démarre-t-elle UNIQUEMENT une fois
// entièrement découverte par le rideau ?   (await (await import('/qa/intro-reveal.js')).check())
import { run } from './overlap-scan.js'
const { ScrollTrigger, gsap } = window
export async function check() {
  await run(3000)
  const sp = ScrollTrigger.getById('series'), H = innerHeight
  const curtain = document.querySelector('.dive__stage')
  const masks = [...document.querySelectorAll('.sr-intro .line')]
  const tw = (m) => gsap.getTweensOf(m.firstElementChild)[0]
  const res = masks.map((m) => ({ ligne: m.textContent.trim().slice(0, 18), demarreA: null, entiereAuDemarrage: null }))
  for (let u = 0; u <= 1.001; u += 0.005) {
    window.scrollTo(0, sp.start + u * H); ScrollTrigger.update(); gsap.ticker.tick()
    const edge = curtain.getBoundingClientRect().bottom
    masks.forEach((m, i) => {
      const t = tw(m)
      if (res[i].demarreA === null && t && !t.paused()) {
        res[i].demarreA = +u.toFixed(3)
        res[i].entiereAuDemarrage = edge <= m.getBoundingClientRect().top
      }
    })
  }
  return { format: `${innerWidth}x${H}`, lignes: res }
}
