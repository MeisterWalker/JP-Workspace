# JP Workspace - Project State & Architecture Handover

Last verified: `2026-11-30` on `main` (**198/198** automated tests passing across `test/workspace-regression.test.cjs`, `test/bank-lookup.test.cjs`, and `test/auth-admin.test.cjs`).

---

## 1. Current Git & Deployment State

- **Single Source of Truth**: `main` is the unified source of truth and deploys directly to Vercel Production (`https://jp-workspace.vercel.app`) via `vercel.json` (zero-build static root `.` + Node.js ESM serverless functions in `api/*.mjs`).
- **Git Snapshot (`2026-11-29`)**:
  - Branch: `main` tracking `origin/main` (`8242630`).
  - **Uncommitted local work (awaiting review, not committed or deployed)**: Phone Desk Scripts landscape 2-column desktop spreads (`style.css`), EPIC Notes pinned favorites auto-arranging to Row 1 with amber card highlight (`app.js`, `style.css`), `RESCIND PENDING` 5 independent `Y/N` toggles (`app.js`), `TOP UP - Agent Portal` Follow Up Time dropdown (`8:00 PM`, `10:00 PM`, `11:00 PM`) + 2 independent `Y/N` toggles (`app.js`), Unified **Hotkey Directory & Custom Shortcut Manager** (`Ctrl+/`, bottom statusbar trigger, Account menu trigger, Command Palette entry, conflict-safe click-to-record rebinding for global + quick-jump + all 10 Chat Desk scripts, synced to `workspace_prefs.globalHotkeys` via `api/auth.mjs`), regression tests (`test/workspace-regression.test.cjs`), and updated `PROJECT_STATE.md` / `AGENTS.md`.
  - Recent commits on `main`:
    - `8242630` - `revamed the script UI`
    - `32fff4e` - `added csr shorthands`
    - `ba84253` - `fixed the check UI on clock out`
    - `18958c5` - `revamped the UI for the clock out`
    - `400071a` - `added clock out`
    - `f1ba650` - `fixed the clock U.I`
    - `637aea9` - `added a break timer`
    - `7e2c565` - `added smart note`
    - `8559ebe` - `added scratch pad`
    - `76093c3` - `improved the AI summarizer`
    - `a20e0f9` - `fixed the grammar checker`
    - `ca6d4ac` - `five9 chat formatter summar token increased`
    - `50bc43b` - `grammar checker is enabled`
    - `7c130c2` - `fixed the grammar checker`
    - `abcaebe` - `fixed the Ui design`
    - `fa649ab` - `added a profile view list`
    - `a3b8d21` - `added more features for users and admin`
    - `ea613d7` - `redesigned the registration page & testimonials`
    - `61d87b3` - `fixed the registration page`
    - `7aaee38` - `revamped the chat desk UI`
    - `6a37a8c` - `updated the sidebar to a glossy accordion`

---

## 2. Strict Git Branching & Deployment Guardrails (MANDATORY FOR ALL AGENTS)

- **Strict Deployment Gate**: Never run `git commit`, `git push`, or trigger Vercel deployments without explicit user permission.
- **Zero Em Dashes**: Never introduce em-dash characters (`U+2014` or the `mdash` HTML entity) in any HTML, CSS, JS, MJS, SQL, test, or documentation file (enforced by automated test).
- **Branching Lifecycle** (when branching is requested):
  1. `git checkout main && git pull origin main`
  2. `git checkout -b feature/<descriptive-name>`
  3. Implement changes and pass the full `node --test` suite
  4. Merge or push only after explicit user approval.

---

## 3. Architecture, Environment Variables & File Map

Pure vanilla HTML5 / CSS3 / JavaScript frontend (zero frameworks, zero bundlers, zero runtime `npm` build step) backed by Vercel Node.js ESM serverless endpoints, Supabase (Auth + Postgres + RPC), Upstash Redis (optional fallback), and `7api.st` AI inference.

