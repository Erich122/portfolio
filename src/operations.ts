import { randomUUID } from "node:crypto";
import { isIP } from "node:net";
import type { IncomingMessage } from "node:http";
const hook = process.env.ALERT_WEBHOOK;
if (hook && new URL(hook).protocol !== "https:")
  throw Error("Alert delivery requires HTTPS");
const last = new Map<string, number>();
export function event(code: string, alarm = false, status?: number) {
  const now = Date.now();
  if (now - (last.get(code) || 0) < (alarm ? 60000 : 10000)) return;
  last.set(code, now);
  const body = JSON.stringify({
    time: new Date().toISOString(),
    id: randomUUID(),
    code,
    status,
    level: alarm ? "alert" : "info",
  });
  console.error(body);
  if (hook && alarm)
    void fetch(hook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      redirect: "error",
      body,
      signal: AbortSignal.timeout(5000),
    })
      .then((r) => {
        void r.body?.cancel();
        if (!r.ok) throw Error();
      })
      .catch(() => event("alert_delivery_failed"));
}
const bucket = new Map<string, number[]>();
let globalHits: number[] = [],
  denied: number[] = [];
const fresh = (times: number[]) => times.filter((n) => n > Date.now() - 60000);
setInterval(() => {
  for (const [ip, times] of bucket) if (!fresh(times).length) bucket.delete(ip);
}, 60000).unref();
export function permitted(ip: string) {
  const times = fresh(bucket.get(ip) || []);
  globalHits = fresh(globalHits);
  if (times.length >= 6 || globalHits.length >= 60) {
    denied = fresh(denied);
    if (denied.length < 10) denied.push(Date.now());
    event("rate_limit", false, 429);
    if (denied.length >= 10) event("rate_spike", true, 429);
    return false;
  }
  times.push(Date.now());
  globalHits.push(Date.now());
  bucket.set(ip, times);
  return true;
}
export function identify(req: IncomingMessage, publicOrigin?: string) {
  const peer = req.socket.remoteAddress,
    host = req.headers.host;
  if (peer !== "127.0.0.1" || !host) return;
  if (publicOrigin) {
    const ip = req.headers["x-real-ip"];
    if (
      host !== new URL(publicOrigin).host ||
      req.headers["x-forwarded-proto"] !== "https" ||
      typeof ip !== "string" ||
      !isIP(ip)
    )
      return;
    return { ip, origin: publicOrigin };
  }
  const port = req.socket.localPort;
  if (!["127.0.0.1:" + port, "localhost:" + port].includes(host)) return;
  return { ip: peer, origin: "http://" + host };
}
export const policy =
  "default-src 'none'; script-src 'self'; style-src 'self'; style-src-attr 'unsafe-inline'; img-src 'self'; font-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self'";
