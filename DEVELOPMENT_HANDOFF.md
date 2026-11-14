# JP Workspace — Development Handoff & State Preservation

> **ATTENTION NEXT AGENT / SESSION**:
> Read this document completely before modifying any code or running development commands.
> An in-progress Raycast-inspired UI redesign was underway when this session ended.
> Do **NOT** reset, discard, or overwrite working directory changes without user approval.

---

## 1. Project Purpose & Architecture

* **Purpose**: JP Workspace is a client-side agent productivity suite created by John Paul Lacaron for Five9 chat and phone representatives. It eliminates repetitive work for chat transcript formatting, payoff calculations, call authorizations, and DecisionLogic payroll deposit lookups.
* **Frontend Tech Stack**: Strict vanilla JavaScript (`app.js`), semantic HTML5 (`index.html`), custom CSS (`style.css`). Zero build steps, zero external frameworks (no React/Vue/Tailwind), zero external animation libraries.
* **Backend / API**: Node.js ESM serverless route (`api/usage.mjs`) deployed on Vercel (`vercel.json`, `Framework: Other`, `Output: .`).
* **Telemetry & Counters**: Upstash Redis REST API (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) for live presence and deduplicated copy counts.
* **Security**: All customer financial and personal details are processed 100% locally in the browser tab.

---

## 2. Current Git State & Modified Files

* **Active Git Repository**: `C:\Users\MintoPH15\Documents\JP-Workspace\JP-Workspace`
* **Current Branch**: `redesign/raycast-desks` (branched from `main`)
* **Latest Base Commit**: `a44bf33` (*chore: configure project development rules*)
* **Remote Tracking**: `origin/main` (`https://github.com/MeisterWalker/JP-Workspace.git`)
* **Working Tree State**: **3 modified files saved to disk (UNSTAGED)**:
  - `app.js` (+1497 / -484 lines): Updated desk navigation, command palette controller, brand directory renderer, while preserving calculation logic.
  - `index.html` (+748 / -38 lines): Raycast header, Phone Desk & Chat Desk sub-navs, command palette modal, bottom status bar, and backward-compatibility hooks.
  - `style.css` (+1244 / -66 lines): Raycast tokens (obsidian/carbon dark, porcelain light, coral accent), segmented controls, command modal, split workbench.

---

## 3. Tool Inventory & Implementation Status

| Tool | Status | Purpose & Notes |
| :--- | :---: | :--- |
| **Phone Desk Notes & Interest Adjustment** | `IMPLEMENTED` / `VERIFIED` | Generates 9-line PAY IN FULL notation for EpicLoan with live integer cents difference calculator, automatic PIF interest adjustment assistant (`$104.91 - $96.17= Y $8.74`), explicit confirmation toggle, dedicated fee copy button, 1-click full note copy, and extensible template architecture. 100% verified with automated tests and headless Chrome screenshots. |
| **Five9 Chat Formatter** | `IMPLEMENTED` / `VERIFIED` | Parsing algorithms preserved. Split workbench layout verified in browser. |
| **PIF Quote** | `IMPLEMENTED` / `VERIFIED` | Date and currency calculation logic preserved. Embedded in dual-desk layout; verified in browser. |
| **Canned Payoff Responses (Chat Desk)** | `IMPLEMENTED` / `VERIFIED` | Retained exclusively on Chat Desk for chat representatives. Authorization script calculation logic preserved internally. |
| **Brand Directory (8 lines)** | `IMPLEMENTED` / `VERIFIED` | Dynamic 8-card grid renderer; click-to-copy verified in browser. |
| **Payroll Deposit Finder** | `IMPLEMENTED` / `VERIFIED` | DecisionLogic multiline parsing & paycheck averager preserved. Split workbench verified in browser. |
| **Upstash Redis Analytics** | `IMPLEMENTED` / `PRESERVED` | Telemetry functions (`JPUsage`) preserved and wired to topbar & status bar; customer notation data strictly excluded from telemetry. |
| **Ctrl+K Command Palette** | `IMPLEMENTED` / `VERIFIED` | Modal markup, CSS, and keyboard handler implemented. Escape closes without data loss; includes direct shortcut to Phone Notes. |
| **Workspace Persistence** | `IMPLEMENTED` / `VERIFIED` | `localStorage` key `jp-workspace.desk.v1` implemented; deep hash routing fallback verified. |

---