| File / Directory | Responsibility |
| --- | --- |
| `prepaint.js` | CSP-safe first-paint restoration of Light/Dark theme, 10 color palettes, 10 font choices, Comfortable/Compact layout density, sidebar state, and Overview flash suppression for signed-in users. |
| `index.html` | Single-page workstation shell: interactive glassy 5-group accordion sidebar (`#workspace-sidebar`: `Desks`, `Tools`, `Reference`, `About & Reviews`, `Account`), topbar with Raycast Command Palette (`Ctrl+K`), Style popover, Online Now popover (`#online-popover`) + right-click context menu (`#online-user-context-menu`), Account popover, Live Announcement Banner, Public views (`#homeview`, `#aboutview`, `#bankview`, `#view-bank-directory`, `#phoneticsview`, `#grammarview`, `#testimonialsview`, `#authview`), Private authenticated views (`#payoffview`, `#formatview`, `#notesview`, `#faqview`, `#scriptsview`, `#customnotesview`, `#brandsview`, `#payrollview`, `#worksheetview`, `#updatesview`, `#profileview`, `#memberprofileview`, `#usage-panel`), and Admin view (`#adminview`). |
| `app.js` | Core workspace controller: 8 lending brand presets (`brandQuickRefData`, `defaultBrandPhones`), Chat Desk 10-script 1-click slim dock + custom hotkeys + drag-to-reorder + Quick-Fill + 4-slot Chat Sessions, Five9 Chat Formatter + AI Summary controller, Phone Desk EPIC Note templates (64 in `epicNotesData`, 51 active, with hybrid Pinned/Recent/Team Popular shown one shelf at a time, Formatted/Plain preview, Copy Title / Copy Notes, Next Call Reset, Paste EpicLoan), Phone Scripts, Custom Scripts & Notes + Team Library sharing, Five9 Worksheet (Steps 1-12 & 16-18 + Quick Notation Mini Pad), Bank Lookup, Bank Directory, Brand Directory, Payroll Deposit Finder, Military Phonetics, Grammar & Writing Studio (7 modes, client PII shield, debounced Auto-Check, typewriter output), Session-Only Shift Scratchpad & Personal Tally (`globalThis.JPShiftScratchpad`), Topbar Shift Clock & Break Reminders widget, EPIC Notes segmented shelf switcher (`setNotesShelf`), Online Now presence + `#member/<userId>` routing, and `module.exports` for Node unit tests. |
| `auth-admin.js` / `auth-admin.css` | Client authentication, sliding-overlay Sign In / Invite Registration (`#authview`), public nickname display, 15 curated avatars picker, Desk Chooser & Phone Desk spotlight tour, My Profile (`#profileview`), standalone Teammate Public Profile (`#memberprofileview`), Workspace Updates feed + 3s unread popup, Hanging-Lanyard 3D-flip Testimonials gallery + review identity controls, and Admin Control Center (`#adminview` analytics, invites, user management, `Chat Agent` / `Phone Agent` categorization, per-user stats modal, timeouts, IP security controls, Live Floor, and announcements). |
| `style.css` | Design tokens for Light/Dark modes and 10 WCAG-verified color palettes, Comfortable/Compact density, revamped 6-section interactive homepage, About JP dual-theme Cebu showcase + expandable story ticket deck, Chat Desk & Phone Desk layouts, polished Five9 Chat Formatter split workbench, and redesigned Grammar & Writing Studio with theme-matched animated aurora showcase strip. |
| `bank-lookup-service.js` / `bank-lookup-ui.js` / `bank-lookup.css` | ABA checksum validation and live FedACH routing lookup UI (`#bankview`) backed by `/api/routing-lookup` with offline sample fallback. |
| `api/_supabase.mjs` | Shared Supabase REST/Auth client, opaque `sb_` + legacy JWT key support, HttpOnly session cookies (`jpw_at`, `jpw_rt`), Same-Origin CSRF check, `<slug>@users.jpworkspace.app` synthetic nickname email helper, `agentType` & `reviewNameMode` normalizers, `workspace_prefs.avatarKey` constraint fallback, and IP/session security helpers. |
| `api/auth.mjs` | Auth & profile API: nickname-first invite registration, nickname-or-email login, logout, single Admin bootstrap, strict IP lock & single active session for non-admins, `update-profile`, `save-workspace-prefs` (including monotonic `drillStats` + max-3 public badge flex), `track-event`, public `GET ?view=drill-leaderboard` (all-users Warmup Drill rankings + flexed badges with zero PII/email exposure), `GET ?view=profile-stats` (own profile or `&userId=<uuid>` public teammate stats with `drillStats`), and `GET ?view=team-directory`. |
| `api/admin.mjs` | Admin-only API: 30-day tool/notation analytics, unique visitor metrics, invite generation/revocation, `admin-edit-user` (including `agentType`: `chat` / `phone` / `both`), password reset, user deletion, desk timeouts, IP lock reset/toggle/force-logout, `GET ?view=user-stats`, Live Announcement Banners, and Site Updates CRUD. |
| `api/ai-assist.mjs` | Server-side AI gateway defaulting to `https://7api.st/v1` (`SEVENAPI_API_KEY` / `SEVENAPI_BASE_URL`, with `RAUNAI_*` fallback): locked per-tool model routing + automatic upstream fallback across 7 Grammar Studio modes, Five9 Chat Summary, and Shift Scratchpad `scratchpad-note` (Polish into EPIC Note), shared `AGENT_SHORTHAND_GLOSSARY` injected into every rewrite/summary/note prompt, `blader/humanizer` anti-AI writing ruleset + shared humanizer baseline, `stripAiDashes()` zero-em/en-dash filter, and server-side PII redaction. |
| `api/testimonials.mjs` | Team Testimonials API (`GET`, `POST`, `PATCH`): public ratings/stats + authenticated one-time review submission and editing with `Show Nickname` vs `Show Full Name` (`reviewNameMode`) and inline Full Name/Nickname updates. |
| `api/updates.mjs` | Authenticated Workspace Updates feed (`GET`), pinned-first sorting with author avatars. |
| `api/shared-notes.mjs` | Custom Scripts & Notes sharing API (`GET`, `POST`, `PATCH`, `DELETE`) for Team Library publishing, Direct Share (accept/decline), and Admin Pin/Remove. |
| `api/routing-lookup.mjs` / `scripts/import-fedach.mjs` | Live Supabase `fedach_banks` ABA routing directory query endpoint and fixed-width FedACH importer script. |
| `api/usage.mjs` | Live presence heartbeats (with `idleSec`), Online Now roster, tool/note counters via Supabase RPC `workspace_usage_sync` (plus Upstash Redis support), and bot-filtered unique human visitor tracking (`record_unique_visitor`). |
| `assets/avatars/*.png` | 15 curated `192x192` profile avatars across Animal, Object, Sign, Character, 3D Character (`cyber-shiba`, `clay-panda`, `mecha`), and Anime (`anime-mage`, `anime-kitsune`). |
| `assets/badges/*.png` | 8 custom `192x192` 3D clay kawaii collectible Warmup Drill achievement medallions (`first-spark`, `sprint-ace`, `hot-streak`, `flawless-run`, `policy-pro`, `state-navigator`, `address-whisperer`, `century-club`) that agents unlock and flex publicly (up to 3) on the Leaderboard and Profiles. |
| `assets/brands/*.svg` | Official brand SVG logos for all 8 lending brands. |
| `supabase/migrations/*.sql` | 11 Postgres schema, RLS, RPC, FedACH, shared notes, presence, visitor, and avatar migrations (`20261122000001` to `20261127000001`). |
| `test/*.test.cjs` | Automated Node test suites: `workspace-regression.test.cjs`, `bank-lookup.test.cjs`, and `auth-admin.test.cjs` (**198/198 passing**). `test/bank-lookup.browser.cjs` is an optional standalone Puppeteer script. |

### Required Environment Variables (Vercel / `.env.local` Only - Never Hardcode)

- **Supabase**: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (or `SUPABASE_ANON_KEY`), `SUPABASE_SECRET_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`), optional `BOOTSTRAP_ADMIN_EMAIL`.
- **AI Gateway (`7api.st`)**: `SEVENAPI_API_KEY`, `SEVENAPI_BASE_URL` (`https://7api.st/v1`), optional `SEVENAPI_MODEL` (falls back to `RAUNAI_API_KEY` / `RAUNAI_BASE_URL` if set).
- **Optional Upstash Redis**: `KV_REST_API_URL` / `KV_REST_API_TOKEN` (live presence & counters already work through Supabase RPC `workspace_usage_sync` without Upstash).

