# 006 — technical plan

Spec: `spec.md`. Tasks: `tasks.md`.

## 1. Approach

A small API that stores what the device already has. It does not calculate: averages, trends
and verdicts stay in the domain of the site, where they are tested. The server knows three
things: who is asking, whether a record is valid, and which change is the latest.

## 2. Folders

```
api/index.py          Vercel's entry point: imports the app, nothing else
api/explain.ts        as today
server/
  app.py              the only place that joins the pieces (composition root)
  settings.py         configuration from the environment, checked at start (from T05)
  domain/             rules and models. No FastAPI, no SQL
    records.py        DatedRecord, latest change wins, the RecordStore interface
    identity.py       UserId, the TokenVerifier interface
    weigh_in.py  measurement.py  workout.py  training_plan.py
  data/               adapters: Postgres, in memory, Neon's keys
  api/                routes, dependencies, error answers
  migrations/         numbered SQL files
contract/             examples of valid and invalid records, read by both sides
```

`api → domain ← data`. Tests sit beside the code they test, as in the site.

How SOLID shows here, concretely:

| | In this server |
|---|---|
| One reason to change | A route translates HTTP; the domain decides; the store saves |
| Open to extension | A new kind of dated record is one model and one line in the list of kinds. No new route code, no new SQL |
| Replaceable | The in-memory store and the Postgres one pass the same contract suite, as `describeDatedRecordContract` does in the site |
| Small interfaces | `TokenVerifier` has one method, `RecordStore` two |
| Depend on interfaces | Routes receive their store and verifier from `app.py`. Tests pass others |

## 3. The API

| Route | What |
|---|---|
| `GET /api/health` | Is it up? No data, no sign-in |
| `GET /api/me` | Who am I |
| `GET /api/weigh-ins` | All my records, with the date of their last change |
| `PUT /api/weigh-ins` | A list of changes, 1 to 500. Answers with what the server kept |
| the same for `/api/measurements` and `/api/workouts` | |
| `GET`, `PUT /api/training-plan` | One document |
| `DELETE /api/me` | Everything I have, in one transaction (slice 5) |

- **One change and the first upload use the same route.** The first upload is a longer list.
- **Sending the same change twice changes nothing**, so a retry after a lost signal is safe.
- **A deletion is a change too**: a record with `content: null`. Without it, a second device
  would bring the record back.
- No route takes a person's id, and no date or value goes in the address, which ends up in
  logs.
- Errors have one shape, `{"error": "…"}`, the same as "Explain", and never repeat a value that
  was sent. Crashes are logged with their place in the code, never with their message.

## 4. Data

```sql
create table dated_records (
  user_id    uuid        not null,
  kind       text        not null check (kind in ('weigh-in', 'measurement', 'workout')),
  date       date        not null,
  content    jsonb,                 -- null: deleted
  changed_at timestamptz not null,
  primary key (user_id, kind, date)
);
create table training_plans (
  user_id uuid primary key, content jsonb not null, changed_at timestamptz not null
);
```

**Why the content is one JSON and not a column per value:** a record is always read and
written whole, and nothing is searched inside it. The rules live in the domain models. If one
day a query needs a value from inside, it gets its own column then.

**Latest change wins** is decided in one SQL statement (`on conflict … where excluded.changed_at
> …`), so two requests at the same time cannot step on each other. A date in the future is
brought back to now, or a device with a wrong clock would always win.

Plain SQL with `psycopg`, without an ORM: two tables do not need one. SQL values always go as
parameters.

## 5. Who is asking

1. The site signs in through `/auth/*`, which Vercel passes on to Neon. The session is a
   cookie of our own address that JavaScript cannot read.
2. For each request the site sends a token that lasts 15 minutes, in the `Authorization`
   header. Not a cookie, so another site cannot send requests in my name.
3. The API checks the signature with Neon's public keys (EdDSA only), the issuer, the
   audience and the expiry. Any failure is the same 401, without saying which.
4. `UserId` is a type of its own. A store cannot be called without one.

## 6. The same limits on both sides

`contract/*.json` holds valid and invalid examples with the reason. Vitest checks them
against the Zod schemas and pytest against the Pydantic models. If one side changes a limit
and the other does not, a test fails.

Exercise ids are the exception: the server checks their form, not that they are in the
catalogue. Otherwise an older server would refuse an exercise the site has just added.

## 7. The site

- `SyncedDatedRecordRepository` wraps the `localStorage` one and has the same interface. It
  writes on the device first, notes the change as pending and sends it later. The screens do
  not change.
- Someone who has not signed in gets the `localStorage` repository, exactly as today.
- Each person's copy has its own key on the device.

## 8. Tests

- Domain: plain pytest, no server.
- Routes: FastAPI's test client with the in-memory store and a fake verifier.
- Isolation: one suite that goes through **every** route with two people. A route that is not
  in the suite makes it fail, so a new one cannot be forgotten.
- Postgres: the store contract against an empty database of its own, when
  `TEST_DATABASE_URL` is set. Never the real one.
- `npm run check` runs the site and the server.

## 9. Keys

| Name | Where |
|---|---|
| `DATABASE_URL` | Vercel, added by Neon. Never in the browser |
| `NEON_AUTH_BASE_URL` | Vercel, added by Neon. Not a secret |

`.env.local` for my computer, already gitignored.

## 10. Still to confirm

- `uvicorn`, to run the API on my computer from slice 1. It was not in the approved list.
- `httpx2` instead of `httpx`: FastAPI and Starlette now ask for it in the tests. Until then
  `httpx` stays below 0.29 and its warning is silenced.

## 11. What the trial showed

Measured on 2026-12-29 on the preview address, from a laptop.

| Risk | Result |
|---|---|
| 1. Vercel stops serving the site | No. The site, its inner addresses and its files answer as before |
| 2. FastAPI inside `api/` | Works, and receives the address unchanged. Services, the plan B, is not needed |
| 3. The database takes long to wake up | Not measured yet (T03) |

- FastAPI runs in Frankfurt (`fra1`). `GET /api/health` takes about 100 ms, network included. This is with
  the server already awake; the first call after a long rest is measured with the database.
- "Explain" still answers on its own address: 405 to a `GET` and 400 to an empty set. It was not
  asked for a real text, which costs money.
- Preview addresses ask for my Vercel account, so nobody else can open them.
