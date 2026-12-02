import { z } from "zod";

export const transactionTypeSchema = z.enum([
  "EXPENSE",
  "INCOME",
  "INVESTMENT",
  "TRANSFER",
]);

export const createTransactionSchema = z.object({
  accountId: z.string().min(1, "Account is required"),
  type: transactionTypeSchema,
  category: z.string().min(1, "Category is required").max(48),
  description: z.string().trim().min(1, "Description is required").max(160),
  amount: z.number().finite().positive("Amount must be greater than zero"),
  currency: z.string().min(3).max(6).default("INR"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  isRecurring: z.boolean().default(false),
  tags: z.string().max(160).optional().default(""),
  notes: z.string().max(400).nullable().optional(),
});

export const updateTransactionSchema = createTransactionSchema.partial();

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;
export type UpdateTransactionInput = z.infer<typeof updateTransactionSchema>;

export function accountBalanceDelta(type: string, amount: number): number {
  if (type === "INCOME") return amount;
  if (type === "EXPENSE" || type === "INVESTMENT") return -amount;
  return 0;
}
