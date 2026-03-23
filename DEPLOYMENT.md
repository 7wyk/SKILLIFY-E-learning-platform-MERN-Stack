# Deployment — Render (API) + Vercel (frontend)

> Nothing here has been executed against live Render/Vercel accounts. The configuration below
> matches the code as verified locally; treat the first deploy as a smoke test.

---

## 1. Pre-flight checks (run locally first)

```bash
cd server && npm test                 # 82 tests must pass
cd ../client && npm run lint && npm run build
```

Confirm `client/dist/` is produced and the API starts with `node server.js`.

---

## 2. Backend on Render

### 2.1 Service settings

| Setting | Value |
| --- | --- |
| Type | Web Service |
| Root directory | `server` |
| Runtime | Node |
| Build command | `npm ci` (or `npm install` — no lockfile is committed, see §6) |
| Start command | `npm start` (`node server.js`) |
| Health check path | `/health` |

`server.js` already binds to `process.env.PORT` (`config.port = Number(process.env.PORT) || 5000`),
so Render's injected `PORT` is used. No build step is required.

### 2.2 Environment variables

```
NODE_ENV=production
PORT=<set by Render — do not override>
CLIENT_URL=https://<your-app>.vercel.app
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/skillify?retryWrites=true&w=majority

JWT_ACCESS_SECRET=<openssl rand -hex 32>
JWT_REFRESH_SECRET=<openssl rand -hex 32 — different value>
JWT_ACCESS_EXPIRE=15m
JWT_REFRESH_EXPIRE=7d

OPENROUTER_API_KEY=sk-or-v1-...
CLOUDINARY_CLOUD_NAME=...
CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...

REDIS_URL=redis://...            # optional
```

`CLIENT_URL` is the **only** accepted CORS origin in production (the `localhost`/`127.0.0.1` dev
origins are disabled when `NODE_ENV=production`). Set it to the exact Vercel origin, including
`https://` and without a trailing slash.

### 2.3 Atlas network access

Render's egress IPs are not static on the free plan. Either:

- Atlas → **Network Access** → add `0.0.0.0/0` (simplest, weakest), or
- pin Render egress IPs (paid plans) and allowlist those.

The server fails fast at boot if Atlas rejects the connection.

### 2.4 Webhooks

None. The API has no payment gateway, so it exposes no webhook endpoints.

### 2.5 Socket.IO

Socket.IO shares the HTTP server, so no extra configuration is needed. The client derives its URL
from `VITE_SOCKET_URL` (falling back to `VITE_API_URL`) and handshakes with the access token; CORS
for the socket follows `CLIENT_URL` plus the dev origins in `server/src/socket.js`.

### 2.6 Post-deploy checks

```bash
curl -i https://<api-host>.onrender.com/health          # 200 {"success":true}
curl -i https://<api-host>.onrender.com/api/auth/me     # 401 (not 500)
curl -i https://<api-host>.onrender.com/api/payments/history      # 404 (route removed)
```

Then check the Render logs: no credentials, tokens or stack traces should appear.

---

## 3. Frontend on Vercel

### 3.1 Project settings

| Setting | Value |
| --- | --- |
| Root directory | `client` |
| Framework preset | Vite |
| Build command | `npm run build` |
| Output directory | `dist` |
| Install command | `npm ci` (or `npm install`) |

### 3.2 Environment variables

```
VITE_API_URL=https://<api-host>.onrender.com
VITE_SOCKET_URL=https://<api-host>.onrender.com
```

Rules:

- `VITE_API_URL` must have **no** `/api` suffix and **no** trailing slash — the client appends
  `/api` itself (`client/src/services/api.js`).
- Never put `MONGODB_URI`, JWT secrets or any server secret in a `VITE_*` variable: Vite inlines
  them into the public bundle. No gateway keys exist, so the client needs none.
- Vite reads env vars at build time: change a `VITE_*` value → redeploy.

### 3.3 SPA routing

`client/vercel.json` rewrites every path to `index.html` so deep links such as
`/course/<id>/lesson/<lessonId>` survive a refresh:

```json
{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
```

### 3.4 Post-deploy checks

1. Open `https://<app>.vercel.app` — landing page renders.
2. Open `/login` directly (tests the rewrite), sign in.
3. `/courses` lists courses (confirms `VITE_API_URL` + CORS).
4. Open a course → **Enroll Now** → the enrollment succeeds and the course appears in
   **My Courses**.
5. Browser devtools → Network: no `localhost:5000` request remains.

---

## 4. Local production preview

```bash
cd client && npm run build && npm run preview -- --host 127.0.0.1
```

Serve the API separately and point `VITE_API_URL` at it.

---

## 5. Rollback

Render keeps the previous deploy — use **Rollback** in the service menu. Vercel keeps every
deployment — promote an earlier one. Database migrations are additive (new optional fields and
indexes), so rolling the app back does not require a data rollback.

---

## 6. Known deployment caveats

- **No lockfiles are committed.** Both `.gitignore` files exclude `package-lock.json`, so
  `npm ci` will fail and installs are not reproducible. Committing both lockfiles (and switching to
  `npm ci`) is strongly recommended before the first production deploy.
- **Cloudinary placeholders** make thumbnail/video upload fail with a descriptive error.
- **No email delivery**: password recovery by email is not part of the app, so a forgotten
  password must be reset by an administrator in the database.
- **No payment provider**: courses are free and enrollment is immediate; there is nothing to
  configure or reconcile.
- Remaining npm advisories require semver-major upgrades — see `PROJECT_AUDIT_REPORT.md` §6.
