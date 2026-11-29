// Ouvre les liens YouTube, Instagram et TikTok dans leur appli.
//
// Depuis une bio, la page s'ouvre dans le navigateur intégré d'Instagram ou de TikTok.
// Un lien youtube.com y reste en version web, où la personne n'est pas connectée.
// Au toucher, on tente l'appli ; si rien ne s'ouvre, on retombe sur le lien web.
//
// - Android : un lien intent:// vers le paquet de l'appli, avec le lien web en secours
//   (Chrome s'en sert tout seul si l'appli n'est pas installée).
// - iPhone : un schéma d'appli (youtube://, instagram://), seulement dans les navigateurs
//   intégrés. Safari passe déjà les liens https à l'appli installée.
// - Ordinateur : rien ne change.
//
// Le href reste le lien https : appui long, copie du lien et Umami voient la vraie adresse.
// Un lien peut préciser son adresse iPhone avec data-app-ios (YouTube : l'identifiant de
// chaîne, plus sûr que le @pseudo dans l'appli).

const APPS = [
  {
    hosts: ["www.youtube.com", "youtube.com", "m.youtube.com"],
    android: "com.google.android.youtube",
    ios: (url) => `youtube://www.youtube.com${url.pathname}${url.search}`
  },
  {
    hosts: ["www.instagram.com", "instagram.com"],
    android: "com.instagram.android",
    ios: (url) => {
      const user = url.pathname.match(/^\/([A-Za-z0-9._]+)\/?$/)?.[1];
      return user ? `instagram://user?username=${user}` : null;
    }
  },
  {
    hosts: ["www.tiktok.com", "tiktok.com"],
    android: "com.zhiliaoapp.musically",
    // Pas de schéma public qui ouvre un profil TikTok à partir du pseudo.
    ios: () => null
  }
];

// Le délai avant de retomber sur le web. Assez long pour laisser à l'iPhone le temps
// d'afficher « Ouvrir dans YouTube ? » sans repartir sur la page web pendant ce temps.
const FALLBACK_DELAY_MS = 2500;

const IN_APP_BROWSER = /Instagram|FBAN|FBAV|FB_IAB|musical_ly|BytedanceWebview|TikTok|Snapchat|LinkedInApp|Twitter|Line\//;

export function detectContext(userAgent = "", maxTouchPoints = 0) {
  const ua = String(userAgent ?? "");
  // Un iPad récent se présente comme un Mac : on le reconnaît à son écran tactile.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && maxTouchPoints > 1);
  const android = !ios && /Android/.test(ua);
  const platform = ios ? "ios" : android ? "android" : "other";
  // Les navigateurs intégrés de l'iPhone n'ont pas le jeton « Safari/ », et ceux d'Android ont « ; wv) ».
  const inApp = platform !== "other" && (IN_APP_BROWSER.test(ua) || (ios && !/Safari\//.test(ua)) || (android && /; wv\)/.test(ua)));
  return { platform, inApp };
}

export function appLinkFor(href, context, iosOverride) {
  let url;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.protocol !== "https:") return null;
  const app = APPS.find((entry) => entry.hosts.includes(url.hostname));
  if (!app) return null;

  if (context.platform === "android") {
    const intent = `intent://${url.host}${url.pathname}${url.search}#Intent;scheme=https;package=${app.android};S.browser_fallback_url=${encodeURIComponent(href)};end`;
    return { app: intent, fallback: href };
  }
  if (context.platform === "ios" && context.inApp) {
    const scheme = iosOverride || app.ios(url);
    return scheme ? { app: scheme, fallback: href } : null;
  }
  return null;
}

function openInApp(doc, link) {
  const view = doc.defaultView;
  let timer;
  const cancel = () => view.clearTimeout(timer);
  timer = view.setTimeout(() => {
    // Une page cachée veut dire que l'appli a pris l'écran : on ne touche à rien.
    if (!doc.hidden) view.location.assign(link.fallback);
  }, FALLBACK_DELAY_MS);
  doc.addEventListener("visibilitychange", () => { if (doc.hidden) cancel(); }, { once: true });
  view.addEventListener("pagehide", cancel, { once: true });
  view.location.href = link.app;
}

export function initAppLinks(root = document) {
  const view = root.defaultView ?? window;
  const context = detectContext(view.navigator?.userAgent, view.navigator?.maxTouchPoints);
  if (context.platform === "other") return;

  for (const anchor of root.querySelectorAll("a[href]")) {
    if (anchor.dataset.appLinkReady) continue;
    const link = appLinkFor(anchor.getAttribute("href"), context, anchor.dataset.appIos);
    if (!link) continue;
    anchor.dataset.appLinkReady = "1";
    anchor.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openInApp(root, link);
    });
  }
}

if (typeof document !== "undefined") initAppLinks();
