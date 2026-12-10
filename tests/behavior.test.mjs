import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { initAppPicker, initMenu, renderFocusCampaign, selectApp } from "../assets/js/site.js";


function makeClassList(initial = []) {
  const values = new Set(initial);
  return {
    add: (...names) => names.forEach((name) => values.add(name)),
    remove: (...names) => names.forEach((name) => values.delete(name)),
    toggle: (name, force) => force ? values.add(name) : values.delete(name),
    contains: (name) => values.has(name)
  };
}

function makeMediaQuery(matches = false) {
  const listeners = new Set();
  return {
    matches,
    addEventListener(type, listener) {
      if (type === "change") listeners.add(listener);
    },
    dispatch(nextMatches) {
      this.matches = nextMatches;
      for (const listener of listeners) listener({ matches: nextMatches });
    }
  };
}

function makeDetailRoot() {
  const fields = new Map([
    ["[data-app-icon]", { src: "", classList: makeClassList() }],
    ["[data-app-name]", { textContent: "" }],
    ["[data-app-tag]", { textContent: "" }],
    ["[data-app-description]", { textContent: "" }],
    ["[data-app-stores]", { hidden: false }],
    ["[data-app-status]", { hidden: true, textContent: "" }],
    ["[data-app-store]", { href: "" }],
    ["[data-play-store]", { href: "" }],
    ["[data-app-web]", { hidden: true, href: "", textContent: "" }]
  ]);
  const properties = new Map();
  const detail = {
    classList: makeClassList(),
    dataset: {},
    querySelector: (selector) => fields.get(selector),
    style: { setProperty: (name, value) => properties.set(name, value) }
  };
  const buttons = ["streetpark", "last-rep"].map((appId) => ({
    dataset: { appId },
    attributes: new Map(),
    setAttribute(name, value) { this.attributes.set(name, value); }
  }));
  return {
    buttons,
    detail,
    fields,
    properties,
    querySelector: (selector) => selector === "#app-detail" ? detail : null,
    querySelectorAll: (selector) => selector === "[data-app-id]" ? buttons : []
  };
}

function makeRevealRoot(mediaQuery = makeMediaQuery(false)) {
  const items = [2, 9].map((revealIndex) => {
    const properties = new Map();
    return {
      dataset: { revealIndex: String(revealIndex) },
      classList: makeClassList(),
      style: { setProperty: (name, value) => properties.set(name, value) },
      properties
    };
  });
  return {
    defaultView: { matchMedia: () => mediaQuery },
    documentElement: { classList: makeClassList() },
    items,
    mediaQuery,
    querySelectorAll: (selector) => selector === "[data-reveal]" ? items : []
  };
}

function makeMenuRoot() {
  const buttonListeners = new Map();
  const panelListeners = new Map();
  const scrimListeners = new Map();
  const rootListeners = new Map();
  const firstLink = { focus() {} };
  const button = {
    attributes: new Map([["aria-expanded", "false"], ["aria-label", "Ouvrir le menu"]]),
    addEventListener(type, listener) { buttonListeners.set(type, listener); },
    focus() {},
    getAttribute(name) { return this.attributes.get(name) ?? null; },
    setAttribute(name, value) { this.attributes.set(name, value); }
  };
  const panel = {
    hidden: true,
    addEventListener(type, listener) { panelListeners.set(type, listener); },
    querySelector: () => firstLink,
    querySelectorAll: () => [firstLink]
  };
  const scrim = {
    hidden: true,
    addEventListener(type, listener) { scrimListeners.set(type, listener); }
  };
  const root = {
    activeElement: null,
    body: { classList: makeClassList() },
    addEventListener(type, listener) { rootListeners.set(type, listener); },
    querySelector(selector) {
      if (selector === "[data-menu-toggle]") return button;
      if (selector === "#site-menu") return panel;
      if (selector === "[data-menu-close]") return scrim;
      return null;
    }
  };
  return { button, buttonListeners, panel, root };
}

