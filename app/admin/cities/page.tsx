import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { SeedButton } from "@/components/admin/CityActions";
import { listCityPages } from "@/lib/city/data";
import { listLeads, listOrders } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminCitiesPage() {
  const [pages, leads, orders] = await Promise.all([listCityPages(), listLeads(), listOrders()]);

  const leadsBySlug = new Map<string, number>();
  for (const lead of leads) {
    const slug = (lead.attribution as { source_city_page?: string } | null)?.source_city_page;
    if (slug) leadsBySlug.set(slug, (leadsBySlug.get(slug) ?? 0) + 1);
  }
  const purchasesBySlug = new Map<string, number>();
  for (const order of orders) {
    const slug = (order.attribution as { source_city_page?: string } | null)?.source_city_page;
    if (slug && order.status !== "failed") purchasesBySlug.set(slug, (purchasesBySlug.get(slug) ?? 0) + 1);
  }

  return (
    <AdminShell active="cities">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">City Pages</h1>
        {pages.length === 0 && <SeedButton />}
      </div>
      <p className="mt-1 text-sm text-ink/60">
        Programmatic SEO pages at /negotiate-rent/[slug]. Adding city #6 is a DB row + refresh — no code.
      </p>

      <div className="mt-6 overflow-hidden rounded-2xl border border-pine-100 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-pine-50 text-left text-xs text-ink/50 uppercase">
            <tr>
              <th className="px-4 py-3">City</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Quality</th>
              <th className="px-4 py-3">Last data refresh</th>
              <th className="px-4 py-3 text-right">Leads</th>
              <th className="px-4 py-3 text-right">Purchases</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {pages.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink/40">
                  No city pages yet — seed the launch set to begin.
                </td>
              </tr>
            )}
            {pages.map((p) => (
              <tr key={p.slug} className="border-t border-pine-100">
                <td className="px-4 py-3 font-medium">
                  {p.city}, {p.state}
                  <span className="ml-2 font-mono text-xs text-ink/40">/{p.slug}</span>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                      p.status === "published" ? "bg-pine-100 text-pine-800" : "bg-amber-100 text-amber-800"
                    }`}
                  >
                    {p.status}
                  </span>
                </td>
                <td className="px-4 py-3">
                  {p.quality_score == null ? (
                    <span className="text-ink/30">—</span>
                  ) : (
                    <span className={p.quality_score >= 80 ? "font-semibold text-pine-700" : "font-semibold text-red-600"}>
                      {p.quality_score}/100
                    </span>
                  )}
                </td>
                <td className="px-4 py-3 text-xs text-ink/50">
                  {p.last_data_refresh ? new Date(p.last_data_refresh).toLocaleDateString() : "never"}
                </td>
                <td className="px-4 py-3 text-right">{leadsBySlug.get(p.slug) ?? 0}</td>
                <td className="px-4 py-3 text-right">{purchasesBySlug.get(p.slug) ?? 0}</td>
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`/admin/cities/${p.slug}`}
                    className="rounded-full bg-pine-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-pine-800"
                  >
                    Open
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
