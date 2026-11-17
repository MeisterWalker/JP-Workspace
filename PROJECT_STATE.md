# JP Workspace — Project State & Architecture Handover

Last verified: `2026-11-17` on unified `main` (`bc383cd`).

---

## 1. Current Git & Deployment State

- **Single Source of Truth**: `main` is the unified source of truth, containing all features merged from `feature/chat-desk-pif-notation` (`b44bb5e`) plus the revised Chat Desk Pay Off Script wording (`6ae7d83`), and deploys directly to Vercel Production (`https://jp-workspace.vercel.app`) via `vercel.json` (zero-build static root `.` + Node.js ESM `api/usage.mjs`).
- **Git Snapshot**:
  - `git status -sb`: `## main...origin/main`
  - `git log -n 3`:
    - `bc383cd` — `Merge feature/chat-desk-pif-notation into main with updated Chat Desk PIF script`
    - `6ae7d83` — `updated the chat desk script PIF`
    - `b44bb5e` — `added top up notes`

---

## 2. Strict Git Branching & Deployment Guardrails (MANDATORY FOR ALL AGENTS)

- **Never** develop directly on `main` without pulling `origin/main` first.
- **Never** commit to a stale branch that is behind `main` (which previously caused a deployment regression).
- Every new feature or fix must follow this exact lifecycle:
  1. `git checkout main && git pull origin main`
  2. `git checkout -b feature/<descriptive-name>`
  3. Implement changes and pass `node --test`
  4. Open a PR or merge `feature/<descriptive-name>` into an up-to-date `main`, push `main`, verify Vercel Production (`Ready`), and delete the merged local feature branch (`git branch -d feature/<descriptive-name>`).

---

## 3. Architecture & File Map

Pure vanilla HTML5 / CSS3 / JavaScript (zero frameworks, zero bundlers, zero runtime `npm` dependencies).