## 4. Approved Redesign Specifications & Requirements

The following requirements were explicitly approved by the user and **MUST** be respected:

1. **Two Primary Workspaces**:
   - **📞 Phone Desk**: Geared for active phone reps. Prioritizes Notes (EpicLoan notation generator with PAY IN FULL template and live Processing Amount Difference calculator), PIF Quote, Brand Directory (all 8 routing numbers with 1-click copy), and Payroll Deposit Finder.
   - **💬 Chat Desk**: Geared for Five9 queue reps. Prioritizes Five9 Chat Formatter (split-panel workbench, speaker detection chips), Canned Payoff Responses, and Payroll Deposit Finder.
2. **Shared Tools Architecture**:
   - PIF Quote, Pay Off, and Payroll Deposit Finder must be accessible from both desks without duplicating mathematical or parsing logic.
3. **Raycast-Inspired Visual Identity**:
   - Bespoke JP Workspace aesthetic (obsidian slate dark `#0c0d10`, clean porcelain light `#f8fafc`, vibrant electric coral accent `#f05638`).
   - Clean neo-grotesque sans for UI (`system-ui`), crisp monospace (`ui-monospace`, `SF Mono`, `Consolas`) for inputs/transcripts/amounts.
   - Tactile keyboard badges (`<kbd>`) for productivity cues.
4. **Fast Workflows**:
   - 1-click paste and copy buttons.
   - Stage-by-stage copy buttons for phone scripts.
   - Split-panel layouts for Chat Formatter and Payroll Finder where screen width permits (responsive wrap on mobile).
5. **Command Palette (`Ctrl+K`)**:
   - Quick search modal to jump to any tool, brand number, or theme toggle.
   - **CRITICAL SAFEGUARD**: `Esc` must **NEVER** delete user inputs or clear forms. It only closes the command modal or overlays.
6. **Persistence**:
   - Remember last selected desk in `localStorage` (`jp-workspace.desk.v1`).
   - Remember theme in `localStorage` (`jp-workspace.theme.v1`).
   - Remember edited brand phones in `localStorage` (`jp-workspace.brand-phones.v2`).
7. **Strict Engineering Safeguards**:
   - Pure vanilla JavaScript, HTML5, and CSS only. No frameworks or bundlers.
   - Guarantee mathematical accuracy for all financial dates and calculations.
   - Never push to GitHub or deploy to Vercel without user approval.

---

## 5. Rules & Customization Context

* **Global Antigravity Rules**: `C:\Users\MintoPH15\.gemini\config\GEMINI.md`
  - Defines global skill discovery, selective loading, data protection, and reporting standards across all projects. Completely isolated outside Git.
* **Global Skills Manifest**: `C:\Users\MintoPH15\.gemini\config\skills.json`
* **Global Skills Directory**: `C:\Users\MintoPH15\.gemini\config\skills` (Junction to `C:\Users\MintoPH15\.agents\skills`)
  - 13 skills installed: `agent-browser`, `design-taste-frontend`, `find-skills`, `frontend-design`, `gsap-core`, `gsap-frameworks`, `gsap-performance`, `gsap-plugins`, `gsap-react`, `gsap-scrolltrigger`, `gsap-timeline`, `gsap-utils`, `web-design-guidelines`.
* **Project Rules**: `C:\Users\MintoPH15\Documents\JP-Workspace\JP-Workspace\GEMINI.md`
  - Enforces vanilla web stack, financial accuracy, Vercel/Redis compatibility, data privacy, and Git tracking.

---

## 6. Known Risks & Next Implementation Steps

### Known Risks to Watch For:
* **DOM Selector Mappings**: Verify that all event listener queries in `app.js` match IDs in `index.html`.
* **CSS Scoping**: Ensure the split workbench height and prompter cards render cleanly across standard laptop displays (1366x768 to 1920x1080) and mobile viewports.
* **Esc Key Event Handling**: Double-check that pressing `Esc` inside an active textarea does not trigger unexpected window-level cancellations.

