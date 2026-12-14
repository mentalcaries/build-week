# Build Week

## Public-site release

The default app is a prerendered static site. It publishes `/`, `/about`, `/rules`,
and `/register` (registration coming soon, dates to be announced), plus a static
404 page. It needs **no database, auth, email provider, or application environment
variables**.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm build
pnpm preview
```

The build output is `build/`. The static adapter has no SPA fallback. Admin,
judge, registration forms, access links, submissions, results, and mock winners
are **not included in the release route manifest or client bundle**.

### Cloudflare Workers static assets

`wrangler.jsonc` deploys only `build/` as static assets, with clean URLs and
genuine 404 responses. There is no Worker script or backend.

```sh
pnpm exec wrangler login
pnpm deploy
```

This builds locally and deploys to the Cloudflare account you authenticate with.
Review the `build-week` project name in `wrangler.jsonc` before deploying.
Configure the custom domain in Cloudflare after the first deployment.

For Cloudflare Workers Builds, select this frontend repository/directory, use
`pnpm build` as the build command and `pnpm exec wrangler deploy` as the deploy
command. Pin the build environment to Node 24 or newer and use pnpm. External CI
needs a scoped `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`; these are deployment
credentials, never browser variables. Cloudflare-managed builds use their
configured deployment credentials.

Cloudflare Pages can also serve the same output: use `pnpm build`, output
directory `build`, and no Functions or SPA rewrites. The top-level `404.html`
prevents Pages' implicit SPA fallback.

### Source and checks

- `vite.config.ts` builds only the routes in `src/site/routes`.
- Shared Home, About, Rules, navigation, styles, and theme components live under
  `src/lib` (the shared stylesheet remains `src/routes/layout.css`).
- `vite.prototype.config.ts` retains the full prototype in `src/routes`.
- `pnpm check` and `pnpm lint` sync the prototype route types so **all** existing
  prototype source and the new public source remain checked.
- `pnpm test:unit` runs the existing unit suite.
- `pnpm test:e2e` builds the public site and tests it through local Cloudflare
  static-asset serving, including real 404s, prerendering, mobile layouts, and
  absence of mock application code.
- `pnpm test:e2e:prototype` separately checks the preserved full prototype.

## Preserved application prototype

Run `pnpm dev:prototype` for the original app, or use `pnpm build:prototype` and
`pnpm preview:prototype`. Do not deploy that build for the public-site launch.
The details below describe this prototype, not the static release.

Frontend prototype for a community Build Week: public event states, team registration, passwordless participant access, project submission, organiser management, email templates, judge scoring, and released feedback.

## Scope

This phase is **frontend only**. Prototype data is stored in `localStorage` under `build-week-prototype-v2`. Nothing is sent to the database or email provider, and authentication and invitation delivery are simulated. Browser storage is not a substitute for server-side authorization or database constraints.

The public site and organiser console use the existing terminal design system: Chakra Petch display headings, IBM Plex Mono body and UI text, semantic `--hs-*` light/dark tokens, and dark mode by default. The judge experience alone uses IBM Plex Sans and Bricolage Grotesque for a more readable review workflow.

## Run locally

```sh
pnpm install
pnpm dev:prototype
```

Open [http://localhost:4000](http://localhost:4000).

For end-to-end tests, install the browser once:

```sh
pnpm exec playwright install chromium
```

## Routes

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

No email is delivered and no judge or admin route is genuinely protected until the Go API provides real sessions and authorization.

## Checks

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm test:e2e:prototype
pnpm build:prototype
```

## Backend integration seam

Common types live in `src/lib/types.ts`, service contracts are in `src/lib/services/contracts.ts`, and the mock implementation is in `src/lib/services/mock-build-week.svelte.ts`. The Go API should replace these methods for all persistence, authentication, email delivery, scoring, results release, and GitHub commit capture.
