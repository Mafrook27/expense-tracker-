import { z } from "zod";

export const estateAccountStatusSchema = z.enum([
  "RECOVERED",
  "IN_PROGRESS",
  "PENDING",
  "NOT_VERIFIED",
]);
export const estateAmountStatusSchema = z.enum(["EXACT", "APPROX", "UNKNOWN"]);
export const estateEntryKindSchema = z.enum(["WITHDRAWAL", "LOAN_REPAID", "OTHER"]);

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .optional()
    .transform((v) => (v ? v : null));

const isoDate = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
  .nullable()
  .optional()
  .transform((v) => v ?? null);

export const createEstateAccountSchema = z.object({
  institution: z.string().trim().min(1, "Bank name is required").max(80),
  accountLabel: optionalText(80),
  expectedAmount: z.number().finite().min(0, "Amount cannot be negative").default(0),
  amountStatus: estateAmountStatusSchema.default("APPROX"),
  status: estateAccountStatusSchema.default("PENDING"),
  notes: optionalText(300),
});
export const updateEstateAccountSchema = createEstateAccountSchema.partial();

export const createEstateEntrySchema = z.object({
  kind: estateEntryKindSchema,
  estateAccountId: z.string().trim().min(1).nullable().optional().transform((v) => v ?? null),
  date: isoDate,
  party: optionalText(80),
  holder: optionalText(80),
  amount: z.number().finite().positive("Amount must be positive"),
  notes: optionalText(300),
});
export const updateEstateEntrySchema = createEstateEntrySchema.partial();

/** One-time import of the starting list (accounts referenced by `ref`). */
export const importEstateSchema = z.object({
  accounts: z
    .array(createEstateAccountSchema.extend({ ref: z.string().trim().min(1).max(40) }))
    .max(50),
  entries: z
    .array(
      createEstateEntrySchema
        .omit({ estateAccountId: true })
        .extend({ accountRef: z.string().trim().max(40).nullable().optional() })
    )
    .max(200)
    .default([]),
});

export type CreateEstateAccountInput = z.infer<typeof createEstateAccountSchema>;
export type UpdateEstateAccountInput = z.infer<typeof updateEstateAccountSchema>;
export type CreateEstateEntryInput = z.infer<typeof createEstateEntrySchema>;
export type UpdateEstateEntryInput = z.infer<typeof updateEstateEntrySchema>;
export type ImportEstateInput = z.infer<typeof importEstateSchema>;
