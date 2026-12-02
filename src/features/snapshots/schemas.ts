import { z } from "zod";

export const createLiveSnapshotSchema = z.object({
  mode: z.literal("live"),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD")
    .optional(),
  label: z.string().trim().max(80).nullable().optional(),
});

export const createManualSnapshotSchema = z.object({
  mode: z.literal("manual"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  totalAssets: z.number().finite().min(0),
  totalLiabilities: z.number().finite().min(0),
  label: z.string().trim().max(80).nullable().optional(),
});

export const createSnapshotSchema = z.discriminatedUnion("mode", [
  createLiveSnapshotSchema,
  createManualSnapshotSchema,
]);

export const updateSnapshotSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD").optional(),
  label: z.string().trim().max(80).nullable().optional(),
  totalAssets: z.number().finite().min(0).optional(),
  totalLiabilities: z.number().finite().min(0).optional(),
});

export type CreateSnapshotInput = z.infer<typeof createSnapshotSchema>;
export type UpdateSnapshotInput = z.infer<typeof updateSnapshotSchema>;
