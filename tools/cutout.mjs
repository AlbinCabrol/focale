// ─────────────────────────────────────────────────────────────
//  Détourage de la mésange pour la section « Envol »
//
//  À partir de public/photos/great-tit.jpg, produit :
//    great-tit-cutout.webp      l'oiseau seul, fond transparent
//    great-tit-background.webp  la photo sans l'oiseau (feuillage flou reconstitué)
//  Superposés, les deux redonnent la photo d'origine : la section fait passer le
//  texte ENTRE les deux.
//
//  À relancer si la photo est remplacée par sa version haute définition :
//    npm install --no-save sharp
//    node tools/cutout.mjs
//  puis reporter les valeurs affichées (left / top / width) dans src/data/photos.js.
// ─────────────────────────────────────────────────────────────
import sharp from 'sharp'
import path from 'node:path'

const dir = path.resolve(process.argv[2] || 'public/photos')
const src = path.join(dir, 'great-tit.jpg')

const { width: W, height: H } = await sharp(src).metadata()
const K = W / 1024 // tous les rayons sont donnés pour une photo de 1024 px de large
const N = W * H

const raw = async (img) => (await img.removeAlpha().raw().toBuffer({ resolveWithObject: true })).data
const rgb = await raw(sharp(src))

// Zone où chercher l'oiseau (en fraction de la photo) : le reste est du fond
const zone = { l: 0.17, t: 0.61, r: 0.53, b: 0.985 }
const inZone = (x, y) => x > zone.l * W && x < zone.r * W && y > zone.t * H && y < zone.b * H

const blurMask = async (m, sigma) =>
  (await sharp(m, { raw: { width: W, height: H, channels: 1 } }).blur(Math.max(0.3, sigma * K)).extractChannel(0).raw().toBuffer())

// 1. Pixels de l'oiseau : nettement plus clairs que le feuillage, qui est sombre et uni
const core = Buffer.alloc(N)
for (let i = 0; i < N; i++) {
  const x = i % W, y = (i / W) | 0
  if (!inZone(x, y)) continue
  const r = rgb[i * 3], g = rgb[i * 3 + 1], b = rgb[i * 3 + 2]
  const d = Math.max(r - 22, (g - 32) * 1.1, b - 16)
  core[i] = Math.max(0, Math.min(255, (d - 14) * 7))
}

// 2. Parties noires (calotte, bavette, bande du ventre) : aussi sombres que le fond,
//    entourées de plumage clair → polygone tracé à la main, à l'intérieur de l'oiseau
const dark = [
  [262, 482], [276, 484], [300, 488], [340, 505], [375, 512], [383, 487], [383, 478], [398, 474], [406, 482], [404, 491], [416, 497],
  [410, 501], [398, 502], [384, 511], [368, 518], [345, 520], [338, 535], [339, 562], [330, 566], [318, 540], [296, 508], [280, 497],
].map(([x, y]) => `${x * K},${y * K}`).join(' ')
const poly = (await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#000"/><polygon points="${dark}" fill="#fff"/></svg>`))
  .blur(Math.max(0.3, 1.1 * K)).removeAlpha().extractChannel(0).raw().toBuffer())

let mask = Buffer.alloc(N)
for (let i = 0; i < N; i++) mask[i] = Math.max(core[i], poly[i])

// 3. Referme les petits trous (barbes sombres entre les plumes), sans élargir le contour
const wide = await blurMask(mask, 2.2)
for (let i = 0; i < N; i++) if (wide[i] > 150) mask[i] = Math.max(mask[i], Math.min(255, (wide[i] - 150) * 4))
// … et bouche les trous entièrement entourés de plumage (remplissage depuis l'extérieur)
const outside = new Uint8Array(N), stack = [0]
while (stack.length) {
  const i = stack.pop()
  if (outside[i] || mask[i] > 90) continue
  outside[i] = 1
  const x = i % W
  if (x > 0) stack.push(i - 1)
  if (x < W - 1) stack.push(i + 1)
  if (i >= W) stack.push(i - W)
  if (i < N - W) stack.push(i + W)
}
//   (tout ce qui est à plus de E px du contour extérieur est plein : ni trou ni liseré)
const E = Math.max(2, Math.round(2 * K))
for (let i = 0; i < N; i++) {
  if (outside[i]) continue
  let edge = false
  for (let dy = -E; dy <= E && !edge; dy++) for (let dx = -E; dx <= E; dx++) if (outside[i + dy * W + dx] ?? 1) { edge = true; break }
  if (!edge) mask[i] = 255
}
// 4. Poussières isolées supprimées, bord adouci
const local = await blurMask(mask, 5)
for (let i = 0; i < N; i++) if (local[i] < 26) mask[i] = 0
mask = await blurMask(mask, 0.6)

