import { NextRequest, NextResponse } from "next/server";
import { isAdmin } from "@/lib/admin-auth";
import { getKitRequest, getOrder, logEvent, updateKitRequest } from "@/lib/db";
import { emails } from "@/lib/email/templates";
import { runLetterOnly, runSynthesisAndLetter } from "@/lib/research/pipeline";
import { validateLetter } from "@/lib/research/validator";
import { signedUrl } from "@/lib/signed-links";
import type { Concession, ResearchData } from "@/lib/types";

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json().catch(() => ({}));
  const { kitId, action } = body as { kitId?: string; action?: string };
  if (!kitId || !action) return NextResponse.json({ error: "kitId and action required" }, { status: 400 });

  const kit = await getKitRequest(kitId);
  if (!kit) return NextResponse.json({ error: "kit not found" }, { status: 404 });

  switch (action) {
    case "add_concession": {
      const { propertyName, offerText, sourceUrl, dateSeen } = body;
      if (!propertyName || !offerText) {
        return NextResponse.json({ error: "propertyName and offerText required" }, { status: 400 });
      }
      const concession: Concession = {
        propertyName: String(propertyName).slice(0, 200),
        offerText: String(offerText).slice(0, 300),
        sourceUrl: String(sourceUrl ?? "").slice(0, 500),
        dateSeen: String(dateSeen || new Date().toISOString().slice(0, 10)),
      };
      const research: ResearchData = {
        ...kit.research,
        concessions: [...(kit.research.concessions ?? []), concession],
      };
      await updateKitRequest(kitId, { research, status: "in_review" });
      return NextResponse.json({ ok: true });
    }

    case "remove_concession": {
      const idx = Number(body.index);
      const concessions = [...(kit.research.concessions ?? [])];
      if (idx >= 0 && idx < concessions.length) concessions.splice(idx, 1);
      await updateKitRequest(kitId, { research: { ...kit.research, concessions } });
      return NextResponse.json({ ok: true });
    }

    case "save_research": {
      let parsedResearch: ResearchData;
      try {
        parsedResearch = JSON.parse(String(body.researchJson ?? ""));
      } catch {
        return NextResponse.json({ error: "invalid JSON" }, { status: 400 });
      }
      await updateKitRequest(kitId, { research: parsedResearch, status: "in_review" });
      return NextResponse.json({ ok: true });
    }

    case "regenerate_synthesis": {
      await updateKitRequest(kitId, { status: "in_review" });
      await runSynthesisAndLetter(kitId);
      return NextResponse.json({ ok: true });
    }

    case "regenerate_letter": {
      await updateKitRequest(kitId, { status: "in_review" });
      await runLetterOnly(kitId);
      return NextResponse.json({ ok: true });
    }

    case "save_letter": {
      const text = String(body.letterText ?? "");
      if (text.length < 50) return NextResponse.json({ error: "letter too short" }, { status: 400 });
      const v = validateLetter(text);
      await updateKitRequest(kitId, {
        letter_text: text,
        letter_versions: [
          ...(kit.letter_versions ?? []),
          { text, at: new Date().toISOString(), source: "admin" },
        ],
        validator_flags: v.flags,
        status: "in_review",
      });
      return NextResponse.json({ ok: true, validatorFlags: v.flags });
    }

    case "deliver": {
      if (!kit.letter_text) return NextResponse.json({ error: "no letter to deliver" }, { status: 400 });
      const v = validateLetter(kit.letter_text);
      if (!v.ok && !body.overrideValidator) {
        return NextResponse.json(
          { error: `validator flags present: ${v.flags.join("; ")} — fix the letter or pass overrideValidator`, validatorFlags: v.flags },
          { status: 409 }
        );
      }
      const order = await getOrder(kit.order_id);
      if (!order) return NextResponse.json({ error: "order missing" }, { status: 500 });

      const deliveredAt = new Date().toISOString();
      const slaMet = kit.sla_deadline ? deliveredAt <= kit.sla_deadline : true;
      await updateKitRequest(kitId, {
        status: "delivered",
        delivered_at: deliveredAt,
        research: {
          ...kit.research,
          stageLog: [
            ...(kit.research.stageLog ?? []),
            { stage: "E_delivered", at: deliveredAt, note: slaMet ? "SLA met" : "SLA MISSED" },
          ],
        },
      });

      const firstName = kit.intake?.full_name?.split(" ")[0] ?? "there";
      // strongest single data point from their report, for the email open
      let headlineStat: string | undefined;
      const est = kit.research.rentEstimate;
      const intakeData = kit.intake;
      if (est && intakeData && est.rent > 0 && intakeData.proposed_rent > est.rent) {
        const overPct = (((intakeData.proposed_rent - est.rent) / est.rent) * 100).toFixed(1);
        headlineStat = `your proposed rent is ${overPct}% above what your submarket supports.`;
      } else if (kit.research.trends) {
        const t = kit.research.trends;
        const inc = intakeData ? (((intakeData.proposed_rent - intakeData.current_rent) / intakeData.current_rent) * 100).toFixed(1) : null;
        headlineStat = inc
          ? `they're asking ${inc}% in a market that moved ${t.yoyChangePct >= 0 ? "+" : ""}${t.yoyChangePct}% this year.`
          : undefined;
      }
      await emails.kitDelivery(order.email, kit.id, {
        name: firstName,
        kitUrl: signedUrl(`/letter/${kit.id}`, kit.id, "kit"),
        upsell1Purchased: order.upsell1,
        headlineStat,
      });
      await logEvent("kit_delivered", {
        leadId: order.lead_id,
        payload: { kitId: kit.id, orderId: order.id, slaMet },
      });
      return NextResponse.json({ ok: true, slaMet });
    }

    default:
      return NextResponse.json({ error: `unknown action ${action}` }, { status: 400 });
  }
}
