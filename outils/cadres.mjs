// Les cadres pixel du site (panneaux, touches), dessinés en SVG sur une grille de
// 9 unités et posés en border-image. Lancer : node outils/cadres.mjs
// (réécrit le bloc /* cadres */ ... /* /cadres */ de assets/css/monde.css).
import { readFileSync, writeFileSync } from "node:fs";

const uri = (w, h, corps) => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}' shape-rendering='crispEdges'>${corps}</svg>`)}")`;
const r = (x, y, w, h, c) => `<rect x='${x}' y='${y}' width='${w}' height='${h}' fill='${c}'/>`;

// Un cadre à coins en escalier : trait d'une unité, fond plein.
function cadre(trait, fond) {
  return uri(9, 9, [r(2, 1, 5, 1, fond), r(1, 2, 7, 5, fond), r(2, 7, 5, 1, fond),
    r(2, 0, 5, 1, trait), r(2, 8, 5, 1, trait), r(0, 2, 1, 5, trait), r(8, 2, 1, 5, trait),
    r(1, 1, 1, 1, trait), r(7, 1, 1, 1, trait), r(1, 7, 1, 1, trait), r(7, 7, 1, 1, trait)].join(""));
}
// Une touche : le même cadre, avec une lèvre plus sombre en bas qui donne l'épaisseur.
function touche(trait, fond, levre, haut) {
  return uri(9, 11, [r(2, 1, 5, 1, fond), r(1, 2, 7, 5, fond), r(1, 7, 7, 2, levre), r(2, 9, 5, 1, levre),
    r(2, 2, 5, 1, haut),
    r(2, 0, 5, 1, trait), r(2, 10, 5, 1, trait), r(0, 2, 1, 7, trait), r(8, 2, 1, 7, trait),
    r(1, 1, 1, 1, trait), r(7, 1, 1, 1, trait), r(1, 9, 1, 1, trait), r(7, 9, 1, 1, trait)].join(""));
}

const vars = {
  "--cadre-panneau": cadre("#3d5bbf", "#141b3d"),
  "--cadre-panneau-vif": cadre("#ffd23f", "#141b3d"),
  "--cadre-vert": cadre("#3ddc84", "#12263a"),
  "--cadre-clair": cadre("#0b1026", "#f2f6ff"),
  "--cadre-ile": cadre("#0b1026", "#141b3d"),
  "--cadre-ile-vif": cadre("#0b1026", "#ffd23f"),
  "--touche": touche("#0b1026", "#ffd23f", "#c99a12", "#ffe680"),
  "--touche-survol": touche("#0b1026", "#ffe27a", "#d6a71c", "#fff0a8"),
  "--touche-vert": touche("#0b1026", "#3ddc84", "#239a58", "#7ff0b0"),
};
const bloc = `/* cadres */\n:root {\n${Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`).join("\n")}\n}\n/* /cadres */`;
const fichier = new URL("../assets/css/monde.css", import.meta.url);
const css = readFileSync(fichier, "utf8");
const a = css.indexOf("/* cadres */"), b = css.indexOf("/* /cadres */");
if (a < 0 || b < 0) throw new Error("bloc /* cadres */ introuvable");
writeFileSync(fichier, css.slice(0, a) + bloc + css.slice(b + "/* /cadres */".length));
console.log("cadres :", Object.keys(vars).length);
