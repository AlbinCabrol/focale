# Focale — mémoire du projet

Portfolio photo animé, niveau « Awwwards », réalisé pour le père du propriétaire.
**Appareil principal : iPad (portrait ET paysage)**, puis desktop, puis téléphone.
Le propriétaire (Albin) débute avec Claude Code : explique simplement, en français.

- En ligne : https://albincabrol.github.io/focale/ (repo `AlbinCabrol/focale`, public, branche `main`)
- Stack : Vite + React 19 + GSAP 3 (ScrollTrigger, `useGSAP`) + Lenis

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
- Tester aussi dans **Firefox** (vraie fenêtre) : certains défauts n'existent que là et n'apparaissent pas dans les captures internes du navigateur. Piège connu : une image recadrée (`object-fit: cover`) dont l'opacité est entre 0 et 1 **déborde de son cadre**, même dans un parent `overflow: hidden` → assombrir avec un voile posé dessus (`.dive__veil`), jamais avec l'opacité de l'image.

## Conventions de code
- **Cible** : architecture orientée composants (un dossier par composant, JSX + CSS colocalisés), **CSS en BEM**, **tous les noms machines en anglais** (classes, ids, fichiers, variables, clés). Texte visible, aria/alt et commentaires restent en **français**.
- ⚠️ Conversion BEM **prévue** (agent `bem-architect`) : tant qu'elle n'est pas faite, le code utilise encore des préfixes abrégés (`sr-` séries, `fc-` focus, `ar-` archive, `pl-` preloader, `lb-` visionneuse). **Mettre ce fichier à jour après la conversion.**
- Animations : sélecteurs GSAP sur des **classes**, jamais sur des balises (les balises de titre ont été revues pour l'accessibilité).
- Langage de mouvement commun : `MOTION` dans `src/lib/smooth.js` (révélations de lignes et d'images). Ne pas réinventer des durées/courbes par section.
- Orange (`--accent`) en **petites touches** uniquement : repères (numéros de section, progression, flèches) et mots clés en italique. Jamais de surfaces, jamais dans la nav ni le HUD (`mix-blend-mode: difference` → l'orange y vire au bleu).
- Un seul `h1` (hero), hiérarchie de titres continue, sections reliées par `aria-labelledby`.
- Photos : `src/data/photos.js` — 12 vraies photos dans `public/photos/` (pour l'instant en 1024 px : les originaux HD sont à demander à Albin ; même nom de fichier = rien d'autre à changer). `focal` = point du sujet, gardé dans tous les recadrages (`position`, zoom du hero, diaphragme sur l'œil du lièvre, départ de « Faire le point »).
- **Ne rien inventer sur les photos** (lieu, date, réglages) : légendes = ce qu'on voit + nom d'espèce. À confirmer par Albin : noms d'espèces.
- Nouvelles sections : `src/components/<Nom>/<Nom>.jsx + .css`, BEM (`Dive`, `Bestiary`, `Flight`, `Lantern` suivent déjà la cible). Scènes collées en CSS (`position: sticky` sur un élément `data-sticky`, reconnu par `overlap-scan.js`) plutôt qu'un pin ScrollTrigger : rien à recalculer, pas d'ordre de refresh.

## Ordre des sections
Hero → Traversée (sans numéro) → (01) Séries → (02) Faire le point → (03) Bestiaire → (04) Envol → (05) Archive → (06) La lumière : mur de photos, puis clôture (la lanterne seule et « Focale »).
- **Hero + Traversée** (`Dive`) : `.dive` commence SOUS `.hero-wrap` (marge négative) ; le hero, collé, zoome puis s'efface dessus. Vraie perspective : taille = 1 / distance, seule la caméra avance (`camera(q)`). Les cadres sont opaques, c'est l'image dedans qui sort de l'ombre (sinon les photos se voient les unes à travers les autres). `id="top"` est sur l'enveloppe, pas sur la section collée.
- **Bestiaire** : UNE scène collée, UNE timeline pour toute la liste (un déclencheur par ligne se disputait la teinte et les images lors d'un saut). La liste ne suit pas le défilement : `listAt()` la fait avancer d'un nom à l'autre, avec un **temps de lecture** pour chaque espèce (`STEP`, `READ` ; `STEP` et `READ` sont repris dans le CSS). Albin trouvait le défilé 1:1 trop rapide : ne pas descendre sous ~0,5 écran de lecture (`scenes.js` → `reading()`).
- **Envol** : `render(p)` calcule tout ; oiseau détouré + fond sans oiseau générés par `tools/cutout.mjs`. La photo d'origine prend le relais à la fin.
- **Archive** : 10 photos, sans la mésange ni la lanterne (elles ont leur scène juste avant et juste après ; demande d'Albin pour la lanterne). Nombre et ordre choisis pour que les colonnes (3 en paysage, 2 en portrait) finissent ensemble, **jamais une photo seule en bas** : toute modification de `archive` (photos.js) se vérifie avec `scenes.js` → `grid()` sur tous les formats (`partage` ≥ 0,5).
- **La lumière** : trois tirages superposés (sombre, halo, entier), seule l'opacité change ; puis zoom arrière autour d'un point fixe commun à la lanterne et au mur (`wallLayout.js` place les rangées de `wall`, photos.js). **Clôture** (`CLOSING`) : les photos s'éteignent, un hexagone se referme sur la lanterne, « Focale » remonte à la place exacte du hero. Demandée par Albin (fin trop brusque sans elle).

## Séquence centrale (fragile, très travaillée)
Traversée → Séries → « Faire le point », **sans aucun arrêt de mouvement** :
1. **Rideau** : `.series-wrap` est posée SOUS la fin de la Traversée (marge négative, z-index inférieur) ; sa dernière photo, plein écran, se lève et découvre les Séries, déjà épinglées. Mouvement : `src/lib/curtain.js`, départ à vitesse nulle puis un peu plus vite que le scroll ; la scène reste collée, seul ce calcul la déplace. Chaque ligne du titre « Cinq regards, un monde. » ne s'anime qu'une fois **entièrement découverte**.
2. **Horizontal** : vitesse continue 0 → 1 → 0 px par px de scroll (glissements d'entrée/sortie proportionnés à la LARGEUR de l'écran).
3. **Diaphragme** : hexagone qui se referme sur la dernière photo, une fois celle-ci entière (plus tôt sur desktop/souris qu'en tactile). « Faire le point » est posée SOUS les Séries et épinglée dès le début du diaphragme.
Pièges connus :
- Traversée et hero en `scrub: true` : avec un lissage, le rideau partait avant que la photo remplisse l'écran (« coupée d'un coup »).
- Un déclencheur `top+=X` sur l'élément épinglé lui-même est repoussé de toute la durée du pin → positions absolues calées sur `pin.start`.
- GSAP écrase la propriété CSS `translate` → centrer sans `translate` les éléments animés.
- Pas de `loading="lazy"` sur les cartes des Séries (elles arrivent par le côté).
- Toute animation dont la vitesse change brutalement ou qui joue sur du texte encore caché a été signalée comme « clunky » par Albin.

## Performances (cible : iPad)
- Séries : chaque photo a son propre calque (`will-change` sur `.sr-frame img`), sinon toute la piste est redessinée à chaque image. Les mesures sont gardées dans `geo()` et oubliées à chaque `refreshInit` : toute nouvelle mesure lue pendant le défilement passe par là.
- Ce qui est recouvert n'est plus dessiné : **opacité 0 ou 1, jamais entre les deux** (piège Firefox), et pas `visibility` (le texte doit rester lu par les lecteurs d'écran).
- `.pl::after` (invisible) prépare la carte graphique aux dégradés de « La lumière » pendant l'intro : sans lui, accroc de ~0,2 s à la première arrivée (mesuré dans Chrome). Ne pas le retirer.
- Essayé puis écarté : photos des Séries calées sur les pixels (à-coups à vitesse lente), calques dédiés pour les colonnes de l'archive et le dégradé de « Faire le point » (rendu modifié).
- Vérifier la fidélité sur les **moments clés** seulement : Albin trouve la comparaison image par image de toute la page excessive.
- Quand les photos HD arriveront : prévoir plusieurs tailles (`srcset`), presque toutes les photos se chargent dès le départ.

## Contrôles qualité (dossier `qa/`, dev uniquement, pas dans la build)
Dans la console du site local : `const m = await import('/qa/xxx.js')`
- `overlap-scan.js` → `scan()` : chevauchements texte/texte, texte/ligne, texte/UI fixe, texte coupé. **Objectif : 0 sur tous les formats.**
- `series-timing.js` → `timing()` : rythme de la séquence Séries (rideau, diaphragme, vitesse, relais).
- `intro-reveal.js` → `check()` : lignes du titre des Séries jouées seulement une fois découvertes.
- `scenes.js` → `check()` : Traversée, mur final et clôture (couverture de l'écran, départ du rideau, mur rangé, à-coups) ; `reading()` : temps de lecture de chaque espèce ; `grid()` : bas de la grille de l'archive ; `fps()` : fluidité réelle, panneau visible.
- `lightbox.js` → `check()` : 9 scénarios de la visionneuse, tous `ok: true`.
- Autres scripts ajoutés par les agents : voir l'en-tête de chaque fichier.

## Agents (`.claude/agents/`)
`animation-polisher` (fluidité), `visual-qa` (coquilles visuelles), `hn-structure` (titres/sémantique), `mobile-polisher` (téléphone, Safari iOS), `perf-optimizer` (performances), `bem-architect` (conversion BEM/composants).
Orchestration : chaque agent ouvre **son propre onglet** navigateur ; deux agents ne modifient jamais les mêmes fichiers en même temps (`bem-architect` toujours **seul**) ; relire et revérifier leur travail avant de proposer une publication.

## Historique des choix validés par Albin
- **Le site montre les photos, il ne décrit pas son père** : pas de paragraphe, pas de biographie ni de chiffres, pas de contact ni d'appel à l'action (« Faites défiler », « Découvrir »…). Seuls restent les titres courts des scènes et les légendes. Manifeste, À propos et pied de page ont été retirés pour cette raison : ne pas les réintroduire.
- Police titres **Bodoni Moda** (Instrument Serif refusée) ; Geist / Geist Mono pour le texte.
- Pas de maquettes Figma : itération directe dans le code.
- Diaphragme hexagonal de sortie des Séries : validé et apprécié (ne pas le remplacer).
- Ombre portée sur les transitions : refusée.