// 5. Fond : moyenne floue des pixels qui ne sont PAS l'oiseau (convolution normalisée)
const grown = await blurMask(mask, 7)
const keep = new Float32Array(N).map((_, i) => (grown[i] > 3 ? 0 : 1))
// Flou en nombres à virgule (3 moyennes glissantes ≈ gaussien) : pas de bandes dans les noirs
const boxBlur = (src, R) => {
  let a = src
  for (let pass = 0; pass < 3; pass++) {
    for (const [len, lines, step, jump] of [[W, H, 1, W], [H, W, W, 1]]) {
      const o = new Float32Array(N)
      for (let k = 0; k < lines; k++) {
        const at = (j) => k * jump + Math.max(0, Math.min(len - 1, j)) * step
        let sum = 0
        for (let j = -R; j <= R; j++) sum += a[at(j)]
        for (let j = 0; j < len; j++) { o[at(j)] = sum / (2 * R + 1); sum += a[at(j + R + 1)] - a[at(j - R)] }
      }
      a = o
    }
  }
  return a
}
const R = Math.round(34 * K)
const weight = boxBlur(keep, R)
const fillC = [0, 1, 2].map((c) => boxBlur(keep.map((v, i) => v * rgb[i * 3 + c]), R).map((v, i) => v / Math.max(1e-5, weight[i])))
const feather = await blurMask(Buffer.from(keep.map((v) => 255 * (1 - v))), 4)
const bg = Buffer.alloc(N * 3)
for (let i = 0; i < N; i++) {
  const a = Math.min(1, feather[i] / 200)
  const grain = (Math.random() - 0.5) * 3 // même grain que la photo : aucune tache lisse
  for (let c = 0; c < 3; c++) {
    const fill = fillC[c][i] + grain
    bg[i * 3 + c] = Math.max(0, Math.min(255, Math.round(rgb[i * 3 + c] * (1 - a) + fill * a)))
  }
}
await sharp(bg, { raw: { width: W, height: H, channels: 3 } }).webp({ quality: 88 }).toFile(path.join(dir, 'great-tit-background.webp'))

// 6. Oiseau : couleur débarrassée du vert du fond sur les bords semi-transparents
const out = Buffer.alloc(N * 4)
for (let i = 0; i < N; i++) {
  const a = mask[i] / 255
  for (let c = 0; c < 3; c++) {
    const v = a > 0.05 ? (rgb[i * 3 + c] - bg[i * 3 + c] * (1 - a)) / a : rgb[i * 3 + c]
    out[i * 4 + c] = Math.max(0, Math.min(255, Math.round(v)))
  }
  out[i * 4 + 3] = mask[i]
}
let l = W, t = H, r = 0, b = 0
for (let i = 0; i < N; i++) if (mask[i] > 8) { const x = i % W, y = (i / W) | 0; l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y) }
const m = Math.round(4 * K)
l = Math.max(0, l - m); t = Math.max(0, t - m); r = Math.min(W - 1, r + m); b = Math.min(H - 1, b + m)
const w = r - l + 1, h = b - t + 1
// Agrandi proprement (Lanczos) si la photo est petite : l'oiseau s'affiche en grand
const scale = Math.max(1, Math.min(3, 1100 / w))
await sharp(await sharp(out, { raw: { width: W, height: H, channels: 4 } }).extract({ left: l, top: t, width: w, height: h }).png().toBuffer())
  .resize({ width: Math.round(w * scale), kernel: 'lanczos3' }).webp({ quality: 86, alphaQuality: 95 }).toFile(path.join(dir, 'great-tit-cutout.webp'))

const pct = (v, total) => +((v / total) * 100).toFixed(3)
console.log({ left: pct(l, W), top: pct(t, H), width: pct(w, W), height: pct(h, H), ratio: +(w / h).toFixed(4) })
