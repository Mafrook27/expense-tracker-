export interface SidebarNavItem {
  readonly label: string;
  readonly href: string;
  readonly icon: "overview" | "wealth" | "accounts" | "money" | "essentials";
  readonly matchPrefixes: readonly string[];
}

export interface SidebarToolLink {
  readonly label: string;
  readonly href: string;
  readonly icon: "import" | "calculators";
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
    matchPrefixes: ["/assets", "/liabilities", "/wealth-insights", "/allocation"],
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
    matchPrefixes: ["/transactions", "/budget", "/money", "/recurring"],
  },
  {
    label: "Essentials",
    href: "/essentials",
    icon: "essentials",
    matchPrefixes: ["/essentials", "/goals"],
  },
];

export const SIDEBAR_TOOL_LINKS: readonly SidebarToolLink[] = [
  {
    label: "Import",
    href: "/import",
    icon: "import",
  },
  {
    label: "Calculators",
    href: "/calculators",
    icon: "calculators",
  },
];

export const WEALTH_TABS: readonly SectionTabItem[] = [
  { label: "Assets", href: "/assets" },
  { label: "Liabilities", href: "/liabilities" },
  { label: "Insights", href: "/wealth-insights" },
  { label: "Allocation", href: "/allocation" },
];

export const MONEY_TABS: readonly SectionTabItem[] = [
  { label: "Transactions", href: "/transactions" },
  { label: "Budgets", href: "/budget" },
  { label: "Insights", href: "/money/insights" },
  { label: "Recurring", href: "/recurring" },
];

export const ESSENTIALS_TABS: readonly SectionTabItem[] = [
  { label: "Essentials", href: "/essentials" },
  { label: "Goals", href: "/goals" },
];
