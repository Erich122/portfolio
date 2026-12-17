import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { parseMessage } from "./contact";
import { openVault } from "./vault";
import { identify, permitted, event, policy } from "./operations";
process.umask(0o077);
const production = process.env.NODE_ENV === "production";
const origin = process.env.PUBLIC_ORIGIN;
if (process.env.HOST && process.env.HOST !== "127.0.0.1")
  throw Error("Use a same-host TLS proxy");
if (
  production &&
  (!origin ||
    !origin.startsWith("https://") ||
    new URL(origin).origin !== origin)
)
  throw Error("Set PUBLIC_ORIGIN to a canonical HTTPS origin");
if (!production && origin)
  throw Error("Set NODE_ENV=production for a public origin");
const action = process.argv[2] || "serve";
if (action === "restore" && !process.argv[3]) throw Error("Supply backup path");
const vault = openVault(
  production,
  action === "restore" ? process.argv[3] : undefined,
);
if (action === "restore")
  console.log("Verified restored messages:", vault.list().length);
else if (action === "backup") {
  vault.daily(true);
  console.log("Snapshot verified");
} else if (action === "inbox") console.log(JSON.stringify(vault.list()));
else if (action === "serve") start();
else throw Error("Unknown action");
function start() {
  let healthy = false;
  function maintenance() {
    try {
      vault.daily();
      vault.check();
      healthy = true;
    } catch {
      healthy = false;
      event("storage_or_backup_failed", true);
    }
  }
  maintenance();
  setInterval(maintenance, 3600000).unref();
  if (!healthy && production) throw Error("Storage unavailable");
  const root = resolve("dist");
  const mime: Record<string, string> = {
    ".html": "text/html; charset=utf-8",
    ".css": "text/css",
    ".js": "text/javascript",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".txt": "text/plain",
  };
  const server = createServer(
    {
      requestTimeout: 15000,
      headersTimeout: 8000,
      connectionsCheckingInterval: 3000,
      maxHeaderSize: 8192,
    },
    async (req, res) => {
      const end = (status: number, text = "") => {
        res.statusCode = status;
        res.end(text);
      };
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Content-Security-Policy", policy);
      res.setHeader(
        "Content-Security-Policy-Report-Only",
        policy.replace(
          "style-src-attr 'unsafe-inline'",
          "style-src-attr 'none'",
        ),
      );
      res.setHeader("Referrer-Policy", "no-referrer");
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("X-XSS-Protection", "0");
      res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
      res.setHeader("Cross-Origin-Resource-Policy", "same-origin");
      res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
      );
      res.setHeader("Cache-Control", "no-store");
      const client = identify(req, origin);
      if (!client) return end(403);
      if (production)
        res.setHeader("Strict-Transport-Security", "max-age=31536000");
      const path = req.url?.split("?")[0] || "/";
      try {
        if (path === "/api/contact") {
          if (req.method !== "POST") {
            res.setHeader("Allow", "POST");
            return end(405);
          }
          if (!permitted(client.ip)) {
            res.setHeader("Retry-After", "60");
            return end(429);
          }
          const site = req.headers["sec-fetch-site"];
          if (
            (site && site !== "same-origin") ||
            ((production || req.headers.origin !== undefined) &&
              req.headers.origin !== client.origin)
          )
            return end(403);
          if (
            !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(
              req.headers["content-type"] || "",
            ) ||
            req.headers["content-encoding"]
          )
            return end(415);
          if (Number(req.headers["content-length"]) > 24000) return end(413);
          const chunks: Buffer[] = [];
          let n = 0;
          for await (const chunk of req) {
            n += chunk.length;
            if (n > 24000) return end(413);
            chunks.push(chunk);
          }
          let input: unknown;
          try {
            input = JSON.parse(
              new TextDecoder("utf-8", { fatal: true }).decode(
                Buffer.concat(chunks),
              ),
            );
          } catch {
            event("invalid_json", false, 400);
            return end(400);
          }
          const record = parseMessage(input);
          if (!record) {
            event("invalid_submission", false, 422);
            return end(422);
          }
          if (!healthy || process.env.CONTACT_DISABLED === "1") return end(503);
          vault.save(record);
          res.setHeader("Content-Type", "application/json");
          return end(201, '{"saved":true}');
        }
        if (req.method !== "GET" && req.method !== "HEAD") return end(405);
        if (path === "/healthz")
          return healthy && process.env.CONTACT_DISABLED !== "1"
            ? end(200, "ok")
            : end(503, "unavailable");
        if (
          !/^\/(?:index\.html|site\.(?:css|js)|assets\/(?:editor\.png|models\.png|dashboard\.png|study\.svg|mark\.svg|(?:manrope|space-grotesk)(?:-license\.txt|\.woff2)))?$/.test(
            path,
          )
        )
          return end(404);
        const file = path === "/" ? "index.html" : path;
        const content = await readFile(join(root, file));
        res.setHeader("Content-Type", mime[extname(file)]);
        res.setHeader("Cache-Control", "no-cache");
        res.end(content);
      } catch {
        if (path === "/api/contact") {
          if (req.aborted) return;
          healthy = false;
          event("inbox_write_failed", true, 503);
          return end(503);
        }
        event("asset_failed", true, 500);
        end(500);
      }
    },
  );
  server.maxConnections = 128;
  server.maxRequestsPerSocket = 100;
  server.setTimeout(20000);
  server.listen(Number(process.env.PORT || 4173), "127.0.0.1", () => {
    const addr = server.address();
    if (addr && typeof addr !== "string")
      console.log("Listening on port " + addr.port);
  });
}
