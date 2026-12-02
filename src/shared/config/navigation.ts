export interface SidebarNavItem {
  readonly label: string;
  readonly href: string;
  readonly icon: "overview" | "wealth" | "accounts" | "money" | "essentials";
  readonly matchPrefixes: readonly string[];
}

export interface SectionTabItem {
  readonly label: string;
  readonly href: string;
}

/**
 * Primary left-sidebar navigation matching the authenticated PWA layout.
 */
export const SIDEBAR_NAV_ITEMS: readonly SidebarNavItem[] = [
  {
    label: "Overview",
    href: "/",
    icon: "overview",
    matchPrefixes: ["/"],
  },
  {
    label: "Wealth",
    href: "/assets",
    icon: "wealth",
    matchPrefixes: ["/assets", "/liabilities", "/wealth-insights"],
  },
  {
    label: "Accounts",
    href: "/accounts",
    icon: "accounts",
    matchPrefixes: ["/accounts"],
  },
  {
    label: "Money",
    href: "/transactions",
    icon: "money",
    matchPrefixes: ["/transactions"],
  },
  {
    label: "Essentials",
    href: "/essentials",
    icon: "essentials",
    matchPrefixes: ["/essentials"],
  },
];

export const WEALTH_TABS: readonly SectionTabItem[] = [
  { label: "Assets", href: "/assets" },
  { label: "Liabilities", href: "/liabilities" },
  { label: "Insights", href: "/wealth-insights" },
];

export const MONEY_TABS: readonly SectionTabItem[] = [
  { label: "Transactions", href: "/transactions" },
];

export const ESSENTIALS_TABS: readonly SectionTabItem[] = [
  { label: "Essentials", href: "/essentials" },
];
