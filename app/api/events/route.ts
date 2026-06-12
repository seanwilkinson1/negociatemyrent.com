import { NextRequest, NextResponse } from "next/server";
import { logEvent } from "@/lib/db";
import type { EventName } from "@/lib/types";

const VALID: Set<string> = new Set([
  "landing_view", "city_page_view", "check_started", "check_completed", "route_small_increase",
  "route_rent_regulated", "results_view", "checkout_view", "bump_added",
  "purchase_kit", "purchase_diy", "exit_intent_shown", "upsell1_view",
  "upsell1_purchase", "radar_view", "radar_purchase", "intake_completed",
  "kit_delivered", "claim_submitted", "claim_approved",
]);

export async function POST(req: NextRequest) {
  try {
    const { name, payload, sessionId, leadId } = await req.json();
    if (!VALID.has(name)) {
      return NextResponse.json({ error: "unknown event" }, { status: 400 });
    }
    await logEvent(name as EventName, {
      sessionId: typeof sessionId === "string" ? sessionId.slice(0, 64) : null,
      leadId: typeof leadId === "string" ? leadId.slice(0, 64) : null,
      payload: payload && typeof payload === "object" ? payload : {},
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
