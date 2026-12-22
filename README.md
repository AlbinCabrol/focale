# Focale

Portfolio photo — Vite + React + GSAP (ScrollTrigger) + Lenis.

## Lancer

```
npm install
npm run dev
```

`npm run build` génère le site statique dans `dist/` (déployable sur Netlify, Vercel, OVH…).

## Remplacer les photos

Les photos sont dans `public/photos/`, décrites dans `src/data/photos.js` (titre, nom latin,
série, texte alternatif, et `focal` : le point du sujet, en %, gardé dans tous les recadrages).

- **Version haute définition d'une photo existante** : même nom de fichier, rien d'autre à changer
  (JPG, ~2400 px de large, compressé).
- **Nouvelle photo** : l'ajouter à `photos`, puis dans la liste voulue (`archive`, `wall`, `series`…).
- **Mésange (section Envol)** : si `great-tit.jpg` change, relancer le détourage :
  `npm install --no-save sharp` puis `node tools/cutout.mjs`, et reporter les valeurs affichées
  dans `flight.cutout`.

## Structure

- `Preloader` — intro : poses qui défilent, « Focale » passe du flou au net, l'obturateur s'ouvre
- `Hero` — titre géant, image qui s'ouvre ; au scroll, on entre DANS la photo
- `Dive` — « Traversée » : on avance entre des photos suspendues en profondeur ; la dernière remplit l'écran et se lève comme un rideau
- `Series` — scroll horizontal épinglé avec parallaxe
- `Focus` — « Faire le point » : l'image passe du flou au net, bague de mise au point
- `Bestiary` — les noms d'espèces défilent, une photo change avec eux (volet lié au scroll) ; chaque espèce a son temps de lecture (`STEP`, `READ`)
- `Flight` — « Envol » : la phrase passe DERRIÈRE la mésange détourée, puis la photo entière se révèle
- `Archive` — grille à colonnes décalées + visionneuse plein écran
- `Lantern` — « Attendre la lumière » : la lanterne s'allume, puis on recule et sa lumière découvre un mur avec toutes les photos (rangées décrites dans `wall`, `photos.js`) ; clôture : les photos s'éteignent, un hexagone se referme sur la lanterne et « Focale » remonte
- `Hud` — viseur fixe (focale, ouverture, vitesse, n° de pose) piloté par le scroll

## Mise en ligne

Chaque push sur `main` déclenche `.github/workflows/deploy.yml`, qui construit le site
et le publie sur GitHub Pages (Settings → Pages → Source : **GitHub Actions**).

## Contrôle qualité (dev)

`qa/overlap-scan.js` détecte les chevauchements visuels (texte sur texte, texte sur une ligne,
texte sous la nav/le HUD à l'arrêt, texte coupé par le bord) sur toute la page, animations posées.
Site lancé en local, dans la console du navigateur :

```js
const { scan } = await import('/qa/overlap-scan.js')
await scan()   // → { format, problemes: [...] }
```

En développement, `gsap` et `ScrollTrigger` sont aussi exposés dans la console (pas en production).
