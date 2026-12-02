import { BRAND, type SupportedCurrency } from "@/shared/config/brand";

export type NumberFormatMode = "compact" | "exact";
export type TransactionType = "EXPENSE" | "INCOME" | "INVESTMENT" | "TRANSFER";

export const CATEGORY_META: Record<
  string,
  { label: string; color: string; types: TransactionType[] }
> = {
  RENTAL: { label: "Housing & Rent", color: "#7C3AED", types: ["EXPENSE", "INCOME"] },
  FOOD: { label: "Food & Dining", color: "#D97706", types: ["EXPENSE"] },
  GROCERIES: { label: "Groceries", color: "#16A34A", types: ["EXPENSE"] },
  TRANSPORT: { label: "Transport", color: "#2563EB", types: ["EXPENSE"] },
  HEALTHCARE: { label: "Healthcare", color: "#DC2626", types: ["EXPENSE"] },
  EDUCATION: { label: "Education", color: "#0284C7", types: ["EXPENSE"] },
  INSURANCE: { label: "Insurance", color: "#059669", types: ["EXPENSE"] },
  EMI_LOANS: { label: "EMI & Loans", color: "#EA580C", types: ["EXPENSE"] },
  LOAN_INTEREST: { label: "Loan Interest", color: "#C2593F", types: ["EXPENSE"] },
  ENTERTAINMENT: { label: "Entertainment", color: "#DB2777", types: ["EXPENSE"] },
  UTILITIES: { label: "Utilities", color: "#0D9488", types: ["EXPENSE"] },
  SHOPPING: { label: "Shopping", color: "#6D28D9", types: ["EXPENSE"] },
  INVESTMENT: { label: "Investment", color: "#246141", types: ["INVESTMENT", "EXPENSE"] },
  TRAVEL: { label: "Travel & Vacations", color: "#0369A1", types: ["EXPENSE"] },
  SUBSCRIPTIONS: { label: "Subscriptions", color: "#8B5CF6", types: ["EXPENSE"] },
  PERSONAL_CARE: { label: "Personal Care", color: "#E11D48", types: ["EXPENSE"] },
  TRANSFERS: { label: "Transfers & Remittance", color: "#475569", types: ["EXPENSE", "TRANSFER"] },
  CREDIT_CARD_PAYMENT: { label: "Credit Card Payment", color: "#B91C1C", types: ["TRANSFER", "EXPENSE"] },
  TAXES: { label: "Taxes", color: "#57534E", types: ["EXPENSE"] },
  CASH_WITHDRAWAL: { label: "Cash Withdrawal", color: "#65A30D", types: ["TRANSFER", "EXPENSE"] },
  CHILDCARE: { label: "Childcare", color: "#F59E0B", types: ["EXPENSE"] },
  SALARY: { label: "Salary", color: "#246141", types: ["INCOME"] },
  DIVIDEND: { label: "Dividend", color: "#1E4D8C", types: ["INCOME"] },
  OTHER: {
    label: "Other",
    color: "#71717B",
    types: ["EXPENSE", "INCOME", "INVESTMENT", "TRANSFER"],
  },
};

export const ASSET_CATEGORY_LABELS: Record<string, string> = {
  EQUITY: "Equity",
  REAL_ESTATE: "Real Estate",
  DEBT: "Debt",
  CASH_SAVINGS: "Cash & Savings",
  COMMODITIES: "Commodities",
  CRYPTO: "Crypto",
  ALTERNATIVES: "Alternatives",
  OTHER: "Other",
};

export const LIABILITY_TYPE_LABELS: Record<string, string> = {
  HOME_LOAN: "Home Loan",
  VEHICLE_LOAN: "Vehicle Loan",
  PERSONAL_LOAN: "Personal Loan",
  EDUCATION_LOAN: "Education Loan",
  CREDIT_CARD: "Credit Card",
  GOLD_LOAN: "Gold Loan",
  BUSINESS_LOAN: "Business Loan",
  FRIENDS_FAMILY: "Friends / Family",
  OTHER: "Other",
};

export const ACCOUNT_GROUP_LABELS: Record<string, string> = {
  BANK: "Banks",
  BROKER: "Investments & Brokers",
  CREDIT_CARD: "Credit Cards",
  CASH: "Cash & Wallets",
};

export function getCurrencyConfig(code: SupportedCurrency) {
  return BRAND.currencies.find((c) => c.code === code) ?? BRAND.currencies[0];
}

export function convertFromInr(amountInInr: number, currency: SupportedCurrency): number {
  const cfg = getCurrencyConfig(currency);
  return amountInInr * cfg.rateFromInr;
}

function trimZeros(value: number, decimals: number): string {
  return Number(value.toFixed(decimals)).toString();
}

export function formatMoney(
  amountInInr: number,
  options: {
    currency?: SupportedCurrency;
    mode?: NumberFormatMode;
    signed?: boolean;
    masked?: boolean;
  } = {}
): string {
  if (options.masked) {
    return "••••••";
  }

  const currency = options.currency ?? BRAND.defaultCurrency;
  const mode = options.mode ?? "compact";
  const converted = convertFromInr(amountInInr, currency);
  const abs = Math.abs(converted);
  const cfg = getCurrencyConfig(currency);
  const sign = converted < 0 ? "−" : options.signed && converted > 0 ? "+" : "";

  if (mode === "exact") {
    const locale = currency === "INR" ? "en-IN" : "en-US";
    const formatted = new Intl.NumberFormat(locale, {
      maximumFractionDigits: abs < 100 ? 2 : 0,
    }).format(abs);
    return `${sign}${cfg.symbol}${formatted}`;
  }

  if (currency === "INR") {
    if (abs >= 1_00_00_000) return `${sign}₹${trimZeros(abs / 1_00_00_000, 2)} Cr`;
    if (abs >= 1_00_000) return `${sign}₹${trimZeros(abs / 1_00_000, 2)}L`;
    if (abs >= 1_000) return `${sign}₹${trimZeros(abs / 1_000, 1)}K`;
    return `${sign}₹${Math.round(abs)}`;
  }

  if (abs >= 1_000_000) return `${sign}${cfg.symbol}${trimZeros(abs / 1_000_000, 2)}M`;
  if (abs >= 1_000) return `${sign}${cfg.symbol}${trimZeros(abs / 1_000, 1)}K`;
  return `${sign}${cfg.symbol}${Math.round(abs)}`;
}

export function formatShortDate(isoDate: string): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  if (!y || !m || !d) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

export function formatMonthLabel(isoDate: string): string {
  const [y, m] = isoDate.split("-").map(Number);
  if (!y || !m) return isoDate;
  const dt = new Date(Date.UTC(y, m - 1, 1));
  return dt.toLocaleDateString("en-IN", {
    month: "short",
    year: "2-digit",
    timeZone: "UTC",
  });
}

export function getCategoryLabel(category: string): string {
  return CATEGORY_META[category]?.label ?? category;
}

export function getCategoryColor(category: string): string {
  return CATEGORY_META[category]?.color ?? "#71717B";
}