| File / Directory | Responsibility |
| --- | --- |
| `app.js` | Core application logic: 8 brand presets + hex tokens + SVG logos (`brandQuickRefData`, `defaultBrandPhones`), `payoffQuestion()`, `makeQuote()`, `makePayoff()`, `generatePifQuoteNote()`, `generatePifNote()`, Chat Desk canned scripts (`Payoff / PIF`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`), 4-slot Chat Session persistence (`jp_workspace_chat_slots_v1`), Five9 Chat Formatter, Payroll Deposit Finder, EPIC Notes (`epicNotesData`), FAQs, Phone Desk Brand Directory (`renderBrandCards`), Bank Directory (`US_BANK_CS_DIRECTORY`), desk/section routing (`setDesk`, `showSection`, `routeTo`), and `module.exports` for Node unit tests. |
| `index.html` | Single-page workstation shell: top navigation (`Home`, `Phone Desk`, `Chat Desk`, `Bank Lookup`, `Bank Directory`), Phone/Chat subnavs (`#subnav-phone`, `#subnav-chat`), 4-slot Chat Session bar (`#chat-session-bar`), and workspace views (`#homeview`, `#formatview`, `#notesview`, `#faqview`, `#payoffview`, `#brandsview`, `#payrollview`, `#bankview`, `#bankdirview`). |
| `style.css` | Light/dark theme tokens (`:root`, `:root[data-theme="dark"]`), Raycast-style staged prompter layout, docked Active Brand controls (`#payoff-brand-toolbar`, `#chat-session-brand-row`), `.script-apr-highlight` pill, required-field highlighters, Brand Directory cards, Bank Directory layout, and responsive breakpoints. |
| `assets/brands/*.svg` | Brand SVG logos for all 8 lending brands (`minto-money.svg`, `birch-lending.svg`, `three-sticks.svg`, `willow-lake.svg`, `deer-creek.svg`, `desert-ridge.svg`, `rise-up.svg`, `river-valley.svg`). |
| `bank-lookup-service.js` / `bank-lookup-ui.js` / `bank-lookup.css` | Offline mock ABA routing validation (`validateRoutingNumber`) and historical sample lookup UI (`#bankview`). |
| `api/usage.mjs` | Vercel serverless function for live visitor and tool usage counters via Upstash Redis (`KV_REST_API_URL`, `KV_REST_API_TOKEN`). |
| `test/workspace-regression.test.cjs` | VM-sandboxed unit & regression suite covering `app.js`, `index.html`, and `style.css`. |
| `test/bank-lookup.test.cjs` | Unit/UI tests for ABA routing validation, mock service behavior, hash routing, and command palette dispatch. |
| `test/bank-lookup.browser.cjs` | Optional Puppeteer headless browser verification script against an ephemeral loopback server (`vercel.json` headers + mocked `/api/usage`). Run only when browser verification is explicitly requested. |

**Test Commands**:
```powershell
node -c app.js
node --test
```
(`node --test` executes `test/bank-lookup.test.cjs` and `test/workspace-regression.test.cjs`; latest verified result: **75 passed, 0 failed, 0 skipped**.)

---

## 4. Desk Separation Rules (Phone Desk vs. Chat Desk)

Desk routing is governed by `currentDesk` (`'phone'` | `'chat'`), `setDesk()`, and `showSection(section)` in `app.js`.

| Aspect | Phone Desk (`currentDesk === 'phone'`) | Chat Desk (`currentDesk === 'chat'`) |
| --- | --- | --- |
| **Subnav & Views** | `EPIC Notes` (`#notesview`), `FAQs` (`#faqview`), `Brand Directory (8)` (`#brandsview`), `Payroll Deposit Finder` (`#payrollview`). | `Five9 Chat Formatter` (`#formatview`), `Script/Canned Response & Epic Notes` (`#payoffview`). |
| **Payoff / PIF Workflow** | Uses `EPIC Notes` (`#notesview`) template `note-pay-in-full` (`PAY IN FULL`) and `note-pif-quote` (`PIF QUOTE`). Does **not** render Chat Desk Stage 1–3 consent scripts. | Uses `#payoffview` with `#chat-canned-select` (`Payoff / PIF Scripts`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`), `#payoff-mode-switcher` (`#quote-tab` / `#pay-tab`), and 4-slot Chat Sessions (`#chat-session-tabs`). |
| **Pay Off Script (Stages 1–3)** | **LOCKED / NOT USED ON PHONE DESK.** Never apply Chat Desk Stage 1–3 script edits to Phone Desk EPIC Notes (`note-pay-in-full`, `note-pif-quote`). | Generated by `makePayoff()` + `payoffQuestion(lastFour)` and rendered into `#pay-view`:<br>• **Stage 1 (`#question-prompt-text`)**: `Alright, will you be using your checking account information on file ending in ${digits} to make the payment?`<br>• **Stage 2 — Verbal Consent (`#consent-prompt-text`)**: `${customer}, your request to pay this loan in full will be processed today in the amount of ${money}. Please be advised that processing may take 1-2 business days to be reflected in your bank account. Once this payment has been posted successfully, this account will be paid in full, and you will receive an email notification.`<br>• **Stage 3 — Follow-up & Contact (`#followup-prompt-text`)**: `You, ${customer}, have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your bank account ending in ${lastFour}. You are authorizing this transaction on ${authorization}. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at ${String(phone).trim()}.`<br>• **Complete Combined Script**: `makePayoff().full` joins Stages 1–3 with `\n\n`; individual copy buttons (`#copy-question`, `#copy-consent`, `#copy-followup`) copy each stage cleanly. |
| **Pay in Full EpicLoan Notation** | Built inside Phone Desk `#notesview` (`note-pay-in-full`). | Built live inside `#pay-view` (`#payoff-notation-output`, `updatePayoffNotation()`), reusing `#pay-authdate`, `#pay-date`, and `#pay-amount`, plus `#pay-method`, `#pay-disclosure`, `#pay-fees`, `#pay-pending`, `#pay-authemail`, and Managed Fee Calculator (`#pay-epicamount`, `#pay-originterest`). Formatted via `formatNotationWithTitle('PAY IN FULL', ...)`. |
| **PIF Quote (`#quote-view`)** | Phone Desk uses `note-pif-quote` in `#notesview` (can hand off from `#quote-to-notes` when in Phone context). | Canned Response `#quote-view` generates quote response (`#quote-output` via `makeQuote()`) and `PIF QUOTE (PENDING AND EXISTING LOANS)` notation (`#quote-notation-output` via `generatePifQuoteNote()`), with `#btn-proceed-payoff` handoff when `Accepted`. |
| **Five9 Chat Formatter (`#formatview`)** | Not present on Phone Desk. | Formats Five9 raw transcripts (`#raw`) with speaker labels (`#label`, `#customer`, `#agent`, `#opening-speaker`), optional timestamps (`#timestamps`, default off), and chat termination tags (`#system`, default on). |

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
| `Rise Up Lending` | `(855) 609-7473` | — | — | — |
| `River Valley` | `(833) 987-4837` | — | — | — |

### Tools & Dynamic Form Input IDs / Bindings

- **Bank Lookup (`#bankview`)**: `validateRoutingNumber()` ABA checksum/prefix validation + offline mock sample lookup (`BANK OF AMERICA, N.A.`, `121000358`, `November 2018`).
- **Bank Directory (`#bankdirview`)**: Searchable `US_BANK_CS_DIRECTORY` (`filterBankCsDirectory`, `renderBankCsDirectory`, `updateBankDirectoryPillCounts`) with category filter pills and 1-click phone copy.
- **Phone Desk Brand Directory (`#brandsview`)**: `renderBrandCards()` displays SVG logo, Customer Service, Fraud Dept, Collections numbers, and Mailing Address with 1-click Copy buttons.
- **Chat Desk Pay Off Script (`#pay-view`)**:
  - `#pay-brand` -> `{Brand Name}`, `#pay-phone` -> `{Customer Care Phone}`
  - `#pay-name` -> `{Customer Name}`
  - `#pay-amount` -> `{Payoff Amount}` & `PIF Amount`
  - `#pay-lastfour` -> `{Account Last 4}` (Stage 1 & Stage 3)
  - `#pay-date` -> `{Payment Date}` (`MM/DD/YY`) & `PIF Processing Date`
  - `#pay-authdate` -> `{Customer Consent Date}` (`MM/DD/YY`) & `PAY IN FULL` request date
  - Notation-only: `#pay-method`, `#pay-disclosure` (default `Y`), `#pay-fees`, `#pay-pending` (default `NA`), `#pay-authemail` (default `Y`), `#pay-epicamount`, `#pay-originterest`
- **Chat Desk PIF Quote (`#quote-view`)**: `#quote-amount`, `#quote-date`, `#quote-decision`, `#quote-pending` (default `NA`) -> `#quote-output`, `#quote-notation-output`.
- **Chat Desk Top Up's (`#top-up-view`)**:
  - Group A (`#tu-part1-text`, `.script-apr-highlight` on APR): `#tu-orig-principal`, `#tu-topup-amount`, `#tu-total-new-loan` (auto-calculates `Original Principal + Top-Up Amount` via `syncTopUpTotalNewLoan()` unless manually overridden), `#tu-regular-payment`, `#tu-first-pay-date` (`MM/DD/YYYY`), `#tu-pif-first-date`, `#tu-apr`, `#tu-term-months`.
  - Group B (`TOP UP - Agent Portal` in `#tu-notation-output`): `#tu-terms-read`, `#tu-esigned`, `#tu-followup-time` (`08:00PM`, `10:00PM`, `11:00PM`).
- **Other Chat Desk Scripts**: `#loan-transfer-view` (`lt-*` -> `LOAN TRANSFER`), `#loan-origination-view` (`lo-*` -> `LOAN ORIGINATION`), `#rescind-view` (`rescind-*` -> `RESCIND PROCESSED`).

---

## 6. Completed Milestones & Next Steps

- **Completed & Verified on `main` (`bc383cd`)**:
  - Unified `feature/chat-desk-pif-notation` (`b44bb5e`) and `6ae7d83` cleanly onto `main` with zero remaining merge conflicts.
  - Chat Desk Pay Off Script Stage 2 (Verbal Consent) and Stage 3 (Follow-up & Contact) updated exclusively for Chat Desk while preserving Phone Desk scripts.
  - All 5 Chat Desk canned script workflows (`Payoff / PIF`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`), 4-slot Chat Sessions, docked Active Brand styling + SVG badges, Bank Lookup, Bank Directory, and Phone Desk Brand Directory verified with **75/75** passing tests (`node --test`).
- **Next Steps**:
  - Delete stale local/remote feature branch (`feature/chat-desk-pif-notation`) if no longer needed, and verify Vercel Production deployment status (`Ready`) on `https://jp-workspace.vercel.app`.
  - Use fresh `feature/<descriptive-name>` branches off `origin/main` for all future enhancements.
