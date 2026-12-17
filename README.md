# Build Week

## Organiser workspace and registration

The default app is a full-stack SvelteKit application deployed to **Cloudflare
Workers**, with **Neon Postgres** (via Drizzle ORM) and **Better Auth** organiser
magic-link sign-in delivered through **Resend**.

- Infrastructure: Cloudflare Workers adapter, Neon/Drizzle setup, validated server
  environment, initial SQL migration.
- Organiser authentication: passwordless email magic links, database-backed rate
  limiting, persisted sessions, protected organiser routes, sign-out, and an
  idempotent initial-organiser provisioning script.
- Organisers can create, configure and publish events, schedule or manually open
  registration, and manage event rosters. Participants can register solo, join a named
  team, or register a whole team when registration is open.

Events start private. All dates entered in event settings are interpreted in New
York time, including daylight saving time. Publish an event to show its scheduled
countdown on `/register`. Registration opens at the scheduled time
and closes at kickoff. You can open it early, pause it, or restore the saved schedule.
Registration windows for published events cannot overlap. Before registration opens,
`/register` shows the coming-soon page and animated code window.
When several events are published, the registration page shows the event accepting registrations,
then a build in progress, then the next scheduled registration.

`/`, `/about` and `/rules` are prerendered. Registration reads the current public
event at request time and falls back to coming soon without a configured backend.
The separate preview in `src/routes` is not part of the deployed application.

```sh
pnpm install --frozen-lockfile
pnpm dev       # Cloudflare Vite plugin / workerd on :4000
pnpm build     # build output: .cloudflare/output/v1/workers/default/
pnpm preview   # runs the built Worker in workerd
```

## Stack

| Concern            | Choice                                                              |
| ------------------ | ------------------------------------------------------------------- |
| App framework      | SvelteKit 3, Svelte 5, TypeScript, Tailwind CSS 4                   |
| Hosting            | Cloudflare Workers + Static Assets (`@sveltejs/adapter-cloudflare`) |
| Database           | Neon Postgres (`@neondatabase/serverless` HTTP driver)              |
| ORM / migrations   | Drizzle ORM + Drizzle Kit                                           |
| Authentication     | Better Auth magic-link plugin (passwordless email only)             |
| Transactional mail | Resend                                                              |
| Validation         | Zod                                                                 |
| Tests              | Vitest (unit), Playwright (built Worker in workerd)                 |

## Architecture

- `src/site/routes` is the deployed route tree. Registration, `/admin/*` and
  `/api/auth/*` are served on demand. `src/site/hooks.server.ts`
  attaches the Better Auth handler and loads sessions only for `/admin` paths when
  the backend is configured. Public registration reads event settings without returning participant records.
- `src/env.ts` declares the runtime environment variables exposed to server code via
  SvelteKit 3's `$app/env/private`. All five are optional at the framework level so the
  app boots and prerenders without a backend; strict validation happens lazily.
- `src/lib/server` contains server-only modules (import via `#lib/server/...`;
  SvelteKit blocks client imports from any `/server/` directory):
  - `env-schema.ts` / `env.ts` validate and lazily cache runtime configuration,
    including `DATABASE_DIRECT_URL` (migrations) and `INITIAL_ADMIN_EMAIL`
    (provisioning), which are validated from `process.env` by local scripts only.
  - `db/client.ts` creates the Drizzle client over Neon's HTTP driver; `db/schema`
    defines the Better Auth tables and the application `organisers` table.
  - `auth/auth.ts` builds Better Auth with Drizzle, database rate limiting, and the
    magic-link plugin. `auth/email.ts` renders/sends the Resend email, and
    `auth/rate-limit.ts` provides the atomic per-email/per-IP buckets.
  - `auth/organisers.ts` is the authorisation allow-list (membership in the
    `organisers` table) and the provisioning operation.
  - `auth/session.ts` re-checks organiser membership in the database on every guarded
    request, so removing an organiser takes effect immediately.
- `cloudflare.config.ts` is the Cloudflare project config (Worker name, compatibility
  date, static asset handling, and the runtime environment variables declared as
  secret bindings). `wrangler.jsonc` is no longer used.
