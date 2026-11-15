# Bank Lookup: mock-only development phase

Bank Lookup is an isolated, local demonstration inside JP Workspace. Open the
primary navigation action, use the Ctrl+K command palette, or visit
`#bank-lookup`. Hash changes, Back/Forward, and page refresh restore the route.
The last Phone/Chat Desk preference is retained while using Bank Lookup.

## Data and safeguards

- The only sample is `121000358`, with illustrative BANK OF AMERICA, N.A.,
  HENRICO, VA fields, **November 2018** directory context, and directory
  status code `1`.
- This fixture is not a verified extraction of a directory response. No current
  bank details, active status, ACH eligibility, wire eligibility, account
  ownership, or payment instructions are verified by this feature.
- **MOCK DATA** and **HISTORICAL DATA** warnings remain visible in every state
  and are repeated with results. Current/ACH/wire status is explicitly unverified.
- A valid ABA checksum validates the number's structure, not the bank's existence
  or operational status. A missing mock record says nothing about a real bank.
- All lookup data stays in tab memory. The feature does not write routing numbers
  to storage, URLs, analytics, logs, or a server. Existing presence/counter logic
  remains separate and sends no Bank Lookup content.
- There are no gateway credentials, public proxy, Bank Lookup API endpoint,
  transport implementation, live-mode environment flag, or external dependency.
  Production serves the same mock-only code; no configuration can enable live
  lookup requests in this implementation.

## Files and boundaries

| File | Responsibility |
| --- | --- |
| `bank-lookup-service.js` | String validation, immutable mock service factory, copied sample results |
| `bank-lookup-ui.js` | Bank form events, loading/empty/error/result/reset states; safe text rendering |
| `bank-lookup.css` | Scoped page styles; compact primary navigation accommodation for a fourth action |
| `index.html` | Navigation action, form, warnings, result structure, command entry, script references |
| `app.js` | Small routing/history/command integration; existing calculation and parsing code retained |
| `test/bank-lookup.test.cjs` | Dependency-free validator, service, UI, navigation, markup and isolation tests |
| `test/workspace-regression.test.cjs` | Dependency-free existing-tool and theme regression checks |
| `test/bank-lookup.browser.cjs` | Optional isolated local Puppeteer verification, when browser launch is permitted |

## Try the states

1. Submit an empty value, letters, an incorrect length, or `121000359` for validation.
2. Press Enter with `121000358`, or use **Try sample 121000358**, for the sample.
3. Use `021000021` for a valid leading-zero input with no local record.
4. Choose **Simulate a service error** and submit a valid number for a recoverable error.
5. Use **New search** to clear only the Bank Lookup form. It also invalidates a
   pending response so an old result cannot repopulate the reset form.

Native form submission supports Enter. Labels, numeric input mode, inline errors,
focus after invalid submission/reset/command dispatch, visible keyboard focus,
busy state, and a polite live region are implemented. The page uses existing
theme tokens and switches to a single column below 760px. Primary navigation
uses the existing icon-only pattern below 900px, with compact header controls
below 600px to accommodate the fourth action. Theme and counters remain available.
Source-level checks do not substitute for a rendered browser or screen-reader audit.

## Run tests

From the application repository root:

```powershell
node --test test/bank-lookup.test.cjs test/workspace-regression.test.cjs
node --check app.js
node --check bank-lookup-service.js
node --check bank-lookup-ui.js
node --check test/bank-lookup.test.cjs
node --check test/workspace-regression.test.cjs
node --check test/bank-lookup.browser.cjs
node --check api/usage.mjs
git diff --check
```

There is no package manifest, lint command, production build command, or retained
historical test suite in this checkout. The dependency-free suite uses Node's
built-in test runner, VM, filesystem, and assertion modules. It executes the real
UI controller against a minimal event/DOM harness, the actual router with history
fixtures, and the full application with an inert document and timers. These are
logic checks; they do not verify browser rendering or native key behavior.

Optional browser verification uses an already-installed Puppeteer package:

```powershell
# Set this only when Puppeteer is installed outside the repository:
$env:PUPPETEER_MODULE = 'C:\path\to\installed\puppeteer'
# Optional screenshots, outside the source tree:
$env:SCREENSHOT_DIR = 'C:\workspace\bank-lookup-verification'
node test/bank-lookup.browser.cjs
```

