import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { build } from "esbuild";
import { decrypt } from "../cloud/open.mjs";
const bundle = await build({
  entryPoints: ["cloud/worker.ts"],
  format: "esm",
  bundle: true,
  write: false,
});
const { default: worker } = await import(
  "data:text/javascript;base64," +
    Buffer.from(bundle.outputFiles[0].contents).toString("base64")
);
function fixture() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync("cloud/schema.sql", "utf8"));
  function prepare(sql, args = []) {
    const st = db.prepare(sql);
    return {
      bind: (...args) => prepare(sql, args),
      first: () => st.get(...args),
      run: () => ({ meta: st.run(...args) }),
    };
  }
  const env = {
    DB: { prepare, batch: async (stmts) => stmts.map((stmt) => stmt.run()) },
    INBOX_KEY: randomBytes(32).toString("base64"),
  };
  const origin = "https://portfolio.example";
  function post(data, headers = {}) {
    return worker.fetch(
      new Request(origin + "/api/contact", {
        method: "POST",
        headers: {
          origin,
          "content-type": "application/json",
          "cf-connecting-ip": "192.0.2.1",
          ...headers,
        },
        body: JSON.stringify(data),
      }),
      env,
    );
  }
  return { post, db, env };
}
const message = {
  name: "O'Brien",
  message: "Please send more details 🤝",
  email: "test@example.com",
};
test("Worker stores encrypted messages, verifies integrity and expires old data", async () => {
  const { env, db, post } = fixture();
  const r = await post(message);
  assert.equal(r.status, 201);
  assert(r.headers.has("strict-transport-security"));
  const row = db.prepare("SELECT * FROM messages").get();
  assert(!JSON.stringify(row).includes(message.email));
  assert.deepEqual(await decrypt(env.INBOX_KEY, row), message);
  await assert.rejects(decrypt(randomBytes(32).toString("base64"), row));
  await assert.rejects(decrypt(env.INBOX_KEY, { ...row, created: 0 }));
  db.exec("UPDATE messages SET created=0");
  await worker.scheduled(null, env);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM messages").get().n, 0);
  db.close();
});
test("Worker checks origin, throttles per visitor and requires working key", async () => {
  const { env, db, post } = fixture();
  assert.equal(
    (await post(message, { origin: "https://elsewhere.example" })).status,
    403,
  );
  for (let i = 0; i < 6; i++) assert.equal((await post({})).status, 422);
  assert.equal((await post(message)).status, 429);
  assert.equal(
    (await post(message, { "cf-connecting-ip": "192.0.2.2" })).status,
    201,
  );
  env.INBOX_KEY = "";
  assert.equal((await post(message)).status, 503);
  db.close();
});
