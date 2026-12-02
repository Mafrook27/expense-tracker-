import { z } from "zod";

export const accountTypeSchema = z.enum([
  "SAVINGS",
  "CHECKING",
  "CREDIT_CARD",
  "CASH",
  "BROKER",
]);

export const accountGroupTypeSchema = z.enum([
  "BANK",
  "BROKER",
  "CREDIT_CARD",
  "CASH",
]);

export const createAccountSchema = z.object({
  name: z.string().trim().min(1, "Account name is required").max(80),
  type: accountTypeSchema,
  groupType: accountGroupTypeSchema.optional(),
  institution: z.string().trim().min(1, "Institution is required").max(80),
  bankSlug: z.string().trim().max(16).nullable().optional(),
  accountMask: z.string().trim().max(8).nullable().optional(),
  isDefault: z.boolean().default(false),
  isEmergency: z.boolean().default(false),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/).default("#2563EB"),
  balance: z.number().finite().default(0),
  currency: z.string().min(3).max(6).default("INR"),
});

export const updateAccountSchema = createAccountSchema.partial();

export type CreateAccountInput = z.infer<typeof createAccountSchema>;
export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;

export function inferGroupType(type: z.infer<typeof accountTypeSchema>): z.infer<typeof accountGroupTypeSchema> {
  if (type === "BROKER") return "BROKER";
  if (type === "CREDIT_CARD") return "CREDIT_CARD";
  if (type === "CASH") return "CASH";
  return "BANK";
}
