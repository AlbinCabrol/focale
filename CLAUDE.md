# Focale — mémoire du projet

Portfolio photo animé, niveau « Awwwards », réalisé pour le père du propriétaire.
**Appareil principal : iPad (portrait ET paysage)**, puis desktop, puis téléphone.
Le propriétaire (Albin) débute avec Claude Code : explique simplement, en français.

- En ligne : https://albincabrol.github.io/focale/ (repo `AlbinCabrol/focale`, public, branche `main`)
- Stack : Vite + React 19 + GSAP 3 (ScrollTrigger, SplitText, `useGSAP`) + Lenis

## Commandes (Windows)
Node n'est pas dans le PATH de Git Bash :
```bash
"/c/Program Files/nodejs/node.exe" node_modules/vite/bin/vite.js build   # préfixer MSYS_NO_PATHCONV=1 si BASE_PATH est défini
rm -rf dist                                                                # après une build de vérification
```
Serveur de dev : `preview_start` avec le nom `focale` (`.claude/launch.json`), http://localhost:5173.

## Règles de travail
- **Ne jamais commiter ni publier sans l'accord explicite d'Albin**, à chaque fois (un « oui, publie » vaut pour UNE publication).
- Publier = `git commit` + `git push origin main` → GitHub Actions (`.github/workflows/deploy.yml`) déploie sur Pages en ~1 min. Vérifier ensuite que le site en ligne sert bien le nouveau bundle (curl du CSS/JS de `https://albincabrol.github.io/focale/`).
- Messages de commit en français, avec la ligne `Co-Authored-By` demandée par le harness.
- Chaque changement visuel se vérifie sur plusieurs formats : **1180×820 et 820×1180 (iPad)**, 1132×737 (écran d'Albin), 375×812 / 393×852 (téléphone).
- Le panneau navigateur est souvent masqué → rAF gelé : faire tourner GSAP avec `run(ms)` de `qa/overlap-scan.js`, mesurer par script plutôt que par capture (moins de contexte consommé).
- Une erreur console dans l'onglet peut dater d'un rechargement à chaud : revérifier dans un **onglet neuf**.

## Conventions de code
- **Cible** : architecture orientée composants (un dossier par composant, JSX + CSS colocalisés), **CSS en BEM**, **tous les noms machines en anglais** (classes, ids, fichiers, variables, clés). Texte visible, aria/alt et commentaires restent en **français**.
- ⚠️ Conversion BEM **prévue** (agent `bem-architect`) : tant qu'elle n'est pas faite, le code utilise encore des préfixes abrégés (`sr-` séries, `fc-` focus, `ar-` archive, `ab-` à propos, `ft-` footer, `pl-` preloader, `mf-` manifeste, `lb-` visionneuse). **Mettre ce fichier à jour après la conversion.**
- Animations : sélecteurs GSAP sur des **classes**, jamais sur des balises (les balises de titre ont été revues pour l'accessibilité).
- Langage de mouvement commun : `MOTION` dans `src/lib/smooth.js` (révélations de lignes et d'images). Ne pas réinventer des durées/courbes par section.
- Orange (`--accent`) en **petites touches** uniquement : repères (numéros de section, progression, flèches) et mots clés en italique. Jamais de surfaces, jamais dans la nav ni le HUD (`mix-blend-mode: difference` → l'orange y vire au bleu).
- Un seul `h1` (hero), hiérarchie de titres continue, sections reliées par `aria-labelledby`.
- Photos : `src/data/photos.js` — vraies photos dans `public/photos/` via `photo('fichier.jpg', largeur, hauteur)` (placeholders picsum pour l'instant).

## Séquence centrale (fragile, très travaillée)
Manifeste → Séries → « Faire le point », **sans aucun arrêt de mouvement** :
1. **Rideau** : `.series-wrap` est posée SOUS la fin du manifeste (marge négative, z-index inférieur) ; le manifeste se lève (un peu plus vite que le scroll) et découvre les Séries, déjà épinglées. Chaque ligne du titre « Cinq regards, un monde. » ne s'anime qu'une fois **entièrement découverte**.
2. **Horizontal** : vitesse continue 0 → 1 → 0 px par px de scroll (glissements d'entrée/sortie proportionnés à la LARGEUR de l'écran).
3. **Diaphragme** : hexagone qui se referme sur la dernière photo, une fois celle-ci entière (plus tôt sur desktop/souris qu'en tactile). « Faire le point » est posée SOUS les Séries et épinglée dès le début du diaphragme.
Pièges connus :
- Un déclencheur `top+=X` sur l'élément épinglé lui-même est repoussé de toute la durée du pin → positions absolues calées sur `pin.start`.
- GSAP écrase la propriété CSS `translate` → centrer sans `translate` les éléments animés.
- Pas de `loading="lazy"` sur les cartes des Séries (elles arrivent par le côté).
- Toute animation dont la vitesse change brutalement ou qui joue sur du texte encore caché a été signalée comme « clunky » par Albin.

## Contrôles qualité (dossier `qa/`, dev uniquement, pas dans la build)
Dans la console du site local : `const m = await import('/qa/xxx.js')`
- `overlap-scan.js` → `scan()` : chevauchements texte/texte, texte/ligne, texte/UI fixe, texte coupé. **Objectif : 0 sur tous les formats.**
- `series-timing.js` → `timing()` : rythme de la séquence Séries (rideau, diaphragme, vitesse, relais).
- `intro-reveal.js` → `check()` : lignes du titre des Séries jouées seulement une fois découvertes.
- Autres scripts ajoutés par les agents : voir l'en-tête de chaque fichier.

## Agents (`.claude/agents/`)
`animation-polisher` (fluidité), `visual-qa` (coquilles visuelles), `hn-structure` (titres/sémantique), `mobile-polisher` (téléphone, Safari iOS), `perf-optimizer` (performances), `bem-architect` (conversion BEM/composants).
Orchestration : chaque agent ouvre **son propre onglet** navigateur ; deux agents ne modifient jamais les mêmes fichiers en même temps (`bem-architect` toujours **seul**) ; relire et revérifier leur travail avant de proposer une publication.

## Historique des choix validés par Albin
- Police titres **Bodoni Moda** (Instrument Serif refusée) ; Geist / Geist Mono pour le texte.
- Pas de maquettes Figma : itération directe dans le code.
- Diaphragme hexagonal de sortie des Séries : validé et apprécié (ne pas le remplacer).
- Ombre portée sur les transitions : refusée.
