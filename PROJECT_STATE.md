# JP Workspace - Project State & Architecture Handover

Last verified: `2026-11-20` on `main` (**102/102** unit tests passing; merged from `feature/rescind-pending-dropdown`).

---

## 1. Current Git & Deployment State

- **Single Source of Truth**: `main` is the unified source of truth, containing all features merged from `feature/chat-desk-pif-notation` (`b44bb5e`) plus the revised Chat Desk Pay Off Script wording (`6ae7d83`), and deploys directly to Vercel Production (`https://jp-workspace.vercel.app`) via `vercel.json` (zero-build static root `.` + Node.js ESM `api/usage.mjs`).
- **Git Snapshot**:
  - `main` == `origin/main` (`62b12f5`, includes merged `feature/font-switcher`, `feature/social-og-image`, and `6790202`).
  - Active feature branch: `feature/chat-skip-payment` (adds Chat Desk `Skip Payment` courtesy script and `SKIP PAYMENT` EpicLoan notation).
  - `git log -n 3` (main):
    - `7e28a20` - `updated project md`
    - `bc383cd` - `Merge feature/chat-desk-pif-notation into main with updated Chat Desk PIF script`
    - `6ae7d83` - `updated the chat desk script PIF`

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
| `app.js` | Core application logic: 8 brand presets + hex tokens + SVG logos (`brandQuickRefData`, `defaultBrandPhones`), `payoffQuestion()`, `makeQuote()`, `makePayoff()`, `generatePifQuoteNote()`, `generatePifNote()`, Chat Desk canned scripts (`Payoff / PIF`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`, `Follow Up Times / Numbers`), 4-slot Chat Session persistence (`jp_workspace_chat_slots_v1`), Five9 Chat Formatter, Payroll Deposit Finder, EPIC Notes (`epicNotesData`), FAQs, Phone Desk Brand Directory (`renderBrandCards`), Bank Directory (`US_BANK_CS_DIRECTORY`), desk/section routing (`setDesk`, `showSection`, `routeTo`), and `module.exports` for Node unit tests. |
| `index.html` | Single-page workstation shell: top navigation (`Home`, `Phone Desk`, `Chat Desk`, `Bank Lookup`, `Bank Directory`), Phone/Chat subnavs (`#subnav-phone`, `#subnav-chat`), 4-slot Chat Session bar (`#chat-session-bar`), and workspace views (`#homeview`, `#formatview`, `#notesview`, `#faqview`, `#payoffview`, `#brandsview`, `#payrollview`, `#worksheetview`, `#bankview`, `#bankdirview`). |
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
(`node --test` executes `test/bank-lookup.test.cjs` and `test/workspace-regression.test.cjs`; latest verified result: **93 passed, 0 failed** for the unit suites. Node also picks up the optional `test/bank-lookup.browser.cjs`, which fails with `Cannot find module 'puppeteer'` when Puppeteer is not installed; pre-existing and unrelated to app code.)

---

## 4. Desk Separation Rules (Phone Desk vs. Chat Desk)

Desk routing is governed by `currentDesk` (`'phone'` | `'chat'`), `setDesk()`, and `showSection(section)` in `app.js`.

| Aspect | Phone Desk (`currentDesk === 'phone'`) | Chat Desk (`currentDesk === 'chat'`) |
| --- | --- | --- |
| **Subnav & Views** | `EPIC Notes` (`#notesview`), `FAQs` (`#faqview`), `Brand Directory (8)` (`#brandsview`), `Payroll Deposit Finder` (`#payrollview`), `Five9 Worksheet` (`#worksheetview`). | `Script/Canned Response & Epic Notes` (`#payoffview`, default on switch), `Five9 Chat Formatter` (`#formatview`). |
| **Payoff / PIF Workflow** | Uses `EPIC Notes` (`#notesview`) template `note-pay-in-full` (`PAY IN FULL`) and `note-pif-quote` (`PIF QUOTE`). Does **not** render Chat Desk Stage 1–3 consent scripts. | Uses `#payoffview` with `#chat-canned-select` (`Payoff / PIF Scripts`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`, `Follow Up Times / Numbers`, `Skip Payment`), `#payoff-mode-switcher` (`#quote-tab` / `#pay-tab`), and 4-slot Chat Sessions (`#chat-session-tabs`). |
| **Pay Off Script (Stages 1–3)** | **LOCKED / NOT USED ON PHONE DESK.** Never apply Chat Desk Stage 1–3 script edits to Phone Desk EPIC Notes (`note-pay-in-full`, `note-pif-quote`). | Generated by `makePayoff()` + `payoffQuestion(lastFour)` and rendered into `#pay-view`:<br>• **Stage 1 (`#question-prompt-text`)**: `Alright, will you be using your checking account information on file ending in ${digits} to make the payment?`<br>• **Stage 2 - Verbal Consent (`#consent-prompt-text`)**: `${customer}, your request to pay this loan in full will be processed today in the amount of ${money}. Please be advised that processing may take 1-2 business days to be reflected in your bank account. Once this payment has been posted successfully, this account will be paid in full, and you will receive an email notification.`<br>• **Stage 3 - Follow-up & Contact (`#followup-prompt-text`)**: `You, ${customer}, have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your bank account ending in ${lastFour}. You are authorizing this transaction on ${authorization}. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at ${String(phone).trim()}.`<br>• **Complete Combined Script**: `makePayoff().full` joins Stages 1–3 with `\n\n`; individual copy buttons (`#copy-question`, `#copy-consent`, `#copy-followup`) copy each stage cleanly. |
| **Pay in Full EpicLoan Notation** | Built inside Phone Desk `#notesview` (`note-pay-in-full`). | Built live inside `#pay-view` (`#payoff-notation-output`, `updatePayoffNotation()`), reusing `#pay-authdate`, `#pay-date`, and `#pay-amount`, plus `#pay-method`, `#pay-disclosure`, `#pay-fees`, `#pay-pending`, `#pay-authemail`, and Managed Fee Calculator (`#pay-epicamount`, `#pay-originterest`). Formatted via `formatNotationWithTitle('PAY IN FULL', ...)`. |
| **PIF Quote (`#quote-view`)** | Phone Desk uses `note-pif-quote` in `#notesview` (can hand off from `#quote-to-notes` when in Phone context). | Canned Response `#quote-view` generates quote response (`#quote-output` via `makeQuote()`) and `PIF QUOTE (PENDING AND EXISTING LOANS)` notation (`#quote-notation-output` via `generatePifQuoteNote()`), with `#btn-proceed-payoff` handoff when `Accepted`. |
| **Five9 Chat Formatter (`#formatview`)** | Not present on Phone Desk. | Formats Five9 raw transcripts (`#raw`) with speaker labels (`#label`, `#customer`, `#agent`, `#opening-speaker`), optional timestamps (`#timestamps`, default off), and chat termination tags (`#system`, default on). |
| **Five9 Worksheet (`#worksheetview`)** | Phone Desk only. Tab `#tab-phone-worksheet`, section key `worksheet`, deep links `#five9-worksheet` / `#phone-worksheet`. Defaults to **Inbound** greeting & `(wait for customer concerns)` cue, with an **Outbound** toggle mirroring Five9 step `(1/107) Customer Greeting`. | **Not present on Chat Desk.** |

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

### Tools & Dynamic Form Input IDs / Bindings

- **Bank Lookup (`#bankview`)**: `validateRoutingNumber()` ABA checksum/prefix validation + offline mock sample lookup (`BANK OF AMERICA, N.A.`, `121000358`, `November 2018`).
- **Bank Directory (`#bankdirview`)**: Searchable `US_BANK_CS_DIRECTORY` (`filterBankCsDirectory`, `renderBankCsDirectory`, `updateBankDirectoryPillCounts`) with category filter pills and 1-click phone copy.
- **Phone Desk Brand Directory (`#brandsview`)**: `renderBrandCards()` displays SVG logo, Customer Service, Fraud Dept, Collections numbers, and Mailing Address with 1-click Copy buttons.
- **Phone Desk Five9 Worksheet (`#worksheetview`)** (`// --- 9B. FIVE9 WORKSHEET (PHONE DESK) ---` in `app.js`):
  - Modes: `#ws-mode-inbound` (**Inbound (Default)**) and `#ws-mode-outbound` (**Outbound**) via `setWorksheetMode()` / `getWorksheetMode()`.
  - Variables: `#ws-agent-name` -> `(Agent's Phone Name)` (Inbound) / `(Agent Name)` (Outbound), `#ws-brand` (8 brands from `brandQuickRefData`) -> `(brand name)` / `(Company Name)`, `#ws-first-name` (`#ws-first-name-field`, Outbound only) -> `(First Name)`; rendered into `#ws-greeting-line` via `makeWorksheetGreetingHtml()` (plain text: `makeWorksheetGreeting()`, copy: `#ws-copy-greeting`).
  - Mode-specific script cues: Inbound shows `(wait for customer concerns)` in `#ws-cue`, hides `#ws-outbound-rapport`, and sets `#ws-verify-legend` to `Alright, “For security reasons I need to verify your identity first.”`; Outbound shows `Once customer is on the line:`, unhides `#ws-outbound-rapport`, and sets `#ws-verify-legend` to `“For security reasons I need to verify your identity.”`.
  - Compliance: the recording disclosure `please be advised that this call may be monitored or recorded for training purposes.` renders in `.ws-compliance` (red, AA contrast in both themes) with an sr-only "Required disclosure:" prefix.
  - Verification checklist (checkboxes only): `#ws-verify-name`, `#ws-verify-email`, `#ws-verify-phone`, `#ws-verify-ssn` -> `#ws-verify-progress` (`n/4 verified`).
  - Dispositions: 11 radios `name="ws-action"` (`FIVE9_WORKSHEET_ACTIONS`); `#ws-next` disabled until one is chosen; `handleWorksheetAction()` routes `customer-faqs` to Phone Desk `#faqview`, other branches report "step script not captured yet" in `#ws-status` (`aria-live`). `#ws-back` disabled on step 1; `#ws-finish` -> `resetFive9Worksheet()`.
  - **PII policy**: only the agent name persists (`jp_workspace_five9_ws_agent_v1`). Customer first name and verification state are never stored and are cleared by Finish; SSN/email/phone values are never entered.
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
- **Other Chat Desk Scripts**: `#loan-transfer-view` (`lt-*` -> `LOAN TRANSFER`), `#loan-origination-view` (`lo-*` -> `LOAN ORIGINATION`), `#rescind-view` (`rescind-*` -> `RESCIND PROCESSED`), `#follow-up-view` (`fu-time`, `fu-numbers`, `fu-details` -> `FOLLOW UP TIMES / NUMBERS`), `#skip-payment-view` (`sp-*` -> Skip Payment Courtesy Script & `SKIP PAYMENT`).

---

## 6. Completed Milestones & Next Steps

- **Completed & Merged from `feature/rescind-pending-dropdown` into `main`**:
  - Converted Phone Desk `RESCIND PENDING` (`note-rescind-pending`) `(Insert Communications Method Email or SMS)` into a `<select>` dropdown (`SMS`, `CHAT`, `EMAIL`) via `NOTE_CUSTOM_DROPDOWNS`.
  - Added Chat Desk `Pending Payment + Pay in Full Payment Disclosure` (`pending-pif`, `#pending-pif-view`) with Stage 1, Stage 2 (`ACH/Debit Payment Disclosure`), combined disclosure output, `MM/DD/YY` dates, Active Brand DBA/phone sync, and 4-slot Chat Session isolation (**102/102** passing unit tests).

- **Completed & Merged from `feature/settlement-fields` into `main`**:
  - Updated Phone Desk `CUSTOMER REQUESTED SETTLEMENT` (`note-customer-requested-settlement`) with `Reason for Settlement`, `Settlement Offer ($)`, and a `Yes` / `No` supervisor review dropdown (`#dyn-field-2`).
  - Updated Phone Desk `CLIENT BANKING INFO. - NOT UNIQUE` (`note-client-banking-not-unique`) to render 5 independent fields (`Loan Number sharing the bank account info.`, `Brief Description of the Investigation`, and 3 separate `Y/N` toggles).
  - Updated Phone Desk `CLIENT CELL PHONE # - NOT UNIQUE` (`note-client-cell-not-unique`) to include `Brief Description of the Investigation` alongside loan number, alternate phone number, and `Y/N` supervisor approval.
  - Updated `PAY IN FULL` notations across both Phone Desk and Chat Desk (`generatePifNote`, `note-pay-in-full`) to `Customer requested to Pay in Full on:` and added conditional `If Payment Method is Debit Card:` verification dropdowns (`#note-debit-checks-wrap` / `#note-dc-dispute` / `#note-ach-policy` and `#pay-debit-checks-wrap` / `#pay-dc-dispute` / `#pay-ach-policy` with 4-slot Chat Session isolation) (**100/100** passing unit tests).

- **Completed & Merged from `feature/additional-notes` into `main`**:
  - Added Phone Desk `ADDITIONAL NOTES` (`note-additional-notes`) under the new `Others` category (`Others (1)` filter chip and `Others (1)` optgroup in `#notes-template-select`, bringing active templates to 50 and total `epicNotesData` to 63).
  - Implemented 9 selectable checklist items (`VQ'S & VBT done by the prev representative`, `Cx's name can be found under the transaction history`, `Verbally verified the last 4 digits of the account`, `Verified cx's DD & other info's through 3WC`, `Routing # verified through google.com`, `T&C read by the last representative`, `Bank is a joint account`, `Cx's payroll name is:` with name input, and `1 DD approved by Sup:` with supervisor name input) outputting only checked lines under `ADDITIONAL NOTES` (**96/96** passing unit tests).

- **Completed & Merged from `feature/chat-skip-payment` into `main`**:
  - Added Chat Desk `Skip Payment - Courtesy Script & Notation` (`#skip-payment-view`, `skip-payment`) generating both the customer courtesy script (`makeSkipPaymentScript()`) and `SKIP PAYMENT` EpicLoan notation (`makeSkipPaymentNotation()`), with Quick Filters (`All (7)`), brand phone auto-sync (`#sp-phone`), blocker banners, and 4-slot session isolation.
  - Added Phone Desk EPIC Notes Managed Fee quick options: dynamic `(Insert Amount of Fees Managed $XXX.XX)` inputs (such as `RESCHEDULE PAYMENT`) normalize `NA` without forcing `$NA` and provide a quick `NA` toggle button alongside dollar formatting; Phone Desk `PAY IN FULL` `#note-managedfees` keeps free-text input plus a quick `No amendments were necessary` toggle button (`#note-managedfees-no-amendments`).
  - Standardized all notation date outputs across Phone Desk and Chat Desk (`updateDynamicNote`, `formatNoteDate`, `generatePifQuoteNote`, `formatSkipPaymentDate`) to `MM/DD/YY` with calendar and leap-year validation.
  - Added auto-calculation and instructions for Skip Payment **Final Payment Amount ($)** (`calculateSkipFinalPayment`, `syncSkipPaymentFinalAmount`) on both Chat Desk (`#sp-last-reg-amount` + `#sp-next-amount` -> `#sp-final-amount` with 4-slot isolation) and Phone Desk `note-skip-payment` (`#skip-note-last-reg` + `#skip-note-next-amt` -> `Total of Final Payment ($XXX.XX)`) (**95/95** passing unit tests).

- **Completed & Verified on `main` (`bc383cd`)**:
  - Unified `feature/chat-desk-pif-notation` (`b44bb5e`) and `6ae7d83` cleanly onto `main` with zero remaining merge conflicts.
  - Chat Desk Pay Off Script Stage 2 (Verbal Consent) and Stage 3 (Follow-up & Contact) updated exclusively for Chat Desk while preserving Phone Desk scripts.
  - All 5 Chat Desk canned script workflows (`Payoff / PIF`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`), 4-slot Chat Sessions, docked Active Brand styling + SVG badges, Bank Lookup, Bank Directory, and Phone Desk Brand Directory verified with **75/75** passing tests (`node --test`).
- **Completed & Merged from `feature/font-switcher` into `main`**:
  - Extended Phone Desk Five9 Worksheet (`#worksheetview`) with Steps 2 to 5 (`(2/108) Verification by Text` with 15 manual-verification stores and `(Mr/Mrs Customers Name)`, `(3/108) Initial Loan Verification Questions`, `(4/108) Bank Account Verification` with `(Bank Name)`, and `(5/108) Direct Deposits` with Papercheck note), step tab navigation (`#ws-step-tabs`), forward/back navigation (`stepBackWorksheet()`), and `91/91` passing unit tests.
  - Grouped the topbar 5-palette color theme switcher (`#palette-select`: `Coral & Slate`, `Rose Quartz (Pink)`, `Ocean Sapphire`, `Emerald Sage`, `Royal Amethyst`) and 3-font switcher (`#font-select`: `Default Sans`, `Arial`, `Times New Roman`) into a compact Style popover menu (`#customize-toggle` / `#customize-popover`) in `.topbar-right` beside `#theme-toggle`, fixed single-line ellipsis truncation on `.command-trigger`, preserved WCAG AA contrast across light/dark modes, and persisted both in `localStorage` (`jp-workspace.palette.v1`, `jp-workspace.font.v1`).
- **Completed & Merged from `feature/social-og-image` into `main`**:
  - Added official `1200x630` social share image (`og-image.svg` + rendered `og-image.png`) and Open Graph / Twitter Card meta tags (`og:image`, `og:title`, `og:description`, `twitter:card=summary_large_image`) in `index.html` with regression verification (**88/88** unit tests passing).
- **Completed & Merged from `feature/fix-boot-screen-flash` into `main` (`6790202`)**:
  - Eliminated Frame 0 homepage flash before `#workspace-boot-screen` renders by removing initial `hidden` from `#workspace-boot-screen` in `index.html`, and replaced inline `style="width: 25%"` on `#boot-progress-fill` with CSP-compliant `data-stage="0..3"` CSS rules (`style.css` + `app.js`).
- **Completed & Merged from `feature/chat-follow-up-ui-polish` into `main` (`9c5e826`)**:
  - Polished Chat Desk `Follow Up Times / Numbers` (`#follow-up-view`) UI/UX: replaced the native `<datalist id="fu-numbers-list">` input with clean `<select class="config-select dynamic-select">` dropdowns for both `#fu-time` and `#fu-numbers` (inline `*` required stars inside labels), styled `.form-group textarea` (`#fu-details`) to match design tokens, and kept `Optional` label/hint parity.
  - Upgraded the Homepage (`#homeview`) with a fresh-visit Raycast workstation boot screen (`#workspace-boot-screen`, `sessionStorage`-gated, ~3.1s cadence, `Skip Intro (Esc)` and `Replay Intro`), an interactive 3-mode hero preview (`#home-interactive-demo`), an interactive "Why John Paul built JP Workspace" journey (`#story-chapters` 4-chapter switcher + `#story-compare-card` Before/With JP workflow toggle), and a unified sleek geometric JP vector monogram across `favicon.svg` and all 3 `.brand-badge` lockups (**87/87** unit tests passing).
- **Completed & Merged from `feature/phone-desk-five9-worksheet` into `main` (`1e720d9`)**:
  - Phone Desk Five9 Worksheet step 1 (`Customer Greeting`) with Inbound default + Outbound toggle, Chat Desk `Follow Up Times / Numbers` notation (`#follow-up-view`) with `Enter More Details` field box, Phone Desk EPIC Notes full-width browse layout + Quick Launch pills (`#notes-quick-picks`, `#notes-browse-count`), Chat Desk defaulting to `Script/Canned Response & Epic Notes` (`#payoffview`) on switch, unified compact command headers with collapsible `Quick Filters` across both Chat Desk and Phone Desk (`#notesview`, `#faqview`) + docked `.subnav-meta` presence indicator (`#tool-activity`), added Phone Desk Customer FAQs (`faq-installment-loan`, `faq-verify`, `faq-already-approved`, `faq-storing-customer-info`, and `faq-qualifications`, 23 total), and em-dash (`\u2014`) removal across website source files and docs with a regression test guard (86/86 unit tests passing).
- **Next Steps**:
  - Capture remaining Five9 worksheet steps (6-108 and disposition branches) and add them as data entries.
  - Visually verify `#five9-worksheet` in light/dark at 1440/390/320 widths, then commit and merge into an up-to-date `main` (with user approval).
  - Delete stale local/remote feature branch (`feature/chat-desk-pif-notation`) if no longer needed, and verify Vercel Production deployment status (`Ready`) on `https://jp-workspace.vercel.app`.
  - Use fresh `feature/<descriptive-name>` branches off `origin/main` for all future enhancements.
