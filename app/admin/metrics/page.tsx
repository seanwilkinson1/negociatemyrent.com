import AdminShell from "@/components/admin/AdminShell";
import { computeMetrics } from "@/lib/metrics";

export const dynamic = "force-dynamic";

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-pine-100 bg-white p-4">
      <p className="text-xs font-semibold tracking-wide text-ink/50 uppercase">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold text-pine-800">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-ink/40">{sub}</p>}
    </div>
  );
}

export default async function AdminMetricsPage() {
  const m = await computeMetrics();

  const funnel = [
    { label: "Landing views", n: m.landingViews },
    { label: "Checks started", n: m.checksStarted },
    { label: "Checks completed", n: m.checksCompleted },
    { label: "Results views", n: m.resultsViews },
    { label: "Checkout views", n: m.checkoutViews },
    { label: "Kit purchases", n: m.kitPurchases },
    { label: "Intakes completed", n: m.intakesCompleted },
    { label: "Kits delivered", n: m.kitsDelivered },
  ];
  const max = Math.max(1, ...funnel.map((f) => f.n));

  return (
    <AdminShell active="metrics">
      <h1 className="font-display text-2xl font-semibold">Funnel Metrics</h1>

      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Stat label="Leads" value={String(m.leads)} />
        <Stat label="Purchase conversion" value={`${m.purchaseConversionPct}%`} sub="kit purchases / checks completed" />
        <Stat label="AOV" value={`$${(m.aovCents / 100).toFixed(2)}`} />
        <Stat label="Refund rate" value={`${m.refundRatePct}%`} />
        <Stat label="Bump take rate" value={`${m.bumpTakeRatePct}%`} sub="$39 scripts" />
        <Stat label="Upsell 1 take rate" value={`${m.upsell1TakeRatePct}%`} sub={`${m.upsell1Views} views`} />
        <Stat label="Radar take rate" value={`${m.radarTakeRatePct}%`} sub={`${m.radarViews} views`} />
        <Stat label="SLA hit rate" value={m.slaHitRatePct === null ? "—" : `${m.slaHitRatePct}%`} />
        <Stat label="DIY purchases" value={String(m.diyPurchases)} sub={`${m.exitIntentShown} exit modals shown`} />
        <Stat label="Routed: small increase" value={String(m.routedSmallIncrease)} />
        <Stat label="Routed: rent-regulated" value={String(m.routedRentRegulated)} />
        <Stat
          label="Claimed savings"
          value={`$${m.totalClaimedSavings.toLocaleString()}/yr`}
          sub={`${m.claimsSubmitted} claims · ${m.claimsApproved} approved`}
        />
      </div>

      <h2 className="mt-10 font-display text-lg font-semibold">Funnel</h2>
      <div className="mt-3 space-y-2">
        {funnel.map((f) => (
          <div key={f.label} className="flex items-center gap-3">
            <p className="w-40 text-right text-xs text-ink/60">{f.label}</p>
            <div className="h-7 flex-1 overflow-hidden rounded-lg bg-pine-50">
              <div
                className="flex h-full items-center rounded-lg bg-pine-700 px-2 text-xs font-semibold text-white"
                style={{ width: `${Math.max(4, (f.n / max) * 100)}%` }}
              >
                {f.n}
              </div>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
