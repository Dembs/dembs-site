// Dessine la carte de l'accueil : une mer de nuit en tuiles, des îles pixel et le
// chemin pointillé que Kuts suit. Sortie : un <svg> en coordonnées de tuiles,
// collé dans index.html entre les marqueurs <!-- carte --> et <!-- /carte -->.
// Lancer : node outils/carte.mjs  (réécrit index.html en place)
import { readFileSync, writeFileSync } from "node:fs";

const L = 48, H = 30;
let graine = 7;
const hasard = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);

export const ILES = [
  { id: "depart", x: 5, y: 24, r: 2.6 },
  { id: "lab", x: 13, y: 20, r: 4.6 },
  { id: "motion", x: 23, y: 11, r: 6.4 },
  { id: "guide", x: 37, y: 8, r: 4.6 },
  { id: "apps", x: 39, y: 22, r: 4.4 },
];

const sol = new Map();
for (const ile of ILES) {
  for (let y = 0; y < H; y++) for (let x = 0; x < L; x++) {
    const dx = (x + 0.5 - ile.x) / (ile.r * 1.25), dy = (y + 0.5 - ile.y) / ile.r;
    const d = Math.hypot(dx, dy) + (hasard() - 0.5) * 0.22;
    if (d < 1) sol.set(`${x},${y}`, ile.id);
  }
}
const terre = (x, y) => sol.has(`${x},${y}`);

const R = [];
const rect = (x, y, w, h, c) => R.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);

// Vagues : de petits traits clairs, jamais sur une île.
for (let i = 0; i < 70; i++) {
  const x = Math.floor(hasard() * (L - 2)), y = Math.floor(hasard() * H);
  if (terre(x, y) || terre(x + 1, y) || terre(x, y + 1)) continue;
  rect(x + 0.25, y + 0.5, 1.25, 0.25, "#1d2a63");
}
// Falaise sous chaque île, puis le sable du bord, puis l'herbe.
for (const k of sol.keys()) {
  const [x, y] = k.split(",").map(Number);
  if (!terre(x, y + 1)) rect(x, y + 1, 1, 0.75, "#123a3a");
}
for (const k of sol.keys()) {
  const [x, y] = k.split(",").map(Number);
  const bord = !terre(x - 1, y) || !terre(x + 1, y) || !terre(x, y - 1) || !terre(x, y + 1);
  rect(x, y, 1, 1, bord ? "#c9a96e" : "#2f9e66");
}
for (const k of sol.keys()) {
  const [x, y] = k.split(",").map(Number);
  const bord = !terre(x - 1, y) || !terre(x + 1, y) || !terre(x, y - 1) || !terre(x, y + 1);
  if (!bord && hasard() < 0.14) rect(x + 0.25, y + 0.25, 0.5, 0.25, "#45c07f");
}

// Le chemin : de case en case, en L, d'une île à la suivante.
export const CHEMIN = [];
const pas = (a, b) => {
  let [x, y] = a;
  while (x !== b[0]) { CHEMIN.push([x, y]); x += Math.sign(b[0] - x); }
  while (y !== b[1]) { CHEMIN.push([x, y]); y += Math.sign(b[1] - y); }
};
const ARRETS = ILES.map((ile) => [Math.round(ile.x), Math.round(ile.y)]);
for (let i = 0; i < ARRETS.length - 1; i++) pas(ARRETS[i], ARRETS[i + 1]);
CHEMIN.push(ARRETS.at(-1));
const indexArret = ARRETS.map(([ax, ay]) => CHEMIN.findIndex(([x, y]) => x === ax && y === ay));
CHEMIN.forEach(([x, y], i) => { if (i % 2 === 0) rect(x + 0.375, y + 0.375, 0.25, 0.25, "#ffd23f"); });

// Une balise par arrêt : un carré de case avec bord sombre.
ILES.forEach((ile, i) => {
  const [x, y] = ARRETS[i];
  rect(x + 0.125, y + 0.125, 0.75, 0.75, "#0b1026");
  rect(x + 0.25, y + 0.25, 0.5, 0.5, ile.id === "depart" ? "#3d7bff" : "#ffd23f");
});

const svg = `<svg class="carte-fond" viewBox="0 0 ${L} ${H}" shape-rendering="crispEdges" aria-hidden="true" focusable="false"><rect width="${L}" height="${H}" fill="#101838"/>${R.join("")}</svg>`;
const donnees = `<script type="application/json" id="carte-chemin">${JSON.stringify({ l: L, h: H, chemin: CHEMIN, arrets: Object.fromEntries(ILES.map((ile, i) => [ile.id, indexArret[i]])) })}</script>`;

const fichier = new URL("../index.html", import.meta.url);
const html = readFileSync(fichier, "utf8");
const debut = "<!-- carte -->", fin = "<!-- /carte -->";
const a = html.indexOf(debut), b = html.indexOf(fin);
if (a < 0 || b < 0) throw new Error("marqueurs de carte introuvables dans index.html");
writeFileSync(fichier, html.slice(0, a + debut.length) + svg + donnees + html.slice(b));
console.log(`carte : ${R.length} tuiles, chemin ${CHEMIN.length} cases, arrêts ${indexArret.join(",")}`);
