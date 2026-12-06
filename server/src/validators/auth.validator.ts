import { z } from "zod";

const commonPasswords = new Set(["password1", "12345678", "qwerty123"]);

export const usernameSchema = z
  .string()
  .trim()
  .min(3)
  .max(20)
  .regex(
    /^[A-Za-z][A-Za-z0-9_]*$/,
    "Username must start with a letter and contain only letters, numbers, and underscores",
  );

export const emailSchema = z.string().trim().toLowerCase().email().max(254);

export const passwordSchema = z
  .string()
  .min(8)
  .max(64)
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter")
  .regex(/[0-9]/, "Password must contain at least one number")
  .regex(/^\S+$/, "Password must not contain spaces")
  .refine((password) => !commonPasswords.has(password.toLowerCase()), "Password is too common");

export const registerSchema = z
  .object({
    username: usernameSchema,
    email: emailSchema,
    password: passwordSchema,
    confirmPassword: z.string(),
  })
  .refine((body) => body.password === body.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(1),
  password: z.string().min(1),
});
