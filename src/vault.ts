import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  randomUUID,
} from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  realpathSync,
  statSync,
  statfsSync,
  readdirSync,
  unlinkSync,
  openSync,
  closeSync,
  fsyncSync,
} from "node:fs";
import { resolve, join, relative, isAbsolute, dirname, sep } from "node:path";
import { type Message, fields, errorFor } from "./contact";
type Entry = Message & { at: number };
const day = 86400000;
const maxBytes = 4 * 1024 * 1024;
const pattern = /^inbox-\d{4}-\d{2}-\d{2}\.sealed$/;
function inside(parent: string, path: string) {
  const rest = relative(parent, path);
  return (
    !rest ||
    (rest !== ".." && !rest.startsWith(".." + sep) && !isAbsolute(rest))
  );
}
function safeDir(path: string) {
  const dir = resolve(path);
  if (["dist", "public"].some((base) => inside(resolve(base), dir)))
    throw Error("Storage must be private");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const real = realpathSync(dir);
  if (inside(realpathSync("dist"), real) || inside(resolve("public"), real))
    throw Error("Public storage forbidden");
  if (process.platform !== "win32" && statSync(real).mode & 0o077)
    throw Error("Private directory must have mode 0700");
  return real;
}
function reserve(dir: string) {
  const s = statfsSync(dir);
  if (s.bavail * s.bsize < 64 * 1024 * 1024)
    throw Error("Storage reserve reached");
}
export function openVault(production: boolean, restore?: string) {
  const env = process.env;
  if (production && (!env.DATA_DIR || !env.KEY_FILE || !env.BACKUP_DIR))
    throw Error("Production requires private storage, backups and key file");
  const data = safeDir(env.DATA_DIR || "private"),
    backups = safeDir(env.BACKUP_DIR || join(data, "snapshots"));
  if (
    data === backups ||
    (production && (inside(data, backups) || inside(backups, data)))
  )
    throw Error("Separate backup storage required");
  const file = join(data, "inbox.sealed");
  if (existsSync(join(data, "messages.jsonl")))
    throw Error(
      "Legacy plaintext inbox detected. Secure it before continuing.",
    );
  const keyFile = env.KEY_FILE
    ? realpathSync(env.KEY_FILE)
    : join(data, "local.key");
  if (
    inside(realpathSync("dist"), keyFile) ||
    inside(resolve("public"), keyFile) ||
    inside(backups, keyFile) ||
    (production && inside(data, keyFile))
  )
    throw Error("Keep key separate");
  if (restore && (!env.KEY_FILE || !env.DATA_DIR || existsSync(file)))
    throw Error("Provide original key and fresh restore destination");
  if (!env.KEY_FILE && !existsSync(keyFile)) {
    if (
      existsSync(file) ||
      readdirSync(backups).some((name) => pattern.test(name))
    )
      throw Error("Existing data requires original key");
    writeFileSync(keyFile, randomBytes(32), { flag: "wx", mode: 0o600 });
  }
  if (
    realpathSync(keyFile) !== keyFile ||
    (process.platform !== "win32" && statSync(keyFile).mode & 0o077)
  )
    throw Error("Restrict key access");
  const key = readFileSync(keyFile);
  if (key.length !== 32) throw Error("Expected a 32-byte binary key");
  function seal(rows: Entry[], purpose: string) {
    const iv = randomBytes(12),
      cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(Buffer.from("portfolio-v1:" + purpose));
    const payload = Buffer.concat([
      cipher.update(JSON.stringify(rows)),
      cipher.final(),
    ]);
    return Buffer.concat([iv, cipher.getAuthTag(), payload]);
  }
  function read(path: string, purpose: string): Entry[] {
    if (statSync(path).size > maxBytes) throw Error("Size limit exceeded");
    const buf = readFileSync(path);
    const decipher = createDecipheriv("aes-256-gcm", key, buf.subarray(0, 12));
    decipher.setAAD(Buffer.from("portfolio-v1:" + purpose));
    decipher.setAuthTag(buf.subarray(12, 28));
    const rows = JSON.parse(
      Buffer.concat([
        decipher.update(buf.subarray(28)),
        decipher.final(),
      ]).toString(),
    );
    if (
      !Array.isArray(rows) ||
      rows.some(
        (row) =>
          !Number.isSafeInteger(row?.at) ||
          fields.some((k) => errorFor(k, row[k])),
      )
    )
      throw Error("Invalid inbox");
    return rows;
  }
  // This bounded store is for a single Node process. Never edit a live file in place.
  function commit(path: string, rows: Entry[], purpose: string) {
    const dir = dirname(path);
    reserve(dir);
    const bytes = seal(rows, purpose);
    if (bytes.length > maxBytes) throw Error("Quota exceeded");
    const tmp = join(dir, randomUUID() + ".tmp");
    try {
      writeFileSync(tmp, bytes, { flag: "wx", mode: 0o600, flush: true });
      read(tmp, purpose);
      renameSync(tmp, path);
      if (process.platform !== "win32") {
        const fd = openSync(dir, "r");
        try {
          fsyncSync(fd);
        } finally {
          closeSync(fd);
        }
      }
    } finally {
      if (existsSync(tmp)) unlinkSync(tmp);
    }
  }
  function recent(rows: Entry[]) {
    return rows.filter((r) => r.at > Date.now() - 90 * day);
  }
  if (restore) {
    const restored = recent(read(restore, "snapshot"));
    writeFileSync(file, seal(restored, "inbox"), {
      flag: "wx",
      flush: true,
      mode: 0o600,
    });
  } else if (!existsSync(file)) {
    if (readdirSync(backups).some((name) => pattern.test(name)))
      throw Error("Missing inbox. Restore instead of creating an empty store.");
    commit(file, [], "inbox");
  }
  read(file, "inbox");
  function daily(force = false) {
    const rows = read(file, "inbox"),
      active = recent(rows);
    if (rows.length !== active.length) commit(file, active, "inbox");
    const date = new Date().toISOString().slice(0, 10);
    const snapshot = join(backups, "inbox-" + date + ".sealed");
    if (force || !existsSync(snapshot)) commit(snapshot, active, "snapshot");
    read(snapshot, "snapshot");
    for (const name of readdirSync(backups)) {
      if (
        pattern.test(name) &&
        Date.parse(name.slice(6, 16)) <= Date.parse(date) - 7 * day
      )
        unlinkSync(join(backups, name));
    }
  }
  return {
    daily,
    check() {
      reserve(data);
      reserve(backups);
      if (!existsSync(file) || statSync(file).size >= maxBytes - 24064)
        throw Error("Storage warning");
    },
    save(msg: Message) {
      const rows = recent(read(file, "inbox"));
      rows.push({ ...msg, at: Date.now() });
      commit(file, rows, "inbox");
    },
    list() {
      return recent(read(file, "inbox"));
    },
  };
}

