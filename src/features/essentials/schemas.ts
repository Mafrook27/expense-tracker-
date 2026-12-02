import { z } from "zod";

export const updateFinancialProfileSchema = z.object({
  monthlyIncome: z.number().finite().min(0),
  monthlyExpense: z.number().finite().min(0),
  termInsuranceCover: z.number().finite().min(0),
  healthInsuranceCover: z.number().finite().min(0),
  dependents: z.number().int().min(0).max(20),
});

export type UpdateFinancialProfileInput = z.infer<typeof updateFinancialProfileSchema>;
