# Outlay (`expense-tracker-`) — Engineering Harness

## Product Identity
- **App Name:** `Outlay` (centralized in `src/shared/config/brand.ts` for instant rebranding)
- **Tagline:** `Every rupee accounted for.`
- **Domain:** Privacy-first personal expense tracker, cash-flow ledger, and net-worth PWA.
- **Stack:** Next.js App Router (TypeScript) · Tailwind CSS v4 · Recharts (code-split via `next/dynamic`) · Lucide Icons · Sonner · Zod · Drizzle ORM + LibSQL/SQLite (`@libsql/client`).

## Feature-Sliced Multi-Developer Architecture (Vercel Best Practices)
- **Zero-Conflict Feature Ownership:** Each domain lives under `src/features/<feature>/` (`types.ts`, `schemas.ts`, `service.ts`, `components/*`). Developer A working on `src/features/assets/` never touches Developer B's files in `src/features/transactions/`.
- **Per-Entity Schema Files:** Database tables live in `src/shared/db/tables/<entity>.ts` (`accounts`, `transactions`, `assets`, `liabilities`, `snapshots`, `financial_profile`) and are aggregated in `src/shared/db/schema.ts`.
- **Authenticated PWA Shell:** Fixed left sidebar (`src/shared/ui/app-shell.tsx`) with `+ Add ⌄` quick-entry menu, primary sections (`Overview`, `Wealth`, `Accounts`, `Money`, `Essentials`), `TOOLS` (`Export CSV`, `Backup JSON`, `Reset Sample Data`), top utility bar (Dark Mode, Privacy Mask `EyeOff`/`Eye`, Compact/Exact, Currency switcher), and underline `SectionTabs` (`src/shared/ui/section-tabs.tsx`).
- **No Barrel (`index.ts`) Files:** Import concrete file paths directly (`bundle-barrel-imports` rule) for deterministic tree-shaking and zero merge conflicts.
- **Dynamic Code-Splitting (`bundle-dynamic-imports`):** Heavy Recharts components load lazily with `next/dynamic(..., { ssr: false })` so non-chart routes ship zero chart JS.
- **React 19 Composition Patterns:** Compound `Card` primitives (`src/shared/ui/card.tsx`), React 19 `use(PreferencesContext)` with `useSyncExternalStore` + `{ state, actions }`, and zero `setState`-in-`useEffect`.
- **Thin App Router Shell:** `src/app/` contains only route entrypoints (`page.tsx`, `layout.tsx`, `api/**/route.ts`) that delegate to `src/features/<feature>/service.ts`.

## Aesthetic & Clean-Room Rules
- **Clean-room source only:** Never copy proprietary assets, brand names, or code.
- **Design Tokens:** Warm linen light mode (`#F7F6F3` bg, `#FFFFFF` card, `#1A1916` ink, `#2C6E49` primary, `#C0392B` outflow, `#E2DED6` border) and obsidian dark mode (`#111110` bg, `#1C1B19` card, `#F0EDE6` ink, `#4A9E6E` primary, `#E05C50` outflow, `#2E2C27` border). Radius `0.375rem` (`6px`).
- **Typography:** `DM Serif Display` / `Source Serif 4` for hero KPIs and headings, `Inter` for UI copy, `tabular-nums` on every financial figure.
- **Anti-generic UI discipline:** No purple/blue gradients, no glassmorphism, no generic icon-in-circle grids.

## Installed Project Skills (`.agents/skills/`)
- `vercel-react-best-practices`
- `vercel-composition-patterns`
- `web-design-guidelines`
- `deploy-to-vercel`
- `building-components`

## Delivery Roadmap
1. **Slice 1 (Complete):** Feature-Sliced foundation, Drizzle/LibSQL schema + auto-seed, Dashboard Overview (`/`), Transactions Ledger (`/transactions`), CSV/JSON export, PWA manifest/service worker.
2. **Slice 2 + Essentials (Complete):** Authentic Left-Sidebar PWA Shell + Privacy Mask, `src/features/assets/` (`/assets`), `src/features/liabilities/` (`/liabilities`), `src/features/accounts/` (`/accounts`), `src/features/snapshots/` (`/wealth-insights`), and `src/features/essentials/` (`/essentials`).
3. **Slice 3 (Planned):** `src/features/budgets/`, `src/features/recurring/`, `src/features/insights/`, `src/features/import/` (`/budget`, `/money/insights`, `/import`).
4. **Slice 4 (Planned):** `src/features/allocation/`, `src/features/goals/`, `src/features/calculators/`, Multi-Profile switcher, and Vercel + Turso cloud deployment.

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
