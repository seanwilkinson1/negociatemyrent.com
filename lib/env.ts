/**
 * Central env access. Every external provider checks its own key AND the
 * global MOCK_MODE flag, so the app degrades gracefully to fixtures when
 * any credential is missing.
 */

function flag(v: string | undefined): boolean {
  return v === "true" || v === "1" || v === "yes";
}

export const env = {
  get mockMode() {
    return flag(process.env.MOCK_MODE);
  },

  anthropicKey: () => process.env.ANTHROPIC_API_KEY || null,
  rentcastKey: () => process.env.RENTCAST_API_KEY || null,
  stripeSecretKey: () => process.env.STRIPE_SECRET_KEY || null,
  stripeWebhookSecret: () => process.env.STRIPE_WEBHOOK_SECRET || null,
  stripePublishableKey: () => process.env.STRIPE_PUBLISHABLE_KEY || null,
  supabaseUrl: () => process.env.SUPABASE_URL || null,
  supabaseAnonKey: () => process.env.SUPABASE_ANON_KEY || null,
  supabaseServiceRoleKey: () => process.env.SUPABASE_SERVICE_ROLE_KEY || null,
  resendKey: () => process.env.RESEND_API_KEY || null,

  adminEmail: () => process.env.ADMIN_EMAIL || "admin@negotiatemyrent.com",
  linkSigningSecret: () => process.env.LINK_SIGNING_SECRET || "dev-only-change-me",
  baseUrl: () => process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000",
};

/** True when this subsystem should use fixtures instead of the real provider. */
export const useMock = {
  market: () => env.mockMode || !env.rentcastKey(),
  anthropic: () => env.mockMode || !env.anthropicKey(),
  stripe: () => env.mockMode || !env.stripeSecretKey(),
  db: () => env.mockMode || !env.supabaseUrl() || !env.supabaseServiceRoleKey(),
  email: () => env.mockMode || !env.resendKey(),
};
