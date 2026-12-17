import { build } from "esbuild";
import { cp, copyFile, readFile, writeFile } from "node:fs/promises";
import postcss from "postcss";
import tailwind from "tailwindcss";
import autoprefixer from "autoprefixer";
await cp("public", "dist", { recursive: true });
for (const name of ["manrope", "space-grotesk"])
  await copyFile(
    "node_modules/@fontsource-variable/" +
      name +
      "/files/" +
      name +
      "-latin-wght-normal.woff2",
    "dist/assets/" + name + ".woff2",
  );
const css = await postcss([
  tailwind("./tailwind.config.cjs"),
  autoprefixer,
]).process(await readFile("src/style.css", "utf8"), { from: "src/style.css" });
await writeFile("dist/site.css", css.css);
await build({
  entryPoints: ["src/main.tsx"],
  bundle: true,
  minify: true,
  format: "iife",
  target: "es2022",
  outfile: "dist/site.js",
  define: { "process.env.NODE_ENV": '"production"' },
});
await build({
  entryPoints: ["src/server.ts"],
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node22",
  outfile: "server.mjs",
});