- `drizzle/` contains generated SQL migrations. `scripts/provision-admin.ts` grants
  organiser access to `INITIAL_ADMIN_EMAIL`; there is no public admin sign-up.

## Authentication flow and security properties

1. An organiser submits their email on `/admin/login`. The SvelteKit action validates
   the address, applies a hashed per-IP rate limit (10 requests / 15 minutes), and calls
   Better Auth's `signInMagicLink` server API.
2. A Better Auth `before` hook checks the normalised email against the provisioned
   organisers (`organisers ⋈ user`). Non-organisers receive the same generic success
   response as organisers, but **no verification row is created and no email is sent** —
   this also covers direct requests to `/api/auth/sign-in/magic-link`.
3. For an organiser, Better Auth creates a single-use verification record (token stored
   **hashed**, expiry **15 minutes**) and calls our `sendMagicLink` callback. That
   callback re-checks organiser membership (the critical allow-list gate, since Better
   Auth calls it before its own eligibility check), applies a hashed per-email rate
   limit (3 requests / 15 minutes), and sends the Resend email. Delivery and rate-limit
   failures are logged without tokens and do not change the response.
4. Unknown and known addresses receive the same generic response
   (`/admin/login?sent=1`). The page says a link is on its way if the address belongs
   to an organiser.
5. The email links to `/admin/verify?token=…` on our own origin, a landing page with a
   `same-origin` referrer policy (the tokenised URL is not sent to other origins, while
   the same-origin confirmation POST still carries a valid `Origin`). That page exposes
   **no GET link** to the token-consuming
   endpoint: the organiser must submit a same-origin `POST /admin/verify/confirm`
   form, so link scanners that only fetch GET links (or follow links on the landing
   page) cannot consume the single-use token. The POST handler validates the token
   shape, calls Better Auth's verify handler server-side, preserves the session cookie
   and redirect, and sends `Cache-Control: no-store`. Verify is rate-limited per IP
   (20 / minute), consumes the hashed token atomically, and creates a session in
   Neon. `disableSignUp: true` prevents unknown users from being created. A removed
   organiser who still holds an unused link could obtain a session, but the `/admin`
   guard immediately rejects it because membership is re-checked in the database on
   every request. The session cookie is HTTP-only and `SameSite=Lax`, with the
   `Secure` / `__Secure-` form when `BETTER_AUTH_URL` is HTTPS; verification redirects
   to `/admin`.
6. `/admin` uses a server layout guard: no session redirects to `/admin/login`, and a
   session without a row in `organisers` redirects to `/admin/login?error=access`.
   Sign-out is a same-origin `POST /admin/logout` that revokes the session and clears
   the cookie.
7. Rate limits are stored in Postgres (`rate_limit` table). Application buckets use
   HMAC-SHA-256 keys, so raw email addresses and IP addresses are never stored by our
   own limiter; Better Auth's endpoint limiter uses the same table with `${ip}|${path}`
   keys. Admin and auth responses are sent with `Cache-Control: no-store`.
8. When the backend environment is not configured, `/api/auth/*` returns `503` plain
   text and `/admin/login` explains that sign-in is not available; public pages keep
   working. Secrets are never committed; only `.env.example` is tracked.

### Known limitations

- **Request timing**: a provisioned organiser's magic-link request performs extra
  database work and waits for Resend delivery, while a non-organiser request returns
  earlier. Response bodies and status codes are identical, but response timing can
  still distinguish known from unknown addresses. Revisit this when email delivery
  can be decoupled from the request (for example with a background queue) and both
  paths can do equivalent request-side work.
- **Form-submitting scanners**: the verification landing page requires an explicit
  same-origin POST, which stops GET-only link scanners. A scanner that actively
  submits forms is not fully mitigated; magic links remain single-use and expire
  after 15 minutes.
- **Removed organisers with unused links**: membership is checked again on every
  `/admin` request, so access is denied immediately, but an unused link issued before
  removal is not revoked until it expires.

## Backend setup

These steps need credentials that are intentionally not in the repository: a Neon
database, a Resend API key and verified sending domain, an auth secret, and the
organiser's email address.

### 1. Environment

```sh
cp .env.example .env
```

Fill in every placeholder:

