import { z } from "zod";

export const pinValueSchema = z
  .string()
  .regex(/^(\d{4}|\d{6})$/, "PIN must be 4 or 6 digits");

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name is too long"),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address")
    .max(160),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(128, "Password is too long")
    .regex(/[A-Za-z]/, "Password must contain at least one letter")
    .regex(/\d/, "Password must contain at least one number"),
  pin: pinValueSchema.optional(),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address"),
  password: z.string().min(1, "Password is required").max(128),
});

export const setupPinSchema = z.object({
  pin: pinValueSchema,
  pinIdleMinutes: z.coerce
    .number()
    .int()
    .refine((v) => v === 5 || v === 15 || v === 30 || v === 60, {
      message: "Idle timeout must be 5, 15, 30, or 60 minutes",
    })
    .default(15),
  currentPin: pinValueSchema.optional(),
  password: z.string().min(1).max(128).optional(),
});

export const verifyPinSchema = z.object({
  pin: pinValueSchema,
});

export const disablePinSchema = z.object({
  currentPin: pinValueSchema.optional(),
  password: z.string().min(1).max(128).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type SetupPinInput = z.infer<typeof setupPinSchema>;
export type VerifyPinInput = z.infer<typeof verifyPinSchema>;
