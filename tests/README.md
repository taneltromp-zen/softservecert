# Tests

Three suites, one runner ([Playwright Test](https://playwright.dev)). All of them run on every pull request in GitHub Actions (`.github/workflows/tests.yml`).

| Suite | Command | What it checks | Touches production? |
|---|---|---|---|
| Unit | `npm run test:unit` | Reminder email logic (`supabase/functions/send-reminders/logic.ts`), state cleaning rules (`src/stateRules.js`) | No |
| UI end-to-end | `npm run test:e2e` | The built site in Chrome, desktop and phone size: home, languages, generator, issuing, records, uploads, verify page | No: Supabase is faked in the browser |
| API | `npm run test:api` | Supabase REST, RPC, Storage, Auth and the `send-reminders` Edge Function: who can read and write what | Read-only checks only |

## UI end-to-end (`tests/e2e`)

- `npm run test:e2e` builds the site (`npm run build`) and serves `dist/` with the same rewrites as `vercel.json` (`tests/e2e/support/serve.mjs`), then runs each spec in a desktop and a phone (Pixel 7) browser.
- Supabase is answered by an in-memory fake (`tests/e2e/support/fakeSupabase.ts`). The real supabase-js client runs in the page; every `*.supabase.co` request is caught, and any other outside host is blocked. Tests seed records with `signedIn.addCertificate(...)` and check what the app sent with `signedIn.requests('POST', '/rest/v1/certificates')`.
- Fixtures: `supa` (signed out) or `signedIn` (a technician session is already in the browser). A request the fake doesn't know fails the test.
- Page objects in `tests/e2e/support/app.ts` (`Generator`, `Records`, `Header`).
- `walkthrough.both.spec.ts` is the whole visit in one go: sign in, fill in and sign, issue, find the record again after a reload and a new sign-in, scan the QR code, and check it as a signed-out inspector. `scanQr(locator)` in `support/qr.ts` reads the code from a screenshot, so a QR code that looks right but doesn't scan fails.
- File names: `*.spec.ts` runs on desktop, `*.mobile.spec.ts` on the phone, `*.both.spec.ts` on both.
- Useful: `npm run test:e2e:ui` (watch mode), `E2E_SKIP_BUILD=1` to reuse an existing `dist/`, `PW_CHANNEL=chrome` to use an installed Chrome, `E2E_BASE_URL=https://…` to point at a running site (e.g. a Vercel preview).

## API (`tests/api`)

- `tests/api/support/client.ts` is a small client over Supabase's HTTP APIs (`select`, `insert`, `update`, `delete`, `rpc`, storage `upload`/`download`/`signedUrl`, Edge Function `fn`), with one instance per role.
- Fixtures: `anon` (publishable key), and `tech` / `otherTech` (fresh confirmed users, deleted after the run with all their rows).
- `public.spec.ts`: read-only checks anyone can make. Safe on production; this is what runs against the live project.
- `technician.spec.ts`: creates users and data (certificate numbering and codes, nothing editable after issuing, row-level security between technicians, storage folders, reminders, the `send-reminders` dry run). It runs only when `API_SERVICE_ROLE_KEY` is set **and** the target is not production.

Settings (environment variables):

| Variable | Default |
|---|---|
| `API_SUPABASE_URL` | `VITE_SUPABASE_URL` from `.env` (production) |
| `API_ANON_KEY` | `VITE_SUPABASE_PUBLISHABLE_KEY` from `.env` |
| `API_SERVICE_ROLE_KEY` | not set: write tests are skipped |
| `API_CRON_SECRET` | not set: the `send-reminders` dry run is skipped |

Full run on your machine against a local stack (needs Docker and the Supabase CLI):

```sh
supabase start                       # applies supabase/migrations, serves supabase/functions
eval "$(supabase status -o env)"
API_SUPABASE_URL=$API_URL API_ANON_KEY=$ANON_KEY API_SERVICE_ROLE_KEY=$SERVICE_ROLE_KEY npm run test:api
```
