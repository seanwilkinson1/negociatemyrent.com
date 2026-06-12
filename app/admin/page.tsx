import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import { listKitRequests, listOrders } from "@/lib/db";

export const dynamic = "force-dynamic";

const STATUS_STYLES: Record<string, string> = {
  research_pending: "bg-amber-100 text-amber-800",
  research_done: "bg-blue-100 text-blue-800",
  letter_drafted: "bg-purple-100 text-purple-800",
  in_review: "bg-cash-300/40 text-yellow-900",
  delivered: "bg-pine-100 text-pine-800",
};

function slaLabel(deadline: string | null, delivered: string | null): { text: string; cls: string } {
  if (delivered) return { text: "delivered", cls: "text-pine-700" };
  if (!deadline) return { text: "—", cls: "text-ink/40" };
  const ms = new Date(deadline).getTime() - Date.now();
  const hrs = ms / 3600000;
  if (hrs < 0) return { text: `OVERDUE ${Math.abs(hrs).toFixed(1)}h`, cls: "text-red-700 font-bold" };
  if (hrs < 4) return { text: `${hrs.toFixed(1)}h left`, cls: "text-red-600 font-semibold" };
  return { text: `${hrs.toFixed(1)}h left`, cls: "text-ink/70" };
}

export default async function AdminQueuePage() {
  const [kits, orders] = await Promise.all([listKitRequests(), listOrders()]);
  const orderById = new Map(orders.map((o) => [o.id, o]));
  const open = kits.filter((k) => k.status !== "delivered" && orderById.get(k.order_id)?.product === "kit");
  const done = kits.filter((k) => k.status === "delivered");

  return (
    <AdminShell active="queue">
      <h1 className="font-display text-2xl font-semibold">Kit Queue</h1>
      <p className="mt-1 text-sm text-ink/60">
        {open.length} open · {done.length} delivered
      </p>

      <div className="mt-6 overflow-hidden rounded-2xl border border-pine-100 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-pine-50 text-left text-xs text-ink/50 uppercase">
            <tr>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">SLA</th>
              <th className="px-4 py-3">Flags</th>
              <th className="px-4 py-3"></th>
            </tr>
          </thead>
          <tbody>
            {open.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-ink/40">
                  Queue is clear. 🎉
                </td>
              </tr>
            )}
            {open.map((kit) => {
              const order = orderById.get(kit.order_id);
              const sla = slaLabel(kit.sla_deadline, kit.delivered_at);
              const flags = [
                ...(kit.rent_regulated ? ["rent_regulated"] : []),
                ...(kit.validator_flags ?? []),
                ...(kit.research.synthesis?.riskFlags ?? []),
              ];
              return (
                <tr key={kit.id} className="border-t border-pine-100">
                  <td className="px-4 py-3">
                    <p className="font-medium">{kit.intake?.full_name ?? "(intake pending)"}</p>
                    <p className="text-xs text-ink/50">{order?.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[kit.status]}`}>
                      {kit.status.replace(/_/g, " ")}
                    </span>
                  </td>
                  <td className={`px-4 py-3 ${sla.cls}`}>{sla.text}</td>
                  <td className="max-w-56 px-4 py-3">
                    {flags.length > 0 ? (
                      <span className="text-xs text-amber-700">{flags.slice(0, 3).join(" · ")}</span>
                    ) : (
                      <span className="text-xs text-ink/30">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/requests/${kit.id}`}
                      className="rounded-full bg-pine-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-pine-800"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {done.length > 0 && (
        <>
          <h2 className="mt-10 font-display text-lg font-semibold text-ink/60">Delivered</h2>
          <div className="mt-3 overflow-hidden rounded-2xl border border-pine-100 bg-white">
            <table className="w-full text-sm">
              <tbody>
                {done.slice(-15).reverse().map((kit) => {
                  const order = orderById.get(kit.order_id);
                  const slaNote = kit.research.stageLog?.find((s) => s.stage === "E_delivered")?.note;
                  return (
                    <tr key={kit.id} className="border-t border-pine-100 first:border-t-0">
                      <td className="px-4 py-2.5">
                        {kit.intake?.full_name ?? (order?.product === "diy" ? "DIY kit" : "—")}
                        <span className="ml-2 text-xs text-ink/40">{order?.email}</span>
                      </td>
                      <td className={`px-4 py-2.5 text-xs ${slaNote === "SLA met" ? "text-pine-700" : "text-red-600"}`}>
                        {slaNote ?? (order?.product === "diy" ? "instant" : "")}
                      </td>
                      <td className="px-4 py-2.5 text-right">
                        <Link href={`/admin/requests/${kit.id}`} className="text-xs text-pine-700 underline">
                          view
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </AdminShell>
  );
}
