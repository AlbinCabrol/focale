// ─────────────────────────────────────────────────────────────
//  PHOTOS DU SITE
//  Pour utiliser les vraies photos : dépose-les dans /public/photos
//  puis remplace ph(…) par photo('mon-image.jpg', 3000, 2000)
//  (largeur et hauteur réelles, utilisées pour le ratio d'affichage).
// ─────────────────────────────────────────────────────────────

// Photo locale (fonctionne aussi sous l'adresse GitHub Pages /focale/)
// eslint-disable-next-line no-unused-vars
const photo = (file, w, h) => ({ src: `${import.meta.env.BASE_URL}photos/${file}`, w, h })

const SIZES = { l: [1800, 1200], p: [1200, 1600], w: [2400, 1350], s: [1400, 1400] }

// Placeholder (picsum.photos) en attendant les vraies images
const ph = (id, r = 'l') => {
  const [w, h] = SIZES[r]
  return { src: `https://picsum.photos/id/${id}/${w}/${h}`, w, h }
}

export const hero = { ...ph(1018, 'w'), title: 'Hautes Terres', place: 'Écosse', year: 2019 }

export const preloader = [ph(1015, 'p'), ph(1036, 'p'), ph(1043, 'p'), ph(1047, 'p'), ph(1039, 'p'), ph(1018, 'p')]

export const manifestoImages = [ph(1021, 'l'), ph(1053, 'l'), ph(1056, 'l')]

export const series = [
  { ...ph(1015, 'l'), title: 'Lumière du Nord', place: 'Norvège', year: '2018 — 2021', count: 24 },
  { ...ph(1047, 'p'), title: 'Silences urbains', place: 'Paris · Lisbonne', year: '2012 — 2024', count: 38 },
  { ...ph(1039, 'l'), title: 'Eaux vives', place: 'Islande', year: '2016', count: 17 },
  { ...ph(1027, 'p'), title: 'Portraits', place: 'Atelier', year: '1998 — 2025', count: 52 },
  { ...ph(1036, 'l'), title: 'Hiver blanc', place: 'Alpes', year: '2022', count: 21 },
]

export const focus = { ...ph(1044, 'w'), title: 'Avant l’orage', place: 'Bretagne', year: 2020 }

const meta = (title, place, year, exif) => ({ title, place, year, exif })

export const archive = [
  { ...ph(1019, 'p'), ...meta('Rivage', 'Normandie', 2017, '50mm · f/8 · 1/250s') },
  { ...ph(1040, 'l'), ...meta('Forteresse', 'Écosse', 2019, '35mm · f/5.6 · 1/500s') },
  { ...ph(1041, 'l'), ...meta('Brume', 'Vosges', 2015, '85mm · f/2.8 · 1/125s') },
  { ...ph(1050, 'p'), ...meta('Ligne', 'Porto', 2023, '28mm · f/11 · 1/320s') },
  { ...ph(1057, 'l'), ...meta('Fjord', 'Norvège', 2018, '24mm · f/8 · 1/60s') },
  { ...ph(1067, 'p'), ...meta('Verticale', 'New York', 2014, '35mm · f/4 · 1/1000s') },
  { ...ph(1074, 'l'), ...meta('Regard', 'Kenya', 2011, '300mm · f/4 · 1/2000s') },
  { ...ph(1080, 'p'), ...meta('Nature morte', 'Atelier', 2021, '100mm · f/16 · 1/8s') },
  { ...ph(1043, 'l'), ...meta('Sous-bois', 'Jura', 2020, '50mm · f/2 · 1/60s') },
  { ...ph(1059, 'p'), ...meta('Matière', 'Lyon', 2022, '90mm · f/5.6 · 1/125s') },
  { ...ph(1076, 'l'), ...meta('Passage', 'Londres', 2013, '35mm · f/8 · 1/250s') },
  { ...ph(1069, 'p'), ...meta('Abysse', 'Monaco', 2016, '60mm · f/3.5 · 1/60s') },
]

export const portrait = { ...ph(1005, 'p') }
