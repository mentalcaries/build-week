# Build Week

Frontend prototype for a community Build Week: public event states, solo and team registration, passwordless participant access, final project submission, and an organiser console.

## Scope

This phase is **frontend only**. Event data, registrations, teams, messages, drafts, submissions, and the demo organiser session are stored in `localStorage` under `build-week-prototype-v1`. Nothing is sent to a database or email provider, and admin authentication is simulated. The prototype is not a transactional backend: browser storage is not a substitute for server-side authorization or database constraints.

The UI is implemented against the canonical **Build Week TUI v1.1** design direction: Chakra Petch + IBM Plex Mono, semantic `--hs-*` light/dark tokens, 1px borders, square corners, and no shadows. Dark mode is the default.

## Run locally

```sh
pnpm install
pnpm dev
```

Open [http://localhost:5173](http://localhost:5173).

For end-to-end tests, install the browser once:

```sh
pnpm exec playwright install chromium
```

## Routes

| Route                | Purpose                                                             |
| -------------------- | ------------------------------------------------------------------- |
| `/`                  | Public landing, event states, registration                          |
| `/register/team`     | Captain-led whole-team registration                                 |
| `/access`            | Request a participant submission link                               |
| `/access/demo-link`  | Demo link confirmation                                              |
| `/submit`            | Team-scoped submission form and locked result; requires demo access |
| `/admin/login`       | Demo organiser sign-in                                              |
| `/admin/event`       | Dates, registration gates, submission gate, lifecycle preview       |
| `/admin/registrants` | Search, filter, assign, message, remove                             |
| `/admin/teams`       | Team roster management                                              |
| `/admin/teams/[id]`  | Team members and locked submission                                  |
| `/admin/messages`    | Prototype message composer and outbox                               |

The public **Preview state** control and the organiser lifecycle control both change the mocked event state. Use **Reset prototype** on the landing page or **Reset all prototype data** in Event control to restore the seeded data.

## Product behavior represented

- Separate event lifecycle and registration gate, including reopening one without changing the other. Public event states are registration open, build in progress, upcoming, and to be announced; a closed gate does not create a separate public “registration closed” screen.
- Upcoming countdown stops at zero and never opens registration automatically.
- Solo, individual-with-team, and captain-led team registration. Every registration path enforces the same gate.
- Generic participant access response, explicit confirmation before opening a submission, and demo access scoped to the matching registered team.
- Draft saving, field validation, irreversible final-submit confirmation, and one locked submission per team.
- Organiser close **and reopen** confirmation, registrant assignment, team management, and message history.
- Cross-tab state synchronisation for the local prototype data.

If an access email is not in the seeded registrations, the clearly labelled prototype shortcut uses the sample Byte Me identity. A registered solo builder without a team sees the pending-assignment state and cannot submit.

The commit-resolution copy and submission lock are represented in the UI. GitHub API calls, real authentication, rate limiting, email delivery, and commit capture belong to the backend phase.

## Checks

```sh
pnpm check
pnpm lint
pnpm test:unit
pnpm test:e2e
pnpm build
```

## Backend integration seam

Common types live in `src/lib/types.ts`, the service contract is in `src/lib/services/contracts.ts`, and the current mock implementation is `src/lib/services/mock-build-week.svelte.ts`. Replacing that implementation with server-backed data and actions is intended to be the primary integration step.