| Variable              | Used by                         | Notes                                                                  |
| --------------------- | ------------------------------- | ---------------------------------------------------------------------- |
| `DATABASE_URL`        | app runtime                     | Neon **pooled** connection string                                      |
| `DATABASE_DIRECT_URL` | migrations, provisioning script | Neon **direct** (non-pooled) connection string                         |
| `BETTER_AUTH_SECRET`  | Better Auth, rate-limit HMAC    | 32+ characters; generate with `openssl rand -base64 32`                |
| `BETTER_AUTH_URL`     | app runtime                     | Public origin without trailing slash (`http://localhost:4000` locally) |
| `RESEND_API_KEY`      | app runtime                     | Resend API key                                                         |
| `EMAIL_FROM`          | app runtime                     | Verified Resend sender, e.g. `Build Week <noreply@your-domain>`        |
| `INITIAL_ADMIN_EMAIL` | provisioning script             | The organiser's email address                                          |

`.env` and other `.env.*` files are git-ignored (`.env.example` is tracked). The five
runtime variables (`DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`,
`RESEND_API_KEY`, `EMAIL_FROM`) are declared in `src/env.ts` and as secret bindings in
`cloudflare.config.ts`, which is what lets the Cloudflare Vite plugin supply them
from `.env` during `pnpm dev` / `pnpm preview`. `DATABASE_DIRECT_URL` and
`INITIAL_ADMIN_EMAIL` are local-only (read from `process.env` by Drizzle Kit and the
provisioning script) and are not declared on the Worker. For deployment, create a
separate git-ignored `.env.worker` file containing **only** the five runtime
variables — see step 5; never upload `.env` itself.

### 2. Database

Create a Neon project and copy both connection strings. Apply the schema:

```sh
pnpm db:generate   # only after changing src/lib/server/db/schema/*
pnpm db:migrate    # applies drizzle/*.sql using DATABASE_DIRECT_URL
pnpm db:studio     # optional, inspect tables
```

The initial migration creates `user`, `session`, `account`, `verification`,
`rate_limit`, and `organisers`. Better Auth sessions and magic-link tokens live in
Neon; `organisers` rows are the application-level administrator allow-list.
`0001_event_management.sql` adds `events`, including its event-scoped registrants
and teams. Apply it to any existing Neon database with `pnpm db:migrate` before
running the updated app or deploying the Worker. An existing organiser does not
need to be provisioned again. The deploy command does not run migrations.

### 3. Provision the initial organiser

After migrating, create (or confirm) the organiser account:

```sh
pnpm auth:provision
```

This is idempotent and safe to re-run for the same address. It upserts the auth user
for `INITIAL_ADMIN_EMAIL` and inserts an `organisers` row keyed by that user's id.
Build Week has one global organiser: if a different organiser is already present the
script exits non-zero and changes nothing, and the database itself enforces a single
`organisers` row (unique + check constraint) so even concurrent provisioning runs
cannot leave two administrators. To transfer ownership intentionally, delete the
existing `organisers` row first (for example through `pnpm db:studio`), then run
`pnpm auth:provision` for the new address. There is no public administrator sign-up
and no admin creation route.

### 4. Run locally

```sh
pnpm dev
```

