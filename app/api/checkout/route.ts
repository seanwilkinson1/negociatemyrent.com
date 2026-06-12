import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";
import { getLead, getOrder } from "@/lib/db";
import { fulfillDiyOrder, fulfillKitOrder } from "@/lib/orders";
import { signId } from "@/lib/signed-links";
import {
  createDiyPaymentIntent,
  createKitPaymentIntent,
  stripeIsMock,
} from "@/lib/stripe";
import { PRICES } from "@/lib/types";
import { ATTR_COOKIE, parseAttrCookie } from "@/lib/tracking/attribution";
import { getKitRequestByOrder } from "@/lib/db";

const Body = z.object({
  product: z.enum(["kit", "diy"]),
  checkId: z.string().nullable().optional(),
  email: z.string().email(),
  bump: z.boolean().optional().default(false),
  upgradeFrom: z.string().nullable().optional(), // DIY order id for $49-credit upgrade
  sessionId: z.string().max(64).nullable().optional(),
});

export async function POST(req: NextRequest) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Check your inputs" }, { status: 400 });
  }
  const d = parsed.data;

  // Validate the lead if provided
  const lead = d.checkId ? await getLead(d.checkId) : null;
  const attribution = parseAttrCookie(req.cookies.get(ATTR_COOKIE)?.value);

  // DIY→Kit upgrade credit: $49 off within 7 days of the DIY purchase
  let upgradeCredit = 0;
  if (d.product === "kit" && d.upgradeFrom) {
    const diyOrder = await getOrder(d.upgradeFrom);
    if (
      diyOrder &&
      diyOrder.product === "diy" &&
      diyOrder.status === "paid" &&
      Date.now() - new Date(diyOrder.created_at).getTime() < 7 * 24 * 3600 * 1000
    ) {
      upgradeCredit = PRICES.diy;
    }
  }

  const amount =
    d.product === "kit"
      ? PRICES.kit - upgradeCredit + (d.bump ? PRICES.bump : 0)
      : PRICES.diy;

  // ── Mock mode: no Stripe — fulfill immediately ────────────────────────────
  if (stripeIsMock()) {
    const fakePi = `mock_pi_${randomUUID()}`;
    if (d.product === "kit") {
      const order = await fulfillKitOrder({
        paymentIntentId: fakePi,
        email: d.email,
        leadId: lead?.id ?? null,
        bump: d.bump,
        sessionId: d.sessionId,
        attribution,
      });
      return NextResponse.json({
        mock: true,
        orderId: order.id,
        next: `/upgrade?order=${order.id}&t=${signId(order.id, "order")}`,
      });
    }
    const order = await fulfillDiyOrder({
      paymentIntentId: fakePi,
      email: d.email,
      leadId: lead?.id ?? null,
      sessionId: d.sessionId,
      attribution,
    });
    const kit = await getKitRequestByOrder(order.id);
    return NextResponse.json({
      mock: true,
      orderId: order.id,
      next: kit ? `/letter/${kit.id}?t=${signId(kit.id, "kit")}` : "/",
    });
  }

  // ── Real mode: create the PaymentIntent for the embedded Payment Element ──
  if (d.product === "kit") {
    const { clientSecret, paymentIntentId } = await createKitPaymentIntent({
      amount,
      email: d.email,
      checkId: lead?.id ?? null,
      bump: d.bump,
      attribution,
    });
    return NextResponse.json({ clientSecret, paymentIntentId, amount });
  }
  const { clientSecret, paymentIntentId } = await createDiyPaymentIntent({
    amount,
    email: d.email,
    checkId: lead?.id ?? null,
    attribution,
  });
  return NextResponse.json({ clientSecret, paymentIntentId, amount });
}