**Test Commands**:
```powershell
node --check JP-Workspace/app.js
node --check JP-Workspace/auth-admin.js
node --test JP-Workspace/test/workspace-regression.test.cjs JP-Workspace/test/bank-lookup.test.cjs JP-Workspace/test/auth-admin.test.cjs
```
(Latest verified result: **198 passed, 0 failed, 0 skipped**, including Tier 4 security/zero-PII/reliability hardening F1-F7.)

---

## 4. Navigation, Access Tiers & Desk Separation Rules

### Public vs. Private Views & Hash Routes
- **Public Views (No Login Required)**: Overview (`#home`), About JP (`#about-jp`), Bank Lookup (`#bank-lookup`), Bank Directory (`#bank-directory`), Military Phonetics (`#military-phonetics`), Grammar Checker (`#grammar-checker` - UI/showcase visible publicly; AI execution requires sign-in), Team Testimonials (`#testimonials`), and Sign In / Register (`#login`, `#register`, `?invite=`).
- **Authenticated Agent Views**: Chat Desk (`#pay-off`, `#pif-quote`, `#chat-formatter`, `#custom-notes`), Phone Desk (`#notes`, `#customer-faqs`, `#phone-scripts`, `#five9-worksheet`, `#custom-notes`), Brand Directory (`#brand-directory`), Payroll Deposit Finder (`#payroll-deposits`), Updates (`#updates`), My Profile (`#profile`), and Teammate Public Profile (`#member/<userId>`).
- **Admin-Only View**: Admin Control Center (`#admin` -> `#adminview`, enforced on both client and server via `profiles.role === 'admin'`).

### Desk Separation Rules (Phone Desk vs. Chat Desk)

Desk routing is governed by `currentDesk` (`'phone'` | `'chat'`), `setDesk()`, and `showSection(section)` in `app.js`.

| Aspect | Phone Desk (`currentDesk === 'phone'`) | Chat Desk (`currentDesk === 'chat'`) |
| --- | --- | --- |
| **Subnav & Views** | `EPIC Notes` (`#notesview`), `FAQs` (`#faqview`), `Phone Scripts` (`#scriptsview`, `All Scripts (6)`), `Custom Scripts & Notes` (`#customnotesview`), `Five9 Worksheet` (`#worksheetview`). Reference tools (`#brandsview`, `#payrollview`, `#bankview`, `#view-bank-directory`, `#phoneticsview`, `#grammarview`) live in the Reference sidebar group. | `Script/Canned Response & Epic Notes` (`#payoffview`, default on switch), `Five9 Chat Formatter` (`#formatview`), `Custom Scripts & Notes` (`#customnotesview`). |
| **Payoff / PIF Workflow** | Uses `EPIC Notes` (`#notesview`) template `note-pay-in-full` (`PAY IN FULL`) and `note-pif-quote` (`PIF QUOTE`). Does **not** render Chat Desk Stage 1-3 consent scripts. | Uses `#payoffview` with the 1-click slim **10-Script Dock** (`Payoff / PIF`, `Pending + PIF`, `Loan Transfers`, `Loan Originations`, `Rescind Payment`, `ACH Reinstatement`, `Top Up's`, `Follow Up Times`, `Skip Payment`, `Take a Payment`, `Reschedule Payment`), Version 1 / Version 2 toggles on Pay Off & Pending + PIF, 3-mode switcher (`PIF Quote`, `PIF Quote + Pending`, `Pay Off Script`), Quick-Fill, Paste EpicLoan, and 4-slot Chat Sessions (`#chat-session-tabs`). |
| **Pay Off Script (Stages 1-3)** | **LOCKED / NOT USED ON PHONE DESK.** Never apply Chat Desk Stage 1-3 script edits to Phone Desk EPIC Notes (`note-pay-in-full`, `note-pif-quote`). | Generated by `makePayoff()` + `payoffQuestion(lastFour)` in `#pay-view` (supports Version 1 & Version 2 toggles across 4 isolated chat slots) with individual stage copy buttons and combined output. |
| **Pay in Full EpicLoan Notation** | Built inside Phone Desk `#notesview` (`note-pay-in-full`) with separate `Copy Title` and `Copy Notes` buttons. | Built live inside `#pay-view` (`#payoff-notation-output`, `updatePayoffNotation()`) and `#pending-pif-view` with conditional Debit Card checks and Managed Fee Calculator. |
| **PIF Quote (`#quote-view`)** | Phone Desk uses `note-pif-quote` in `#notesview` (default `NA` pending payment toggle). | Canned Response `#quote-view` supports `PIF Quote` and `PIF Quote + Pending` modes (`makeQuote()`, `generatePifQuoteNote()`), with `#btn-proceed-payoff` handoff when `Accepted`. |
| **Five9 Chat Formatter (`#formatview`)** | Not present on Phone Desk. | Polished split workbench formatting Five9 raw transcripts (`#raw` -> `#output`), speaker auto-detection, optional timestamps (default off), expanded chat termination tags (`Chat terminated/closed/ended by ... or due to ...`, default on), prominent sparkle **AI Summary** button (`#fmt-summary-btn`), and auto-sizing **Auto Wrap-Up Summary** callout card (`#fmt-summary-box`). |
| **Five9 Worksheet (`#worksheetview`)** | Phone Desk only. Split layout with Steps 1-12 & 16-18 (Greeting through Closing), Inbound/Outbound toggle, campaign banner sync, and live searchable **Quick Notation Mini Pad**. | **Not present on Chat Desk.** |

---

## 5. Brand Presets, Tools & Dynamic Fields

### Configured Lending Brands (`defaultBrandPhones` & `brandQuickRefData`)