function makeCampaignRoot() {
  const slots = new Map(["[data-campaign-eyebrow]", "[data-campaign-title]", "[data-campaign-description]", "[data-campaign-link]", "[data-campaign-affiliate]"]
    .map((selector) => [selector, { textContent: "", href: "", hidden: true }]));
  const container = { hidden: true, querySelector: (selector) => slots.get(selector) };
  const scrolls = [];
  const section = { scrollIntoView: (options) => scrolls.push(options) };
  let fontsReady;
  const view = { scrollY: 1130 };
  const root = {
    defaultView: view,
    fonts: { ready: new Promise((resolve) => { fontsReady = resolve; }) },
    querySelector: (selector) => selector === "#campaign" ? container : null,
    getElementById: (id) => id === "motion-stack" ? section : null
  };
  return { container, root, scrolls, slots, view, fontsReady: () => fontsReady() };
}


function makePickerRoot(preselected = null) {
  const detailRoot = makeDetailRoot();
  const gridListeners = new Map();
  const grid = {
    addEventListener: (type, listener) => gridListeners.set(type, listener),
    querySelector: () => preselected
  };
  const root = {
    ...detailRoot,
    querySelector: (selector) => selector === "#app-grid" ? grid : detailRoot.querySelector(selector)
  };
  return { detailRoot, gridListeners, root };
}


test("app selection reveals store links or an explicit unpublished status", () => {
  const root = makeDetailRoot();
  const previousAnimationFrame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => callback();
  try {
    selectApp("streetpark", root);
    assert.equal(root.fields.get("[data-app-stores]").hidden, false);
    assert.equal(root.fields.get("[data-app-status]").hidden, true);
    assert.equal(root.fields.get("[data-app-web]").hidden, true);
    assert.match(root.fields.get("[data-app-store]").href, /^https:\/\/apps\.apple\.com/);
    assert.match(root.fields.get("[data-play-store]").href, /^https:\/\/play\.google\.com/);

    selectApp("last-rep", root);
    assert.equal(root.fields.get("[data-app-stores]").hidden, true);
    assert.equal(root.fields.get("[data-app-status]").hidden, false);
    assert.equal(root.fields.get("[data-app-status]").textContent, "Bêta, bientôt sur les stores");
    // No app has a site of its own: the optional web link never shows.
    assert.equal(root.fields.get("[data-app-web]").hidden, true);
    assert.equal(root.buttons[0].attributes.get("aria-current"), "false");
    assert.equal(root.buttons[1].attributes.get("aria-current"), "true");
    assert.equal(root.detail.classList.contains("is-entering"), true);
  } finally {
    globalThis.requestAnimationFrame = previousAnimationFrame;
  }
});

test("menu toggle names the action that matches its expanded state", () => {
  const { button, buttonListeners, root } = makeMenuRoot();
  initMenu(root);

  buttonListeners.get("click")();
  assert.equal(button.getAttribute("aria-expanded"), "true");
  assert.equal(button.getAttribute("aria-label"), "Fermer le menu");

  buttonListeners.get("click")();
  assert.equal(button.getAttribute("aria-expanded"), "false");
  assert.equal(button.getAttribute("aria-label"), "Ouvrir le menu");
});

test("the Motion Stack campaign lands on the section instead of repeating it in a card", async () => {
  const { container, root, scrolls, fontsReady } = makeCampaignRoot();
  renderFocusCampaign(root, "?focus=motion-stack");
  assert.equal(container.hidden, true);
  assert.deepEqual(scrolls, [{ block: "start", behavior: "instant" }]);
  // Once the web fonts have swapped in, it lands again in case the section moved.
  fontsReady();
  await root.fonts.ready;
  assert.equal(scrolls.length, 2);
});

test("a visitor who already scrolled is not pulled back when the fonts arrive", async () => {
  const { root, scrolls, view, fontsReady } = makeCampaignRoot();
  renderFocusCampaign(root, "?focus=motion-stack");
  view.scrollY = 1600;
  fontsReady();
  await root.fonts.ready;
  assert.equal(scrolls.length, 1);
});

test("a card campaign still fills and shows its card without scrolling anywhere", () => {
  const { container, root, scrolls, slots } = makeCampaignRoot();
  renderFocusCampaign(root, "?focus=guide-stores");
  assert.equal(container.hidden, false);
  assert.equal(slots.get("[data-campaign-title]").textContent, "Publier sans se faire recaler");
  assert.equal(slots.get("[data-campaign-link]").href, "https://ressources.dembs.fr/guide");
  assert.deepEqual(scrolls, []);
  renderFocusCampaign(root, "?focus=unknown");
  assert.equal(container.hidden, true);
  assert.deepEqual(scrolls, []);
});

