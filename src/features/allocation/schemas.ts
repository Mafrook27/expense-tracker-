import { z } from "zod";

export const updateTargetsSchema = z.object({
  targets: z
    .array(
      z.object({
        category: z.string().min(1),
        targetPct: z.coerce.number().min(0).max(100),
      })
    )
    .min(1),
});

export const createSipPlanSchema = z.object({
  name: z.string().trim().min(1, "Instrument name is required").max(80),
  category: z.string().trim().min(1).default("EQUITY"),
  allocationPct: z.coerce.number().min(0).max(100).default(0),
  monthlyAmount: z.coerce.number().min(0).default(0),
  monthlyBudget: z.coerce.number().min(0).default(0),
});

export const updateSipBudgetSchema = z.object({
  monthlyBudget: z.coerce.number().min(0),
});
