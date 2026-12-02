# Focale

Portfolio photo — Vite + React + GSAP (ScrollTrigger, SplitText) + Lenis.

## Lancer

```
npm install
npm run dev
```

`npm run build` génère le site statique dans `dist/` (déployable sur Netlify, Vercel, OVH…).

## Remplacer les photos

1. Déposer les images dans `public/photos/` (JPG ~2400px de large max, compressées).
2. Dans `src/data/photos.js`, remplacer `ph(…)` par `photo('fichier.jpg', 3000, 2000)`
   (w/h = dimensions réelles, utilisées pour le ratio).

## Structure

- `Preloader` — intro : poses qui défilent, « Focale » passe du flou au net, l'obturateur s'ouvre
- `Hero` — titre géant, image qui s'ouvre, collimateur autofocus qui suit la souris
- `Manifesto` — texte révélé mot à mot au scroll, images en ligne
- `Series` — scroll horizontal épinglé avec parallaxe
- `Focus` — « Faire le point » : l'image passe du flou au net, bague de mise au point
- `Archive` — grille à colonnes décalées + visionneuse plein écran
- `About`, `Footer`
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
