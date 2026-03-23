# Skillify — Setup Guide

Extra steps beyond `npm install` that are needed to get the app fully working, plus the
troubleshooting notes from the recovery audit.

---

## 1. Quick start (local MongoDB)

```bash
# 1. server
cd server
cp .env.example .env
#    edit .env: set MONGODB_URI=mongodb://localhost:27017/skillify
#                set JWT_ACCESS_SECRET and JWT_REFRESH_SECRET to long random values
npm install
npm run dev                       # http://localhost:5000

# 2. client (second terminal)
cd client
cp .env.example .env
npm install
npm run dev                       # http://localhost:5173
```

Generate strong JWT secrets:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

## 2. MongoDB Atlas

1. Create a free cluster at <https://cloud.mongodb.com>.
2. **Network Access → Add IP Address → Add Current IP Address.** This is the step that most often
   blocks the backend: without it the API exits with
   `MongooseServerSelectionError: Could not connect to any servers in your MongoDB Atlas cluster`.
3. Database Access → create a user with read/write on the database.
4. Connect → *Drivers* → copy the `mongodb+srv://…` string into `MONGODB_URI`.
5. Include a database name in the path, e.g. `…/skillify?retryWrites=true&w=majority`.
   If you omit it, Mongoose uses the `test` database.

Verify:

```bash
cd server
node -e "import('mongoose').then(async m=>{await m.default.connect(process.env.MONGODB_URI||require('fs').readFileSync('.env','utf8').match(/MONGODB_URI=(.*)/)[1].trim());console.log('connected to',m.default.connection.name);process.exit(0)}).catch(e=>{console.error(e.message);process.exit(1)})"
```

---

## 3. Creating the first admin

Registration only allows `student` and `instructor`. Promote a user directly:

```js
// mongosh
use skillify
db.users.updateOne({ email: "you@example.com" }, { $set: { role: "admin" } })
```

Instructors created through the signup form have `instructorApproved: false`. They can still
create courses (approval is shown in the admin *Approvals* tab and enforced only by the
`instructorOnly` middleware, which no route currently uses).

---

## 4. Credentials you may need

| Feature | Variables | Where to get them |
| --- | --- | --- |
| AI assistant, flashcards, quiz generation | `OPENROUTER_API_KEY` | <https://openrouter.ai/keys> |
| Thumbnails + lesson videos | `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Cloudinary dashboard → Product Environment Credentials |

Never commit `.env`. Both packages already ignore it.

There are no payment-gateway or SMTP variables: courses are free, and the application does not
send email.

---

## 5. Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| `MongoDB connection error: Could not connect to any servers` | IP not allowlisted in Atlas, or cluster paused | Add your IP in Network Access; resume the cluster |
| `Server running on port 0` | `PORT` in the shell environment was `0`/empty | The app now falls back to `5000`; set `PORT` explicitly if you need another port |
| Frontend requests hit `/api/api/...` (404) | `VITE_API_URL` includes `/api` | Use the origin only, e.g. `http://localhost:5000` |
| Login succeeds but authenticated pages 401 | Request did not use the shared `api` client (no Bearer header) and cookies were blocked cross-site | Use `client/src/services/api.js` for all authenticated calls |
| `Cloudinary is not configured` | Missing `CLOUDINARY_*` | Fill them in, or accept that uploads are disabled |
| AI tab shows a configuration error | Missing/invalid `OPENROUTER_API_KEY` | Set a valid key; the model is `deepseek/deepseek-chat` |
| `429 Too many requests` on login | Auth rate limit: 5 attempts / 15 min per IP | Wait, or tune `RATE_LIMIT_*` |
| Socket.IO connects then disconnects immediately | Token expired (access tokens last 15 min) | Re-login; the client should refresh the token before connecting |
| `npm run lint` fails with "couldn't find the plugin" | Dev dependencies not installed | `cd client && npm install` |
| Jest fails with `Cannot use import statement outside a module` | Ran without the ESM flag | Use `npm test` (it passes `--experimental-vm-modules`) |
| `mongodb-memory-server` fails to download a binary | No network / corporate proxy | Run tests where the binary can be fetched, or set `MONGOMS_SYSTEM_BINARY` |

---

## 6. Recommended sequence after setup

1. `cd server && npm test` — confirms the API and database layer work with no external services.
2. `npm run dev` (server) and open `http://localhost:5000/health`.
3. `cd client && npm run dev`, then register a student, browse courses, and enroll.
4. Promote a user to `instructor`/`admin` with the mongosh snippet to exercise the other dashboards.
5. Add Cloudinary/OpenRouter keys to enable uploads and AI features.

---

## 7. Enrollment — no payment provider

Courses are free. A student opens a course, clicks **Enroll Now**, and the API creates the
enrollment directly:

```
POST /api/courses/:id/enroll        Authorization: Bearer <accessToken>
201 {"success":true,"message":"Enrolled in <course>","data":{...enrollment}}
400 {"success":false,"message":"You are already enrolled in this course"}
403 (instructor/admin accounts cannot enroll)
```

A duplicate call never creates a second record (unique `{ student, course }` index), and lessons or
videos for a course the student has not enrolled in return `403` unless the lesson is marked as a
free preview.

There is nothing to configure: no gateway keys, no webhooks, no QR codes and no subscription plans.
The old `/api/payments`, `/api/subscriptions` and `/api/webhooks` routes have been removed and now
return `404`.

---

## 8. Running without Atlas (in-memory stack)

If Atlas is unreachable or you do not want demo data in your real database, run the API against an
ephemeral in-memory MongoDB:

```bash
cd server
node tests/_devstack.mjs     # API on http://localhost:5000, data discarded on exit
node tests/_seed.mjs         # optional: demo users + one published course
```

Seeded accounts (password `password123`):

| Email | Role |
| --- | --- |
| `priya@example.com` | instructor |
| `ravi@example.com` | student |
| `aisha@example.com` | admin |

Then start the frontend as usual (`cd client && npm run dev`).

---

## 9. Verification checklist

```bash
cd server && npm test                     # 58 tests, 2 suites
cd ../client && npm run lint && npm run build
```

Manual smoke test:

1. `/health` → `{"success":true}`
2. Register a student → login → `/courses` lists a course
3. Course page shows **Free enrollment**; **Enroll Now** enrolls directly and the course appears
   under **My Courses**; a second click reports "already enrolled"
4. Instructor dashboard lists only that instructor's courses
5. Admin dashboard shows platform totals
6. Instructor A gets `403` when calling `PUT /api/courses/<instructor B course id>`
