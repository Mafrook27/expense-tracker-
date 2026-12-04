# Outlay (`expense-tracker-`) — AI Agent Memory & Handoff

> Read this first before exploring or editing code. Pair with [AGENTS.md](./AGENTS.md).

## 1. Product Identity & Stack
- **App Name:** **Outlay** (`src/shared/config/brand.ts`) — privacy-first multi-user personal expense tracker, cash-flow ledger, and net-worth PWA (`Every rupee accounted for.`).
- **Framework:** Next.js 16 App Router (TypeScript) · Tailwind CSS v4 · React 19
- **Charts & Icons:** `echarts` via modular `src/shared/ui/echarts-box.tsx` loaded with `next/dynamic(..., { ssr: false })`; `react-icons/hi2` (`SwapIcon` Outline → Solid on hover/active in `src/shared/ui/swap-icon.tsx`) + `lucide-react` in supporting controls.
- **Database & Validation:** Drizzle ORM + `@libsql/client` (local SQLite `./data/outlay.db` in dev, Turso LibSQL in staging/production) · Zod · Sonner toasts.
- **Security & Auth:** Custom database-backed `HttpOnly` session cookies (`outlay_session`), Scrypt password & PIN hashing (`node:crypto`), Google OAuth 2.0 OIDC + PKCE (`jose`), DB rate limiting, same-origin CSRF checks, `src/proxy.ts`, and AES-256-GCM per-user field encryption (`src/shared/security/crypto.ts`).

## 2. Architecture Rules
- **Feature-Sliced Ownership:** Domains live under `src/features/<feature>/` (`types.ts`, `schemas.ts`, `service.ts`, `components/*`):
  - `accounts/`, `allocation/`, `assets/`, `auth/`, `budgets/`, `calculators/`, `dashboard/`, `essentials/`, `export/`, `goals/`, `import/`, `liabilities/`, `money-insights/`, `recurring/`, `snapshots/`, `transactions/`
- **Shared Core:** `src/shared/` holds `config/`, `data/` (`indian-banks.ts`), `db/` (`client.ts`, `schema.ts`, `seed.ts`, `tables/*`), `lib/` (`format.ts`), `providers/` (`preferences-provider.tsx`, `auth-provider.tsx`), `security/` (`crypto.ts`, `origin.ts`, `rate-limit.ts`), `ui/` (`app-shell.tsx`, `brand-logo.tsx`, `bank-logo.tsx`, `card.tsx`, `echarts-box.tsx`, `pwa-register.tsx`, `section-tabs.tsx`, `skeleton.tsx`, `swap-icon.tsx`).
- **Multi-Tenant Service Scoping:** Every domain service takes `userId: string` as its first parameter, enforces `eq(table.userId, userId)` across all reads/writes/deletes, and encrypts/decrypts sensitive text fields bound via AAD (`${userId}:${table}:${column}`).
- **Thin App Router Shell (`src/app/`):** Route entrypoints (`page.tsx`, `loading.tsx`, `api/**/route.ts`) enforce `requirePageAuth()` / `requireApiAuth()` + `assertSameOrigin()` and delegate to `src/features/*/service.ts`.
- **No Barrel (`index.ts`) Files:** Always import concrete file paths directly.
- **React 19 Compliance:** ESLint enforces `react-hooks/set-state-in-effect` as an **error**. Never call `setState` synchronously inside `useEffect` — use `key`-remounted child forms, `useSyncExternalStore`, or async event-driven fetches.

## 3. Database Schema (15 Tables in `src/shared/db/tables/`)
1. `users` (`id`, `email`, `name`, `avatar_url`, `password_hash`, `email_verified`, `pin_hash`, `pin_length`, `pin_failed_attempts`, `pin_locked_until`, `pin_idle_minutes`, `created_at`, `updated_at`)
2. `oauth_accounts` (`id`, `user_id`, `provider`, `provider_account_id`, `email`, `created_at`)
3. `sessions` (`id`, `user_id`, `token_hash`, `user_agent`, `ip_address`, `auth_method`, `pin_verified_at`, `last_active_at`, `expires_at`, `revoked_at`, `created_at`)
4. `auth_rate_limits` (`key`, `count`, `reset_at`)
5. `accounts` (`id`, `user_id`, `name`, `type`, `group_type`, `institution`, `bank_slug`, `account_mask`, `is_default`, `is_emergency`, `accent_color`, `balance`, `currency`, `created_at`)
6. `transactions` (`id`, `user_id`, `account_id`, `type`, `category`, `description`, `amount`, `currency`, `date`, `is_recurring`, `tags`, `notes`, `created_at`)
7. `assets` (`id`, `user_id`, `name`, `category`, `sub_type`, `invested_amount`, `current_value`, `currency`, `geography`, `institution`, `account_id`, `tags`, `updated_at`)
8. `liabilities` (`id`, `user_id`, `name`, `type`, `principal_amount`, `outstanding_balance`, `interest_rate`, `emi_amount`, `currency`, `updated_at`)
9. `snapshots` (`id`, `user_id`, `date`, `label`, `total_assets`, `total_liabilities`, `net_worth`, `currency`, `created_at`)
10. `financial_profile` (`id`, `user_id`, `monthly_income`, `monthly_expense`, `term_insurance_cover`, `health_insurance_cover`, `dependents`, `updated_at`)
11. `allocation_targets` (`user_id`, `category`, `target_pct`, `updated_at` — composite PK `(user_id, category)`)
12. `sip_plans` (`id`, `user_id`, `name`, `category`, `allocation_pct`, `monthly_amount`, `monthly_budget`, `created_at`)
13. `budgets` (`user_id`, `category`, `monthly_limit`, `updated_at` — composite PK `(user_id, category)`)
14. `recurring_rules` (`id`, `user_id`, `account_id`, `type`, `category`, `description`, `amount`, `day_of_month`, `active`, `last_posted_month`, `created_at`)
15. `goals` (`id`, `user_id`, `name`, `category`, `target_amount`, `current_amount`, `monthly_contribution`, `target_date`, `notes`, `created_at`)

