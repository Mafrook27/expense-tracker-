# Outlay (`expense-tracker-`) — AI Agent Memory & Handoff

> Read this first before exploring or editing code. Pair with [AGENTS.md](./AGENTS.md).

## 1. Product Identity & Stack
- **App Name:** **Outlay** (`src/shared/config/brand.ts`) — clean-room privacy-first personal expense tracker, cash-flow ledger, and net-worth PWA (`Every rupee accounted for.`).
- **Framework:** Next.js App Router (TypeScript) · Tailwind CSS v4 · React 19
- **Charts & Icons:** `echarts` via modular `src/shared/ui/echarts-box.tsx` loaded with `next/dynamic(..., { ssr: false })`; `react-icons/hi2` (`SwapIcon` Outline → Solid on hover/active in `src/shared/ui/swap-icon.tsx`) + `lucide-react` in supporting controls.
- **Database & Validation:** Drizzle ORM + `@libsql/client` (local SQLite `./data/outlay.db` in dev, Turso LibSQL in staging/production) · Zod · Sonner toasts.

## 2. Architecture Rules
- **Feature-Sliced Ownership:** Domains live under `src/features/<feature>/` (`types.ts`, `schemas.ts`, `service.ts`, `components/*`):
  - `accounts/`, `allocation/`, `assets/`, `calculators/`, `dashboard/`, `essentials/`, `import/`, `liabilities/`, `snapshots/`, `transactions/`
- **Shared Core:** `src/shared/` holds `config/`, `data/` (`indian-banks.ts`), `db/` (`client.ts`, `schema.ts`, `seed.ts`, `bootstrap.ts`, `tables/*`), `lib/` (`format.ts`), `providers/` (`preferences-provider.tsx`), `ui/` (`app-shell.tsx`, `brand-logo.tsx`, `bank-logo.tsx`, `card.tsx`, `echarts-box.tsx`, `section-tabs.tsx`, `skeleton.tsx`, `swap-icon.tsx`).
- **Thin App Router Shell (`src/app/`):** Route entrypoints (`page.tsx`, `loading.tsx`, `api/**/route.ts`) stay thin and delegate business logic to `src/features/*/service.ts`.
- **No Barrel (`index.ts`) Files:** Always import concrete file paths directly.
- **React 19 Compliance:** ESLint enforces `react-hooks/set-state-in-effect` as an **error**. Never call `setState` synchronously inside `useEffect` — use `key`-remounted child forms, `useSyncExternalStore`, or event-driven fetches.

## 3. Database Schema (11 Tables in `src/shared/db/tables/`)
1. `accounts` (`id`, `name`, `type`, `institution`, `bank_slug`, `last_four`, `balance`, `currency`, `accent_color`, `is_default`, `is_emergency`, `created_at`)
2. `transactions` (`id`, `account_id`, `type`, `category`, `description`, `amount`, `currency`, `date`, `is_recurring`, `notes`, `tags`, `created_at`)
3. `assets` (`id`, `name`, `category`, `sub_type`, `invested_amount`, `current_value`, `currency`, `geography`, `institution`, `tags`, `updated_at`)
4. `liabilities` (`id`, `name`, `type`, `principal_amount`, `outstanding_amount`, `interest_rate`, `emi_amount`, `currency`, `lender`, `updated_at`)
5. `snapshots` (`id`, `snapshot_date`, `total_assets`, `total_liabilities`, `net_worth`, `notes`, `created_at`)
6. `financial_profile` (`id`, `monthly_income`, `monthly_expenses`, `emergency_target_months`, `term_insurance_cover`, `health_insurance_cover`, `fi_target_corpus`, `updated_at`)
7. `allocation_targets` (`category`, `target_pct`, `updated_at`)
8. `sip_plans` (`id`, `name`, `category`, `monthly_amount`, `step_up_pct`, `active`, `created_at`)
9. `budgets` (`category`, `monthly_limit`, `updated_at`)
10. `recurring_rules` (`id`, `account_id`, `type`, `category`, `description`, `amount`, `day_of_month`, `active`, `last_posted_month`, `created_at`)
11. `goals` (`id`, `name`, `category`, `target_amount`, `current_amount`, `monthly_contribution`, `target_date`, `notes`, `created_at`)

## 4. App Router Inventory (18 Pages + 21 APIs)
- **Pages:**
  - `/` (`src/app/page.tsx`) — Overview (Net Worth history, Quick Add, This Month cash flow, Balance Sheet, Spend by Category, Recent Activity)
  - `/transactions` — Cash-flow ledger with unified summary strip, filters, date-grouped feed, and in-place `TransactionModal` (`+ Add Transaction` opens modal directly; `/transactions/new` also remains available as a direct route)
  - `/transactions/new` — Dedicated multi-mode entry route with visual `CategoryPickerModal` (21 icons), tags, `Save & next`
  - `/budget` — Category Budgets (`BudgetModal`, monthly caps, progress bars, unbudgeted spend discovery)
  - `/money/insights` — 6-month Cash Flow Trend ECharts bar+line chart, Spend Breakdown, Largest Outflows
  - `/recurring` — Automated monthly recurring templates (`RecurringModal`, 1-click `Post <month>`, Pause/Resume)
  - `/assets` — Categorized portfolio holdings (collapsible groups, List/Grid toggle, tag/category filters, search, sort, in-place `AssetModal` via `+ Add Asset`)
  - `/assets/new` — Dedicated 2-step Add Asset wizard route
  - `/liabilities` — Loans & liabilities overview with payoff progress + in-place `LiabilityModal`
  - `/liabilities/new` — Dedicated 2-step Add Liability wizard route
  - `/accounts` & `/accounts/[id]` — Grouped accounts with always-on bank logos + detail view (inline Balance Adjust, Transactions, Settings)
  - `/allocation` — Target vs Actual Asset Allocation donut + insights, Geography split, Monthly SIP Plan
  - `/wealth-insights` — Portfolio analytics & Net Worth Snapshot history
  - `/essentials` — 10-point Financial Health Score (Emergency Fund, Savings Rate, Term & Health Insurance, FI timeline)
  - `/goals` — Financial Goals tracker (`GoalModal`, funded progress, pace check, 1-click `+ Log`)
  - `/import` — CSV/TSV Bulk Import for `Income & Expenses` (`Import from Bank` + 4-step `Standard Import`) and `Assets` (`Import from Broker` + `Append` / `Update by Name`)
  - `/calculators` — Interactive SIP, Loan EMI, and FIRE calculators with ECharts