| Brand (`#pay-brand`) | Customer Service (`#pay-phone`) | Fraud Dept | Collections | Mailing Address / DBA |
| --- | --- | --- | --- | --- |
| `Minto Money` | `(844) 456-4686` | `(800) 524-7582` | `(844) 496-4686` | `Minto Financial d/b/a Minto Money, PO Box 58112, Minto, AK 99758` |
| `Birch Lending` | `(833) 742-4724` | `(800) 485-5795` | `(877) 652-4724` | `Tolovana Financial dba Birch Lending, PO Box 58020, Minto, Alaska 99758` |
| `Three Sticks Lending` | `(844) 328-1024` | `(844) 335-0534` | `(877) 498-1024` | `AFS CS dba Three Sticks Lending, 27565 Research Park Drive, Suite #2, Mission, SD 57555` |
| `Willow Lake Lending` | `(855) 857-5253` | `(844) 828-5253` | `(877) 886-5253` | `Willow Lake Lending, 27565 Research Park Drive, Suite #9, Mission, SD 57555` |
| `Deer Creek Lending` | `(877) 522-3337` | `(877) 604-3337` | `(877) 655-3337` | `Deer Creek Lending, 21977 Hwy 79 - 657, Santa Ysabel, CA 92070` |
| `Desert Ridge Lending` | `(877) 380-3778` | `(866) 701-3778` | `(844) 618-3778` | `Desert Ridge Lending, 21977 Hwy 79 #717, Santa Ysabel, CA 92070` |
| `Rise Up Lending` | `(855) 609-7473` | N/A | N/A | N/A |
| `River Valley` | `(833) 987-4837` | N/A | N/A | N/A |

### Key Tools & Bindings

- **Grammar & Writing Studio (`#grammarview`)**:
  - 7 writing modes in `#grammar-modes-bar`: `Fix Grammar` (`grammar`), `Polite & Professional` (`professional`), `Shorter & Clearer` (`concise`), `Warm & Empathetic` (`empathetic`), `Paraphraser` (`paraphrase`), `Humanizer` (`humanize`), and `Tone Checker` (`tone`).
  - Locked server-side per-tool model routing on `https://7api.st/v1` (no user-facing model dropdown): `glm-5.3-flash` for `grammar` / `tone` / `empathetic`, `gpt-6-luna` for `professional` / `concise` / `chat-summary`, and `gpt-6-sol` for `paraphrase` / `humanize`, with automatic retry fallback (`gpt-6-luna` <-> `gpt-6-sol`).
  - Integrated `blader/humanizer` anti-AI writing ruleset on `humanize` plus a shared anti-AI-slop baseline across all rewrite modes and hard `stripAiDashes()` filtering (zero em/en dashes).
  - Double-shield PII redaction (`redactPiiClientSide` in `app.js` + `redactSensitivePii` in `api/ai-assist.mjs`) masking full SSNs, last-4 SSNs, banking/routing/account/card numbers, phone numbers, emails, and customer full names before leaving the browser or server.
  - Includes **Auto-Check** debounced Check-as-You-Type toggle (`#grammar-autocheck-toggle`), **Highlight Changes** word-diff toggle (`#grammar-diff-toggle`), typewriter output animation with blinking caret, and a theme-matched animated aurora showcase strip.
- **Five9 Chat Formatter & AI Wrap-Up Summary (`#formatview`)**:
  - Preserves all Five9 close/terminate messages (`Chat terminated/closed/ended by ... or due to ...`) when `#system` (`Chat Termination`) is checked.
  - `#fmt-summary-btn` generates a single-paragraph, first-person (`"I"`), customer-anonymized (`"the customer"`) EpicLoan wrap-up summary via `POST /api/ai-assist` (`action: 'chat-summary'`), excluding verification and chat start timestamps while preserving every monetary amount and payment/due date. Tracked in Admin & Profile analytics under `chat-ai-summary` (`Five9 AI Summary`).
- **Phone Desk EPIC Notes Picker & Active Toolbar (`#notesview`)**:
  - Command bar: Active Template dropdown (`#notes-template-select`), prominent 40px search field (`#notes-search-input`), `Quick Filters (7)` (`#notes-cats-toggle`, opens the single-row category chip drawer `#notes-cat-chips` with an active-filter dot), `Paste EpicLoan`, and `Guided Tour`. When a template is open (`#btn-notes-back-browse:not([hidden])`), a prominent accent-tinted **`Back to Notes`** pill button (`.notes-back-browse-btn`) sits on the far left before the template picker, and browse-only clutter (`Last Edited`, `Active Template:` label, `Quick Filters`) collapses via CSS `:has()` so every active-notation control stays on one clean single row with zero wrap gap.
  - Discovery hero (`#notes-browse-hero`, Guided Tour step 3 target): title + live template count, then ONE segmented shelf switcher (`#notes-shelf-tabs`, `role="tablist"`): `Quick Launch` | `Pinned (n)` | `Recent (n)` | `Team Most Used` (labelled `Popular Starter` until live team counts load). Only the selected shelf panel renders (`#notes-browse-hero[data-shelf]`), replacing the old 4 stacked pill rows. The Recent tab hides while empty, empty shelves fall back safely, Arrow/Home/End keys move between tabs, and the choice persists in `localStorage` key `jp-workspace.notes-shelf.v1` (non-PII). Default: `Pinned` when the agent has pins, otherwise `Quick Launch`.
  - All legacy shelf IDs are kept as tab panels (`#notes-quick-picks`, `#notes-smart-bar`, `#notes-pinned-row/-list`, `#notes-recent-row/-list`, `#notes-trending-row/-label/-list`); row labels stay in the DOM as visually hidden text.
  - Compact title-only template cards in a `repeat(auto-fill, minmax(260px, 1fr))` grid (`10px` gap, `82px` min-height, zero body preview snippets): 2-line clamped title + star pin button, soft category tag, and quiet hover arrow (`PAY IN FULL` keeps a small `PIF calculator` tag). Starring/favoriting any template immediately auto-arranges all pinned notes to **Row 1** (`.notes-browse-card.is-pinned-card` with subtle amber border highlight, ordered by most recently pinned) during normal browsing and category filtering, while preserving relevance ranking during active text search.
  - Independent `Y/N` controls & follow-up dropdowns on rescind and top-up templates: `RESCIND PENDING` (`note-rescind-pending`) exposes `SMS`, `CHAT`, `EMAIL`, and **`PHONE`** in its Communications Method dropdown plus 5 separate `Y/N` toggle groups; `RESCIND PROCESSED` (`note-rescind-processed`) exposes 3 separate `Y/N` toggle groups; `TOP UP - Agent Portal` (`note-top-up-agent-portal`) exposes the Follow Up Time dropdown (`8:00 PM`, `10:00 PM`, `11:00 PM`, matching `LOAN ORIGINATION`) plus 2 separate `Y/N` toggles (`Terms & Conditions Read`, `E-Signed by Customer`). All dynamic EPIC Note `Amount of Fees Managed $XXX.XX` fields (such as in `RESCHEDULE PAYMENT` and `TAKE A PAYMENT`) default to `NA` with the quick `NA` pill pre-selected on open and reset.
  - **Script <-> EPIC Note 1-Click Pairing & Optional Non-Blocking QA Micro-Checklist**: Active EPIC Notes with paired scripts display a quiet `Read <Script>` button (`#note-open-script-btn`) in the toolbar to jump straight to that script in `#scriptsview` (and paired Phone Desk scripts expose `Open Note` / `Rescind Pending` / `Rescind Processed` buttons back to the matching note). Strict-QA templates (`PAY IN FULL`, `RESCIND PENDING/PROCESSED`, `LOAN ORIGINATION`, `TOP UP`, `ACH REVOKE`, `RESCHEDULE PAYMENT`) show an optional, non-blocking 3-item QA reminder pill strip (`#note-qa-strip`, hide/show preference persisted in `jp-workspace.qa-checklist.v1`, resets per call).
