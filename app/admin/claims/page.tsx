import AdminShell from "@/components/admin/AdminShell";
import ClaimActions from "@/components/admin/ClaimActions";
import SavingsForm from "@/components/admin/SavingsForm";
import { listClaims, listOrders } from "@/lib/db";
import { GUARANTEE } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function AdminClaimsPage() {
  const [claims, orders] = await Promise.all([listClaims(), listOrders()]);
  const orderById = new Map(orders.map((o) => [o.id, o]));

  return (
    <AdminShell active="claims">
      <h1 className="font-display text-2xl font-semibold">Guarantee Claims</h1>
      <p className="mt-1 text-sm text-ink/60">
        Threshold: final increase must be ≤ {(1 - GUARANTEE.reductionThreshold) * 100}% of the
        proposed increase, within {GUARANTEE.claimWindowDays} days of delivery.
      </p>

      <div className="mt-6 space-y-4">
        {claims.length === 0 && (
          <p className="rounded-2xl border border-pine-100 bg-white p-8 text-center text-ink/40">
            No claims yet.
          </p>
        )}
        {claims.map((claim) => {
          const order = orderById.get(claim.order_id);
          const reduction =
            claim.proposed_increase > 0
              ? (1 - claim.final_increase / claim.proposed_increase) * 100
              : 0;
          return (
            <div key={claim.id} className="rounded-2xl border border-pine-100 bg-white p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold">{order?.email ?? claim.order_id}</p>
                  <p className="mt-1 text-sm text-ink/70">
                    Proposed increase <strong>${claim.proposed_increase}</strong> → final{" "}
                    <strong>${claim.final_increase}</strong> ·{" "}
                    {reduction >= 0 ? `${reduction.toFixed(0)}% reduction achieved` : "increase got worse"}
                  </p>
                  <p className="mt-1 text-xs text-ink/50">
                    sent letter: {claim.sent_letter_confirmed ? "confirmed" : "NOT confirmed"} ·
                    auto-eligibility: {claim.eligible_auto ? "ELIGIBLE" : "not auto-eligible"} ·
                    filed {new Date(claim.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-bold ${
                    claim.status === "pending"
                      ? "bg-amber-100 text-amber-800"
                      : claim.status === "approved"
                        ? "bg-pine-100 text-pine-800"
                        : "bg-red-100 text-red-800"
                  }`}
                >
                  {claim.status}
                </span>
              </div>
              {claim.evidence_text && (
                <p className="mt-3 rounded-lg bg-pine-50 px-3 py-2 text-sm text-ink/70">
                  <strong>Evidence:</strong> {claim.evidence_text}
                </p>
              )}
              {claim.resolution_note && (
                <p className="mt-2 text-sm text-ink/50">Resolution: {claim.resolution_note}</p>
              )}
              {claim.status === "pending" && <ClaimActions claimId={claim.id} />}
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-2xl border border-pine-100 bg-white p-5">
        <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">
          Record a customer-reported outcome (powers the savings counter)
        </h2>
        <SavingsForm />
      </div>
    </AdminShell>
  );
}