Open [http://localhost:4000](http://localhost:4000) and go to `/admin/login`. Magic
links are sent through Resend to the provisioned organiser address. Make sure
`BETTER_AUTH_URL` matches the origin you use in the browser. With Resend's
`onboarding@resend.dev` sender, delivery is restricted to the Resend account owner;
use a verified domain sender for real organiser addresses.

To test the production Worker bundle locally:

```sh
pnpm build
pnpm preview
```

`vite preview` runs the built Worker in workerd and reads the declared secret
bindings from `.env`. With no `.env`, public pages still work, `/admin` redirects to
`/admin/login`, and organiser sign-in reports that it is not configured.

### 5. Deploy to Cloudflare Workers

`cloudflare.config.ts` configures the `build-week` Worker and its static assets. The
build output is written to `.cloudflare/output/v1/workers/default/` and deployed with
the Cloudflare CLI (`cf`, installed as a dev dependency).

**Do not pass `.env` to `--secrets-file`.** `cf deploy --secrets-file <file>`
uploads **every** key in that file as a Worker secret, including any local-only keys
it contains. Create a separate git-ignored `.env.worker` file with **only** the five
runtime variables (production `DATABASE_URL` on the pooled host, a production
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL` set to the production HTTPS origin,
`RESEND_API_KEY`, and `EMAIL_FROM` using a verified sender) — never
`DATABASE_DIRECT_URL` or `INITIAL_ADMIN_EMAIL`.

```sh
pnpm exec cf auth login
pnpm exec tsx scripts/verify-worker-secrets.ts .env.worker   # rejects extra/missing/invalid keys
pnpm build
pnpm exec cf deploy --prebuilt --secrets-file .env.worker
```

`pnpm run deploy` runs the same validation, then the build and deploy, using
`.env.worker`. `--prebuilt` reuses the SvelteKit build output and skips the
Cloudflare CLI's own build step. The validation script refuses unexpected keys (such as
`DATABASE_DIRECT_URL` or `INITIAL_ADMIN_EMAIL`), missing variables, and placeholders,
and never prints secret values. Alternatively set the five runtime variables
individually with
`pnpm exec cf workers secrets update <NAME> --worker build-week --text <value>`.
Add the custom domain in `cloudflare.config.ts` (`worker.domains`) or the Cloudflare
dashboard.

For Cloudflare Workers Builds, set the build command to `pnpm build` and the
deploy command to `pnpm exec cf deploy --prebuilt`. Pushes to the connected
production branch trigger this build and deploy. Configure the five secrets as
Worker runtime secrets; the dashboard's build variables are separate. If the
existing Worker only serves static assets and runtime secrets are unavailable
in the dashboard, run the local deployment above once to deploy the Worker
code with its secrets. External CI needs a scoped
`CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; these are deployment credentials,
never browser variables.

### Tests and checks

```sh
pnpm check         # svelte-check across site and prototype route types
pnpm lint          # Prettier + ESLint
pnpm test:unit     # Vitest unit suite
pnpm test:e2e      # builds the Worker and tests it through vite preview/workerd
pnpm test:e2e:prototype
```

The site e2e suite runs without any backend environment: it covers the public pages
(including the closed registration coming-soon page), real 404s, prerendering/mobile
behaviour, the unconfigured organiser login/verify pages failing closed, and the
absence of prototype mock bundles in the deployed assets.

## Source and checks

- `vite.config.ts` builds the deployed app from `src/site/routes` with
  `files.hooks.server` set to `src/site/hooks.server`.
- Shared Home, About, Rules, navigation, styles, and theme components live under
  `src/lib` (the shared stylesheet remains `src/routes/layout.css`).
- `vite.prototype.config.ts` retains the full prototype in `src/routes`.
- `pnpm sync` generates route types for both the prototype and the site route trees;
  `tsconfig.json` resolves `$types` for both.
- `playwright.config.ts` builds the Worker and serves it on `http://127.0.0.1:4173`
  with `vite preview`.

## Preserved application prototype

Run `pnpm dev:prototype` for the original app, or use `pnpm build:prototype` and
`pnpm preview:prototype`. Do not deploy that build. The details below describe this
prototype, not the default app.

Frontend prototype for a community Build Week: public event states, team registration, passwordless participant access, project submission, organiser management, email templates, judge scoring, and released feedback.

## Prototype scope

The prototype is **frontend only**. Prototype data is stored in `localStorage` under `build-week-prototype-v2`. Nothing is sent to the database or email provider, and authentication and invitation delivery are simulated. Browser storage is not a substitute for server-side authorization or database constraints.

The public site and organiser console use the existing terminal design system: Chakra Petch display headings, IBM Plex Mono body and UI text, semantic `--hs-*` light/dark tokens, and dark mode by default. The judge experience alone uses IBM Plex Sans and Bricolage Grotesque for a more readable review workflow.

## Run the prototype locally

```sh
pnpm install
pnpm dev:prototype
```

Open [http://localhost:4000](http://localhost:4000).

For end-to-end tests, install the browser once:

```sh
pnpm exec playwright install chromium
```

## Prototype routes

| Route                     | Purpose                                               |
| ------------------------- | ----------------------------------------------------- |
| `/`                       | Public landing, event states, registration            |
| `/register/team`          | Captain-led whole-team registration                   |
| `/rules`                  | Canonical competition rules                           |
| `/rules/v/[version]`      | Versioned rules link for emails                       |
| `/access`                 | Request a participant submission link                 |
| `/submit`                 | Team-scoped submission form and locked result         |
| `/results`                | Released team result and anonymised feedback          |
| `/results/[token]`        | Reusable private team results and feedback link       |
| `/winners`                | Approved first-place and Audience Choice showcase     |
| `/judge/access`           | Invite-only judge magic-link request                  |
| `/judge/access/[token]`   | Explicit judge invitation acceptance                  |
| `/judge`                  | Independent judge review queue                        |
| `/judge/submissions/[id]` | Project review and scorecard                          |
| `/admin/login`            | Demo organiser sign-in                                |
| `/admin/event`            | Dates, registration gates, submissions, rules version |
| `/admin/registrants`      | Search, assign, move, remove registrations            |
| `/admin/teams`            | Team creation, capacity, consent, submission state    |
| `/admin/teams/[id]`       | Roster, permission, audit log, project snapshot       |
| `/admin/messages`         | Email templates, audiences, previews, send history    |
| `/admin/judging`          | Judge invitations, review matrix, results release     |

Demo organiser email: `organiser@example.com`  
Demo judge email: `judge@example.com`

## Product behavior represented

- Event-scoped workspaces: each event owns its registrations, teams, submissions, judges, reviews, results, certificates, and outbox.
- Organisers switch the active event from the admin header; creating a new event starts with a clean workspace.
- After approving results, the organiser explicitly marks the event complete. Completed events are read-only archives with final standings and winners.
- Completed-event archives keep results-email resends available while blocking configuration, registrations, teams, judging, and result changes.
- Four public lifecycle states: registration open, build in progress, upcoming, and to be announced.
- A planned event with registration not yet open shows “Registration opens soon” instead of an unavailable message.
- Team registration allows up to four members. One-member teams may form but cannot submit.
- Team roster changes lock 24 hours before kickoff. Organisers arrange changes directly with participants and update the roster in the app.
- A cross-event participants directory tracks each person’s teams, projects, participation status, and recognition by event.
- Public rules rendered from `docs/competition-rules.md`, with a stable version URL for emails.
- Versioned email templates, merge-variable previews, audience resolution, and a recorded-only prototype outbox.
- Kickoff rules email can run once when the event is in progress.
- Five independent judges review every submission without seeing other judges’ scores.
- Submissions include a required project/application name used across judging, results, and certificates.
- Scores use the 120-point rubric, negative slop penalty, and 110-point frontend-only cap.
- A submitted review is final. Results approval requires all active judges to review all projects.
- The judging console shows each team’s final average and review progress beside every judge’s score, with an expandable scorecard and feedback.
- Approved results record a normalised rank, raw capped average, combined feedback summary, and full anonymised reviews.
- Each team receives a reusable private results link, expired after 90 days and revocable by the organiser.
- First place is derived from the ranking, with joint first place supported. Audience Choice is recorded manually.
- The public `/winners` archive groups approved first-place and Audience Choice teams by event without scores or feedback.
- Organiser archives at `/admin/events/[id]` preserve final scores, teams, members, projects, links, certificates, and resend controls.
- Results emails are recorded per team only when the organiser triggers `Send email`; approval creates links but sends nothing.
- One team certificate is issued for first place, Audience Choice, or participation, listing the project and all team members. PNG and PDF downloads are available from the private results page, with an A4 landscape print sheet. Second place remains a rank only.
- A completed demo event is seeded so the participant history and winners archive show more than one event from first launch.

The default app protects `/admin` with real Better Auth sessions and the organiser
allow-list; the prototype routes under `src/routes` remain simulated and are not
deployed. Prototype checks:

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm test:e2e:prototype
pnpm build:prototype
```

## Prototype backend integration seam

Common types live in `src/lib/types.ts`, service contracts are in `src/lib/services/contracts.ts`, and the mock implementation is in `src/lib/services/mock-build-week.svelte.ts`. Production persistence is now being added behind the default app using SvelteKit server routes, Drizzle/Neon, and Better Auth; the prototype's mock services remain for previewing product behaviour only.
