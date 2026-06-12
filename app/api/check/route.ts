import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRentRegulated, createLead, logEvent } from "@/lib/db";
import { getTrendsCached } from "@/lib/market";
import { computeLeverageScore } from "@/lib/leverage";
import { SMALL_INCREASE_THRESHOLD, type LeadRoute, type PropertyType } from "@/lib/types";

const CheckSchema = z.object({
  zip: z.string().regex(/^\d{5}$/, "Enter a 5-digit ZIP code"),
  propertyType: z.enum(["apartment", "condo", "single_family", "townhome"]),
  currentRent: z.number().min(200).max(20000),
  proposedRent: z.number().min(200).max(25000),
  leaseEnd: z.string().min(1),
  tenureYears: z.number().min(0).max(60).nullable().optional(),
  email: z.string().email("Enter a valid email"),
  sessionId: z.string().max(64).nullable().optional(),
});

export async function POST(req: NextRequest) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const parsed = CheckSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check your inputs" },
      { status: 400 }
    );
  }
  const d = parsed.data;

  if (d.proposedRent <= d.currentRent) {
    return NextResponse.json(
      { error: "Proposed rent must be higher than current rent — if it isn't, congratulations, you don't need us!" },
      { status: 400 }
    );
  }

  const increaseAmount = d.proposedRent - d.currentRent;
  const tenureMonths = d.tenureYears != null ? Math.round(d.tenureYears * 12) : null;

  // Market trends (cached by ZIP, 7-day TTL — protects RentCast quota)
  const trends = await getTrendsCached(d.zip);
  const { score } = computeLeverageScore({
    currentRent: d.currentRent,
    proposedRent: d.proposedRent,
    trends,
    propertyType: d.propertyType as PropertyType,
    tenureMonths,
  });

  // Routing
  let route: LeadRoute = "full";
  const regulated = await checkRentRegulated(d.zip);
  if (increaseAmount < SMALL_INCREASE_THRESHOLD) {
    route = "small_increase";
  } else if (regulated.regulated) {
    route = "rent_regulated";
  }

  const lead = await createLead({
    email: d.email.toLowerCase(),
    zip: d.zip,
    property_type: d.propertyType as PropertyType,
    current_rent: d.currentRent,
    proposed_rent: d.proposedRent,
    lease_end: d.leaseEnd || null,
    tenure_months: tenureMonths,
    leverage_score: score,
    route,
  });

  const sessionId = d.sessionId ?? null;
  await logEvent("check_completed", {
    sessionId,
    leadId: lead.id,
    payload: { zip: d.zip, increaseAmount, score, route },
  });
  if (route === "small_increase") {
    await logEvent("route_small_increase", { sessionId, leadId: lead.id });
    // Honest routing: send the free template right away.
    const { emails } = await import("@/lib/email/templates");
    const { env } = await import("@/lib/env");
    emails
      .smallIncreaseTemplate(lead.email, lead.id, {
        templateUrl: `${env.baseUrl()}/template`,
        increaseAmount: Math.round(increaseAmount),
      })
      .catch((e) => console.error("[check] template email failed", e));
  } else if (route === "rent_regulated") {
    await logEvent("route_rent_regulated", {
      sessionId,
      leadId: lead.id,
      payload: { jurisdiction: regulated.jurisdiction },
    });
  }

  return NextResponse.json({ leadId: lead.id, route });
}