## 4. App Router Inventory
- **Public / Auth Pages:** `/login`, `/register`, `/unlock` (Quick-Unlock PIN keypad), `/setup-pin`, `/offline`
- **Protected Workspace Pages (18 routes):** `/` (Overview), `/transactions`, `/transactions/new`, `/budget`, `/money/insights`, `/recurring`, `/assets`, `/assets/new`, `/liabilities`, `/liabilities/new`, `/accounts`, `/accounts/[id]`, `/allocation`, `/wealth-insights`, `/essentials`, `/goals`, `/import`, `/calculators`
- **Auth APIs (`/api/auth/`):** `/api/auth/register`, `/api/auth/login`, `/api/auth/logout`, `/api/auth/me`, `/api/auth/google`, `/api/auth/google/callback`, `/api/auth/pin/setup`, `/api/auth/pin/verify`, `/api/auth/pin/lock`, `/api/auth/pin`, `/api/auth/sessions`
- **Domain APIs (`/api/`):** `/api/dashboard`, `/api/transactions`, `/api/transactions/[id]`, `/api/budgets`, `/api/money-insights`, `/api/recurring`, `/api/recurring/[id]`, `/api/recurring/[id]/post`, `/api/goals`, `/api/goals/[id]`, `/api/assets`, `/api/assets/[id]`, `/api/liabilities`, `/api/liabilities/[id]`, `/api/accounts`, `/api/accounts/[id]`, `/api/allocation`, `/api/snapshots`, `/api/snapshots/[id]`, `/api/essentials`, `/api/banks` (public catalog), `/api/export` (`no-store`), `/api/seed` (`POST` dev/staging seed, `403` in prod; `DELETE` authenticated + `CLEAR_MY_DATA` confirm, user-scoped only)

## 5. Environments & Cloud Deployment Topology
- **GitHub:** `Mafrook27/expense-tracker-` (`main`, `staging`), `.github/workflows/ci.yml` runs `typecheck`, `lint`, and `next build`.
- **Vercel Project:** `mafrook27s-projects/expense-tracker-` (`prj_X1wnjaTXM2qrVtvAGUBJ8Fej2D6M`, CLI user `mafrook27`).
- **Production (`main`):** `https://myselavu.vercel.app`
  - Turso store: `database-orange-lantern` (`production` scope only)
  - **MUST stay empty by default** (`isProductionApp` skips auto-seed; `POST /api/seed` returns `403`; sidebar shows `Clear All Data`).
- **Staging / Preview (`staging`):** `https://expense-tracker-git-staging-mafrook27s-projects.vercel.app`
  - Turso store: `outlay-staging` (`preview` scope only)
  - Auto-seeds `usr-demo` sample data (`demo@outlay.app`) on empty DB; sidebar shows `Reset Sample Data`.
- **Local:** `.env.local` (gitignored) → `file:./data/outlay.db` (auto-seeded `usr-demo`). `.env.example` is tracked. Never commit `.env*`, `data/*.db*`, or `.vercel/`.

