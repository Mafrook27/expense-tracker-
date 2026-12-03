/**
 * Credit card debt can exist as a negative card account balance and as a
 * CREDIT_CARD liability entry. Count it once: card accounts win when they carry
 * debt, otherwise the liability entries are used.
 */
export function liabilityTotalsByType(
  accountRows: readonly { type: string; balance: number }[],
  liabilityRows: readonly { type: string; outstandingBalance: number }[]
): Map<string, number> {
  const cardDebt = accountRows
    .filter((a) => a.type === "CREDIT_CARD" && a.balance < 0)
    .reduce((sum, a) => sum + Math.abs(a.balance), 0);

  const byType = new Map<string, number>();
  for (const l of liabilityRows) {
    byType.set(l.type, (byType.get(l.type) ?? 0) + l.outstandingBalance);
  }
  if (cardDebt > 0) byType.set("CREDIT_CARD", cardDebt);
  return byType;
}
