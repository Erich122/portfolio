import { connect } from "node:tls";
const origin = process.env.PUBLIC_ORIGIN || "http://127.0.0.1:4173";
const url = new URL(origin);
const pages = origin === "https://erich122.github.io/portfolio";
const hook = process.env.ALERT_WEBHOOK;
if (
  (!pages && url.origin !== origin) ||
  (url.protocol !== "https:" && url.hostname !== "127.0.0.1")
)
  throw Error("Use an HTTPS origin or loopback");
if (hook && new URL(hook).protocol !== "https:")
  throw Error("Use HTTPS for alerts");
let code = "site_unavailable";
try {
  for (const path of pages
    ? [
        "/",
        "/site.js",
        "/site.css",
        "/assets/editor.png",
        "/assets/dashboard.png",
      ]
    : ["/", "/healthz"]) {
    const response = await fetch(origin + path, {
      signal: AbortSignal.timeout(6000),
      redirect: "error",
    });
    if (
      response.status !== 200 ||
      (!pages && !response.headers.has("content-security-policy"))
    )
      throw Error();
    if (
      url.protocol === "https:" &&
      !response.headers.has("strict-transport-security")
    )
      throw Error();
    if (pages && path !== "/") {
      if (!(await response.arrayBuffer()).byteLength) throw Error();
      continue;
    }
    const text = await response.text();
    if (pages && !text.includes("Content-Security-Policy")) throw Error();
    if (path === "/" ? !text.includes("site.js") : text !== "ok") throw Error();
  }
  if (url.protocol === "https:") {
    code = "certificate_check_failed";
    await new Promise((ok, fail) => {
      const socket = connect(
        {
          host: url.hostname,
          servername: url.hostname,
          port: Number(url.port || 443),
          rejectUnauthorized: true,
        },
        () => {
          const expiry = Date.parse(socket.getPeerCertificate().valid_to);
          socket.end();
          if (expiry > Date.now() + 14 * 86400000) ok();
          else fail();
        },
      );
      socket.on("error", fail);
      socket.setTimeout(5000, () => socket.destroy(Error()));
    });
  }
  console.log("Health checks passed");
} catch {
  const body = JSON.stringify({
    time: new Date().toISOString(),
    level: "alert",
    code,
  });
  console.error(body);
  process.exitCode = 1;
  if (hook)
    try {
      const r = await fetch(hook, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body,
        redirect: "error",
        signal: AbortSignal.timeout(5000),
      });
      if (!r.ok) throw Error();
    } catch {
      console.error("Alert delivery failed");
    }
}
