import { Resend } from "resend";
import { env, useMock } from "@/lib/env";
import { mockStore } from "@/lib/mock/store";

/**
 * Email dispatch. Mock mode writes to the mock outbox (.mockdata/db.json →
 * emails[]) and logs to console so the funnel is fully inspectable locally.
 */

let resendClient: Resend | null = null;

function resend(): Resend {
  if (!resendClient) {
    const key = env.resendKey();
    if (!key) throw new Error("RESEND_API_KEY missing");
    resendClient = new Resend(key);
  }
  return resendClient;
}

const FROM = "NegotiateMyRent <kits@negotiatemyrent.com>";

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  template: string; // identifier for idempotency / sequence tracking
  relatedId?: string; // lead id, order id, kit id…
}): Promise<void> {
  if (useMock.email()) {
    await mockStore.insert<Record<string, unknown>>("emails", {
      to: params.to,
      subject: params.subject,
      html: params.html,
      template: params.template,
      related_id: params.relatedId ?? null,
      sent_at: new Date().toISOString(),
    });
    console.log(`[mock email] → ${params.to} :: ${params.subject} (${params.template})`);
    return;
  }
  await resend().emails.send({
    from: FROM,
    to: params.to,
    subject: params.subject,
    html: params.html,
  });
}

/** Has this template already been sent for this related id? (sequence idempotency) */
export async function alreadySent(template: string, relatedId: string): Promise<boolean> {
  if (useMock.email()) {
    const hit = await mockStore.findOne(
      "emails",
      (r) => r.template === template && r.related_id === relatedId
    );
    return !!hit;
  }
  // Real mode: email_log table (see migration 0002)
  const { supabaseAdmin } = await import("@/lib/supabase/server");
  const { data } = await supabaseAdmin()
    .from("email_log")
    .select("id")
    .eq("template", template)
    .eq("related_id", relatedId)
    .maybeSingle();
  return !!data;
}

export async function recordSent(template: string, relatedId: string, to: string): Promise<void> {
  if (useMock.email()) return; // mock outbox already records
  const { supabaseAdmin } = await import("@/lib/supabase/server");
  await supabaseAdmin().from("email_log").insert({ template, related_id: relatedId, to_email: to });
}

export async function notifyAdmin(subject: string, html: string): Promise<void> {
  await sendEmail({
    to: env.adminEmail(),
    subject: `[NMR admin] ${subject}`,
    html,
    template: "admin_notification",
  });
}
