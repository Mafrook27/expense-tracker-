# expense-tracker-

**Outlay** — a clean-room personal expense tracker and net-worth PWA built with Next.js App Router, TypeScript, Tailwind CSS, Drizzle ORM, and LibSQL/SQLite.

## Architecture (Feature-Sliced & Multi-Dev Friendly)
- `src/shared/` — Brand config, navigation registry, currency/date formatters, Drizzle DB table modules (`src/shared/db/tables/*`), React 19 `PreferencesProvider`, and composable UI primitives (`Card*`, `AppShell`).
- `src/features/<feature>/` — Self-contained vertical slices (`dashboard`, `transactions`, `export`), each owning its `types.ts`, `schemas.ts`, `service.ts`, and `components/*` with **zero barrel files** and `next/dynamic` code-splitting for heavy charts.
- `src/app/` — Thin Next.js App Router pages and API route handlers delegating to feature services.

## Slice Status
- **Slice 1 (Current):** Feature-sliced foundation, LibSQL/SQLite auto-seeded database, Dashboard Pulse (`/`), full Transactions Ledger (`/transactions`) with CRUD & filters, CSV/JSON export, and standalone PWA manifest/service worker.
- **Slice 2 (Planned):** Assets, Liabilities, Accounts CRUD, Wealth Insights & Net Worth Snapshots.
- **Slice 3 (Planned):** Category Budgets, Recurring Templates, Money Insights & CSV Statement Import.
- **Slice 4 (Planned):** Target Allocation & Rebalancing, Goals, Financial Calculators, Multi-Profile & Cloud Deploy.

## Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The local SQLite database (`./data/outlay.db`) is initialized and seeded automatically on first request.

## Cloud Deployment (Vercel + Turso)

1. Push to GitHub (`main`) and import the repository in Vercel.
2. For persistent cloud storage, set `DATABASE_URL` and `DATABASE_AUTH_TOKEN` (Turso/LibSQL) in Vercel Environment Variables.
3. Locally, omit `DATABASE_URL` to use `./data/outlay.db` automatically.
