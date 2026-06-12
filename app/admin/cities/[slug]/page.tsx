import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import {
  CityConcessionPanel,
  CityContentEditor,
  CityPipelineButtons,
} from "@/components/admin/CityActions";
import { getCityPageBySlug } from "@/lib/city/data";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function AdminCityDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getCityPageBySlug(slug);
  if (!page) notFound();
  const md = page.market_data;
  const gc = page.generated_content;

  return (
    <AdminShell active="cities">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/admin/cities" className="text-xs text-pine-700 underline">← city pages</Link>
          <h1 className="mt-1 font-display text-2xl font-semibold">
            {page.city}, {page.state}{" "}
            <span className="text-base font-normal text-ink/40">
              · {page.status} · v{page.content_version}
              {page.quality_score != null && ` · quality ${page.quality_score}/100`}
            </span>
          </h1>
        </div>
        {page.status === "published" && (
          <a
            href={`${env.baseUrl()}/negotiate-rent/${page.slug}`}
            target="_blank"
            className="rounded-full bg-pine-100 px-4 py-2 text-sm font-semibold text-pine-800"
          >
            View live page ↗
          </a>
        )}
      </div>

      <div className="mt-4">
        <CityPipelineButtons slug={page.slug} status={page.status} qualityScore={page.quality_score} />
      </div>

      {gc.critique && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Last quality-gate critique:</strong> {gc.critique}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <section className="rounded-2xl border border-pine-100 bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">
              Market data · hero ZIPs: {page.hero_zip_list.join(", ")}
            </h2>
            {md.medianRent ? (
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  <strong>Median:</strong> ${md.medianRent.toLocaleString()}/mo ·{" "}
                  <strong>{(md.yoyChangePct ?? 0) >= 0 ? "+" : ""}{md.yoyChangePct}% YoY</strong> ({md.direction})
                </p>
                <p className="text-ink/60">{md.leverageRead}</p>
                <ul className="text-xs text-ink/50">
                  {(md.perZip ?? []).map((z) => (
                    <li key={z.zip}>
                      {z.zip}: ${z.medianRent.toLocaleString()} · {z.yoyChangePct >= 0 ? "+" : ""}{z.yoyChangePct}%
                    </li>
                  ))}
                </ul>
                <p className="text-xs text-ink/40">refreshed {page.last_data_refresh ? new Date(page.last_data_refresh).toLocaleString() : "never"}</p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink/40">No market data yet — refresh to pull it.</p>
            )}
          </section>

          <section className="rounded-2xl border border-pine-100 bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">Concession research</h2>
            <div className="mt-3">
              <CityConcessionPanel slug={page.slug} concessions={md.concessions ?? []} />
            </div>
          </section>
        </div>

        <section className="rounded-2xl border border-pine-100 bg-white p-5">
          <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">Content editor</h2>
          <div className="mt-3">
            {gc.howTo ? (
              <CityContentEditor slug={page.slug} content={gc} />
            ) : (
              <p className="text-sm text-ink/40">No content yet — generate it from the pipeline buttons.</p>
            )}
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
