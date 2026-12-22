// Petites fonctions de calcul partagées par les animations pilotées par le scroll.
export const clamp01 = (x) => Math.min(1, Math.max(0, x))
export const lerp = (a, b, k) => a + (b - a) * k
// 0 → 1 entre a et b, départ et arrivée en douceur (vitesse nulle aux deux bouts)
export const smoothstep = (a, b, x) => {
  const k = clamp01((x - a) / (b - a))
  return k * k * (3 - 2 * k)
}
