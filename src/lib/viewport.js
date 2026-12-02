// Hauteur de la « petite fenêtre » (100svh : barres de Safari déployées), lue
// dans le CSS (--svh, styles.css) plutôt que window.innerHeight.
// Sur iPhone, innerHeight varie avec les barres (et, depuis Safari 26, peut
// inclure la zone dessinée sous la barre flottante) : les longueurs d'épinglage
// calculées en JS doivent rester exactement celles des marges négatives du CSS
// (.series-wrap, .focus-wrap), quel que soit l'état des barres au moment du recalcul.
// Sur ordinateur / iPad sans barre rétractable : identique à innerHeight.
let probe
export function smallVH() {
  if (!probe) {
    probe = document.createElement('div')
    probe.setAttribute('aria-hidden', 'true')
    probe.style.cssText = 'position:absolute;top:0;left:0;width:0;height:var(--svh);visibility:hidden;pointer-events:none'
    document.body.appendChild(probe)
  }
  return probe.offsetHeight || window.innerHeight
}
