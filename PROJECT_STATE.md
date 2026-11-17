# JP Workspace — Project State & Architecture Handover

Updated on `2026-11-17` following the merge of `feature/chat-desk-pif-notation` (`b44bb5e`) into `main` (`6ae7d83`).

---

## 1. Current Git & Deployment State

- **Active Checked-Out Branch**: `main` (mid-merge commit state unifying `6ae7d83` `updated the chat desk script PIF` and `feature/chat-desk-pif-notation` `b44bb5e` `added top up notes`, ready to stage/commit and push to `origin/main`).
- **Resolved Merge Conflicts**:
  - `app.js`: Retained `payoffQuestion(lastFour)` (Stage 1 Account Last 4 placeholder/digits) and all `feature/chat-desk-pif-notation` modules while preserving the revised Chat Desk Stage 2 (`consent`) and Stage 3 (`followup`) templates from `6ae7d83`.
  - `test/workspace-regression.test.cjs`: Preserved all 75 regression tests across both branches, including the Chat Desk Stage 2 & Stage 3 template test and `Top Up's` test.
- **Merged `feature/chat-desk-pif-notation` Assets & Modules Now on `main`**:
  - `assets/brands/*.svg` (8 brand SVG logos)
  - `index.html`, `style.css`, `app.js`, `test/bank-lookup.browser.cjs`, `test/workspace-regression.test.cjs`
- **Deployment Target**:
  - Vercel (`vercel.json`) with zero build step (`Framework: Other`, static root `.`) and Node.js ESM serverless counter endpoint (`api/usage.mjs` backed by Upstash Redis `KV_REST_API_URL` / `KV_REST_API_TOKEN`).
- **Next Git Action**:
  - Stage all resolved merge files (and `PROJECT_STATE.md` if desired), complete `git commit`, and push `main` to `origin/main` (upon user approval).

---

## 2. Architecture & File Map

Pure vanilla HTML5 / CSS3 / JavaScript (zero frameworks, zero bundlers, zero runtime `npm` dependencies).

