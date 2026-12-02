export type SupportedCurrency = "INR" | "USD" | "EUR" | "GBP" | "SGD" | "AED";

export const BRAND = {
  name: "Outlay",
  wordmarkDot: ".",
  tagline: "Every rupee accounted for.",
  description:
    "Personal expense tracker, cash-flow ledger, and net-worth PWA. All your spending and balances in one clean ledger.",
  defaultCurrency: "INR" as SupportedCurrency,
  currencies: [
    { code: "INR", symbol: "₹", label: "INR · ₹", rateFromInr: 1 },
    { code: "USD", symbol: "$", label: "USD · $", rateFromInr: 1 / 85.5 },
    { code: "EUR", symbol: "€", label: "EUR · €", rateFromInr: 1 / 91.2 },
    { code: "GBP", symbol: "£", label: "GBP · £", rateFromInr: 1 / 108.4 },
    { code: "SGD", symbol: "S$", label: "SGD · S$", rateFromInr: 1 / 63.8 },
    { code: "AED", symbol: "AED ", label: "AED", rateFromInr: 1 / 23.28 },
  ] as const,
} as const;
