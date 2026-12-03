# Outlay (`expense-tracker-`) — Engineering Harness

## Product Identity
- **App Name:** `Outlay` (centralized in `src/shared/config/brand.ts` for instant rebranding)
- **Tagline:** `Every rupee accounted for.`
- **Domain:** Privacy-first personal expense tracker, cash-flow ledger, and net-worth PWA with multi-user auth & AES-256-GCM field encryption.
- **Stack:** Next.js 16 App Router (TypeScript) · Tailwind CSS v4 · React 19 · Apache ECharts (`next/dynamic`) · `react-icons/hi2` & Lucide Icons · Sonner · Zod · Drizzle ORM + LibSQL/SQLite (`@libsql/client`) · `jose`.

## Feature-Sliced Multi-Developer Architecture (Vercel Best Practices)
- **Zero-Conflict Feature Ownership:** Each domain lives under `src/features/<feature>/` (`types.ts`, `schemas.ts`, `service.ts`, `components/*`), including `auth/` (`login`, `register`, `Google OIDC PKCE`, `Quick-Unlock PIN`, `sessions`).
- **Per-Entity Schema Files:** Database tables live in `src/shared/db/tables/<entity>.ts` (11 domain tables scoped by `user_id` + 4 auth/security tables `users`, `oauth_accounts`, `sessions`, `auth_rate_limits`) and are aggregated in `src/shared/db/schema.ts`.
- **Authenticated PWA Shell:** Collapsible flush left sidebar (`src/shared/ui/app-shell.tsx`) with `+ Add ⌄` quick-entry menu, primary sections (`Overview`, `Wealth`, `Accounts`, `Money`, `Essentials`), `TOOLS` (`Import`, `Calculators`, `Export CSV`, `Backup JSON`, `Reset Sample Data`/`Clear All Data`), top utility bar (Dark Mode, Privacy Mask `EyeOff`/`Eye`, Compact/Exact, Currency switcher, User Account & Vault Security Menu), and underline `SectionTabs` (`src/shared/ui/section-tabs.tsx`).
- **Security & Encryption Layer:** `src/shared/security/` provides Scrypt hashing, AES-256-GCM AAD-bound field encryption (`crypto.ts`), same-origin checks (`origin.ts`), DB-backed rate limiting (`rate-limit.ts`), and Next.js 16 `src/proxy.ts`.
- **No Barrel (`index.ts`) Files:** Import concrete file paths directly (`bundle-barrel-imports` rule) for deterministic tree-shaking and zero merge conflicts.
- **Dynamic Code-Splitting (`bundle-dynamic-imports`):** Heavy ECharts components load lazily via `src/shared/ui/echarts-box.tsx` (`next/dynamic(..., { ssr: false })`) so non-chart routes ship zero chart JS.
- **React 19 Composition Patterns:** Compound `Card` primitives (`src/shared/ui/card.tsx`), React 19 `use(...)` contexts (`PreferencesProvider`, `AuthProvider`), `useSyncExternalStore`, and zero `setState`-in-`useEffect`.
- **Thin App Router Shell:** `src/app/` contains only route entrypoints (`page.tsx`, `layout.tsx`, `api/**/route.ts`) that enforce auth and delegate to `src/features/<feature>/service.ts`.

## Aesthetic & Clean-Room Rules
- **Clean-room source only:** Never copy proprietary assets, brand names, or code.
- **Design Tokens:** Warm oatmeal paper light mode (`#F4F1EA` bg, `#FDFCFA` card, `#1C1A17` ink, `#246141` emerald primary, `#C2593F` terracotta accent, `#E5E0D6` border) and obsidian dark mode (`#121110` bg, `#1C1B18` card, `#F2EFE9` ink, `#4CA373` primary, `#E07A5F` terracotta accent, `#2E2B25` border). Radius `0.5rem` (`8px`).
- **Typography:** `DM Serif Display` / `Source Serif 4` for hero KPIs and headings, `Inter` for UI copy, `tabular-nums` on every financial figure.
- **Anti-generic UI discipline:** No purple/blue gradients, no generic stock illustrations; crisp clay cards (`.surface-clay`) and solid opaque popovers (`bg-[var(--popover)]`), with top-bar `.surface-glass` header blur.

## Installed Project Skills (`.agents/skills/`)
- `vercel-react-best-practices`
- `vercel-composition-patterns`
- `web-design-guidelines`
- `deploy-to-vercel`
- `building-components`

## Delivery Status
1. **Slice 1 (Complete):** Feature-Sliced foundation, Drizzle/LibSQL schema, Dashboard Overview (`/`), Transactions Ledger (`/transactions`), CSV/JSON export, PWA manifest & service worker.
2. **Slice 2 + Essentials (Complete):** Collapsible PWA Shell + Privacy Mask, `/assets`, `/liabilities`, `/accounts` + `/accounts/[id]`, `/wealth-insights`, and `/essentials`.
3. **Slice 3 & 4 Core (Complete):** `/budget`, `/money/insights`, `/recurring`, `/import`, `/allocation`, `/goals`, `/calculators`, in-place modal workflows, and animated `BrandLogo`.
4. **Security, Multi-User Auth & PWA v2 (Complete):** Email/Password + Google OAuth 2.0 PKCE + 4/6-digit Quick-Unlock PIN, reactive Vault & Key-Connect SVG auth UI, per-user isolation + AES-256-GCM field encryption, `src/proxy.ts`, security headers/CSP, and PWA v2 (`outlay-pwa-v2`, PNG icons, `/offline`).

## Verification Commands
```bash
npm run typecheck
npm run lint
npm run build
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