| File / Directory | Responsibility |
| --- | --- |
| `index.html` | Single-page workstation shell: top bar (`Home`, `Phone Desk`, `Chat Desk`, `Bank Lookup`, `Bank Directory`), Phone/Chat subnavs (`#subnav-phone`, `#subnav-chat`), Chat Desk 4-slot session bar (`#chat-session-bar`), and all workspace views (`#homeview`, `#formatview`, `#notesview`, `#faqview`, `#payoffview`, `#brandsview`, `#payrollview`, `#bankview`, `#bankdirview`). |
| `app.js` | Core application logic: 8 brand presets + hex tokens + SVG logos, `payoffQuestion()`, `makeQuote()`, `makePayoff()`, `generatePifQuoteNote()`, `generatePifNote()`, Chat Desk canned scripts (`Payoff / PIF`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`), 4-slot Chat Session persistence (`jp_workspace_chat_slots_v1`), Five9 Chat Formatter, Payroll Deposit Finder, EPIC Notes, FAQs, Bank Directory (`US_BANK_CS_DIRECTORY`), Brand Directory, and `module.exports` for Node unit tests. |
| `style.css` | Light/dark theme tokens (`:root`, `:root[data-theme="dark"]`), Raycast-style staged prompter layout, docked brand controls, `.script-apr-highlight` pill, Brand Directory cards, Bank Directory layout, and responsive rules. |
| `assets/brands/*.svg` | Official SVG logos for all 8 lending brands (`minto-money.svg`, `birch-lending.svg`, `three-sticks.svg`, `willow-lake.svg`, `deer-creek.svg`, `desert-ridge.svg`, `rise-up.svg`, `river-valley.svg`). |
| `bank-lookup-service.js` / `bank-lookup-ui.js` / `bank-lookup.css` | Mock ABA routing lookup service and UI module (`#bankview`). |
| `api/usage.mjs` | Vercel serverless function for visitor & tool usage counters via Upstash Redis REST API. |
| `test/bank-lookup.test.cjs` | Unit/UI tests for ABA validation, mock routing lookup, history routing, and command palette dispatch. |
| `test/workspace-regression.test.cjs` | VM-sandboxed regression suite for `app.js`, `index.html`, and `style.css`. |
| `test/bank-lookup.browser.cjs` | Puppeteer browser verification script (do not run unless explicitly requested). |

**Test Execution**:
```powershell
node -c app.js
node --test test/bank-lookup.test.cjs test/workspace-regression.test.cjs
```
Latest verified run on unified `main`: **75 passed, 0 failed, 0 skipped**.

---

## 3. Desk Separation Rules (Phone Desk vs. Chat Desk)

Desk state is controlled by `currentDesk` (`'phone'` | `'chat'`), `setDesk()`, and `showSection(section)` in `app.js`.

| Aspect | Phone Desk (`currentDesk === 'phone'`) | Chat Desk (`currentDesk === 'chat'`) |
| --- | --- | --- |
| **Subnav (`#subnav-phone` / `#subnav-chat`)** | `EPIC Notes` (`#notesview`), `FAQs` (`#faqview`), `Brand Directory (8)` (`#brandsview`), `Payroll Deposit Finder` (`#payrollview`). | `Five9 Chat Formatter` (`#formatview`), `Script/Canned Response & Epic Notes` (`#payoffview`). |
| **Payoff / PIF Workflow** | Uses `EPIC Notes` (`#notesview`) template `note-pay-in-full` (`PAY IN FULL`) and `note-pif-quote` (`PIF QUOTE`). Does **not** render Chat Desk Stage 1–3 consent scripts. | Uses `#payoffview` with `#chat-canned-select` (`Payoff / PIF Scripts`, `Loan Transfers`, `Loan Originations`, `Rescind`, `Top Up's`) and `#payoff-mode-switcher` (`#quote-tab` / `#pay-tab`). |
| **Pay Off Script (Stages 1–3)** | **Not used on Phone Desk.** Never bleed Chat Desk Stage 1–3 wording changes into Phone Desk EPIC Notes (`note-pay-in-full`). | Generated by `makePayoff()` + `payoffQuestion(lastFour)` in `app.js` and rendered into `#pay-view`:<br>• **Stage 1 (`question`, `#question-prompt-text`)**: `Alright, will you be using your checking account information on file ending in ${digits} to make the payment?`<br>• **Stage 2 (`consent`, `#consent-prompt-text`)**: `${customer}, your request to pay this loan in full will be processed today in the amount of ${money}. Please be advised that processing may take 1-2 business days to be reflected in your bank account. Once this payment has been posted successfully, this account will be paid in full, and you will receive an email notification.`<br>• **Stage 3 (`followup`, `#followup-prompt-text`)**: `You, ${customer}, have agreed to make a payment to ${brand} in the amount of ${money} on ${payment} via your bank account ending in ${lastFour}. You are authorizing this transaction on ${authorization}. Do you agree to this payment? (Say yes.) If you have any additional questions, please contact our customer care team at ${String(phone).trim()}.` |
| **Pay in Full EpicLoan Notation** | Built inside Phone Desk `#notesview`. | Built live inside `#pay-view` (`#payoff-notation-output`, `updatePayoffNotation()`), reusing `#pay-authdate`, `#pay-date`, and `#pay-amount`, plus notation-only inputs (`#pay-method`, `#pay-disclosure`, `#pay-fees`, `#pay-pending`, `#pay-authemail`). Formatted via `formatNotationWithTitle('PAY IN FULL', ...)`. |

**Strict Isolation Rule**: Any edits to `makePayoff()`, `#consent-prompt-text`, or `#followup-prompt-text` affect Chat Desk's `#pay-view` only; Phone Desk's `note-pay-in-full`, `note-pif-quote`, and `generatePifNote()` must remain untouched unless Phone Desk is explicitly requested.

---

## 4. Brand Presets & Dynamic Fields

### Configured Lending Brands (`defaultBrandPhones` / `payoffBrands`)

| Brand Name (`#pay-brand`) | Default Customer Care Phone (`#pay-phone`) |
| --- | --- |
| `Minto Money` | `(844) 456-4686` |
| `Birch Lending` | `(833) 742-4724` |
| `Three Sticks Lending` | `(844) 328-1024` |
| `Willow Lake Lending` | `(855) 857-5253` |
| `Deer Creek Lending` | `(877) 522-3337` |
| `Desert Ridge Lending` | `(877) 380-3778` |
| `Rise Up Lending` | `(855) 609-7473` |
| `River Valley` | `(833) 987-4837` |

### Dynamic Form Input IDs & Bindings (`#payoffview`)

- **Shared / PIF Quote (`#quote-view`)**: `#pay-brand`, `#quote-amount`, `#quote-date`, `#quote-decision`, `#quote-pending` -> `#quote-output`, `#quote-notation-output`.
- **Chat Desk Pay Off Script & Notation (`#pay-view`)**:
  - `#pay-name` -> `{Customer Name}`
  - `#pay-amount` -> `{Payoff Amount}` & `PIF Amount`
  - `#pay-lastfour` -> `{Account Last 4}` (`^\d{4}$`, used in Stage 1 and Stage 3)
  - `#pay-authdate` -> `{Customer Consent Date}` (`MM/DD/YY`) & `PAY IN FULL` request date
  - `#pay-date` -> `{Payment Date}` (`MM/DD/YY`, suggested next U.S. business day) & `PIF Processing Date`
  - `#pay-phone` -> `{Customer Care Phone}`
  - Notation-only: `#pay-method`, `#pay-disclosure`, `#pay-fees`, `#pay-pending`, `#pay-authemail`
  - Outputs: `#question-prompt-text`, `#consent-prompt-text`, `#followup-prompt-text`, `#pay-output`, `#payoff-notation-output`.
- **Additional Chat Desk Script Views**:
  - `#loan-transfer-view` (`lt-*` -> `LOAN TRANSFER`)
  - `#loan-origination-view` (`lo-*` -> `LOAN ORIGINATION`)
  - `#rescind-view` (`rescind-*` -> `RESCIND PROCESSED`)
  - `#top-up-view` (`tu-*` -> `TOP UP - Agent Portal`)

---

## 5. Completed vs. Pending Work

- **Completed & Verified on Unified `main`**:
  - Merged `feature/chat-desk-pif-notation` (`b44bb5e`) into `main` (`6ae7d83`) with zero remaining conflict markers.
  - Preserved all `feature/chat-desk-pif-notation` features (Bank Directory, Brand Directory with Customer Service / Fraud Dept / Collections / Mailing Addresses & DBA names, 4-Slot Chat Sessions, Loan Transfers, Loan Originations, Rescind, Top Up's, Stage 1 APR pill, Stage 1 Account Last 4) alongside Chat Desk's revised Stage 2 & Stage 3 Pay Off Script wording.
  - Full unit/regression test suite passes (**75/75**).
- **Pending**:
  - User to review `git status` / `git diff`, complete the merge commit on `main`, and push to `origin/main`.
