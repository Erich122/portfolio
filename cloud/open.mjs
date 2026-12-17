import { webcrypto } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const { subtle } = webcrypto;
export async function decrypt(secret, row) {
  const root = await subtle.importKey(
    "raw",
    Buffer.from(secret, "base64"),
    "HKDF",
    false,
    ["deriveBits"],
  );
  const key = await subtle.deriveBits(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: Buffer.from("portfolio-v1"),
      info: Buffer.from("inbox"),
    },
    root,
    256,
  );
  const aes = await subtle.importKey("raw", key, "AES-GCM", false, ["decrypt"]);
  const [iv, body] = row.envelope.split(".");
  const clear = await subtle.decrypt(
    {
      name: "AES-GCM",
      iv: Buffer.from(iv, "base64"),
      additionalData: Buffer.from(row.id + ":" + row.created),
    },
    aes,
    Buffer.from(body, "base64"),
  );
  return JSON.parse(Buffer.from(clear).toString());
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const secret = readFileSync(process.argv[2], "utf8").trim();
  const doc = JSON.parse(readFileSync(0, "utf8"));
  for (const r of doc.flatMap((x) => x.results ?? [x]))
    console.log(
      JSON.stringify({
        date: new Date(r.created).toISOString(),
        ...(await decrypt(secret, r)),
      }),
    );
}