### Implementation & Verification Status:
1. **Phone Desk Notes & Automatic PIF Interest Adjustment**: Fully implemented and verified.
   - Calculates `Processing Difference = EpicLoan Processing Amount - Today's PIF Quote`.
   - Calculates `Adjusted Interest Fee = Original EpicLoan Interest Fee - Processing Difference`.
   - Produces character-exact notation format: `[Original Interest Fee] - [Adjusted Interest Fee]= Y [Processing Difference]` (e.g. `$104.91 - $96.17= Y $8.74`).
   - Requires explicit agent confirmation via "Confirm & Apply to Note" before populating the `Managed Fee(s)` field in the complete PAY IN FULL notation.
   - Dedicated "Copy Fee Notation" button and "Clear Fee" reset button.
   - Edge case handling for non-numeric, zero, negative, and exceeding differences.
   - Verified via unit test suite (`test_interest_calc.cjs`) and Chrome headless screenshots (`notes_interest_adj.png`, `notes_interest_adj_active.png`).
2. **Raycast Redesign & Desks**:
   - Phone Desk & Chat Desk workspace routing fully functional.
   - Command Palette (`Ctrl+K`) operational with non-destructive `Esc` handling.
   - Zero framework dependencies; pure vanilla HTML5/CSS/JS.
   - Deployment gate strictly respected (no commits, pushes, or deployments without user permission).

3. **Homepage Preservation & Introduction Enhancement** *(completed session 4–5)*:
   - Original homepage identity restored from Git commit `a44bf33`.
   - `#homeview` section fully populated with:
     - **Hero section**: Two-column layout — headline "Practical tools for every agent." + CTA buttons left; illustrative Five9 formatter preview card (`home-example`) right.
     - **Primary Workspaces** (`#workspace-destinations`): Phone Desk card + Chat Desk card, each with tool chips and `Open` CTA buttons (`#home-open-phone`, `#home-open-chat`).
     - **Tool Shortcuts** (`.home-shortcuts`): 5 quick-access buttons for Notes, Chat Formatter, PIF Quote, Brand Directory, Payroll Finder.
     - **"Why I Built" section** (`#why-built`): Founder story by John Paul Lacaron, two-column layout (quote card + body text), signature.
     - Security note + footer attribution.
   - `app.js` routing updated: `routeTo()`, `showSection()`, and `setDesk()` all handle `section === 'home'` to hide subnavs, set correct status bar labels, and update `desk-mode-label` to "Overview • Introduction & Story".
   - `?theme=light/dark` URL param supported in theme controller (line 15–21 of `app.js`) for headless screenshot capture.
   - `#desk-home-btn` ("Overview") added to desktop switcher nav; wired to `routeTo(currentDesk, 'home')`.
   - `open-home` command added to `Ctrl+K` command palette.
   - All 5 shortcut buttons + `Open Phone/Chat Desk` buttons wired to their respective `routeTo()` calls.
   - Brand logo click routes to homepage.
   - `Explore the Desks` CTA smooth-scrolls to `#workspace-destinations`.
   - **Bug fixed (session 5)**: `routeTo` home path now also sets `desk-mode-label` to "Overview • Introduction & Story". Previously it only set `status-current-desk`, causing the status bar to show the last active desk ("Chat Desk • Five9 Queue Hub") on initial homepage load.

---

## 7. Current Working State (as of session 5)

| File | Lines | Uncommitted Status |
| :--- | ---: | :--- |
| `app.js` | 1770 | Modified (unstaged) |
| `index.html` | 1121 | Modified (unstaged) |
| `style.css` | 1832 | Modified (unstaged) |
| `DEVELOPMENT_HANDOFF.md` | — | Untracked |

**Verified via headless Chrome screenshots** (stored in artifact dir):

| Screenshot | Description |
| :--- | :--- |
| `live_homepage_dark.png` | Homepage dark mode — status bar correctly shows "Overview • Introduction & Story" |
| `live_homepage_light.png` | Homepage light mode — `?theme=light` URL param working correctly |
| `live_phonedesk.png` | Phone Desk / Notes with interest adjustment |
| `live_chatdesk.png` | Chat Desk / Five9 Formatter |

**No commits, pushes, or Vercel deployments have been made.** Awaiting user approval before any deployment gate steps.

---

## 8. Known Remaining Items

| Item | Priority | Notes |
| :--- | :---: | :--- |
| Commit & push all changes to `main` or `redesign/raycast-desks` | High | Requires explicit user approval |
| Vercel deploy | High | Requires explicit user approval |
| `module.exports` CJS block at EOF of `app.js` | Low | Added for Node test runner; harmless in browser (guarded by `typeof module !== 'undefined'`) |
| `serve_once.mjs` + `capture_views.mjs` temp files in repo root | Low | Should be deleted before commit |
