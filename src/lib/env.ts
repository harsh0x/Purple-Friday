import { z } from "zod";

const trimmedOptional = z
  .string()
  .optional()
  .transform((v) => (typeof v === "string" ? v.trim() : v))
  .transform((v) => (v === "" ? undefined : v));

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: trimmedOptional,
  NEXTAUTH_SECRET: z.string().min(16).default("purple-friday-default-nextauth-secret-key-32chars"),
  ADMIN_JWT_SECRET: z.string().min(16).default("purple-friday-default-admin-jwt-secret-key-32ch"),
  CRON_SECRET: z.string().min(8).default("pf-cron-secret-token"),

  // Razorpay
  RAZORPAY_KEY_ID: trimmedOptional.refine(
    (v) => !v || v.startsWith("rzp_test_") || v.startsWith("rzp_live_"),
    "RAZORPAY_KEY_ID must start with rzp_test_ or rzp_live_"
  ),
  RAZORPAY_KEY_SECRET: trimmedOptional,
  RAZORPAY_WEBHOOK_SECRET: trimmedOptional,
  ALLOW_TEST_PAYMENTS: trimmedOptional,

  // Shipping (Shiprocket)
  SHIPROCKET_API_USER: trimmedOptional,
  SHIPROCKET_PASSWORD: trimmedOptional,
  SHIPPING_WEBHOOK_SECRET: trimmedOptional,

  // Communication
  RESEND_API_KEY: trimmedOptional,
  WHATSAPP_API_TOKEN: trimmedOptional,
  WHATSAPP_PHONE_NUMBER_ID: trimmedOptional,
});

export type Env = z.infer<typeof EnvSchema>;

export function validateEnv(): Env {
  const result = EnvSchema.safeParse(process.env);
  if (!result.success) {
    console.error("Invalid environment variables:", result.error.format());
    if (process.env.NODE_ENV === "production") {
      throw new Error("Invalid production environment configuration");
    }
  }
  return result.data || (process.env as unknown as Env);
}

export const env = validateEnv();

export function getRazorpayConfig(): {
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
  isTestMode: boolean;
} {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || "";
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim() || "";
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || undefined;

  if (!keyId || !keySecret) {
    throw new Error("Razorpay credentials are not configured.");
  }
  if (!keyId.startsWith("rzp_test_") && !keyId.startsWith("rzp_live_")) {
    throw new Error("RAZORPAY_KEY_ID must start with rzp_test_ or rzp_live_.");
  }
  const isTestMode = keyId.startsWith("rzp_test_");
  if (
    process.env.NODE_ENV === "production" &&
    isTestMode &&
    process.env.ALLOW_TEST_PAYMENTS?.trim() !== "true"
  ) {
    throw new Error("Test Razorpay keys are disallowed in production unless ALLOW_TEST_PAYMENTS=true.");
  }

  return { keyId, keySecret, webhookSecret, isTestMode };
}
