# JP Workspace - Agent Engineering Guide

Read `PROJECT_STATE.md` and `GEMINI.md` before modifying code.

## 1. Core Stack & Zero-Build Rule
- **Frontend**: Pure vanilla HTML5 (`index.html`), CSS3 (`style.css`, `auth-admin.css`, `bank-lookup.css`, `home-showcase.css`, `currency-converter.css`), and JavaScript (`prepaint.js`, `brands.config.js`, `states.config.js`, `scripts.config.js`, `situation-finder.js`, `paymentUtils.js`, `api-client.js`, `app.js`, `home-showcase.js`, `auth-admin.js`, `bank-lookup-service.js`, `bank-lookup-ui.js`, `currency-converter.js`).
- **No Frameworks or Bundlers**: Never add React, Vue, Svelte, Tailwind, Vite, Webpack, GSAP, or Framer Motion. Static files are served directly by Vercel (`Output: .`).
- **Backend**: Vercel Node.js ESM serverless handlers in `api/` (`_supabase.mjs`, `auth.mjs`, `admin.mjs`, `ai-assist.mjs`, `testimonials.mjs`, `updates.mjs`, `shared-notes.mjs`, `routing-lookup.mjs`, `exchange-rates.mjs`, `usage.mjs`).
- **Topbar Currency Converter**: `currency-converter.js` / `currency-converter.css` use public `GET /api/exchange-rates` for cached Frankfurter reference rates. Amounts and currency selections remain in memory, amounts never leave the browser, and `JPCurrencyConverter.clear()` resets on logout. Preserve same-origin fetching and the existing CSP; reference rates must not be labeled as live market quotes.
- **Chat Playbooks Tester Access**: The standalone hub and three prototypes under `/prototypes/chat-playbooks/` check `GET /api/chat-playbook-access`. Use the existing verified workspace session. Admin sessions always have access, and active agents require a grant tied to their profile ID. Listing accounts and granting or revoking access require admin authorization on the server. Keep the grant table restricted to the service role. Keep the localhost preview opt-in and never accept it on a production host. All playbook inputs and progress remain in memory.
- **Monthly QA Calculator**: `qa-calculator.js` / `qa-calculator.css`, signed-in shared route `#qa-calculator` under sidebar Tools. Choose 1 to 10 equally weighted reviews (0 to 100, up to 3 decimals). Display plain numeric averages without percent signs; divide the active entered scores' sum by their actual count. Exclude blank slots, count zero, and mark incomplete until all selected reviews are entered. Final passing requires an unrounded average of at least 95. Forecasts use the selected expected count. Reducing the count excludes hidden slots while preserving their scores for restoring within the tab. Scores and count remain in memory only, never in storage, telemetry, AI, or APIs. Keep `JPQACalculator.clear()` wired to logout and `JPWorkspaceWipeSession`; both restore 10 empty slots. Manual Clear All preserves the selected count.

## 2. Mandatory Guardrails
- **Deployment Gate**: Never run `git add`, `git commit`, `git push`, or trigger Vercel deployments without explicit user approval.
- **Zero Em Dashes**: Never use `U+2014` or the `mdash` HTML entity anywhere in code, markup, styles, SQL, tests, or docs (enforced by `test/auth-admin.test.cjs`).
- **Desk Separation**: Never apply Chat Desk Stage 1-3 Pay Off script changes to Phone Desk EPIC Notes (`note-pay-in-full`, `note-pif-quote`), and keep 4-slot Chat Session state isolated.
- **Data Privacy & Secrets**: Never hardcode API keys (`SUPABASE_*`, `SEVENAPI_*`, `RAUNAI_*`, `KV_REST_API_*`) or log/expose customer PII. Preserve both client-side (`redactPiiClientSide`) and server-side (`redactSensitivePii`) masking on all AI endpoints, and never expose private user emails on public endpoints (`GET /api/auth?view=profile-stats&userId=...`, `GET /api/auth?view=team-directory`, `/api/testimonials`).