- **Session-Only Shift Scratchpad & Personal Tally**:
  - Opened with `Alt+S` or the topbar `Shift Pad` button (`#topbar-scratchpad-btn`, drawer `#shift-scratchpad-drawer`) on both Chat Desk and Phone Desk.
  - Personal tally buckets (`Payoffs / PIF`, `PIF Quotes`, `Skips`, `Reschedules`, `Transfers / Top-Ups`, `Rescinds / ACH`, `Other Calls & Chats`) auto-increment from Chat Desk tool actions and Phone Desk note actions (`recordToolAction` / `recordNoteAction`, 8-second de-bounce per bucket) and can be adjusted manually; Copy Recap and Reset are available.
  - Strictly in-memory: scratchpad text and counts are never written to `localStorage`, `sessionStorage`, cookies, or any API, and `JPShiftScratchpad.clearAll()` runs on logout (`auth-admin.js`); `Wipe` clears the pad instantly.
  - 1-click **Polish into EPIC Note** (`#shift-scratchpad-polish-btn`) sends the notes via `POST /api/ai-assist` (`action: 'scratchpad-note'`) to `glm-5.3-flash` (fallback `gpt-6-luna`) with double-shield PII redaction (client `JPRedactPii` + server `redactSensitivePii`) and a local fallback summary when no API key is configured. Tracked in Admin analytics as `Scratchpad EPIC Note` (`scratchpad-epic-note`).
- **Shared Agent Shorthand Glossary (`AGENT_SHORTHAND_GLOSSARY` in `api/ai-assist.mjs`)**: `Cx` = Customer, `BD`/`BDs` = Business day(s), `LA` = Loan Agreement, `esig` = e-signature, `BAL` = Balance, `CB` = Callback, `Disc`/`DC` = Disconnected, `HU` = Hung Up, `CUHU` = Customer Hung Up, `CCI` = Customer Called In, `BK` = Bank, `Acc` = Account (checking), `#` = Number. Injected into the Humanizer, Grammar Studio rewrite modes, Five9 AI Summary, and Scratchpad Polish into EPIC Note prompts.
- **Unified Hotkey Directory & Customizable Shortcut Manager (`#hotkey-directory-modal`, `Ctrl+/`)**:
  - Accessible from the bottom statusbar (`#statusbar-hotkeys-btn`), top-right Account popover (`#topbar-hotkeys-btn`), `Ctrl+K` Command Palette (`data-action="open-hotkeys"`), or `Ctrl+/` anywhere without navigating away from an active call or chat.
  - Features live search (`#hotkey-dir-search`), category tabs (`All` | `Global` | `Chat Desk` | `Quick Jump`), and click-to-record key rebinding with automatic cross-category conflict prevention, per-key Reset, and Reset All Defaults.
  - Unifies editable Global shortcuts (`Shift Pad` default `Alt+S`, `Shift Clock` default `Alt+B`, `Switch Desk` default `Alt+D`, `Toggle Theme` default `Alt+T`, `Chat Quick-Fill` default `Alt+Q`), Quick-Jump view shortcuts (`Alt+Shift+N/S/W/F/G/B`), and all 10 Chat Desk script hotkeys (`Alt+1`..`Alt+0`). Persists non-PII overrides locally (`jp-workspace.global-hotkeys.v1` + `jp-workspace.chat-script-hotkeys.v1`) and syncs to Supabase `workspace_prefs.globalHotkeys` via `api/auth.mjs`.
- **Topbar Shift Clock & Break Reminders (`#topbar-reminders-btn` / `#shift-reminders-popover`)**: Streak-style popover (obsidian in Night Mode, light card in Day Mode) with an interactive `Mon-Sun` workweek strip where any day can be toggled to a **Day Off** (alarms auto-mute on Days Off), a Total Shift Countdown with glowing progress bar, Break milestone chips (`Break 1`, `Lunch`, `Break 2`) with a customize panel, and a 3-tone Web Audio alarm selector (`Crisp Alarm`, `Bright Bell`, `Soft Chime`). Schedule preferences persist in `jp_workspace_shift_reminders_v1`.
- **Phone Desk Scripts (`#scriptsview` - Accessible Split Script Reader)**:
  - Read-only verbatim script reader (`#phone-scripts-shell` / `.phone-scripts-workspace`; zero customer-data inputs inside `#phone-scripts-grid`) designed to scale cleanly as the script catalog grows, with instant full-text search (`#phone-scripts-search`, `/` shortcut to focus, `Esc` to clear, `Enter` to select first match), 6 category filter chips (`All`, `Pinned`, `Loan & Terms`, `Payments & Account`, `Denials & Eligibility`, `Call Handling`), and star-to-pin favorites (`jp-workspace.phone-scripts-pins.v1`) that dynamically elevate pinned scripts into a top `Pinned` group.
  - Independently scrollable vertical WCAG `role="tablist"` (`aria-orientation="vertical"`, roving `tabindex`, `ArrowUp`/`ArrowDown`/`Home`/`End` navigation across visible scripts) grouped into 4 call categories covering 12 verbatim scripts: **Loan & Terms** (`Terms & Conditions`, `Top Up Script`, `Decision Logic`), **Payments & Account** (**`Rescind a Loan`**, **`Reschedule Payment`**, `ACH Revoke`), **Denials & Eligibility** (`Denial Script`, `Top Up Denial Script` 4-scenario grid, `States We Do Not Lend` 14-state grid), and **Call Handling** (`Latency Script`, `Ghost Script`, `Customer Complaint` 2-step grid).
  - Includes a persisted **`A-` / `A` / `A+`** reading text-size toggle (`jp-workspace.phone-scripts-size.v1`), a dynamic **`Show All (N)` / `Focused View`** toggle, a read-only **Active Brand Glance Bar** (`#phone-scripts-brand-bar`, displaying DBA Name + Customer Service number + 1-click brand pills & `Copy #` synced to `jp-workspace.phone-scripts-brand.v1`), 1-click `Open Note` pairing links on matched disclosures, click-to-track teleprompter paragraph highlighting (`.is-reading-line`), persistent stage footer with **Reading Key** (`Fill-In` vs. `Agent Cue`) + `Prev`/`Next` script stepper (`1 of N`), 1-click Copy Script, and `aria-live="polite"` status announcements (`#phone-scripts-live-status`).
