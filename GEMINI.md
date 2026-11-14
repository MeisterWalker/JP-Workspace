# JP Workspace Project Rules

> [!IMPORTANT]
> **Active Development Handoff**: Before making any development, UI, or architectural changes, the agent must read `DEVELOPMENT_HANDOFF.md` in the project root to understand the state of the in-progress Raycast-inspired redesign.

## 1. Project Overview & Architecture
JP Workspace is a lightweight, responsive agent utility application designed for chat and phone representatives. It runs on client-side vanilla web technologies with a serverless analytics/counter backend deployed on Vercel.

- **Frontend Tech Stack**: Vanilla JavaScript (`app.js`), semantic HTML5 (`index.html`), and custom CSS (`style.css`).
- **Backend / API**: Node.js ESM serverless functions in `api/` (e.g., `api/usage.mjs`).
- **Deployment Platform**: Vercel (`vercel.json`), configured with no build step (`Framework: Other`, `Output: .`).
- **State & Counters**: Upstash Redis REST API (`KV_REST_API_URL`, `KV_REST_API_TOKEN`) for live visitor and tool use counts.

## 2. Technology Constraints & Framework Restrictions
- **Strictly Vanilla**: Maintain pure vanilla JavaScript, HTML5, and CSS.
- **No Unapproved Frameworks**: Do NOT introduce React, Vue, Svelte, Tailwind, or bundlers/transpilers (Vite, Webpack).
- **No Unapproved Animation Libraries**: Do NOT add GSAP, Framer Motion, or external animation libraries unless there is a verified technical necessity and the user explicitly approves the dependency.
- **Zero-Dependency Static Asset Model**: The application must remain operable by serving static files directly without requiring `npm install` or `npm run build`.

## 3. Core Business Logic & Calculations
- **Five9 Chat Formatter**:
  - Maintain reliable formatting of chat transcripts, agent responses, customer inputs, and status markers.
  - Preserve toggle logic for timestamps (defaults off) and chat termination tags (defaults on).
- **Financial & Tool Calculations**:
  - Guarantee absolute mathematical accuracy for PIF Quotes (Paid In Full quotes and quote dates), Pay Off response generation (customer details, authorization date, debit date, 4-digit account masks), and Payroll Deposit Finder computations.
  - Thoroughly test date edge cases (leap years, month transitions, business days).
- **Brand Configurations**:
  - Preserve all eight brand service configurations and their corresponding phone routing numbers.
  - Do not alter the creator story or documentation references without explicit approval.

## 4. UI, Accessibility & Performance
- **Theme Integrity**: Preserve light and dark mode toggles and ensure the user's selected preference persists reliably via `localStorage`.
- **Accessibility (WCAG)**: Follow Web Interface Guidelines for sufficient color contrast across both light and dark themes, keyboard focus indicators, and accessible form inputs.
- **Responsive Layout**: Ensure layouts adapt cleanly across desktop, tablet, and narrow mobile viewports.
- **Deep Linking**: Preserve hash-based navigation for direct module anchors (`#chat-formatter`, `#pif-quote`, `#pay-off`).

## 5. Security & Data Protection
- **Confidential Information**: Never log, display in demos, commit to Git, or expose customer personal information, phone numbers, loan account details, or financial figures.
- **Secret Management**: Upstash Redis credentials (`KV_REST_API_URL` and `KV_REST_API_TOKEN`) must only be supplied via environment variables. Never hardcode them in frontend assets or commit them to source control.
- **Deployment Gate**: Never trigger Vercel deployments or push commits to Git remotes without explicit user permission.
