// Rideau entre la Traversée (Dive) et les Séries. u : 0 → 1 sur une hauteur d'écran de
// défilement ; renvoie de combien la dernière photo s'est levée, en hauteurs d'écran.
// Départ à vitesse NULLE (la photo remplit l'écran puis se met en mouvement, sans à-coup),
// puis un peu plus vite que le défilement ; entièrement levée bien avant u = 1.
const SOFT = 0.09 // longueur du démarrage en douceur
export const curtainLift = (u) => u + 1.3 * u * u - SOFT * (1 - Math.exp(-u / SOFT))
