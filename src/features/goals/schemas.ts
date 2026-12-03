import { z } from "zod";

export const goalCategorySchema = z.enum([
  "RETIREMENT",
  "HOME",
  "EMERGENCY",
  "TRAVEL",
  "EDUCATION",
  "VEHICLE",
  "GENERAL",
]);

export const createGoalSchema = z.object({
  name: z.string().trim().min(1, "Goal name is required").max(120),
  category: goalCategorySchema.default("GENERAL"),
  targetAmount: z.number().finite().positive("Target corpus must be positive"),
  currentAmount: z.number().finite().min(0, "Saved amount cannot be negative"),
  monthlyContribution: z
    .number()
    .finite()
    .min(0, "Monthly contribution cannot be negative"),
  targetDate: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Target month must be YYYY-MM"),
  notes: z.string().max(300).nullable().optional(),
});

export const updateGoalSchema = createGoalSchema.partial();

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
