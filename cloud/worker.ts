import { parseMessage } from "../src/contact";

type Statement = {
  bind(...args: (number | string)[]): Statement;
  first<T>(): Promise<T | null>;
  run(): Promise<{ meta: { changes: number } }>;
};
type Env = {
  DB: {
    prepare(q: string): Statement;
    batch(q: Statement[]): Promise<unknown>;
  };
  ASSETS: { fetch(req: Request): Promise<Response> };
  INBOX_KEY: string;
};
const minute = 60000,
  day = 86400000;
const utf = new TextEncoder();
function bytes(s: string) {
  return Uint8Array.from(atob(s), (x) => x.charCodeAt(0));
}
function encode(b: Uint8Array) {
  return btoa(String.fromCharCode(...b));
}
async function derive(secret: string, purpose: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    bytes(secret),
    "HKDF",
    false,
    ["deriveBits"],
  );
  return crypto.subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: utf.encode("portfolio-v1"),
      info: utf.encode(purpose),
    },
    key,
    256,
  );
}
async function seal(secret: string, data: unknown, aad: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    await derive(secret, "inbox"),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: utf.encode(aad) },
    key,
    utf.encode(JSON.stringify(data)),
  );
  return encode(iv) + "." + encode(new Uint8Array(encrypted));
}
function reply(status: number, body = "") {
  return new Response(body, {
    status,
    headers: {
      "cache-control": "no-store",
      "content-type": "application/json",
      ...(status === 429 ? { "retry-after": "60" } : {}),
    },
  });
}
async function cleanup(env: Env) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare("DELETE FROM attempts WHERE slot < ?").bind(
      Math.floor(now / minute) - 1,
    ),
    env.DB.prepare("DELETE FROM messages WHERE created <= ?").bind(
      now - 90 * day,
    ),
  ]);
}
async function contact(req: Request, env: Env) {
  if (req.method !== "POST") return reply(405);
  if (
    req.headers.get("origin") !== new URL(req.url).origin ||
    !["same-origin", null].includes(req.headers.get("sec-fetch-site"))
  )
    return reply(403);
  if (
    !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(
      req.headers.get("content-type") || "",
    ) ||
    req.headers.has("content-encoding")
  )
    return reply(415);
  if (Number(req.headers.get("content-length")) > 24000) return reply(413);
  const ip = req.headers.get("cf-connecting-ip");
  if (!ip || !env.INBOX_KEY || bytes(env.INBOX_KEY).length !== 32)
    return reply(503);
  const now = Date.now(),
    slot = Math.floor(now / minute);
  const mac = await crypto.subtle.importKey(
    "raw",
    await derive(env.INBOX_KEY, "rate"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const token = encode(
    new Uint8Array(
      await crypto.subtle.sign("HMAC", mac, utf.encode(slot + "|" + ip)),
    ),
  );
  for (const [name, max] of [
    ["all", 60],
    [token, 6],
  ] as const) {
    const ok = await env.DB.prepare(
      "INSERT INTO attempts(slot,token,n) VALUES(?,?,1) ON CONFLICT(slot,token) DO UPDATE SET n=n+1 WHERE n < ? RETURNING n",
    )
      .bind(slot, name, max)
      .first();
    if (!ok) return reply(429);
  }
  const reader = req.body?.getReader();
  if (!reader) return reply(400);
  const data = new Uint8Array(24000);
  let size = 0;
  while (true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    if (size + chunk.value.length > data.length) {
      await reader.cancel();
      return reply(413);
    }
    data.set(chunk.value, size);
    size += chunk.value.length;
  }
  let record;
  try {
    record = parseMessage(
      JSON.parse(
        new TextDecoder("utf-8", { fatal: true }).decode(
          data.subarray(0, size),
        ),
      ),
    );
  } catch {
    return reply(400);
  }
  if (!record) return reply(422);
  const id = crypto.randomUUID();
  const encrypted = await seal(env.INBOX_KEY, record, id + ":" + now);
  const r = await env.DB.prepare(
    "INSERT INTO messages(id,created,envelope) SELECT ?,?,? WHERE (SELECT COUNT(*) FROM messages WHERE created >= ?) < 100",
  )
    .bind(id, now, encrypted, now - day)
    .run();
  return r.meta.changes === 1 ? reply(201, '{"saved":true}') : reply(429);
}
async function route(req: Request, env: Env) {
  const path = new URL(req.url).pathname;
  if (path === "/api/contact") return contact(req, env);
  if (!["GET", "HEAD"].includes(req.method)) return reply(405);
  if (path === "/healthz") {
    if (!env.INBOX_KEY || bytes(env.INBOX_KEY).length !== 32) return reply(503);
    await env.DB.prepare("SELECT id FROM messages LIMIT 1").first();
    return new Response("ok", { headers: { "cache-control": "no-store" } });
  }
  return env.ASSETS.fetch(req);
}
export default {
  async scheduled(_event: unknown, env: Env) {
    await cleanup(env);
  },
  async fetch(req: Request, env: Env) {
    let r;
    try {
      r = await route(req, env);
    } catch {
      console.error("portfolio_request_failed");
      r = reply(503);
    }
    const h = new Headers(r.headers);
    h.set(
      "content-security-policy",
      "default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'",
    );
    h.set("strict-transport-security", "max-age=31536000");
    h.set(
      "permissions-policy",
      "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
    );
    h.set("referrer-policy", "same-origin");
    h.set("x-content-type-options", "nosniff");
    h.set("x-frame-options", "DENY");
    h.set("cross-origin-opener-policy", "same-origin");
    h.set("cross-origin-resource-policy", "same-origin");
    h.set("x-xss-protection", "0");
    return new Response(r.body, { status: r.status, headers: h });
  },
};
