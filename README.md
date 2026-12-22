# Pool Score Tracker

Two mates keep score of their pool rivalry: who won, where, and how, for 8-ball and 9-ball. This repository holds outcome 1 of the product. The build is in parts; parts 1 (foundation, database, sign-in), 2 (rivalries and invite links), 3 (logging a game, venues) and 4 (scores, the 8-ball and 9-ball views, the all-games list) are built.

## Stack, and why

| Choice | Why |
|---|---|
| **Next.js (App Router) and TypeScript on Vercel** | Vercel is where the project is hosted and previews every branch. Server-rendered pages keep a signed-out visitor from ever receiving a rivalry's data. |
| **Postgres, through the `pg` driver** | The database set up in Vercel's Storage tab (Neon). Plain SQL, so the access rules and the "one venue per name" rule are enforced by the database itself. |
| **Own email-and-password sign-in** (scrypt from Node's own crypto, sessions stored in the database) | The pitch asks for one simple method. No outside sign-in service to pay for or depend on, no extra package, and no email service (see "Email confirmation"). Only a hash of each session token is stored. |
| **Plain HTML forms posting to route handlers** | Sign-in works without a script, and the end-to-end tests can drive it over HTTP with no browser. |
| **Vitest and Playwright** | Vitest for unit and database tests (an in-process Postgres, PGlite). Playwright runs the end-to-end tests against the built app and a throwaway database. |

Design: `app/poolscore-tokens.css` is the design tokens file, unchanged from the approved design (KAS-1550) and imported once, in `app/layout.tsx`. Components read `var(--…)` only; a test fails on any raw colour, pixel size or spacing. `app/screens.css` is the screens' component styles from the approved mockups. Fonts (Barlow, Barlow Condensed) are self-hosted from `app/fonts/` with `@font-face` rules that use the exact family names the tokens expect. `next/font` would give them generated names the tokens can't use.

## Settings

Set these in Vercel (Project, Settings, Environment Variables), each for the environments shown. Values are never committed.

| Name | What it is | Production | Preview, every branch except `agent/qa-pst` | Preview, branch `agent/qa-pst` (the QA test copy) |
|---|---|---|---|---|
| `DATABASE_URL` | Connection string of the Postgres database (`POSTGRES_URL` is read too, if that is the name Vercel's integration gives). Use the **pooled** connection string. | the production database | a development database | **its own test database, never the production one** |
| `RUN_MIGRATIONS` | `true` makes the Vercel build apply any new files in `db/migrations/` to that environment's database before building. Unset or any other value: the build touches no database. If `RUN_MIGRATIONS=true` but no `DATABASE_URL`/`POSTGRES_URL` is set, the build skips migrations with a notice rather than failing. | `true` | `true` | `true` |
| `DATABASE_POOL_MAX` | Optional. Most connections one server opens. Default 5. | not needed | not needed | not needed |

Rules for the database settings:

- The QA test copy is the Vercel preview of the branch **`agent/qa-pst`**. Give `DATABASE_URL` and `RUN_MIGRATIONS` a **branch-specific value for that branch** (Vercel: Environment Variables, Preview, "Select a branch"), pointing at a database of its own, so test accounts and games never reach production.
- `RUN_MIGRATIONS=true` means every deploy brings its own database up to date, with no manual SQL. Migrations only ever add; they are recorded in `schema_migrations` and never run twice. A preview must not share the production database, or a branch's new tables would reach production before the branch is merged.
- If `DATABASE_URL` is missing the app shows a server error and says nothing else. The build itself needs no database.

### Email confirmation

There is none. Sign-up needs no email to be sent or opened: the new player is signed in at once. That is what the test copy needs (QA signs up accounts A to C), and it is also how production behaves, because sending mail would need a mail service, which is out of scope for outcome 1. If email confirmation is wanted later, it comes with a mail service as its own task.

## Database

`db/migrations/*.sql`, applied in file-name order by `npm run migrate` (and by the Vercel build, see `RUN_MIGRATIONS`). `0001_foundation.sql` is the whole schema for outcome 1: players, sessions, rivalries (two players; the second can be only a typed name until they join), invites, venues (one name per rivalry, ignoring capitals and spacing), and games (date, 8-ball or 9-ball, winner, venue, "won by", edited by, deleted-for-undo).

**Access rule:** a player reads only rivalries they are one of the two players of. Every read of rivalry data is a function in `lib/rivalries.ts` that takes the viewer's id; a rivalry the viewer isn't in looks exactly like one that doesn't exist. Later parts add their queries there, in the same shape. The database's own row-level security is not used, because Neon's default role bypasses it; the rule is tested instead (`tests/unit/schema-and-access.test.ts`, and over HTTP in `tests/e2e/access.spec.ts`).

## Typing the score, resetting and deleting a rivalry (PST-1c)

Either player can type a game type's score ("Edit score"), reset the rivalry to 0–0, or delete it, from the rivalry page, each with the saved bar's Undo (8 seconds). Nothing is removed until it is certain: a typed score is an adjustment kept beside the games, a reset marks the games deleted, a delete marks the rivalry deleted, and Undo reverses exactly that change (`db/migrations/0004_revise_reset_delete.sql`, `lib/rivalry-changes.ts`). The open rivalry page asks `/api/rivalries/<id>/activity` every 3 seconds while it is showing (`components/rivalry-watch.tsx`), so the other player sees a typed score or reset, or the "deleted" panel, within 5 seconds. A save that comes back "not found" asks at once.

## Running it

```
npm ci --ignore-scripts
npm run typecheck && npm run lint
npm test            # unit and database tests (no setup needed)
npm run test:e2e    # builds the app and runs it against a throwaway in-process database
```

To run the app yourself: set `DATABASE_URL` for a database you can throw away, `npm run migrate`, then `npm run dev`.

## Tests

`docs/test-scripts/PST-1.md` is QA's test script for outcome 1, copied unchanged. The steps marked `automated` that this part covers are in `tests/e2e/` (`auth › …`, `access › …`, `rivalry › …`, `invite › …`, `separation › …`, `log game › …`) and `tests/unit/`. Steps for later parts have no test yet.

The one-tap logging and its details block are driven in a real browser by `tests/e2e/one-tap.spec.ts` (Playwright). The build sandbox has no downloaded browser: set `E2E_CHROMIUM` to the path of an installed Chromium and those browser steps run; without it they are skipped, not failed. The rest is automated without a browser: the server rules over HTTP (`tests/e2e/log-game.spec.ts`, `tests/e2e/one-tap.spec.ts`, `tests/e2e/access.spec.ts`), the games and venues queries and the "edited by" rules (`tests/unit/games.test.ts`, `tests/unit/one-tap.test.ts`), the wording of the choices and sentence (`tests/unit/game-options.test.ts`), and a failed save (`tests/unit/save-game.test.ts`: offline, server error, no answer). Test names carry the step number (for example `20.14`), which is what matches them to the script.

## No ads, no trackers

None, and a test (`tests/unit/design-source.test.ts`) fails if an ad or analytics address, an analytics package or an outside script or stylesheet appears.

## Invite links

An invite's secret is shown once, on the invite page, and only a hash is stored. Opening the invite page again makes a new link; the old unused link keeps working. A used link stays on record and never adds a third player; two people opening a link at once can't both join (one database statement claims it).
