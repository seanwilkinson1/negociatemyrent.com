import { NextRequest, NextResponse } from "next/server";
import { getKitRequest } from "@/lib/db";
import { renderLetterPdf, renderReportPdf } from "@/lib/pdf/kit-pdfs";
import { verifySignedId } from "@/lib/signed-links";

/** GET /api/kit/:id/pdf?t=<sig>&doc=letter|report */
export async function GET(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const t = req.nextUrl.searchParams.get("t");
  const doc = req.nextUrl.searchParams.get("doc") ?? "letter";
  if (!verifySignedId(id, "kit", t)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const kit = await getKitRequest(id);
  if (!kit || kit.status !== "delivered") {
    return NextResponse.json({ error: "not available" }, { status: 404 });
  }

  const buffer = doc === "report" ? await renderReportPdf(kit) : await renderLetterPdf(kit);
  const filename = doc === "report" ? "market-leverage-report.pdf" : "negotiation-letter.pdf";
  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
