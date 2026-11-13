# Deploy

## Frontends

Create four Cloudflare Workers from this repo. The root directory is `/`. The Worker name in the dashboard must match `name` in the Wrangler file. The Worker installs dependencies, so the build command only compiles that app.

| Worker     | Domain                                       | Config                    | Build command                         | Deploy command                                         |
| ---------- | -------------------------------------------- | ------------------------- | ------------------------------------- | ------------------------------------------------------ |
| `ma`       | [ma.cyou](https://ma.cyou)                   | `wrangler.home.jsonc`     | `pnpm --filter @ma/home... build`     | `npx wrangler deploy --config wrangler.home.jsonc`     |
| `me`       | [me.ma.cyou](https://me.ma.cyou)             | `wrangler.resume.jsonc`   | `pnpm --filter @ma/resume... build`   | `npx wrangler deploy --config wrangler.resume.jsonc`   |
| `projects` | [projects.ma.cyou](https://projects.ma.cyou) | `wrangler.projects.jsonc` | `pnpm --filter @ma/projects... build` | `npx wrangler deploy --config wrangler.projects.jsonc` |
| `chat`     | [chat.ma.cyou](https://chat.ma.cyou)         | `wrangler.chat.jsonc`     | `pnpm --filter @ma/chat... build`     | `npx wrangler deploy --config wrangler.chat.jsonc`     |

`_headers` and `_redirects` ship from each `public/` folder. Leave `api.ma.cyou` on the Oracle server.

## API

On a fresh Ubuntu 24.04 ARM64 host:

```bash
sudo bash infra/oracle/bootstrap.sh
```

Edit `/etc/macyou/api.env` from `infra/oracle/api.env.example`. Generate `SERVER_KEK` and `TURN_SECRET` with `openssl rand -base64 32`. Generate VAPID keys with `npx web-push generate-vapid-keys` and set `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` for browser push. DNS for `api.ma.cyou` and `turn.ma.cyou` must be grey-cloud (DNS only) so TLS-ALPN/HTTP-01 and TURN see the real client.

Open on the Oracle security list (or NSG): TCP 22, 80, 443; TCP+UDP 3478; TCP 5349; UDP 49160–49400. Do not expose API port 8080 publicly.

After DNS for `turn.ma.cyou` points at the host:

```bash
sudo bash infra/oracle/coturn/install-coturn.sh   # STUN/TURN on 3478
sudo bash infra/oracle/coturn/setup-turns.sh      # Let's Encrypt + TURNS on 5349, updates TURN_URLS
```

GitHub Actions `api-deploy.yml` builds `linux/arm64` and restarts `macyou-api` when `ORACLE_HOST` and `ORACLE_SSH_KEY` are set.

## Browser push

VAPID keys are required for background notifications. Without them the API still serves `GET /v1/push/vapid-public-key`, but it returns an empty key, and the chat app reports "the server has no push key configured" instead of pretending notifications work. Generate one pair per environment and keep it stable: changing the private key invalidates every subscription that browser holds.

```bash
npx web-push generate-vapid-keys   # -> VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY
```

Both keys must be set together, or the API refuses to start (`config.Validate`). The subject (`VAPID_SUBJECT`) should be a `mailto:` or `https:` URL that the push service can reach.

The `push_subscriptions` table holds one row per browser endpoint. Two columns are worth knowing about:

- `last_error` — why the last delivery to that endpoint failed. `gone` means the push service retired the endpoint, and the next `POST /v1/push/subscriptions` for it answers `410` so the browser builds a new subscription.
- `expires_at` — set when an endpoint dies, as the moment it stopped working.

One browser holds one push subscription, so an endpoint belongs to the first account that registered it. `POST /v1/push/subscriptions` answers `409` when another account tries to claim it, and the client then builds a new endpoint. Signing out deletes this device's rows for that account, so a signed-out account cannot be woken by a push; the browser subscription itself is kept and re-registers on the next sign-in.

Delivery runs on its own goroutine, so a slow push service never stalls the WebSocket read loop. A `404` or `410` from the push service marks the endpoint retired; any other failure is recorded but keeps the subscription.

On iOS, notifications only reach a web app the user added to the Home Screen, and only after they allow the permission prompt from inside that app. Nothing on the server can work around that: if the Home Screen icon opens with Safari's chrome still visible, iOS treats it as a bookmark and refuses Web Push.

On Android, push works from an ordinary browser tab, but the notification needs its own icon: Android draws the status-bar icon from the alpha channel only and tints it, so `apps/chat/public/notification-192x192.png` is the mark as a white silhouette on a transparent field. The launcher PNGs have an opaque background and would show up as a solid block. The manifest also ships `web-app-manifest-maskable-512x512.png`, whose artwork sits inside the 76 % safe zone so Android's adaptive-icon mask does not clip it. Both files are build inputs, not generated at deploy time — regenerate them if the mark in `favicon.svg` changes.

## Nginx / TLS / headers

Install `infra/oracle/nginx-api.conf` (and `nginx-upgrade.conf` in `http {}`) in front of the API on `127.0.0.1:8080`. Production `api.env` keeps `BEHIND_PROXY=true` so the Go process does not bind :443 itself.

CORS for credentialed browser calls is an allowlist in `CORS_ORIGINS` (see `api.env.example`): `https://ma.cyou`, `https://me.ma.cyou`, `https://projects.ma.cyou`, `https://chat.ma.cyou`. Do not put `Access-Control-*` wildcards in nginx.

Live HTTPS is already wired in `nginx-api.conf`: `:80` serves ACME HTTP-01 under `/.well-known/acme-challenge/` and redirects everything else to HTTPS; the `:443` vhost terminates TLS with certbot-managed certs, sets HSTS and the other security headers, and uses `proxy_hide_header` so Go's duplicate copies (`httpx.SecurityHeaders`) are not emitted twice. First issue (or re-issue) with `sudo certbot certonly --webroot -w /var/www/html -d api.ma.cyou`, then `sudo nginx -t && sudo systemctl reload nginx`. Go still sees `X-Forwarded-Proto: https` from `$scheme` on the TLS vhost.

WebSocket upgrades for chat use `$connection_upgrade` from `nginx-upgrade.conf` and long proxy timeouts; leave those intact when editing the vhost.

Keep `client_body_buffer_size 8m` on `location = /v1/mailbox/files`. Over HTTP/2, nginx sizes each upload's flow-control window from that buffer (64 KiB by default), which held chat cloud uploads to roughly 64 KiB per round trip (a few hundred KB/s from far away). After changing the vhost run `sudo nginx -t && sudo systemctl reload nginx`.

## Open Graph images

The API renders the social preview cards: `GET https://api.ma.cyou/v1/og?site=home|projects|resume|chat` (alias `/og.png`) returns a 1200×630 PNG in the site's night-sky style, with optional `title` and `subtitle` (or `desc`) query parameters. The four `index.html` files point `og:image` / `twitter:image` at it. Responses carry `Cache-Control: public, max-age=86400, s-maxage=604800` and an `ETag`; rendered cards stay in a small in-process cache. Bump `og.Version` (and add `&v=N` to the meta URLs if crawlers hold old copies) after changing the design.

Preview locally without the database: `cd services/api && go run ./cmd/ogpreview -out og-preview`, or run the API and open `http://localhost:8080/v1/og?site=projects&title=Hello`. Re-scrape after deploy with the Facebook Sharing Debugger or by posting the link to a private Telegram chat.

## Backups

`infra/oracle/backup.sh` dumps PostgreSQL only. Mailbox blobs are temporary and are not backed up.

Restore drill: `zstd -dc backup.sql.zst | sudo -u postgres psql macyou`, then `curl -fsS https://api.ma.cyou/healthz`.

## Local

See [DEVELOPMENT.md](DEVELOPMENT.md).
