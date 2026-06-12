import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/admin-auth";
import {
  getCityPageBySlug,
  seedCityPages,
  updateCityPage,
  type CityConcession,
} from "@/lib/city/data";
import { generateCityContent, qualityGate, refreshCityData } from "@/lib/city/pipeline";

function revalidateCity(slug: string) {
  revalidatePath(`/negotiate-rent/${slug}`);
  revalidatePath("/negotiate-rent");
  revalidatePath("/sitemap.xml");
}

export async function POST(req: NextRequest) {
  if (!(await isAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const { action, slug } = body as { action?: string; slug?: string };

  if (action === "seed") {
    const added = await seedCityPages();
    return NextResponse.json({ ok: true, added });
  }

  if (!slug) return NextResponse.json({ error: "slug required" }, { status: 400 });
  const page = await getCityPageBySlug(slug);
  if (!page) return NextResponse.json({ error: "city page not found" }, { status: 404 });

  switch (action) {
    case "refresh_data": {
      const md = await refreshCityData(slug);
      revalidateCity(slug);
      return NextResponse.json({ ok: true, marketData: md });
    }

    case "generate": {
      // refresh first if data is stale or missing (cache makes this cheap)
      if (!page.market_data.medianRent) await refreshCityData(slug);
      const content = await generateCityContent(slug);
      const updated = await getCityPageBySlug(slug);
      revalidateCity(slug);
      return NextResponse.json({
        ok: true,
        qualityScore: updated?.quality_score,
        critique: content.critique,
        passed: (updated?.quality_score ?? 0) >= 80,
      });
    }

    case "save_content": {
      const { howTo, faq, concessionSummary, metaDescription } = body;
      const content = {
        ...page.generated_content,
        ...(howTo !== undefined ? { howTo: String(howTo) } : {}),
        ...(faq !== undefined ? { faq } : {}),
        ...(concessionSummary !== undefined ? { concessionSummary: String(concessionSummary) } : {}),
        ...(metaDescription !== undefined ? { metaDescription: String(metaDescription) } : {}),
      };
      // re-score admin edits so the quality number stays honest
      const gate = await qualityGate(page, content);
      await updateCityPage(slug, {
        generated_content: { ...content, critique: gate.critique },
        quality_score: gate.score,
      });
      revalidateCity(slug);
      return NextResponse.json({ ok: true, qualityScore: gate.score, critique: gate.critique });
    }

    case "add_concession": {
      const { propertyName, offerText, sourceUrl, dateSeen } = body;
      if (!propertyName || !offerText) {
        return NextResponse.json({ error: "propertyName and offerText required" }, { status: 400 });
      }
      const concession: CityConcession = {
        propertyName: String(propertyName).slice(0, 200),
        offerText: String(offerText).slice(0, 300),
        sourceUrl: String(sourceUrl ?? "").slice(0, 500),
        dateSeen: String(dateSeen || new Date().toISOString().slice(0, 10)),
      };
      // each real entry replaces one "needs_research" placeholder
      const next = [...(page.market_data.concessions ?? [])];
      const firstPlaceholder = next.findIndex((c) => c.needs_research);
      if (firstPlaceholder >= 0) next.splice(firstPlaceholder, 1);
      next.push(concession);
      await updateCityPage(slug, { market_data: { ...page.market_data, concessions: next } });
      revalidateCity(slug);
      return NextResponse.json({ ok: true });
    }

    case "remove_concession": {
      const idx = Number(body.index);
      const next = [...(page.market_data.concessions ?? [])];
      if (idx >= 0 && idx < next.length) next.splice(idx, 1);
      await updateCityPage(slug, { market_data: { ...page.market_data, concessions: next } });
      revalidateCity(slug);
      return NextResponse.json({ ok: true });
    }

    case "publish": {
      if (!page.generated_content.howTo || !page.market_data.medianRent) {
        return NextResponse.json(
          { error: "generate market data and content before publishing" },
          { status: 409 }
        );
      }
      if ((page.quality_score ?? 0) < 80 && !body.overrideQuality) {
        return NextResponse.json(
          { error: `quality score ${page.quality_score ?? "—"} is below 80 — fix content or pass overrideQuality`, needsOverride: true },
          { status: 409 }
        );
      }
      await updateCityPage(slug, { status: "published" });
      revalidateCity(slug);
      return NextResponse.json({ ok: true });
    }

    case "unpublish": {
      await updateCityPage(slug, { status: "draft" });
      revalidateCity(slug);
      return NextResponse.json({ ok: true });
    }

    default:
      return NextResponse.json({ error: `unknown action ${action}` }, { status: 400 });
  }
}