- **Session-Only Call Companion, Shift Scratchpad & Copy History**: Keep `JPShiftScratchpad` scratchpad text/tally counts and unified Recent Copies (`JPWorkspaceCopyHistory`, hosted inside Call Companion Pad for both Phone Desk and Chat Desk) strictly in memory (never written to `localStorage`, `sessionStorage`, cookies, or any API besides the redacted `scratchpad-note` polish call) and keep `clearAll()` / `clear()` wired to logout. Keep live customer notations strictly client-side (never persist customer notations to Supabase). Only non-PII UI preferences (for example `jp-workspace.active-phone-brand.v1`, `jp-workspace.notes-shelf.v1`, `jp-workspace.phone-scripts-size.v1`, `jp-workspace.companion-autofill-brand.v1`, `jp_workspace_shift_reminders_v1`, or `jp-workspace.global-hotkeys.v1`) may persist locally.
- **Removed Legacy Features**: Do not reintroduce Paste EpicLoan (`#epicloan-paste-modal`, `#notes-paste-epicloan`, `#chat-paste-epicloan`) or the Five9 Worksheet Quick Notation Mini Pad (`#ws-notation-dock`, `ws-mini-*`). Preserve Chat Desk Version 1 / Version 2 script toggles on Pay Off and Pending + PIF as separate approved canned scripts.
- **Documentation Sync**: After implementing any new feature, UI revamp, route, env var, or behavior change, always update `PROJECT_STATE.md` (and `AGENTS.md` if architecture, storage keys, or guardrails change) before concluding the task.

## 3. Key Routes & Environment Variables
- **Hash Routes**: `#home`, `#about-jp`, `#bank-lookup`, `#bank-directory`, `#military-phonetics`, `#us-addresses`, `#state-lookup`, `#agent-drill`, `#grammar-checker`, `#testimonials`, `#login`, `#register`, `#updates`, `#profile`, `#member/<userId>`, `#admin`, `#pay-off`, `#pif-quote`, `#chat-formatter`, `#custom-notes`, `#notes`, `#customer-faqs`, `#phone-scripts`, `#five9-worksheet`, `#brand-directory`, `#payroll-deposits`.
  - Shared signed-in calculator: `#qa-calculator`.
- **AI Gateway (`api/ai-assist.mjs`)**: Defaults to `https://7api.st/v1` via `SEVENAPI_API_KEY` / `SEVENAPI_BASE_URL` (falls back to `RAUNAI_API_KEY` / `RAUNAI_BASE_URL`). Per-tool model routing is locked server-side (`MODE_MODEL_MAP`) with automatic retry fallback and `stripAiDashes()` filtering.

## 4. Verification Before Finishing Any Task
```powershell
node --check JP-Workspace/brands.config.js; node --check JP-Workspace/states.config.js; node --check JP-Workspace/scripts.config.js; node --check JP-Workspace/paymentUtils.js; node --check JP-Workspace/api-client.js; node --check JP-Workspace/prepaint.js; node --check JP-Workspace/app.js; node --check JP-Workspace/auth-admin.js; node --check JP-Workspace/bank-lookup-service.js; node --check JP-Workspace/bank-lookup-ui.js; node --check JP-Workspace/api/ai-assist.mjs; node --check JP-Workspace/api/routing-lookup.mjs
node --check JP-Workspace/currency-converter.js; node --check JP-Workspace/api/exchange-rates.mjs
node --test JP-Workspace/test/workspace-regression.test.cjs JP-Workspace/test/bank-lookup.test.cjs JP-Workspace/test/auth-admin.test.cjs JP-Workspace/test/currency-converter.test.cjs
node --check JP-Workspace/qa-calculator.js
node --check JP-Workspace/api/chat-playbook-access.mjs
node --test JP-Workspace/test/qa-calculator.test.cjs
```
