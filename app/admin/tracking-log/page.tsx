import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { listTrackingLog } from "@/lib/tracking/server";

export const dynamic = "force-dynamic";

export default async function TrackingLogPage({
  searchParams,
}: {
  searchParams: Promise<{ platform?: string; status?: string }>;
}) {
  const { platform, status } = await searchParams;
  let rows = await listTrackingLog(200);
  if (platform) rows = rows.filter((r) => r.platform === platform);
  if (status) rows = rows.filter((r) => r.status === status);

  const filterLink = (label: string, params: string) => (
    <Link
      key={label}
      href={`/admin/tracking-log${params}`}
      className="rounded-full bg-pine-50 px-3 py-1 text-xs font-medium text-pine-800 hover:bg-pine-100"
    >
      {label}
    </Link>
  );

  return (
    <AdminShell active="tracking">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Tracking Log</h1>
        <Link href="/admin/settings" className="text-sm text-pine-700 underline">
          ← settings
        </Link>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {filterLink("all", "")}
        {filterLink("meta", "?platform=meta")}
        {filterLink("tiktok", "?platform=tiktok")}
        {filterLink("ga4", "?platform=ga4")}
        {filterLink("errors only", "?status=error")}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-pine-100 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-pine-50 text-left text-xs text-ink/50 uppercase">
            <tr>
              <th className="px-4 py-2.5">When</th>
              <th className="px-4 py-2.5">Platform</th>
              <th className="px-4 py-2.5">Event</th>
              <th className="px-4 py-2.5">Status</th>
              <th className="px-4 py-2.5">Response</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink/40">
                  No tracking sends yet.
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-pine-100 align-top">
                <td className="px-4 py-2 whitespace-nowrap text-xs text-ink/50">
                  {new Date(r.created_at).toLocaleString()}
                </td>
                <td className="px-4 py-2 font-medium">{r.platform}</td>
                <td className="px-4 py-2">{r.event_name}</td>
                <td className="px-4 py-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                      r.status === "sent"
                        ? "bg-pine-100 text-pine-800"
                        : r.status === "error"
                          ? "bg-red-100 text-red-800"
                          : "bg-ink/10 text-ink/60"
                    }`}
                  >
                    {r.status}
                  </span>
                </td>
                <td className="max-w-md px-4 py-2 font-mono text-xs break-all text-ink/60">
                  {r.response_summary}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
