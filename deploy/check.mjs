import { readdir, readFile, lstat } from "node:fs/promises";
import { join } from "node:path";
const expected = new Set([
  "index.html",
  "site.js",
  "site.css",
  ...[
    "editor.png",
    "models.png",
    "dashboard.png",
    "mark.svg",
    "study.svg",
    "manrope.woff2",
    "space-grotesk.woff2",
    "manrope-license.txt",
    "space-grotesk-license.txt",
  ].map((n) => "assets/" + n),
]);
const markers = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /github_pat_[A-Za-z0-9_]{40,}/,
  /\bgh[pousr]_[A-Za-z0-9]{36,}/,
  /AKIA[A-Z0-9]{16}/,
];
for (const path of await readdir("dist", { recursive: true })) {
  const entry = join("dist", path);
  const info = await lstat(entry);
  if (info.isSymbolicLink()) throw Error("Unexpected public link");
  if (path === "assets" && info.isDirectory()) continue;
  if (!info.isFile() || !expected.delete(path.replaceAll("\\", "/")))
    throw Error("Unexpected public asset");
  const content = await readFile(entry, "utf8");
  if (markers.some((re) => re.test(content)))
    throw Error("Possible credential in public output");
}
if (expected.size) throw Error("Required public assets missing");
console.log("Public asset inventory verified");
