import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { appLinkFor, detectContext, initAppLinks } from "../assets/js/app-links.js";

const UA = {
  instagramIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 356.0.0.24.84 (iPhone15,2; iOS 18_1; fr_FR; fr; scale=3.00; 1179x2556; 657021327)",
  tiktokIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.1.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/fr Region/FR BytedanceWebview/d8a21c6",
  safariIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  chromeIos: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1",
  ipadDesktop: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Safari/605.1.15",
  instagramAndroid: "Mozilla/5.0 (Linux; Android 14; SM-S918B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/131.0.6778.39 Mobile Safari/537.36 Instagram 356.0.0.41.101 Android (34/14; 480dpi; 1080x2340; samsung; SM-S918B; dm3q; qcom; fr_FR; 657021327)",
  chromeAndroid: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
};

const YOUTUBE = "https://www.youtube.com/@dembstv4129";
const YOUTUBE_IOS = "youtube://www.youtube.com/channel/UCIRMhzXgttp9fmImPdSfZ3g";

test("the context tells iPhone, Android and desktop apart, and spots in-app browsers", () => {
  assert.deepEqual(detectContext(UA.instagramIos), { platform: "ios", inApp: true });
  assert.deepEqual(detectContext(UA.tiktokIos), { platform: "ios", inApp: true });
  assert.deepEqual(detectContext(UA.safariIos), { platform: "ios", inApp: false });
  assert.deepEqual(detectContext(UA.chromeIos), { platform: "ios", inApp: false });
  assert.deepEqual(detectContext(UA.ipadDesktop, 5), { platform: "ios", inApp: false });
  assert.deepEqual(detectContext(UA.ipadDesktop, 0), { platform: "other", inApp: false });
  assert.deepEqual(detectContext(UA.instagramAndroid), { platform: "android", inApp: true });
  assert.deepEqual(detectContext(UA.chromeAndroid), { platform: "android", inApp: false });
  assert.deepEqual(detectContext(UA.desktop), { platform: "other", inApp: false });
  assert.deepEqual(detectContext(undefined), { platform: "other", inApp: false });
});