- **APIs (`/api/`):**
  - `/api/dashboard`, `/api/transactions`, `/api/transactions/[id]`, `/api/budgets`, `/api/money-insights`, `/api/recurring`, `/api/recurring/[id]`, `/api/recurring/[id]/post`, `/api/goals`, `/api/goals/[id]`, `/api/assets`, `/api/assets/[id]`, `/api/liabilities`, `/api/liabilities/[id]`, `/api/accounts`, `/api/accounts/[id]`, `/api/allocation`, `/api/snapshots`, `/api/snapshots/[id]`, `/api/essentials`, `/api/banks`, `/api/export`, `/api/seed` (`POST` dev/staging seed, `403` in prod; `DELETE` clears all tables)

## 5. Environments & Cloud Deployment Topology
- **GitHub:** `Mafrook27/expense-tracker-` (`main`, `staging`), `.github/workflows/ci.yml` runs `typecheck`, `lint`, and `next build`.
- **Vercel Project:** `mafrook27s-projects/expense-tracker-` (`prj_X1wnjaTXM2qrVtvAGUBJ8Fej2D6M`, CLI user `mafrook27`).
- **Production (`main`):** `https://expense-tracker-one-lemon-80.vercel.app`
  - Turso store: `database-orange-lantern` (`production` scope only)
  - **MUST stay empty by default** (`isProductionApp` skips auto-seed; `POST /api/seed` returns `403`; sidebar shows `Clear All Data`).
- **Staging / Preview (`staging`):** `https://expense-tracker-git-staging-mafrook27s-projects.vercel.app`
  - Turso store: `outlay-staging` (`preview` scope only)
  - Auto-seeds rich sample data on empty DB; sidebar shows `Reset Sample Data`.
- **Local:** `.env.local` (gitignored) → `file:./data/outlay.db` (auto-seeded). `.env.example` is tracked. Never commit `.env*`, `data/*.db*`, or `.vercel/`.

## 6. Design System & Key Integrations
- **Aesthetic:** Warm oatmeal paper canvas (`#F4F1EA` light / `#121110` dark), clay cards (`#FDFCFA` / `#1C1B18` via `.surface-clay` & `.surface-clay-interactive`), frosted glass header/menus (`.surface-glass`), emerald primary (`#246141` / `#4CA373`), terracotta accent (`#C2593F` / `#E07A5F`), typography `DM Serif Display` + `Inter`, `tabular-nums` on every figure.
- **Animated Brand Emblem:** `src/shared/ui/brand-logo.tsx` (CSS keyframes `outlay-bar-1/2/3`, `outlay-spark`, respects `prefers-reduced-motion`).
- **Indian Banks Catalog:** `src/shared/data/indian-banks.ts` (87 banks + aliases + colors), `GET /api/banks` (24h jsDelivr cache + fallback), `<BankLogoBadge />` (`src/shared/ui/bank-logo.tsx` with `symbol.svg → symbol.png → logo.svg → logo.png → icon`).

## 7. Critical Gotchas (Do Not Repeat)
1. **Windows PATH:** Prepend NVM Node `v24.23.0` in PowerShell before calling `vercel` (`68.2.0`) or `npm`/`npx`:
   ```powershell
   $env:PATH = "C:\Users\mafrook\AppData\Local\nvm\v24.23.0;$env:PATH"
   ```
2. **Vercel `env pull` `[SENSITIVE]` Guard:** `.env.production.local` writes `TURSO_DATABASE_URL="[SENSITIVE]"`. `src/shared/db/client.ts` & `drizzle.config.ts` filter out `"[SENSITIVE]"` and guard `file:/tmp/outlay.db` with `process.platform !== "win32"`.
3. **ECharts Theme Colors:** ECharts `<canvas>` cannot resolve CSS `var(--...)`. Always pass explicit light/dark hex colors based on `usePreferences().state.theme`.
4. **No `curl` on Live Vercel URLs:** Per `deploy-to-vercel` skill rules, verify deployments with `vercel ls --format json` / `vercel inspect <url> --wait`, and run HTTP smoke tests against local `npx next start -p <port>`.

## 8. Verification Commands & Roadmap
```bash
npm run typecheck
npm run lint
npm run build
```
- **Completed:** Slice 1, Slice 2 + Essentials, Design System + ECharts + Collapsible Sidebar, `indian-banks` + Account Detail + CSV/TSV Import, Animated Logo + Modern In-Place Modals (`TransactionModal`, `AssetModal`, `LiabilityModal`, `BudgetModal`, `RecurringModal`, `GoalModal`), Slice 3 (`Budgets`, `Money Insights`, `Recurring`), and `Goals`.
- **Optional Future Work:** Multi-Profile Workspace Switcher (`/settings`) + User Auth (if ever opened to public multi-user accounts).
