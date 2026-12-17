import test from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { once } from "node:events";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtemp, writeFile, readFile, readdir, rm } from "node:fs/promises";
const good = {
  name: "Erich Test",
  email: "synthetic@example.org",
  message: "Working with Unicode 🌟\nSecond line",
};
const origin = "https://portfolio.example";
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "erich-audit-"));
  const env = {
    SystemRoot: process.env.SystemRoot,
    NODE_ENV: "production",
    PUBLIC_ORIGIN: origin,
    DATA_DIR: join(root, "store"),
    BACKUP_DIR: join(root, "backups"),
    KEY_FILE: join(root, "secret"),
    PORT: "0",
  };
  await writeFile(env.KEY_FILE, randomBytes(32), { mode: 0o600 });
  const run = (args, extra = {}) =>
    spawnSync(process.execPath, ["server.mjs", ...args], {
      env: { ...env, ...extra },
      encoding: "utf8",
    });
  const proc = spawn(process.execPath, ["server.mjs"], { env });
  let logs = "";
  proc.stderr.on("data", (d) => (logs += d));
  t.after(async () => {
    if (proc.exitCode === null && !proc.killed) {
      const done = once(proc, "exit");
      proc.kill();
      await done;
    }
    await rm(root, { recursive: true, force: true });
  });
  const first = await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error(logs);
    }),
  ]);
  const base = "http://127.0.0.1:" + String(first[0]).trim().split(" ").pop();
  const request = async (
    path,
    body,
    headers = {},
    method = body ? "POST" : "GET",
  ) => {
    const { request } = await import("node:http");
    return new Promise((ok, fail) => {
      const req = request(
        base + path,
        {
          method,
          headers: {
            host: "portfolio.example",
            "content-type": "application/json",
            "x-forwarded-proto": "https",
            "x-real-ip": "192.0.2.1",
            origin,
            ...headers,
          },
        },
        (res) => {
          res.resume();
          res.on("end", () =>
            ok({ status: res.statusCode, headers: res.headers }),
          );
        },
      );
      req.on("error", fail);
      req.end(body);
    });
  };
  return { request, root, env, run, logs: () => logs };
}
test("production requires a configured TLS origin and separate secret", () => {
  for (const env of [{}, { PUBLIC_ORIGIN: origin }]) {
    const r = spawnSync(process.execPath, ["server.mjs"], {
      env: {
        SystemRoot: process.env.SystemRoot,
        NODE_ENV: "production",
        ...env,
      },
      timeout: 3000,
    });
    assert.equal(r.status, 1);
  }
});
test("proxy boundary, permissions, CSP, HSTS and health", async (t) => {
  const { request } = await fixture(t);
  const r = await request("/healthz");
  assert.equal(r.status, 200);
  assert.match(r.headers["strict-transport-security"], /max-age=/);
  assert.match(r.headers["content-security-policy"], /form-action 'self'/);
  assert.match(r.headers["permissions-policy"], /camera=\(\)/);
  assert.equal(
    (await request("/", null, { "x-forwarded-proto": "http" })).status,
    403,
  );
  assert.equal(
    (await request("/", null, { host: "other.example" })).status,
    403,
  );
  assert.equal(
    (
      await request("/api/contact", JSON.stringify(good), {
        origin: "https://elsewhere.example",
      })
    ).status,
    403,
  );
  assert.equal((await request("/private/inbox.sealed")).status, 404);
});
test("contact API validates request size, format, fields and character boundaries", async (t) => {
  const { request } = await fixture(t);
  const path = "/api/contact";
  assert.equal((await request(path)).status, 405);
  for (const [i, [value, status, type]] of [
    ["{}", 415, "application/jsonp"],
    ["{", 400],
    ["x".repeat(24001), 413],
    [{ ...good, message: 9 }, 422],
    [{ ...good, unknown: 1 }, 422],
    [{ ...good, name: "x".repeat(81) }, 422],
    [{ ...good, message: "m".repeat(3001) }, 422],
    [{ ...good, name: "first\nsecond" }, 422],
    [{ email: good.email }, 422],
    [
      { ...good, name: "x".repeat(80), message: "m".repeat(3000) },
      201,
      "application/json; charset=utf-8",
    ],
  ].entries()) {
    const r = await request(
      path,
      typeof value === "string" ? value : JSON.stringify(value),
      {
        "content-type": type || "application/json",
        "x-real-ip": "192.0.2." + (i + 1),
      },
    );
    assert.equal(r.status, status);
  }
});
test("encrypted recovery drill, no overwrite, corruption and incorrect key rejection", async (t) => {
  const { request, root, env, run } = await fixture(t);
  assert.equal(
    (await request("/api/contact", JSON.stringify(good))).status,
    201,
  );
  assert.equal(run(["backup"]).status, 0);
  const snapshot = join(env.BACKUP_DIR, (await readdir(env.BACKUP_DIR))[0]);
  const buf = await readFile(snapshot);
  assert(!buf.includes(good.email));
  const recovery = {
    DATA_DIR: join(root, "restore"),
    BACKUP_DIR: join(root, "restore-backups"),
  };
  const args = ["restore", snapshot];
  assert.equal(run(args, recovery).status, 0);
  assert.deepEqual(
    JSON.parse(run(["inbox"], recovery).stdout),
    JSON.parse(run(["inbox"]).stdout),
  );
  assert.notEqual(run(args, recovery).status, 0);
  const wrong = join(root, "wrong");
  await writeFile(wrong, randomBytes(32), { mode: 0o600 });
  assert.notEqual(run(["inbox"], { KEY_FILE: wrong }).status, 0);
  buf[32] ^= 1;
  await writeFile(snapshot, buf);
  assert.notEqual(
    run(args, { ...recovery, DATA_DIR: join(root, "damaged") }).status,
    0,
  );
});
test("storage failure fails closed and records a redacted alert", async (t) => {
  const { request, env, logs } = await fixture(t);
  await writeFile(join(env.DATA_DIR, "inbox.sealed"), "damaged fixture");
  assert.equal(
    (await request("/api/contact", JSON.stringify(good))).status,
    503,
  );
  assert.equal((await request("/healthz")).status, 503);
  await new Promise((resolve) => setTimeout(resolve, 80));
  assert.match(logs(), /inbox_write_failed/);
  assert(
    !logs().includes(good.name) &&
      !logs().includes(good.email) &&
      !logs().includes(good.message),
  );
});
