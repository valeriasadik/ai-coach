# 006 — Backend and accounts: FastAPI on Vercel, Postgres on Neon

Status: approved on 2026-12-29, on one condition: videos never go to the server.
The first draft put everything on Cloudflare, before the site was on Vercel. Training on
2 January does not depend on this.
Parent: `../000-product/spec.md`, milestone M4 in `roadmap.md`.

## 1. Why

- The data lives in one browser. The phone and the laptop do not share it, and the browser
  may delete it.
- Three people will use the app, and each one must see only their own data.
- The project should show a product made end to end, backend included.

## 2. What changes from earlier decisions

This spec changes two things written elsewhere. They were updated with it.

| Today | With this spec |
|---|---|
| Roadmap: Supabase | FastAPI and Python, with Postgres on Neon |
| "Health data stays local by default" | Weight, measurements, the training plan and workouts, with their notes, are stored on a server in the EU, **only for people who sign in and agree** |

What does not change: videos, clips and body positions never leave the device, and no health
data goes to an LLM. Without signing in, the app works as today, on the device only.

### Why Vercel and not Cloudflare

| | Vercel + Neon (chosen) | Cloudflare |
|---|---|---|
| The site | Already there | Has to be moved |
| "Explain" | Keeps working | Has to be rewritten |
| Python | The normal one, any package | Python Workers, a special version |
| Free limit that matters | 4 hours of CPU a month | 10 ms of CPU per request, tight for FastAPI |
| Database | Postgres | D1 (SQLite) |
| Accounts | Come with the database | Cloudflare Access, with its own page |

**The trade-off:** two companies instead of one, Vercel and Neon. And against Supabase, every
permission check is ours to write and test. In exchange, the backend is my own work.

## 3. How it fits together

```
phone or laptop ── one address (Vercel) ─┬─ /        the React site, as today
                                         ├─ /api/*   FastAPI, in Frankfurt ── Postgres on Neon, in Frankfurt
                                         └─ /auth/*  passed on to Neon's sign-in service
```

- **One project, one address, one publish.** No CORS. The browser never talks to the database.
- `api/index.py` only exposes the app. The code is in `server/`, with the same layers as the
  frontend: `domain` (Pydantic models and rules), `data` (Postgres), `api` (routes).
- The screens do not change. The repositories get a new implementation behind the same
  interfaces.
- Weigh-ins, measurements and workouts are one row per person and date. The training plan is
  one row per person.

**Risks. Slice 0 tests all of them on a preview address, before anything is built on top:**

1. Vercel may take the project for a Python-only one and stop serving the site. The framework
   is fixed to Vite in `vercel.json`.
2. FastAPI inside `api/` is the older way of joining both. The new one, Services, is still in
   beta. If the first fails, we use the second.
3. The free database sleeps after 5 minutes without use. The first request after that is
   slower: we measure how much.

## 4. Signing in

| Option | For | Against |
|---|---|---|
| **Neon's sign-in, code by email** (chosen) | No passwords. Comes with the database, free. Our own sign-in screen | Neon keeps the emails |
| Email and password, our own | Shows more of my work | Hashing, resets, lockouts and email sending, all to build and keep safe |
| Google | One tap | Needs an app registered with Google. Can be added later |

- **A code, not a link:** a link would open the browser, not the app on the home screen.
- **Nobody can sign up alone.** Sign-up is switched off and I create the three accounts.
- **Sign-in goes through our own address** (`/auth/*`). Safari blocks cookies from another
  domain, so without this it would fail on an iPhone.
- Emails come from Neon's shared sender, which Neon recommends only for development. Enough
  for me. If codes arrive late or go to spam, we add our own sender before anyone else joins.

Rules:
1. The API checks the signature, issuer, audience and expiry of the token **on every
   request**. It never trusts an email or an id sent by the browser.
2. Every row has a `user_id`, taken from the token only. Every query filters by it.
3. A test for every route proves that one person cannot read, change or delete another
   person's data.
4. Passwords and keys live in Vercel's settings, never in the repo.
5. Preview versions never use the real database. They have their own, with invented data.

## 5. Moving my data in

