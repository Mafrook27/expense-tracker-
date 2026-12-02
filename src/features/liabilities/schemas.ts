import { z } from "zod";

export const liabilityTypeSchema = z.enum([
  "HOME_LOAN",
  "VEHICLE_LOAN",
  "PERSONAL_LOAN",
  "EDUCATION_LOAN",
  "CREDIT_CARD",
  "GOLD_LOAN",
  "BUSINESS_LOAN",
  "FRIENDS_FAMILY",
  "OTHER",
]);

export const createLiabilitySchema = z.object({
  name: z.string().trim().min(1, "Liability name is required").max(120),
  type: liabilityTypeSchema,
  principalAmount: z.number().finite().min(0, "Principal cannot be negative"),
  outstandingBalance: z.number().finite().min(0, "Outstanding balance cannot be negative"),
  interestRate: z.number().finite().min(0).max(100).default(0),
  emiAmount: z.number().finite().min(0).default(0),
  currency: z.string().min(3).max(6).default("INR"),
});

export const updateLiabilitySchema = createLiabilitySchema.partial();

export type CreateLiabilityInput = z.infer<typeof createLiabilitySchema>;
export type UpdateLiabilityInput = z.infer<typeof updateLiabilitySchema>;
