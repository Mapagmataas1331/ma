# Development

This repository is a pnpm workspace. Four Vite apps share UI, copy, and content packages. Chat also talks to one Go API.

[![Node](https://img.shields.io/badge/node-%3E%3D22-339933)](../package.json)
[![pnpm](https://img.shields.io/badge/pnpm-10-f69220)](../package.json)

## Stack

| Layer       | Technology                               |
| ----------- | ---------------------------------------- |
| Apps        | React 19, TypeScript, Vite, Tailwind CSS |
| Shared UI   | Radix primitives, styled in `@ma/ui`     |
| Copy        | i18next, English first, Russian second   |
| Content     | JSON and Markdown in `@ma/content`       |
| Chat crypto | libsodium (Argon2id, XChaCha20-Poly1305) |
| API         | Go, PostgreSQL 16, WebSocket signaling   |

## Layout

| Package         | Public site                                  | Dev server            |
| --------------- | -------------------------------------------- | --------------------- |
| `apps/home`     | [ma.cyou](https://ma.cyou)                   | http://localhost:5173 |
| `apps/resume`   | [me.ma.cyou](https://me.ma.cyou)             | http://localhost:5174 |
| `apps/projects` | [projects.ma.cyou](https://projects.ma.cyou) | http://localhost:5175 |
| `apps/chat`     | [chat.ma.cyou](https://chat.ma.cyou)         | http://localhost:5176 |
| `services/api`  | [api.ma.cyou](https://api.ma.cyou)           | http://localhost:8080 |

Shared packages live under `packages/`: `ui`, `i18n`, `content`, `crypto`, `protocol`, `api-client`.

## Local development

Requirements: Node.js 22, pnpm 10, Go 1.23, and Docker for Postgres.

```bash
pnpm install
docker compose -f infra/dev/compose.yml up -d postgres
pnpm dev
```

In another terminal:

```bash
cd services/api
# PowerShell
$env:DEV_INSECURE_HTTP = "true"
$env:DATABASE_URL = "postgres://macyou:macyou@127.0.0.1:5432/macyou?sslmode=disable"
go run ./cmd/api
```

Create a chat invite with `go run ./cmd/admin invite create` from `services/api`.

`pnpm dev` sends chat requests to port 8080 on the same host as the page. Open the site by this computer's LAN address on a phone, and the API uses that address too. A production build uses `https://api.ma.cyou` unless `VITE_API_ORIGIN` is set.

`apps/chat/public/_headers` is the production CSP and does not allow localhost. Vite dev does not read `_headers`. To run a built chat against a local API (for example under `wrangler dev`), build with `VITE_API_ORIGIN=http://localhost:8080`; the build adds that origin and its `ws://` twin to `connect-src` in `dist/_headers` only.

Open the apps at `http://localhost`, not `http://127.0.0.1`. The Vite servers listen on IPv6 localhost.

## Scripts

| Command          | What it does                       |
| ---------------- | ---------------------------------- |
| `pnpm dev`       | Vite dev servers for all four apps |
| `pnpm build`     | Production build of all four apps  |
| `pnpm test`      | Unit tests                         |
| `pnpm typecheck` | TypeScript                         |
| `pnpm lint`      | ESLint                             |
| `pnpm format`    | Prettier (see the note below)      |

## Formatting

`pnpm format` and `pnpm format:check` are a convenience, not a gate: CI runs lint, typecheck, tests, and the build, but not Prettier. The tree is Prettier-clean today, so `format:check` passes — keep it that way by running `pnpm format` on the files you touched before you commit, and read the diff.

`.prettierrc` sets `printWidth: 180` to match the house style and `endOfLine: "auto"` so a checkout on Windows keeps its CRLF endings. `apps/*/index.html` is in `.prettierignore` on purpose: the inline pre-paint script in each of those files is pinned by a sha256 in that app's `public/_headers` CSP, so reformatting the script body would silently stop it from running. `packages/config/inline-script-csp.test.ts` guards that hash.

## Browser push in development

Push needs a VAPID key pair on the API, and it needs the page to be an installed web app on iOS: only a Home Screen icon can receive notifications there, and only Safari can ask for permission. On Android and on the desktop, Chrome allows push from an ordinary tab and the switch works without installing anything.

The VAPID public key is fetched from `GET /v1/push/vapid-public-key`, so a dev API started without `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` in the environment serves an empty key, and the chat app says so in the Notifications row instead of turning the switch on. The chat app reports a specific reason for every failure (not installed, permission denied, no server key, worker not started, subscribe refused), which is the fastest way to see what a device is actually doing.

Android draws a notification icon from the alpha channel alone, so the app ships `apps/chat/public/notification-192x192.png` — the mark as a white silhouette on a transparent field — and a `purpose: "maskable"` launcher icon whose artwork sits inside the 76 % safe zone. Both are checked-in build inputs derived from `apps/chat/public/web-app-manifest-512x512.png`; if the mark in `favicon.svg` changes, regenerate them the same way: take the alpha as `255 - luminance` of the artwork for the notification icon, and inset the artwork to 76 % on an opaque background for the maskable one.

## Further notes

- [ARCHITECTURE.md](ARCHITECTURE.md) — how the apps, API, and encryption fit together
- [PROTOCOL.md](PROTOCOL.md) — signaling frames and envelopes
- [THREAT_MODEL.md](THREAT_MODEL.md) — what the server can and cannot see
- [DEPLOY.md](DEPLOY.md) — Cloudflare Workers and the API host
- [TESTING.md](TESTING.md) — manual checks for every site and chat function