- **Bank Lookup (`#bankview`) & Bank Directory (`#view-bank-directory`)**: Live Supabase `fedach_banks` ABA lookup + searchable U.S. Bank Customer Service Directory.
- **Military Phonetics (`#phoneticsview`)**: Public live NATO phonetic converter and click-to-copy alphabet/number grid.
- **US Address Guide (`#addressguideview`, `#us-addresses`)**: Pure read-only public Reference page under the sidebar `Reference` group (with a "Why JP Desk Added This" first-hand agent story note, instant USPS street/unit/direction decoder, and non-copyable reference cards across `All (54)`, `Street Suffixes (34)`, `Units & Apt (12)`, and `Directions (8)`).
- **US State, Area Code & Local Time Lookup (`#statelookupview`, `#state-lookup`, `JPStateLookup`)**: Public Reference tool under `Reference` covering all 51 US jurisdictions (50 states + DC) and 335+ US geographic area codes. Typing a state name, 2-letter abbreviation, 3-digit area code, or pasted phone number instantly shows Lending Eligibility (`Eligible` vs. exact 14 `Restricted - Do Not Lend` states with 1-click jump to the `States We Do Not Lend` script), real-time customer local clock (handling Arizona & Hawaii no-DST plus split-timezone area code overrides), and TCPA calling-hours indicator (`8 AM - 9 PM` local time).
- **Zero-PII Agent Warmup & Hard Scenario Drill (`#drillview`, `#agent-drill`, `JPAgentDrill`)**: Public training/refresher tool under `Tools` with 3 tabs (`Play Drill`, `Public Leaderboard`, `Achievements`):
  - **Play Drill**: **60-Second Sprint** and **Untimed Practice** modes across `Mixed Hard Drill`, `Customer Scenarios` (16+ hard paraphrased mid-call scenarios with rotated prompt variants), `US Addresses` (26+ curated & dynamically generated multi-abbreviation street readings), `States & Time` (26+ customer-stated state eligibility, lookalike states like `MI`/`MN`, Arizona/Hawaii No-DST, and TCPA calling hours, with zero area-code trivia), `Brand Numbers` (22+ CS + Fraud lines with rotated prompts), and `NATO Phonetics` (24+ confusable and full-alphabet triplets). Uses a session-wide anti-repeat queue (prioritizing unseen questions across runs and preventing refill boundary repeats) plus an anti-memorization slot guard that guarantees revisited questions move to a different button position (`1`-`4`) and prevents 3x consecutive identical slots. Supports keyboard keys `1`-`4` + `Enter`, streak scoring, missed-question policy review, and non-PII numeric stats (`jp-workspace.drill-stats.v1` / `jp-workspace.drill-best.v1`) synced to `workspace_prefs.drillStats`.
  - **Public All-Users Leaderboard (`GET /api/auth?view=drill-leaderboard`)**: Visible publicly to everyone (signed in or signed out) inside a theme-matched `.drill-lb-board` featuring an ascending `3 -> 2 -> 1` staircase pillar podium with floating avatars and flexed medallions, a signature theme-accent floating Personal Status Banner (`#drill-lb-self-card` displaying `Points`, `Level`, `Position`, and clickable flexed badges), and a minimal zero-padded (`04`, `05`, `06`, ...) ranked list with flexed badges and tier crowns. Click any row/podium pillar while signed in to open that teammate's `#member/<userId>` profile.
  - **Collectible Achievements & Public Flex (`assets/badges/*.png`)**: 8 custom 3D clay kawaii medallions (`First Spark`, `Sprint Ace`, `Hot Streak`, `Flawless Run`, `Policy Pro`, `State Navigator`, `Address Ace`, `Century Legend`) that agents unlock via runs and equip (up to 3) to flex publicly on the Leaderboard, My Profile (`#profile-drill-flex` + `#profile-badges-grid`), and Teammate Public Profile (`#member-drill-flex` + `#member-badges-grid`).
- **Chat Desk Scripts (`#payoffview`)**: `Payoff / PIF` (`#pay-view`, `#quote-view`), `Pending + PIF` (`#pending-pif-view`), `Loan Transfers` (`#loan-transfer-view`), `Loan Originations` (`#loan-origination-view`), `Rescind Payment Disclosure` (`#rescind-view`), `ACH Reinstatement Disclosure` (`#ach-reinstatement-view`), `Top Up's` (`#top-up-view`), `Follow Up Times / Numbers` (`#follow-up-view`), `Skip Payment` (`#skip-payment-view`), `Take a Payment` (`#take-payment-view`), and `Reschedule Payment` (`#reschedule-payment-view`). All static and template date inputs are directly typeable with auto-slash formatting (`MM/DD/YYYY` -> `MM/DD/YY` in notations).

---

## 6. Completed Milestones & Next Steps