1. I sign in. The app sees data on this device and says how much, for example "60
   weigh-ins, 5 measurements, 4 workouts".
2. I read what is stored and where, and agree.
3. It uploads, then shows the same counts read back **from the server**.
4. The copy on the device is not deleted.

On a device with no data, importing my private file does the same. My data goes from my
browser to my database: never through the repo, and never through a script.

Uploading twice does not duplicate anything. If the server already has a different record for
that date, the app asks which one to keep.

## 6. At the gym, without signal

- A set must never be lost because the network failed. The device is still the first place
  written to; changes are sent when there is a connection.
- If two devices changed the same record, the latest change wins.
- The screen says when something has not been sent yet.
- Each person has their own copy on the device. Signing out removes it, and warns first if
  something has not been sent.

## 7. Before anyone else signs in

- Adults only, with a clear notice that this is not medical advice.
- "Download my data" (it exists, 005) and "Delete my account", which removes every row and the
  account itself.
- A short privacy page: what is stored, where, and who can see it. I can, as administrator.
- Logs never contain weights, measurements, notes or emails.

## 8. Slices

Each one is finished, tested and committed before the next. `main` keeps working as it does
now until slice 4, so the published app is never half done.

| Slice | What | Done when |
|---|---|---|
| 0 | Trial on a preview address: empty FastAPI, database and sign-in | The three risks are answered with numbers |
| 1 | Sign-in screen, sign out, and "who am I" in the API | I sign in on my phone, from the home screen |
| 2 | Weigh-ins through the API | The isolation tests pass |
| 3 | Measurements, training plan and workouts | The same, for every route |
| 4 | Consent, first upload and changes made offline. **Published** | My real data is in, on phone and laptop |
| 5 | Delete account and privacy page | The other two people can join |

## 9. Acceptance

1. With no token, or with one that is expired, badly signed or meant for another site, every
   `/api` route that touches data answers 401.
2. Person A cannot read, change or delete person B's data, for every route and method. No
   route accepts a person's id: it only comes from the token.
3. After the first upload, the counts on the server match the device.
4. A weigh-in saved on the laptop appears on the phone after opening the app.
5. A set logged in airplane mode is there after a reload, and reaches the server once back online.
6. Deleting the account leaves no row with that `user_id` in any table.
7. The database and the API both run in Frankfurt.
8. The server applies the same limits as the forms.
9. The existing UI tests pass unchanged.

## 10. Out of scope

Open sign-up, payments, roles, any video or photo on a server, push notifications, an admin
screen.

## 11. Decisions confirmed on 2026-12-29

1. FastAPI on Vercel with Postgres on Neon, instead of Supabase or Cloudflare.
2. Sign-in with a code by email, and accounts created only by me.
3. Weight, measurements, the training plan and workouts, with their notes, may be stored on a
   server in the EU after consent.
4. New dependencies. Server: `fastapi`, `psycopg`, `pyjwt`, and `pytest`, `httpx` and `ruff`
   to test and check. Site: `@neon/auth`. On my computer: `uv`, which also installs Python.

What only I can do: create the database from Vercel's panel (Storage → Neon, region Frankfurt,
Auth on, Free plan) and accept its terms.

## 12. Sources

Checked on 2026-12-29.

- Vercel: [Python functions in `/api`](https://vercel.com/docs/functions/runtimes/python/api-directory),
  [FastAPI](https://vercel.com/docs/frameworks/backend/fastapi),
  [Services](https://vercel.com/docs/services),
  [function limits](https://vercel.com/docs/functions/limitations),
  [free plan](https://vercel.com/docs/plans/hobby)
- Neon: [plans](https://neon.com/docs/introduction/plans),
  [regions](https://neon.com/docs/introduction/regions),
  [sign-in](https://neon.com/docs/auth/overview),
  [codes by email](https://neon.com/docs/auth/guides/plugins/email-otp),
  [tokens](https://neon.com/docs/auth/guides/plugins/jwt),
  [production checklist](https://neon.com/docs/auth/production-checklist),
  [Neon inside Vercel](https://neon.com/docs/guides/vercel-managed-integration)
- [Safari and sign-in cookies](https://www.better-auth.com/docs/concepts/cookies)
