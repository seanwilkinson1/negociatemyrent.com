import { NextResponse } from "next/server";
import { listKitRequests, listLeads, listOrders } from "@/lib/db";
import { emails } from "@/lib/email/templates";
import { env } from "@/lib/env";
import { signedUrl } from "@/lib/signed-links";

export const maxDuration = 60;

/**
 * Scheduled email engine. Idempotent — every send is guarded by the
 * email log, so this can run as often as you like.
 *
 * Wire-up: Vercel cron (vercel.json hits this hourly) or Supabase pg_cron
 * calling the deployed URL. Locally: curl http://localhost:3000/api/cron
 *
 * Handles:
 *  1. Reality Check non-buyer sequence (3 emails over 5 days)
 *  2. Intake reminders (2h / 24h after purchase without intake)
 *  3. Day-7 outcome check-in after delivery
 *  4. Renewal Radar annual 60-days-before-renewal trigger (stub)
 */
export async function GET() {
  const now = Date.now();
  const HOUR = 3600 * 1000;
  const DAY = 24 * HOUR;
  const sent: string[] = [];

  const [leads, orders, kits] = await Promise.all([listLeads(), listOrders(), listKitRequests()]);
  const buyerEmails = new Set(orders.map((o) => o.email.toLowerCase()));
  const buyerLeadIds = new Set(orders.map((o) => o.lead_id).filter(Boolean));

  // ── 1. Non-buyer sequence ─────────────────────────────────────────────────
  for (const lead of leads) {
    if (lead.route === "small_increase") continue; // they get the template email instead
    if (buyerEmails.has(lead.email.toLowerCase()) || buyerLeadIds.has(lead.id)) continue;

    const age = now - new Date(lead.created_at).getTime();
    const increaseAmount = Math.round(lead.proposed_rent - lead.current_rent);
    const resultsUrl = `${env.baseUrl()}/check/results/${lead.id}`;

    if (age >= 1 * HOUR) {
      await emails.checkSequence1(lead.email, lead.id, {
        score: lead.leverage_score ?? 50,
        increaseAmount,
        increasePct: ((increaseAmount / lead.current_rent) * 100).toFixed(1),
        resultsUrl,
      });
      sent.push(`seq1:${lead.id}`);
    }
    if (age >= 2 * DAY) {
      await emails.checkSequence2(lead.email, lead.id, { resultsUrl });
      sent.push(`seq2:${lead.id}`);
    }
    if (age >= 4 * DAY) {
      await emails.checkSequence3(lead.email, lead.id, { increaseAmount, resultsUrl });
      sent.push(`seq3:${lead.id}`);
    }
  }

  // ── 2. Intake reminders ───────────────────────────────────────────────────
  const kitByOrder = new Map(kits.map((k) => [k.order_id, k]));
  for (const order of orders) {
    if (order.product !== "kit" || order.status !== "paid") continue;
    const kit = kitByOrder.get(order.id);
    if (kit?.intake) continue; // intake done

    const age = now - new Date(order.created_at).getTime();
    const welcomeUrl = signedUrl(`/welcome?order=${order.id}`, order.id, "order");
    if (age >= 2 * HOUR) {
      await emails.intakeReminder(order.email, order.id, "2h", {
        welcomeUrl,
        hoursSince: Math.round(age / HOUR),
      });
      sent.push(`intake2h:${order.id}`);
    }
    if (age >= 24 * HOUR) {
      await emails.intakeReminder(order.email, order.id, "24h", {
        welcomeUrl,
        hoursSince: Math.round(age / HOUR),
      });
      sent.push(`intake24h:${order.id}`);
    }
  }

  // ── 3. Day-7 outcome check-in ─────────────────────────────────────────────
  const orderById = new Map(orders.map((o) => [o.id, o]));
  for (const kit of kits) {
    if (kit.status !== "delivered" || !kit.delivered_at || !kit.intake) continue;
    const order = orderById.get(kit.order_id);
    if (!order || order.product !== "kit") continue;
    if (now - new Date(kit.delivered_at).getTime() >= 7 * DAY) {
      await emails.day7Checkin(order.email, kit.id, {
        name: kit.intake.full_name.split(" ")[0],
      });
      sent.push(`day7:${kit.id}`);
    }
  }

  // ── 4. Renewal Radar 60-day trigger (stub — fires for active subs) ───────
  for (const order of orders) {
    if (!order.radar_sub_id || order.status !== "paid") continue;
    const kit = kitByOrder.get(order.id);
    if (!kit?.intake?.renewal_deadline || kit.status !== "delivered") continue;
    // Next renewal ≈ last deadline + 1 year; trigger inside the 60-day window.
    const nextRenewal = new Date(kit.intake.renewal_deadline).getTime() + 365 * DAY;
    if (now >= nextRenewal - 60 * DAY && now < nextRenewal) {
      await emails.radarRenewalSoon(order.email, kit.id, {
        name: kit.intake.full_name.split(" ")[0],
        renewalDate: new Date(nextRenewal).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        }),
        kitUrl: signedUrl(`/letter/${kit.id}`, kit.id, "kit"),
      });
      sent.push(`radar:${kit.id}`);
    }
  }

  return NextResponse.json({ ok: true, attempted: sent });
}
