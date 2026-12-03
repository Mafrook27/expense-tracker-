import { z } from "zod";

export const upsertBudgetSchema = z.object({
  category: z.string().trim().min(1, "Category is required").max(50),
  monthlyLimit: z.number().finite().min(0, "Monthly limit cannot be negative"),
});

export type UpsertBudgetInput = z.infer<typeof upsertBudgetSchema>;
