import test from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { JSDOM } from "jsdom";
import { setTimeout as delay } from "node:timers/promises";
test("Contact server and private storage", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "erich-test-")),
    file = join(dir, "inbox.sealed");
  const proc = spawn(process.execPath, ["server.mjs"], {
    env: {
      SystemRoot: process.env.SystemRoot,
      PORT: "0",
      HOST: "127.0.0.1",
      DATA_DIR: dir,
    },
  });
  t.after(async () => {
    const exited = once(proc, "exit");
    proc.kill();
    await exited;
    await rm(dir, { recursive: true, force: true });
  });
  const base =
    "http://127.0.0.1:" +
    String((await once(proc.stdout, "data"))[0])
      .trim()
      .split(" ")
      .pop();
  const post = (data) =>
    fetch(base + "/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  const good = {
    name: "Test",
    email: "test@example.com",
    message: "Portfolio test message",
  };
  await t.test(
    "rejects invalid addresses, short messages and bots",
    async () => {
      for (const bad of [
        { email: "test" },
        { message: "short" },
        { website: "spam" },
      ])
        assert.equal((await post({ ...good, ...bad })).status, 422);
    },
  );
  await t.test("saves one valid message and confirms it", async () => {
    const r = await post(good);
    assert.equal(r.status, 201);
    assert.equal((await r.json()).saved, true);
    const stored = await readFile(file);
    assert(!stored.includes(good.message) && !stored.includes(good.email));
  });
  await t.test("serves the bundle and keeps messages private", async () => {
    for (const p of ["/", "/site.js", "/assets/mark.svg"])
      assert.equal((await fetch(base + p)).status, 200);
    for (const p of [
      "/private/messages.jsonl",
      "/messages.jsonl",
      "/server.mjs",
    ])
      assert.equal((await fetch(base + p)).status, 404);
  });
  await t.test("rate limits repeated submissions", async () => {
    await post({});
    await post({});
    assert.equal((await post(good)).status, 429);
  });
});
test("Production React bundle", async (t) => {
  const dom = new JSDOM(await readFile("dist/index.html", "utf8"), {
    url: "http://localhost/",
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  t.after(() => dom.window.close());
  const w = dom.window,
    d = w.document;
  w.matchMedia = () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  });
  w.ResizeObserver = w.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.HTMLCanvasElement.prototype.getContext = () => null;
  w.eval(await readFile("dist/site.js", "utf8"));
  async function until(fn) {
    for (let i = 0; i < 80; i++) {
      if (fn()) return;
      await delay(35);
    }
    assert.fail("Timeout waiting for " + fn);
  }
  await until(() => d.querySelectorAll("article").length === 3);
  await t.test(
    "legal links preserve the contact draft and both routes work",
    async () => {
      for (const [path, title] of [
        ["#/privacy", "Privacy Policy"],
        ["#/terms", "Terms of Use"],
      ]) {
        const link = d.querySelector('form a[href="' + path + '"]');
        assert.equal(link.target, "_blank");
        assert(link.rel.includes("noopener"));
        d.querySelector('footer a[href="' + path + '"]').click();
        await until(
          () =>
            d.querySelector("h1")?.textContent === title &&
            d.title.includes(title),
        );
        assert.match(d.querySelector("main").textContent, /Erich Dobre/);
        assert(
          d.querySelector('main a[href="mailto:erichrazvandobre@gmail.com"]'),
        );
        if (path === "#/privacy")
          assert(d.querySelector('main a[href*="dataprotection.ro"]'));
        w.location.hash = "#contact";
        await until(() => d.querySelector("form"));
      }
    },
  );
  const click = (text) =>
    [...d.querySelectorAll("button")]
      .find((b) => b.textContent === text)
      .click();
  await t.test("filters projects", async () => {
    click("Web");
    await until(() => d.querySelectorAll("article").length === 1);
    assert.match(d.querySelector("article").textContent, /React/);
  });
  await t.test("invalid form fields and confirmed response", async () => {
    const submit = () => d.querySelector("form button").click();
    submit();
    await until(() => d.querySelectorAll('[aria-invalid="true"]').length === 3);
    for (const [id, value] of [
      ["name", "Visitor"],
      ["email", "visitor@example.com"],
      ["message", "An example message"],
    ]) {
      const item = d.getElementById(id);
      Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(item),
        "value",
      ).set.call(item, value);
      item.dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    await until(() => !d.querySelector('[aria-invalid="true"]'));
    w.AbortSignal.timeout = () => undefined;
    w.fetch = async () => ({ status: 500 });
    submit();
    await until(() => d.querySelector("[role=alert]"));
    w.fetch = async () => ({
      status: 201,
      json: async () => ({ saved: true }),
    });
    submit();
    await until(() => d.querySelector("[role=status]"));
  });
  await t.test("routes to the Spectra simulation", async () => {
    w.location.hash = "#/projects/spectra";
    await until(() => d.querySelector("h1")?.textContent === "Spectra");
    click("Idle");
    await until(
      () => d.querySelector("[aria-pressed=true]")?.textContent === "Idle",
    );
  });
});
