// Accrochage du mur : des rangées justifiées (toutes de la même largeur), chaque photo
// entière, l'ensemble centré dans la zone libre et réduit s'il est trop haut.
//   rows : rangées de photos ; box : { left, top, width, height }
// Renvoie une Map photo → { left, top, width, height }.
export function layoutWall(rows, box, gap) {
  const ratio = (p) => p.w / p.h
  const heights = rows.map((row) => (box.width - gap * (row.length - 1)) / row.reduce((sum, p) => sum + ratio(p), 0))
  const gaps = gap * (rows.length - 1)
  const k = Math.min(1, (box.height - gaps) / heights.reduce((a, b) => a + b, 0))
  const total = heights.reduce((a, b) => a + b * k, gaps)
  const places = new Map()
  let top = box.top + (box.height - total) / 2
  rows.forEach((row, r) => {
    const height = heights[r] * k
    const width = row.reduce((sum, p) => sum + ratio(p) * height, gap * (row.length - 1))
    let left = box.left + (box.width - width) / 2
    for (const p of row) {
      places.set(p, { left, top, width: ratio(p) * height, height })
      left += ratio(p) * height + gap
    }
    top += height + gap
  })
  return places
}
