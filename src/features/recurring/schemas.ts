import { z } from "zod";
import { transactionTypeSchema } from "@/features/transactions/schemas";

export const createRecurringSchema = z.object({
  accountId: z.string().trim().min(1, "Account is required"),
  type: transactionTypeSchema,
  category: z.string().trim().min(1, "Category is required").max(50),
  description: z.string().trim().min(1, "Description is required").max(160),
  amount: z.number().finite().positive("Amount must be positive"),
  dayOfMonth: z.number().int().min(1).max(28),
  active: z.boolean().default(true),
});

export const updateRecurringSchema = createRecurringSchema.partial();

export type CreateRecurringInput = z.infer<typeof createRecurringSchema>;
export type UpdateRecurringInput = z.infer<typeof updateRecurringSchema>;