- **Latest Updates (`2026-11-30`, commit `8242630` + local uncommitted updates, 188/188 passing tests)**:
  - **Unified Hotkey Directory & Custom Shortcut Manager (`Ctrl+/`)**: Added bottom statusbar `Hotkeys` pill, Account menu trigger, Command Palette entry, and `#hotkey-directory-modal` with live search, category tabs, click-to-record rebinding with automatic cross-category conflict prevention, per-key Reset + Reset All Defaults, and Supabase `workspace_prefs.globalHotkeys` sync.
  - **Phone Desk EPIC Notes Picker, Title-Only Cards, Row-1 Favorites & Single-Row Active Toolbar**: Replaced the 4 stacked discovery shelves with one segmented shelf switcher; compressed cards to title-only (removed truncated body snippets, `82px` min-height, `10px` gap); auto-arranged pinned/favorited templates to Row 1 (`.is-pinned-card` warm amber border) on pin click and cloud prefs hydration; moved `#btn-notes-back-browse` (`Back to Notes`) to the far left as a prominent accent pill; and collapsed browse-only toolbar items inside active notations so all controls stay on one tight row.
  - **Phone Desk Rescind Template Fixes**: Added `PHONE` to `RESCIND PENDING` Communications Method (`SMS`, `CHAT`, `EMAIL`, `PHONE`), separated all 5 `Y/N` toggles in `RESCIND PENDING`, and separated all 3 `Y/N` toggles in `RESCIND PROCESSED`.
  - **Phone Desk Scripts Landscape Split Script Reader & Ghost Script**: Added **Ghost Script** (`All Scripts (6)`) and revamped `#scriptsview` into an accessible Split Script Reader with vertical ARIA tablist, `A-`/`A`/`A+` persisted text-size toggle, Spoken Fill-In vs. Silent Agent Cue badges, click-to-track reading line highlight, `Show All (6)` toggle, and 2-column desktop landscape spreads for `Top Up Script` and `Customer Complaint`.
- **Completed on `main` (`2026-11-29`, `8559ebe` through `32fff4e`)**:
  - **Session-Only Shift Scratchpad & Personal Tally** (`8559ebe`, `7e2c565`): `Alt+S` / topbar `Shift Pad` drawer, in-memory auto-tally across both desks, and Polish into EPIC Note (`glm-5.3-flash`, double-shield PII redaction, `Scratchpad EPIC Note` Admin tracking).
  - **Topbar Shift Clock & Break Reminders** (`637aea9` through `ba84253`): Mon-Sun workweek with Days Off auto-mute, Total Shift Countdown + glowing progress bar, Break milestone chips, and 3-tone Web Audio alarms.
  - **Shared Agent Shorthand Glossary** (`32fff4e`): CSR shorthand expansion wired into Polish into EPIC Note, Grammar & Writing Studio, and Five9 AI Summary.
- **Completed on `main` (`2026-11-28`, through `76093c3` - 183/183 passing tests)**:
  - **Grammar & Writing Studio + Five9 AI Summary Revamp (`7api.st`)**:
    - Redesigned `#grammarview` into a sleek split writing workbench with a dynamic theme-matched animated aurora showcase strip (adapting to all 10 palettes across Day & Night modes).
    - Migrated AI backend (`api/ai-assist.mjs`) to `https://7api.st/v1` (`SEVENAPI_API_KEY` / `SEVENAPI_BASE_URL` with `RAUNAI_*` fallback), benchmarked live models, removed the user-facing model selector, and locked server-side per-tool model routing (`glm-5.3-flash`, `gpt-6-luna`, `gpt-6-sol`) with automatic upstream retry fallback.
    - Added **Paraphraser**, **Humanizer** (powered by `blader/humanizer` anti-AI rules + baseline across all rewrite modes), **Tone Checker**, **Auto-Check** debounced Check-as-You-Type, typewriter output animation, strict editor POV framing (never replies to drafts), `stripAiDashes()` zero-em/en-dash sanitizer, and expanded client+server PII censoring (banking/routing/last-4 account, full & last-4 SSN, customer full names, phones, emails).
    - Polished `#formatview` (Five9 Chat Formatter) split output UI, fixed `"Chat closed due to customer inactivity."` termination parsing, highlighted the sparkle `AI Summary` pill button, auto-sized `#fmt-summary-output`, and upgraded the AI summarizer to produce one comprehensive first-person (`"I"`) paragraph excluding verification and chat start dates while capturing every amount and payment date (tracked as `Five9 AI Summary` in Admin stats).
  - **Admin User Categorization, Review Name Controls & Standalone Teammate Profiles (`fa649ab`, `abcaebe`)**:
    - Added Admin user categorization (`Chat Agent`, `Phone Agent`, `Chat & Phone`) via `admin-edit-user` (`#admin-manage-agent-type`), highlighted with distinct `.agent-type-pill` badges on profiles, Admin Users table, and Testimonial badges.
    - Added Testimonials review identity controls (`#testimonial-name-mode`: `Show Nickname` vs `Show Full Name`, plus inline `#testimonial-nickname-input` and `#testimonial-fullname-input` so agents without a nickname can set one up directly on their review or in My Profile).
    - Created a standalone **Teammate Public Profile** page (`#memberprofileview`, hash route `#member/<userId>`) separate from My Profile settings, accessible via click or right-click context menu (`#online-user-context-menu`) in the widened Online Now popover (with compact hover chevron) and from Testimonial cards, without exposing private email addresses.
  - **Sliding-Overlay Nickname Registration & Hanging-Lanyard 3D Testimonials (`61d87b3`, `ea613d7`)**:
    - Redesigned `#authview` into an animated 50/50 sliding-overlay split card (Day/Night & mobile responsive), replaced the registration Email box with a required public **Nickname** field (`#auth-reg-nickname`, `(This will be shown publicly)`, mapped internally to `<slug>@users.jpworkspace.app`), and enabled nickname-or-email sign-in.
    - Redesigned `#testimonials-list` into a hanging clothesline/lanyard 3D-flip ID-badge gallery (`.testimonial-badge`) with staggered drops/tilts, damped pendulum sway, keyboard flip support, and cursor-reactive holographic sheen.
  - **Interactive Glassy Sidebar, 15 Avatars & Chat Desk 1-Click Script Dock (`23694e0`, `6a37a8c`, `7aaee38`)**:
    - Upgraded `#workspace-sidebar` into a 4-group collapsible frosted-glass accordion with pointer-reactive sheen tuned for both Night Mode and Day Mode.
    - Expanded profile avatars to 15 curated `192x192` PNGs (adding 3D Characters `Cyber Shiba`, `Boba Panda`, `Chibi Mecha`, and Anime `Starlight Mage`, `Kitsune Shrine`) with automatic `workspace_prefs.avatarKey` fallback and SQL constraint migration (`20261127000001_expand_profile_avatars.sql`).
    - Revamped Chat Desk script selection into a slim, collapsible 1-click script pill dock (`Hide` / `Scripts`), supporting drag-to-reorder, custom user hotkeys, Quick-Fill, new **ACH Reinstatement Disclosure**, and updated **Rescind Payment Disclosure** wording + `RESCIND PROCESSED` notation.
  - **Auth, Admin Control Center, Profiles, Updates, Shared Notes & Reference Expansion (`b5749a0` through `a3b8d21`)**:
    - Shipped Supabase invite-only authentication, single Admin bootstrap, strict IP lock + single active session for non-admins, Desk Timeouts, Admin Live Floor (with idle tracking & Mobile Companion view), Live Announcement Banners, Workspace Updates feed + 3s unread popup, Admin per-user statistics modal, bot-filtered unique human visitor analytics, My Profile (streaks, 30-day heatmap, daily shift goal ring, playstyle, milestone badges, welcome-back toast), Custom Scripts & Notes (Phone + Chat Desks) with Team Library & Direct Share, live Supabase FedACH Bank Lookup, Military Phonetics, `Take a Payment`, `Reschedule Payment`, `PIF Quote + Pending`, 10 color palettes, 10 fonts, and Comfortable/Compact density.

