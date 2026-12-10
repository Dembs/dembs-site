// La carte de l'accueil : toucher une île fait marcher Kuts case par case le long
// du chemin, puis ouvre la destination. Sans JavaScript, ou avec le mouvement
// réduit, les îles restent de simples liens.

// Sprite de Kuts : 8 poses de 60 x 53. 0 salue, 2 debout, 5 file vers la droite.
const POSE = { salue: 0, debout: 2, marche: [5, 2] };
// Un pas par case, mais le trajet le plus long tient en 1,2 s.
const PAS_MS = 45, TRAJET_MAX_MS = 1200;

export function trajet(chemin, de, vers) {
  if (de === vers) return [chemin[de]];
  const sens = vers > de ? 1 : -1;
  const cases = [];
  for (let i = de; i !== vers + sens; i += sens) cases.push(chemin[i]);
  return cases;
}

export function initCarte(root = document) {
  const carte = root.querySelector("[data-carte]");
  const donnees = root.getElementById?.("carte-chemin");
  const kuts = carte?.querySelector("[data-kuts]");
  if (!carte || !donnees || !kuts) return;
  const { chemin, arrets } = JSON.parse(donnees.textContent);
  const view = root.defaultView ?? window;
  let ici = arrets.depart;
  let enRoute = false;

  const poser = ([x, y], pose) => {
    kuts.style.setProperty("--kx", x + 0.5);
    kuts.style.setProperty("--ky", y + 0.5);
    kuts.style.setProperty("--frame", pose);
  };
  poser(chemin[ici], POSE.salue);
  view.setTimeout(() => { if (!enRoute) kuts.style.setProperty("--frame", POSE.debout); }, 1600);

  carte.addEventListener("click", (event) => {
    const ile = event.target.closest("a[data-ile]");
    if (!ile || enRoute || event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    const but = arrets[ile.dataset.ile];
    if (but === undefined || view.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    event.preventDefault();
    enRoute = true;
    const cases = trajet(chemin, ici, but);
    // Kuts regarde dans le sens de la marche.
    kuts.style.scale = but < ici ? "-1 1" : "1 1";
    let n = 0;
    const avancer = () => {
      poser(cases[n], POSE.marche[n % 2]);
      n += 1;
      if (n < cases.length) { view.setTimeout(avancer, Math.min(PAS_MS, TRAJET_MAX_MS / cases.length)); return; }
      ici = but;
      kuts.style.setProperty("--frame", POSE.salue);
      view.setTimeout(() => {
        enRoute = false;
        kuts.style.setProperty("--frame", POSE.debout);
        const href = ile.getAttribute("href");
        if (href.startsWith("#")) root.getElementById(href.slice(1))?.scrollIntoView({ behavior: "smooth", block: "start" });
        else view.location.href = ile.href;
      }, 320);
    };
    avancer();
  });
}

if (typeof document !== "undefined") initCarte();
