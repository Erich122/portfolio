import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
test("Pages contact composes an email without a server or a false receipt", async (t) => {
  const dom = new JSDOM(readFileSync("dist/index.html", "utf8"), {
    url: "https://erich122.github.io/portfolio/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const w = dom.window,
    d = w.document;
  w.matchMedia = () => ({
    matches: true,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  w.ResizeObserver = w.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => null;
  let requests = 0;
  w.fetch = () => {
    requests++;
    throw Error("Network disabled");
  };
  w.eval(readFileSync("dist/site.js", "utf8"));
  async function until(fn) {
    for (let i = 0; i < 80; i++) {
      if (fn()) return;
      await delay(35);
    }
    assert.fail("Timeout waiting for " + fn);
  }
  await until(() => d.querySelector("form"));
  for (const [id, value] of [
    ["name", "Test"],
    ["email", "test@example.org"],
    ["message", "Hello & nice work! + #1"],
  ]) {
    const el = d.getElementById(id);
    Object.getOwnPropertyDescriptor(
      Object.getPrototypeOf(el),
      "value",
    ).set.call(el, value);
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
  }
  d.querySelector("form button").click();
  await until(() => d.querySelector('a[href^="mailto:"][href*="subject="]'));
  const link = new URL(
    d.querySelector('a[href^="mailto:"][href*="subject="]').href,
  );
  assert.equal(link.pathname, "erichrazvandobre@gmail.com");
  assert.equal(
    link.searchParams.get("body"),
    "Hello & nice work! + #1\r\n\r\nTest\r\ntest@example.org",
  );
  assert.equal(requests, 0);
  assert(!d.body.textContent.includes("Message received"));
  w.location.hash = "#/privacy";
  await until(() => d.body.textContent.includes("GitHub Pages hosts"));
  assert(!d.body.textContent.includes("Cloudflare hosts"));
});