- **Completed & Merged from `feature/rescind-pending-dropdown` into `main` (`2026-11-20`)**:
  - Converted Phone Desk `RESCIND PENDING` (`note-rescind-pending`) `(Insert Communications Method Email or SMS)` into a `<select>` dropdown (`SMS`, `CHAT`, `EMAIL`) via `NOTE_CUSTOM_DROPDOWNS`.
  - Added Chat Desk `Pending Payment + Pay in Full Payment Disclosure` (`pending-pif`, `#pending-pif-view`) with Stage 1, Stage 2 (`ACH/Debit Payment Disclosure`), combined disclosure output, `MM/DD/YY` dates, Active Brand DBA/phone sync, and 4-slot Chat Session isolation (**102/102** passing unit tests).

- **Completed & Merged from `feature/settlement-fields` into `main`**:
  - Updated Phone Desk `CUSTOMER REQUESTED SETTLEMENT` (`note-customer-requested-settlement`) with `Reason for Settlement`, `Settlement Offer ($)`, and a `Yes` / `No` supervisor review dropdown (`#dyn-field-2`).
  - Updated Phone Desk `CLIENT BANKING INFO. - NOT UNIQUE` (`note-client-banking-not-unique`) to render 5 independent fields (`Loan Number sharing the bank account info.`, `Brief Description of the Investigation`, and 3 separate `Y/N` toggles).
  - Updated Phone Desk `CLIENT CELL PHONE # - NOT UNIQUE` (`note-client-cell-not-unique`) to include `Brief Description of the Investigation` alongside loan number, alternate phone number, and `Y/N` supervisor approval.
  - Updated `PAY IN FULL` notations across both Phone Desk and Chat Desk (`generatePifNote`, `note-pay-in-full`) to `Customer requested to Pay in Full on:` and added conditional `If Payment Method is Debit Card:` verification dropdowns (`#note-debit-checks-wrap` / `#note-dc-dispute` / `#note-ach-policy` and `#pay-debit-checks-wrap` / `#pay-dc-dispute` / `#pay-ach-policy` with 4-slot Chat Session isolation) (**100/100** passing unit tests).

- **Completed & Merged from `feature/additional-notes` into `main`**:
  - Added Phone Desk `ADDITIONAL NOTES` (`note-additional-notes`) under the new `Others` category (`Others (1)` filter chip and `Others (1)` optgroup in `#notes-template-select`, bringing active templates to 50 and total `epicNotesData` to 63 at the time; now 51 active / 64 total).
  - Implemented 9 selectable checklist items outputting only checked lines under `ADDITIONAL NOTES` (**96/96** passing unit tests).

- **Completed & Merged from `feature/chat-skip-payment` into `main`**:
  - Added Chat Desk `Skip Payment - Courtesy Script & Notation` (`#skip-payment-view`, `skip-payment`) generating both the customer courtesy script (`makeSkipPaymentScript()`) and `SKIP PAYMENT` EpicLoan notation (`makeSkipPaymentNotation()`), with Quick Filters, brand phone auto-sync (`#sp-phone`), blocker banners, and 4-slot session isolation.
  - Added Phone Desk EPIC Notes Managed Fee quick options and standardized all notation date outputs across Phone Desk and Chat Desk to `MM/DD/YY` with calendar and leap-year validation, plus auto-calculation for Skip Payment **Final Payment Amount ($)** (**95/95** passing unit tests).

- **Earlier Milestones (`bc383cd`, `feature/font-switcher`, `feature/social-og-image`, `6790202`, `9c5e826`, `1e720d9`)**:
  - Unified Chat Desk Pay Off Script Stages 1-3, Five9 Worksheet Steps 1-5 (later expanded through Steps 10-12 and 16-18 + Quick Notation Mini Pad), `1200x630` Open Graph social card (`og-image.png`), CSP-safe boot/prepaint handling, Homepage interactive preview, and About JP story showcase.

- **Next Steps**:
  - Capture any remaining intermediate Five9 Worksheet disposition branches (Steps 13-15 / specialized dispositions) if needed by phone representatives.
  - Optionally apply `supabase/migrations/20261127000001_expand_profile_avatars.sql` directly in Supabase SQL Editor if you want native column-level storage in addition to the active `workspace_prefs.avatarKey` fallback.
  - Continue running the full 3-file `node --test` suite before every commit or deployment.
