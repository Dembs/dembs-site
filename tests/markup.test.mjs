import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, stat } from "node:fs/promises";

const lire = (chemin) => readFile(new URL(`../${chemin}`, import.meta.url), "utf8");
const html = await lire("index.html");
const vente = await lire("motion-stack/index.html");
const css = await lire("assets/css/monde.css");
const section = (page, id) => page.match(new RegExp(`<(section|article)\\b[^>]*id="${id}"[\\s\\S]*?</\\1>`))?.[0] ?? "";
const visible = (page) => page.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "").replace(/<[^>]+>/g, " ");

test("the homepage promises learning to create with AI, with the course first", () => {
  assert.match(html, /<h1 id="titre-accueil">Apprends à créer avec l’IA\.<\/h1>/);
  const accueil = html.match(/<section class="accueil"[\s\S]*?<\/section>/)?.[0] ?? "";
  assert.match(accueil, /<a class="touche" href="motion-stack\/">Voir la formation<\/a>/);
  const ordre = ["formations", "lab", "apps", "qui", "materiel"].map((id) => html.indexOf(`id="${id}"`));
  assert.ok(ordre.every((pos) => pos > 0), "every section is present");
  assert.deepEqual([...ordre].sort((a, b) => a - b), ordre, "sections keep their order");
});

test("the homepage shows no price: prices wait at the bottom of each sales page", () => {
  assert.doesNotMatch(visible(html), /€/);
  assert.doesNotMatch(html, /buy\.stripe\.com/);
  const tete = vente.slice(0, vente.indexOf('id="offres"'));
  // Les abonnements Claude et ChatGPT restent affichés : ce sont des frais, pas le prix de la formation.
  assert.doesNotMatch(visible(tete), /\b(29|49|25)\s*&nbsp;€|\b(29|49|25) €/, "no course price above the offers");
});

test("the paid calls are gone from the homepage", () => {
  assert.doesNotMatch(html, /cal\.com|Accompagnement|cadrage|Audit avant/i);
});

test("the homepage keeps its outside destinations", () => {
  for (const destination of [
    "https://klubizz.com/@dembs-lab",
    "https://ressources.dembs.fr/guide",
    "https://www.tiktok.com/@dembstech",
    "https://www.instagram.com/iam_dembs",
    "https://www.youtube.com/@dembstv4129",
    "https://apps.apple.com/fr/app/streetpark-street-workout/id6760240703"
  ]) assert.ok(html.includes(destination), destination);
});

test("affiliate gear links are all there, sponsored and disclosed", async () => {
  const materiel = section(html, "materiel");
  const liens = [...materiel.matchAll(/<a\b[^>]*href="https:\/\/amzn\.to\/[^"]+"[^>]*>/g)].map(([lien]) => lien);
  assert.equal(liens.length, 6);
  for (const lien of liens) {
    assert.match(lien, /\btarget="_blank"/);
    assert.match(lien, /\brel="[^"]*\bsponsored\b[^"]*\bnoopener\b[^"]*"/);
  }
  assert.equal((materiel.match(/Lien affilié/g) ?? []).length, 6);
  assert.match(materiel, /En tant que Partenaire Amazon, je réalise un bénéfice sur les achats remplissant les conditions requises\./);
  const osmo = await readFile(new URL("../assets/images/osmo-pocket-3.png", import.meta.url));
  assert.equal(createHash("sha256").update(osmo).digest("hex"), "cd07891549d00f011c6f6fbb148107be238ee91163a2223bc942e9e71aa93c7d");
});

test("the app picker is a static grid of the four apps", () => {
  const grille = html.match(/<div id="app-grid"[\s\S]*?<\/div>/)?.[0] ?? "";
  assert.deepEqual([...grille.matchAll(/data-app-id="([^"]+)"/g)].map(([, id]) => id), ["streetpark", "civi", "last-rep", "bascule"]);
  assert.equal((grille.match(/aria-current="true"/g) ?? []).length, 1);
  assert.match(html, /quatre apps au compteur, deux sur les stores/);
});

test("the menu toggle and the campaign slot stay accessible", () => {
  for (const page of [html, vente]) {
    assert.match(page, /<button class="menu-toggle" type="button" data-menu-toggle aria-controls="site-menu" aria-expanded="false" aria-label="Ouvrir le menu">/);
    assert.match(page, /<nav id="site-menu" class="menu-panel" aria-label="Menu" hidden>/);
  }
  assert.match(html, /<aside id="campaign" class="campagne" hidden>/);
  assert.match(css, /\[hidden\] \{ display: none !important; \}/);
});

test("fonts are self-hosted, preloaded and on disk", async () => {
  const fichiers = [...css.matchAll(/url\(\.\.\/fonts\/([^)]+)\)/g)].map(([, f]) => f);
  assert.ok(fichiers.length >= 5);
  for (const f of fichiers) assert.ok((await stat(new URL(`../assets/fonts/${f}`, import.meta.url))).size > 1000, f);
  for (const page of [html, vente]) {
    assert.doesNotMatch(page, /fonts\.googleapis|fonts\.gstatic/);
    assert.match(page, /rel="preload" as="font" type="font\/woff2" href="[^"]*jersey-10-400-latin\.woff2" crossorigin/);
  }
});

test("analytics run cookie-free through Umami on the homepage", () => {
  assert.match(html, /<script defer src="https:\/\/cloud\.umami\.is\/script\.js" data-website-id="ec731288-9516-4e50-88cb-d014819a7fbc"><\/script>/);
});

test("visible copy never uses long or en dashes", () => {
  for (const page of [html, vente]) assert.doesNotMatch(visible(page), /[—–]/);
});

test("the sales page sells the two public offers through Stripe", () => {
  const offres = section(vente, "offres");
  assert.match(offres, /<a class="touche" href="https:\/\/buy\.stripe\.com\/[^"]+">Prendre Motion Stack · 29&nbsp;€<\/a>/);
  assert.match(offres, /<a class="touche" href="https:\/\/buy\.stripe\.com\/[^"]+">Tout prendre · 49&nbsp;€<\/a>/);
  assert.match(offres, /href="\.\.\/cgv\.html"/);
});

test("the 3D add-on is never sold on the public page, only pointed to the member space", () => {
  assert.equal((vente.match(/buy\.stripe\.com/g) ?? []).length, 2);
  assert.match(vente, /L’ajout 3D, à 25&nbsp;€, t’attend dans <a href="\.\.\/cours\/">ton espace<\/a>/);
});

test("the sales page states the real running costs and never fakes a price", () => {
  assert.match(vente, /Claude Pro[\s\S]*?≈ 22&nbsp;€\/mois/);
  assert.match(vente, /ChatGPT Plus[\s\S]*?≈ 23&nbsp;€\/mois/);
  assert.doesNotMatch(vente, /<s>|<del>|line-through/);
  assert.match(vente, /<link rel="canonical" href="https:\/\/dembs\.fr\/motion-stack\/">/);
});

test("no Stripe test link ships on any page", async () => {
  for (const page of ["index.html", "motion-stack/index.html", "cours/index.html", "guide-app/index.html", "liens/index.html"]) {
    assert.doesNotMatch(await lire(page), /buy\.stripe\.com\/test_/, page);
  }
});
