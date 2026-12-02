# expense-tracker-

**Outlay** — a clean-room personal expense tracker and net-worth PWA built with Next.js App Router, TypeScript, Tailwind CSS, Drizzle ORM, and LibSQL/SQLite.

## Architecture (Feature-Sliced & Multi-Dev Friendly)
- `src/shared/` — Brand config, sidebar & section navigation registry, privacy-aware currency/date formatters, Drizzle DB table modules (`src/shared/db/tables/*`), React 19 `PreferencesProvider`, and composable UI primitives (`Card*`, `AppShell`, `SectionTabs`).
- `src/features/<feature>/` — Self-contained vertical slices (`dashboard`, `transactions`, `assets`, `liabilities`, `accounts`, `snapshots`, `essentials`, `export`), each owning its `types.ts`, `schemas.ts`, `service.ts`, and `components/*` with **zero barrel files** and `next/dynamic` code-splitting for heavy charts.
- `src/app/` — Thin Next.js App Router pages and API route handlers delegating to feature services.

## Slice Status
- **Slice 1 + 2 + Essentials (Current):**
  - Left-sidebar PWA shell with `+ Add ⌄` dropdown, Dark Mode, Privacy Mask (`••••••`), Compact/Exact toggle, and multi-currency switcher.
  - **Overview (`/`):** Net Worth trend hero, Quick Add row, Monthly Cash Flow, Recent Activity, Spend by Category donut, and Wealth balance sheet.
  - **Wealth (`/assets`, `/liabilities`, `/wealth-insights`):** Category-grouped holdings, filter chips & tags, P&L KPIs, loan payoff progress, portfolio insights, and Net Worth snapshot history.
  - **Accounts (`/accounts`):** Accent-bordered bank/broker/card/cash cards with Default/Emergency tags and masked digits.
  - **Money (`/transactions`):** Filterable cash-flow ledger with CRUD modal and CSV/JSON export.
  - **Essentials (`/essentials`):** Financial Profile + 10-point Financial Health Score (`Emergency Fund`, `Savings Rate` + FI timeline, `Term Insurance`, `Health Insurance`).
- **Slice 3 (Planned):** Category Budgets, Recurring Templates, Money Insights & CSV Statement Import.
- **Slice 4 (Planned):** Target Allocation & Rebalancing, Goals, Financial Calculators, Multi-Profile & Cloud Deploy.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The local SQLite database (`./data/outlay.db`) is initialized, migrated, and seeded automatically on first request.

## Cloud Deployment (Vercel + Turso)

1. Push to GitHub (`main`) and import `Mafrook27/expense-tracker-` in Vercel. Rename the Vercel project to `outlay` or `expense-tracker` (avoiding the trailing hyphen) and click **Create Project** first to unlock integrations and deployment.
2. Attach **Turso (Serverless SQLite)** from Vercel's Optional Integrations / Storage tab (auto-injects `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN`) — or manually set `DATABASE_URL` and `DATABASE_AUTH_TOKEN`.
3. Without Turso attached, Vercel boots cleanly on an ephemeral `/tmp/outlay.db` (demo mode, auto-seeded, resets on cold starts); locally, omitting database env vars uses `./data/outlay.db` automatically.
