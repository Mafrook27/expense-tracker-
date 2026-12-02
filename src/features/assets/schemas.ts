import { z } from "zod";

export const assetCategorySchema = z.enum([
  "EQUITY",
  "REAL_ESTATE",
  "DEBT",
  "COMMODITIES",
  "CASH_SAVINGS",
  "CRYPTO",
  "ALTERNATIVES",
  "OTHER",
]);

export const createAssetSchema = z.object({
  name: z.string().trim().min(1, "Asset name is required").max(120),
  category: assetCategorySchema,
  subType: z.string().trim().min(1, "Sub-type is required").max(80),
  investedAmount: z.number().finite().min(0, "Invested amount cannot be negative"),
  currentValue: z.number().finite().min(0, "Current value cannot be negative"),
  currency: z.string().min(3).max(6).default("INR"),
  geography: z.string().trim().min(1).max(40).default("India"),
  institution: z.string().trim().max(80).nullable().optional(),
  tags: z.string().trim().max(120).default(""),
});

export const updateAssetSchema = createAssetSchema.partial();

export type CreateAssetInput = z.infer<typeof createAssetSchema>;
export type UpdateAssetInput = z.infer<typeof updateAssetSchema>;
