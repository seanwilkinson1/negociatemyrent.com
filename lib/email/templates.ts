import { render } from "@react-email/render";
import { createElement, type ReactElement } from "react";
import { sendEmail, alreadySent, recordSent } from "./send";
import * as E from "@/emails";

async function renderAndSend(params: {
  to: string;
  subject: string;
  element: ReactElement;
  template: string;
  relatedId?: string;
  once?: boolean; // skip if already sent for this relatedId
}): Promise<void> {
  if (params.once && params.relatedId) {
    if (await alreadySent(params.template, params.relatedId)) return;
  }
  const html = await render(params.element);
  await sendEmail({
    to: params.to,
    subject: params.subject,
    html,
    template: params.template,
    relatedId: params.relatedId,
  });
  if (params.relatedId) await recordSent(params.template, params.relatedId, params.to);
}

export const emails = {
  checkSequence1: (to: string, leadId: string, props: Parameters<typeof E.CheckSequence1>[0]) =>
    renderAndSend({
      to,
      subject: `Your leverage score: ${props.score}/100`,
      element: createElement(E.CheckSequence1, props),
      template: "check_seq_1",
      relatedId: leadId,
      once: true,
    }),

  checkSequence2: (to: string, leadId: string, props: Parameters<typeof E.CheckSequence2>[0]) =>
    renderAndSend({
      to,
      subject: "The $2,400 letter (a true story)",
      element: createElement(E.CheckSequence2, props),
      template: "check_seq_2",
      relatedId: leadId,
      once: true,
    }),

  checkSequence3: (to: string, leadId: string, props: Parameters<typeof E.CheckSequence3>[0]) =>
    renderAndSend({
      to,
      subject: `Every month you wait costs you $${props.increaseAmount}`,
      element: createElement(E.CheckSequence3, props),
      template: "check_seq_3",
      relatedId: leadId,
      once: true,
    }),

  orderConfirmation: (to: string, orderId: string, props: Parameters<typeof E.OrderConfirmation>[0]) =>
    renderAndSend({
      to,
      subject: "Order confirmed — one quick form and we start building",
      element: createElement(E.OrderConfirmation, props),
      template: "order_confirmation",
      relatedId: orderId,
      once: true,
    }),

  intakeReminder: (to: string, orderId: string, stage: "2h" | "24h", props: Parameters<typeof E.IntakeReminder>[0]) =>
    renderAndSend({
      to,
      subject:
        stage === "2h"
          ? "Your kit is waiting on one form (3 minutes)"
          : "Still here — your kit can't start without you",
      element: createElement(E.IntakeReminder, props),
      template: `intake_reminder_${stage}`,
      relatedId: orderId,
      once: true,
    }),

  kitDelivery: (to: string, kitId: string, props: Parameters<typeof E.KitDelivery>[0]) =>
    renderAndSend({
      to,
      subject: "Your counter-offer is ready. Read this before you send it.",
      element: createElement(E.KitDelivery, props),
      template: "kit_delivery",
      relatedId: kitId,
    }),

  day7Checkin: (to: string, kitId: string, props: Parameters<typeof E.Day7Checkin>[0]) =>
    renderAndSend({
      to,
      subject: "Did your landlord respond?",
      element: createElement(E.Day7Checkin, props),
      template: "day7_checkin",
      relatedId: kitId,
      once: true,
    }),

  claimReceived: (to: string, claimId: string) =>
    renderAndSend({
      to,
      subject: "We got your guarantee claim",
      element: createElement(E.ClaimReceived),
      template: "claim_received",
      relatedId: claimId,
    }),

  claimApproved: (to: string, claimId: string) =>
    renderAndSend({
      to,
      subject: "Claim approved — your refund is on the way",
      element: createElement(E.ClaimApproved),
      template: "claim_approved",
      relatedId: claimId,
    }),

  claimDenied: (to: string, claimId: string, reason: string) =>
    renderAndSend({
      to,
      subject: "About your guarantee claim",
      element: createElement(E.ClaimDenied, { reason }),
      template: "claim_denied",
      relatedId: claimId,
    }),

  radarRenewalSoon: (to: string, kitId: string, props: Parameters<typeof E.RadarRenewalSoon>[0]) =>
    renderAndSend({
      to,
      subject: "Your renewal is ~60 days out — we already ran your numbers",
      element: createElement(E.RadarRenewalSoon, props),
      template: "radar_renewal_soon",
      relatedId: kitId,
    }),

  smallIncreaseTemplate: (to: string, leadId: string, props: Parameters<typeof E.SmallIncreaseTemplate>[0]) =>
    renderAndSend({
      to,
      subject: "Our honest verdict + your free negotiation template",
      element: createElement(E.SmallIncreaseTemplate, props),
      template: "small_increase_template",
      relatedId: leadId,
      once: true,
    }),

  diyDelivery: (to: string, orderId: string, props: Parameters<typeof E.DiyDelivery>[0]) =>
    renderAndSend({
      to,
      subject: "Your DIY Kit is ready",
      element: createElement(E.DiyDelivery, props),
      template: "diy_delivery",
      relatedId: orderId,
    }),
};