function withObserverStub(run) {
  const previousWindow = globalThis.window;
  const previousMatchMedia = globalThis.matchMedia;
  const previousIntersectionObserver = globalThis.IntersectionObserver;
  let observer;
  globalThis.window = globalThis;
  globalThis.matchMedia = () => ({ matches: false });
  globalThis.IntersectionObserver = class {
    constructor(callback) { this.callback = callback; observer = this; }
    disconnect() {}
    observe(item) { (this.items ??= []).push(item); }
    unobserve(item) { (this.unobserved ??= []).push(item); }
  };
  try {
    return run(() => observer);
  } finally {
    globalThis.window = previousWindow;
    globalThis.matchMedia = previousMatchMedia;
    globalThis.IntersectionObserver = previousIntersectionObserver;
  }
}

test("the app picker renders the pre-selected tile on load", () => {
  const { detailRoot, root } = makePickerRoot({ dataset: { appId: "streetpark" } });
  const previousAnimationFrame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => callback();
  try {
    initAppPicker(root);
    assert.equal(detailRoot.fields.get("[data-app-name]").textContent, "StreetPark");
    assert.equal(detailRoot.properties.get("--app-background"), "#B6B3FF");
    assert.equal(detailRoot.properties.get("--app-badge-background"), "#17142B");
  } finally {
    globalThis.requestAnimationFrame = previousAnimationFrame;
  }
});

test("the app picker selects on tap without any autoplay machinery", () => {
  const { detailRoot, gridListeners, root } = makePickerRoot();
  const previousAnimationFrame = globalThis.requestAnimationFrame;
  globalThis.requestAnimationFrame = (callback) => callback();
  try {
    initAppPicker(root);
    assert.deepEqual([...gridListeners.keys()], ["click"]);

    const button = { dataset: { appId: "last-rep" }, closest: (selector) => selector === "[data-app-id]" ? button : null };
    gridListeners.get("click")({ target: button });

    assert.equal(detailRoot.fields.get("[data-app-name]").textContent, "Last Rep");
    assert.equal(detailRoot.fields.get("[data-app-status]").hidden, false);
    assert.equal(detailRoot.buttons[1].attributes.get("aria-current"), "true");
  } finally {
    globalThis.requestAnimationFrame = previousAnimationFrame;
  }
});

test("a tap that lands outside any tile changes nothing", () => {
  const { detailRoot, gridListeners, root } = makePickerRoot();
  initAppPicker(root);
  gridListeners.get("click")({ target: { closest: () => null } });
  assert.equal(detailRoot.fields.get("[data-app-name]").textContent, "");
});

function makeViewportRevealRoot({ tops = [100, 2000], innerHeight = 800 } = {}) {
  const mediaQuery = makeMediaQuery(false);
  const timeouts = [];
  const items = tops.map((top, index) => {
    const properties = new Map();
    return {
      dataset: { revealIndex: String(index) },
      classList: makeClassList(),
      style: { setProperty: (name, value) => properties.set(name, value) },
      getBoundingClientRect: () => ({ top, bottom: top + 300 }),
      properties
    };
  });
  return {
    defaultView: {
      innerHeight,
      matchMedia: () => mediaQuery,
      clearTimeout: () => {},
      setTimeout: (callback) => { timeouts.push(callback); return timeouts.length; }
    },
    documentElement: { classList: makeClassList() },
    items,
    timeouts,
    querySelectorAll: (selector) => selector === "[data-reveal]" ? items : []
  };
}

test("the pre-selected card renders without the entrance animation", () => {
  const { detailRoot, root } = makePickerRoot({ dataset: { appId: "streetpark" } });
  initAppPicker(root);
  // is-entering fills both ways, so on load it would hold the card at opacity 0
  // wherever the animation is throttled.
  assert.equal(detailRoot.detail.classList.contains("is-entering"), false);
  assert.equal(detailRoot.fields.get("[data-app-name]").textContent, "StreetPark");
});
