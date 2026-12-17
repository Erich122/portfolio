# Erich · Graphics & systems

[View the portfolio](https://erich122.github.io/portfolio/) · [Aether](https://github.com/Erich122/Aether) · [Spectra](https://github.com/Erich122/Spectra)

The public version runs on GitHub Pages. Contact details stay in the visitor’s draft until they choose to use their email app. No database or private key is deployed to Pages. The server and cloud examples below are separate deployment options. The gh-pages branch contains only the verified build output and .nojekyll. The scheduled uptime check verifies the public site, required assets and TLS certificate.

This portfolio showcases Aether, Spectra and the website itself. See [the free hosting guide](cloud/README.md) for the Worker and D1 production target. Run the build below to generate the React client and the separate local Node server. Use a patched Node 24 installation or newer.

## Preview

Run `node server.mjs` from this folder, then open http://127.0.0.1:4173. On Windows you can also double-click Start.cmd. No runtime packages are needed for the prebuilt version. Opening dist/index.html directly shows the client without message delivery.

## Develop

```sh
npm ci --ignore-scripts
npm run build
npm test
npm start
```

The build checks strict TypeScript, processes Tailwind and bundles both targets with esbuild. Rebuild and reload after edits. Restart Node after changing server code. Tests start an isolated local server, use synthetic messages, and exercise the React bundle in a simulated DOM.

- src/main.tsx contains navigation, hash routing, hero, projects, case studies, lightbox, about and contact layout.
- src/projects.ts contains public profile links, case studies and project data.
- src/Demos.tsx and src/geometry.ts handle the interactive Canvas and SVG studies. The hardware data is simulated.
- src/Form.tsx, src/contact.ts and src/server.ts implement the form, shared validation and private server inbox.
- tailwind.config.cjs and src/style.css define colors, typography, breakpoints and motion preferences.

## Local Node preview and alternative self-hosting

The development server binds to 127.0.0.1. Use only synthetic inquiries in local preview. The local key is created in private/local.key beside the encrypted inbox. Anyone who can access both can decrypt messages. Production requires a separate key and separate private data and backup directories. The build rejects unexpected public files. Do not copy the full working folder into a public web root.

The contact API writes an authenticated AES-256-GCM inbox, with one encrypted snapshot per UTC day. The server has no public message retrieval endpoint. Messages are not sent to Gmail. Use node server.mjs inbox only in a private terminal. Run node server.mjs backup with the server stopped to refresh the current daily snapshot manually. The old plaintext format is refused. Preserve and migrate any older inbox separately before starting.

See [deployment and recovery instructions](deploy/SECURITY.md) for the production environment, HTTPS proxy, encrypted storage, alerting, monitoring and restore procedure. Source files src/vault.ts and src/operations.ts implement storage and operational safeguards. Run npm run monitor to check a running local preview. No external publication, cloud backup or remote alert delivery is performed during local testing.

## Credits

The site and featured projects were developed with substantial assistance from OpenAI Codex. Manrope and Space Grotesk are self-hosted with licenses under public/assets. Aether and Spectra screenshots come from the corresponding projects.

