// ─────────────────────────────────────────────────────────────
//  PHOTOS DU SITE
//  Les fichiers sont dans /public/photos. Pour remplacer une photo par sa version
//  haute définition : garder LE MÊME NOM de fichier, rien d'autre à changer ici
//  (largeur / hauteur ne servent qu'au ratio d'affichage).
//
//  focal : [x, y] en % — le point que l'œil doit garder (le sujet). Quand un cadre
//  recoupe la photo (plein écran, iPad debout), c'est autour de lui.
// ─────────────────────────────────────────────────────────────

// Adresse d'un fichier (fonctionne aussi sous l'adresse GitHub Pages /focale/)
export const photoUrl = (file) => `${import.meta.env.BASE_URL}photos/${file}`

const photo = (file, w, h, info) => ({
  src: photoUrl(file), w, h, ...info,
  position: `${info.focal[0]}% ${info.focal[1]}%`, // object-position
})

// Les cinq séries
const WATER = 'Au fil de l’eau'
const FLIGHT = 'En vol'
const MACRO = 'Petit monde'
const STILL = 'Choses calmes'
const SILENT = 'Sans bruit'

export const photos = {
  squirrel: photo('red-squirrel.jpg', 1024, 682, {
    title: 'Écureuil roux', latin: 'Sciurus vulgaris', series: SILENT, focal: [69, 42], tone: '#1b110a',
    alt: 'Écureuil roux dressé sur un tapis d’aiguilles de pin, une graine entre les pattes',
  }),
  reflections: photo('autumn-reflections.jpg', 1023, 682, {
    title: 'Reflets d’automne', series: WATER, focal: [68, 33], tone: '#1c0f07',
    alt: 'Silhouette d’un oiseau d’eau sur un lac aux reflets orange et dorés',
  }),
  pump: photo('water-pump.jpg', 683, 1024, {
    title: 'La vieille pompe', series: STILL, focal: [24, 56], tone: '#1a0f0b',
    alt: 'Vieille pompe à eau rouillée et pots de fleurs rouges, au bord d’une rue',
  }),
  tit: photo('great-tit.jpg', 1024, 682, {
    title: 'Mésange charbonnière', latin: 'Parus major', series: FLIGHT, focal: [35, 79], tone: '#0c1208',
    alt: 'Mésange charbonnière en plein vol, ailes déployées, sur un fond de feuillage sombre',
  }),
  foxCub: photo('fox-cub.jpg', 1024, 683, {
    title: 'Renardeau', latin: 'Vulpes vulpes', series: SILENT, focal: [41, 35], tone: '#0f1608',
    alt: 'Renardeau assis dans l’herbe, aperçu à travers un feuillage flou',
  }),
  grebes: photo('little-grebes.jpg', 1024, 683, {
    title: 'Grèbes castagneux', latin: 'Tachybaptus ruficollis', series: WATER, focal: [66, 60], tone: '#0f1610',
    alt: 'Deux grèbes castagneux qui se querellent dans une gerbe d’éclaboussures',
  }),
  ladybird: photo('ladybird.jpg', 1024, 682, {
    title: 'Coccinelle', latin: 'Coccinellidae', series: MACRO, focal: [31, 41], tone: '#131509',
    alt: 'Coccinelle suspendue sous un brin d’herbe courbé',
  }),
  mantis: photo('praying-mantis.jpg', 1023, 682, {
    title: 'Mante religieuse', latin: 'Mantis religiosa', series: MACRO, focal: [67, 40], tone: '#1a0d13',
    alt: 'Mante religieuse brune dressée devant une fleur rose vif',
  }),
  hare: photo('brown-hare.jpg', 1024, 683, {
    title: 'Lièvre d’Europe', latin: 'Lepus europaeus', series: SILENT, focal: [52.3, 47.7], tone: '#1a100a',
    alt: 'Lièvre de profil, tapi dans les herbes et les fleurs au bord d’un chemin',
  }),
  kingfisherPerched: photo('kingfisher-perched.jpg', 1023, 682, {
    title: 'Martin-pêcheur', latin: 'Alcedo atthis', series: WATER, focal: [67, 36], tone: '#0c1413',
    alt: 'Martin-pêcheur posé sur un tronc échoué, au bord de l’eau',
  }),
  kingfisherFlight: photo('kingfisher-flight.jpg', 682, 1024, {
    title: 'Martin-pêcheur en vol', latin: 'Alcedo atthis', series: FLIGHT, focal: [49, 58], tone: '#101211',
    alt: 'Martin-pêcheur en vol, ailes relevées, au-dessus d’une eau grise',
  }),
  lantern: photo('snowy-lantern.jpg', 1024, 683, {
    title: 'Lanterne sous la neige', series: STILL, focal: [75, 45], tone: '#0a0d16',
    alt: 'Lanterne allumée et couverte de neige, sa lumière chaude sur un mur de bois',
  }),
}