The browser script starts a temporary loopback-only static server with production
CSP/headers and a local counter fixture. It creates a separate headless browser,
blocks external requests, and closes its browser and server on completion or error.
It checks light/dark layouts at 1440, 1024, 768, 390 and 320px, overflow, warnings,
native Enter/Tab focus, all search states, history, refresh, commands, theme
persistence, and existing tools. It adds no runtime dependency to JP Workspace.
If browser launch is denied, stop and report the limitation; do not disable the
browser sandbox, attach to a user's browser, or weaken machine protections.

### Verification recorded for this implementation

- Dependency-free suite: **45 passed, 0 failed**.
- Syntax: all six changed/new JavaScript scripts and the unchanged
  `api/usage.mjs` passed `node --check` (seven files total).
- `git diff --check`: passed.
- Compared with backup `backup/before-bank-lookup-2026-11-15` at
  `b49b01c3493d5af0b8faf197be2943c93ead1f99`: original tool calculations,
  parsing, notes/FAQ data, themes, counters, shortcuts and initialization retained.
  Existing HTML is unchanged after removing only the Bank Lookup additions.
  `style.css`, `api/usage.mjs`, `vercel.json` and existing documentation are unchanged.
- Theme controller persistence and Bank Lookup button palette contrast passed
  automated checks. Visible focus, labels and live regions were reviewed in source.
- Optional local browser verification ran in headless Chromium (Chrome 157,
  through a globally installed Puppeteer) and reported **15 checks passed,
  0 failures**. It covered light/dark layouts at 1440, 1024, 768, 390 and 320px
  with no horizontal overflow, visible warnings, native Enter/Tab focus and
  labels, every search state, history/refresh/command dispatch, theme
  persistence, and the existing tools. The request interceptor allows
  browser-internal `data:` and `blob:` resources while still blocking and
  reporting unexpected external network requests.
- Remaining browser-related limitations: no human visual or screen-reader audit
  was performed, and the automated run does not replace one. On the machine used,
  the execution sandbox blocked some Chromium file writes (color profiles and the
  recent-items cache); this did not prevent the checks above from completing, and
  no sandbox flags, security settings, or active-user browser sessions were
  changed. Production Vercel CSP execution and native browser sessions were not
  exercised; the script serves the app with production CSP headers from a
  temporary loopback-only server.
- Live Railway lookup, deployed Redis connectivity, login and production deployment
  were not tested or activated in this mock-only phase.

## Future authenticated Railway integration (not implemented)

1. Establish an employee identity provider and server-validated sessions, plus
   authorization for Bank Lookup. A shared browser key is not employee access control.
2. Choose a server that has approved network access to the existing private
   Railway gateway. Server-side execution by itself does not provide private
   network connectivity. Keep both existing Railway services private.
3. A future browser adapter can call an authenticated application backend. That
   backend must authenticate and authorize every request, revalidate the routing
   number, rate-limit access, enforce timeouts and input/output limits, and avoid
   recording sensitive lookup data. Cookie sessions also need appropriate CSRF
   and origin controls. Unauthenticated requests must fail closed.
4. Only that authorized server calls
   `GET /api/bank-lookup?routingNumber=XXXXXXXXX` over the approved private route.
   Supply `x-api-key` from server-only secret storage. Never return it to a browser,
   include it in a client bundle, or put it in a public proxy.
5. Normalize the gateway response to the UI's record shape: `bankName`,
   `routingNumber` (string), `city`, `state`, `directoryDate`, `directoryStatus`,
   `currentStatus`, `achStatus`, `wireStatus`, `source`, and `mode`. Represent
   absent fields as unknown; never infer live status from a historical directory.
   The current UI also expects service `lookup()` to resolve to a record or `null`,
   and to reject on an error.
6. Replace the mock adapter only in a separately reviewed integration change.
   Validate source provenance and freshness, update mode labels accurately, and
   retain November 2018 warnings for any historical responses. Test expired
   sessions, unauthorized users, request abuse, private connectivity, failures,
   secret leakage, and browser behavior before approving production integration.

No Railway project, service, credentials, gateway repository, deployment, or
public endpoint needs to change for the current mock phase.