test("on Android, YouTube, Instagram and TikTok links become intents to their app, with the web link as fallback", () => {
  const android = { platform: "android", inApp: true };
  assert.deepEqual(appLinkFor(YOUTUBE, android), {
    app: "intent://www.youtube.com/@dembstv4129#Intent;scheme=https;package=com.google.android.youtube;S.browser_fallback_url=https%3A%2F%2Fwww.youtube.com%2F%40dembstv4129;end",
    fallback: YOUTUBE
  });
  assert.match(appLinkFor("https://www.instagram.com/iam_dembs", android).app, /^intent:\/\/www\.instagram\.com\/iam_dembs#Intent;scheme=https;package=com\.instagram\.android;/);
  assert.match(appLinkFor("https://www.tiktok.com/@dembstech", android).app, /^intent:\/\/www\.tiktok\.com\/@dembstech#Intent;scheme=https;package=com\.zhiliaoapp\.musically;/);
  // Chrome on Android also gets the intent: it opens the app straight away instead of asking.
  assert.ok(appLinkFor(YOUTUBE, { platform: "android", inApp: false }));
});

test("on iPhone, only in-app browsers get the app scheme; Safari already hands the link to the app", () => {
  const inApp = { platform: "ios", inApp: true };
  assert.deepEqual(appLinkFor(YOUTUBE, inApp, YOUTUBE_IOS), { app: YOUTUBE_IOS, fallback: YOUTUBE });
  assert.equal(appLinkFor(YOUTUBE, inApp).app, "youtube://www.youtube.com/@dembstv4129");
  assert.equal(appLinkFor("https://www.instagram.com/iam_dembs/", inApp).app, "instagram://user?username=iam_dembs");
  // TikTok has no public scheme that opens a profile from its handle: the link stays as it is.
  assert.equal(appLinkFor("https://www.tiktok.com/@dembstech", inApp), null);
  assert.equal(appLinkFor(YOUTUBE, { platform: "ios", inApp: false }, YOUTUBE_IOS), null);
});

test("other links and desktop visits are left alone", () => {
  assert.equal(appLinkFor(YOUTUBE, { platform: "other", inApp: false }), null);
  assert.equal(appLinkFor("https://klubizz.com/@dembs-lab", { platform: "android", inApp: true }), null);
  assert.equal(appLinkFor("https://dembs.fr/", { platform: "ios", inApp: true }), null);
  assert.equal(appLinkFor("mailto:contact@dembs.fr", { platform: "ios", inApp: true }), null);
  assert.equal(appLinkFor("pas une url", { platform: "ios", inApp: true }), null);
});

function makePage({ userAgent, hrefs }) {
  const timers = new Map();
  let nextTimer = 1;
  const docListeners = new Map();
  const viewListeners = new Map();
  const view = {
    navigator: { userAgent, maxTouchPoints: 0 },
    location: { href: "https://dembs.fr/liens/", assigned: [], assign(url) { this.assigned.push(url); } },
    setTimeout(fn, ms) { const id = nextTimer++; timers.set(id, { fn, ms }); return id; },
    clearTimeout(id) { timers.delete(id); },
    addEventListener(type, fn) { viewListeners.set(type, fn); }
  };
  const anchors = hrefs.map(([href, ios]) => {
    const listeners = new Map();
    return {
      href,
      dataset: ios ? { appIos: ios } : {},
      getAttribute: (name) => (name === "href" ? href : null),
      addEventListener: (type, fn) => listeners.set(type, fn),
      click(extra = {}) {
        const event = { button: 0, defaultPrevented: false, preventDefault() { this.defaultPrevented = true; }, ...extra };
        listeners.get("click")?.(event);
        return event;
      },
      listeners
    };
  });
  const doc = {
    hidden: false,
    defaultView: view,
    querySelectorAll: (selector) => (selector === "a[href]" ? anchors : []),
    addEventListener(type, fn) { docListeners.set(type, fn); }
  };
  return { anchors, doc, docListeners, timers, view };
}

test("a tap in the Instagram browser opens the YouTube app, then falls back to the web if nothing happened", () => {
  const page = makePage({ userAgent: UA.instagramIos, hrefs: [[YOUTUBE, YOUTUBE_IOS], ["https://klubizz.com/@dembs-lab"]] });
  initAppLinks(page.doc);
  assert.equal(page.anchors[1].listeners.size, 0, "non-app links get no listener");

  const event = page.anchors[0].click();
  assert.equal(event.defaultPrevented, true);
  assert.equal(page.view.location.href, YOUTUBE_IOS);
  assert.equal(page.timers.size, 1);
  const [{ fn, ms }] = page.timers.values();
  assert.ok(ms >= 1500 && ms <= 3000, `fallback delay ${ms}`);
  fn();
  assert.deepEqual(page.view.location.assigned, [YOUTUBE]);
});

test("the fallback is cancelled once the app has taken over the screen", () => {
  const page = makePage({ userAgent: UA.instagramIos, hrefs: [[YOUTUBE, YOUTUBE_IOS]] });
  initAppLinks(page.doc);
  page.anchors[0].click();
  page.doc.hidden = true;
  page.docListeners.get("visibilitychange")();
  assert.equal(page.timers.size, 0);

  const again = makePage({ userAgent: UA.instagramIos, hrefs: [[YOUTUBE, YOUTUBE_IOS]] });
  initAppLinks(again.doc);
  again.anchors[0].click();
  const [{ fn }] = again.timers.values();
  again.doc.hidden = true;
  fn();
  assert.deepEqual(again.view.location.assigned, [], "a hidden page means the app opened");
});

test("Safari on iPhone and desktop browsers keep the normal link", () => {
  for (const userAgent of [UA.safariIos, UA.desktop]) {
    const page = makePage({ userAgent, hrefs: [[YOUTUBE, YOUTUBE_IOS]] });
    initAppLinks(page.doc);
    assert.equal(page.anchors[0].listeners.size, 0, userAgent);
  }
});

test("modified or already handled clicks are not hijacked, and a second init does not double the listener", () => {
  const page = makePage({ userAgent: UA.chromeAndroid, hrefs: [[YOUTUBE]] });
  initAppLinks(page.doc);
  initAppLinks(page.doc);
  assert.equal(page.anchors[0].dataset.appLinkReady, "1");
  for (const extra of [{ metaKey: true }, { ctrlKey: true }, { button: 1 }, { defaultPrevented: true }]) {
    const event = page.anchors[0].click(extra);
    assert.equal(page.view.location.href, "https://dembs.fr/liens/", JSON.stringify(extra));
    assert.equal(page.timers.size, 0);
    if (!extra.defaultPrevented) assert.equal(event.defaultPrevented, false);
  }
});

test("both pages load the script, and every YouTube link carries the channel id for the iPhone app", async () => {
  for (const [file, src] of [["../liens/index.html", "/assets/js/app-links.js"], ["../index.html", "assets/js/app-links.js"]]) {
    const html = await readFile(new URL(file, import.meta.url), "utf8");
    assert.match(html, new RegExp(`<script type="module" src="${src.replace(/[.]/g, "\\.")}"></script>`), file);
    const youtubeLinks = [...html.matchAll(/<a\b[^>]*href="https:\/\/www\.youtube\.com\/[^"]*"[^>]*>/g)].map(([tag]) => tag);
    assert.ok(youtubeLinks.length >= 1, file);
    for (const tag of youtubeLinks) assert.match(tag, new RegExp(`data-app-ios="${YOUTUBE_IOS}"`), `${file}: ${tag}`);
  }
});