const p = photos

export const hero = p.reflections

export const preloader = [p.squirrel, p.kingfisherFlight, p.mantis, p.pump, p.hare, p.reflections]

// Traversée : les photos dans l'ordre où on les croise. spot : écart au centre de l'écran
// (en largeur, en hauteur) quand la photo est à sa taille naturelle.
// last : celle qui remplit l'écran au bout du chemin.
export const dive = {
  photos: [
    { ...p.squirrel, spot: [-0.27, -0.08] },
    { ...p.kingfisherFlight, spot: [0.27, 0.03] },
    { ...p.mantis, spot: [-0.21, 0.19] },
    { ...p.grebes, spot: [0.25, -0.18] },
    { ...p.pump, spot: [-0.3, 0.02] },
    { ...p.ladybird, spot: [0.24, 0.2] },
    { ...p.hare, spot: [-0.22, -0.19] },
  ],
  last: p.kingfisherPerched,
}

// Une photo de couverture par série ; count = nombre réel de photos de la série
// sur le site. La dernière est celle sur laquelle le diaphragme se referme :
// il se centre sur son point focal (l'œil du lièvre).
const count = (series) => Object.values(photos).filter((x) => x.series === series).length
const cover = (photo, subjects) => ({ ...photo, title: photo.series, subjects, count: count(photo.series) })

export const series = [
  cover(p.grebes, 'Grèbes, martin-pêcheur'),
  cover(p.kingfisherFlight, 'Martin-pêcheur, mésange'),
  cover(p.mantis, 'Mante, coccinelle'),
  cover(p.pump, 'Pompe, lanterne'),
  cover(p.hare, 'Lièvre, renardeau, écureuil'),
]

export const focus = p.foxCub

// Bestiaire : une espèce par ligne
export const bestiary = [
  { ...p.squirrel, scene: 'Sur les aiguilles de pin' },
  { ...p.tit, scene: 'Ailes déployées' },
  { ...p.foxCub, scene: 'Derrière les feuilles' },
  { ...p.grebes, scene: 'Querelle à la surface' },
  { ...p.ladybird, scene: 'Au bout d’un brin d’herbe' },
  { ...p.mantis, scene: 'Face à la fleur' },
  { ...p.hare, scene: 'Au bord du chemin' },
  { ...p.kingfisherPerched, scene: 'Posé sur un tronc' },
]

// Envol : l'oiseau détouré et la photo sans lui (générés par tools/cutout.mjs).
// left / top / width / height : place de l'oiseau dans la photo, en %.
export const flight = {
  ...p.tit,
  background: photoUrl('great-tit-background.webp'),
  cutout: { src: photoUrl('great-tit-cutout.webp'), left: 18.75, top: 63.636, width: 32.129, height: 33.724 },
}

export const lantern = p.lantern

// Grille de l'archive. Sans la mésange ni la lanterne : elles ont leur propre scène juste
// avant (Envol) et juste après (La lumière).
// Répartie en 3 colonnes (paysage) ou 2 (portrait), une photo à tour de rôle. Pour que les
// colonnes finissent ensemble, sans photo seule en bas : 10 photos, et les deux verticales
// (plus de deux fois plus hautes) dans des colonnes différentes sur les deux grilles, hors
// de la première en paysage (elle a déjà une photo de plus). Contrôle : qa/scenes.js → grid().
export const archive = [
  p.squirrel, p.mantis, p.kingfisherFlight,
  p.reflections, p.foxCub, p.grebes,
  p.ladybird, p.pump, p.hare,
  p.kingfisherPerched,
]

// Mur final : des rangées, comme des tirages accrochés. La lanterne garde sa place
// parmi eux ; c'est elle qui éclaire les autres (Lantern.jsx).
export const wall = {
  landscape: [
    [p.squirrel, p.kingfisherFlight, p.mantis, p.foxCub],
    [p.grebes, p.lantern, p.hare, p.pump],
    [p.ladybird, p.tit, p.reflections, p.kingfisherPerched],
  ],
  portrait: [
    [p.squirrel, p.mantis],
    [p.grebes, p.kingfisherFlight, p.foxCub],
    [p.lantern, p.hare],
    [p.ladybird, p.pump, p.tit],
    [p.reflections, p.kingfisherPerched],
  ],
}
