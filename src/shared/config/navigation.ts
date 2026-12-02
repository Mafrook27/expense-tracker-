export interface NavItem {
  readonly label: string;
  readonly href: string;
  readonly feature: string;
}

/**
 * Append-only navigation registry.
 * Feature teams add their route entry here without touching other feature modules.
 */
export const NAV_ITEMS: readonly NavItem[] = [
  { label: "Overview", href: "/", feature: "dashboard" },
  { label: "Ledger", href: "/transactions", feature: "transactions" },
];