## 6. Design System, Lottie Auth & PWA v5
- **Aesthetic:** Warm oatmeal paper canvas (`#F4F1EA` light / `#121110` dark), clay cards (`#FDFCFA` / `#1C1B18` via `.surface-clay` & `.surface-clay-interactive`), top header blur (`.surface-glass`), emerald primary (`#246141` / `#4CA373`), terracotta accent (`#C2593F` / `#E07A5F`), typography `DM Serif Display` + `Inter`, `tabular-nums` on every figure.
- **Auth UI & Lottie Animations:** Centered `<AuthShell>` (`src/features/auth/components/auth-shell.tsx`) + `<VaultAuthIllustration />` (`src/features/auth/components/vault-auth-illustration.tsx`) backed by local vector LottieFiles JSONs in `public/lottie/` (`auth-login.json`, `auth-register.json`, `pin-create.json`, `padlock-unlock.json`, `verified-check.json`).
- **PWA (`outlay-pwa-v5`):** `public/manifest.json` (PNG + SVG icons `#246141` / `#F4F1EA`), `public/sw.js` caches `/_next/static/`, `/icons/`, `/lottie/`, `/manifest.json`, and `/offline` in production (unregistered automatically in local `next dev`) and supports `CLEAR_CACHES` on sign-out.
- **Indian Banks Catalog:** `src/shared/data/indian-banks.ts` (87 banks + aliases + colors), `GET /api/banks`, `<BankLogoBadge />` (`src/shared/ui/bank-logo.tsx`).

## 7. Critical Gotchas (Do Not Repeat)
1. **Windows PATH:** Prepend NVM Node `v24.23.0` in PowerShell before calling `vercel` or `npm`/`npx`:
   ```powershell
   $env:PATH = "C:\Users\mafrook\AppData\Local\nvm\v24.23.0;$env:PATH"
   ```
2. **Next.js 16 Proxy (`src/proxy.ts`):** Uses `export function proxy(...)` instead of `middleware.ts`. Keep `src/proxy.ts` edge-safe (cookie presence check only — never import `db` or `node:crypto` there).
3. **Vercel `env pull` `[SENSITIVE]` Guard:** `.env.production.local` writes `TURSO_DATABASE_URL="[SENSITIVE]"`. `src/shared/db/client.ts` & `drizzle.config.ts` filter out `"[SENSITIVE]"` and guard `file:/tmp/outlay.db` with `process.platform !== "win32"`.
4. **ECharts Theme Colors:** ECharts `<canvas>` cannot resolve CSS `var(--...)`. Always pass explicit light/dark hex colors based on `usePreferences().state.theme`.
5. **No `curl` on Live Vercel URLs:** Per `deploy-to-vercel` skill rules, verify deployments with `vercel ls --format json` / `vercel inspect <url> --wait`, and run HTTP smoke tests against local `npx next start -p <port>`.

## 8. Verification Commands
```bash
npm run typecheck
npm run lint
npm run build
```

## 9. Session Notes (2026-12-03) — newer than sections 1–8 where they differ
- **Auth exists:** every table is scoped by `user_id`; pre-login rows belong to `usr-demo`. Sensitive text fields are encrypted — never change `DATA_ENCRYPTION_KEY` / `AUTH_SECRET` on Vercel, or old data becomes unreadable.
- **Production DB:** `database-orange-lantern`, connected via the Vercel integration to **Production only**. Verified with real data after reconnecting.
- **Past "data reset" issue:** Production `TURSO_*` vars were hidden Secrets pointing at some other (never identified) database. Fixed by removing them, then `vercel integration resource disconnect` + `connect database-orange-lantern -e production`, then redeploy. Persistence across a later deploy is still to be confirmed.
- **Guard:** `ensureDbReady()` throws on Vercel production if the DB URL is a `file:` path.
- **Other DBs:** `outlay-staging` (Preview) was still in the old pre-login layout. The `expense` DB in the personal Turso org is not used by the app.
- **Snapshots:** automatic, one per user per UTC day (`snap-auto-<userId>-<date>`), recorded by `recordAutoSnapshot()` after account/asset/liability/transaction/recurring-post routes. New balance-changing routes must call it. Live captures are always dated today; Overview compares with the latest earlier-day snapshot.
- **Card debt:** counted once via `liabilityTotalsByType()` in `src/features/snapshots/totals.ts`.
- **Deploy:** push `main` → Production, `staging` → Preview. Commits carry the owner's authorship only.

## 10. Private "Father's assets" panel (2026-12-04)
- Route `/estate` + `/api/estate/**`, feature `src/features/estate/`, tables `estate_accounts` + `estate_entries` (bootstrapped in `client.ts`, user-scoped, text fields AES-GCM encrypted).
- Access: `canAccessEstate()` in `src/features/estate/access.ts` — email in allowlist (default `mafrooktkc@gmail.com`, override `ESTATE_ALLOWED_EMAILS`) AND `email_verified`. Exposed as `AuthUser.canAccessEstate`; page/API return 404 for everyone else; sidebar "Family" section only renders when true.
- Starting data lives in gitignored `data/estate-start.json`; load once via the page's "Import starting list" (refuses when rows already exist). Never put real figures in source.
- Not part of net worth or snapshots on purpose.
