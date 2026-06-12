import Link from "next/link";
import { notFound } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import {
  ConcessionPanel,
  LetterEditor,
  RegenButtons,
  ResearchJsonEditor,
} from "@/components/admin/KitActions";
import { getKitRequest, getOrder } from "@/lib/db";
import { buildResearchLinks } from "@/lib/research/concessions";
import { signedUrl } from "@/lib/signed-links";

export const dynamic = "force-dynamic";

export default async function RequestDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const kit = await getKitRequest(id);
  if (!kit) notFound();
  const order = await getOrder(kit.order_id);
  const r = kit.research;
  const syn = r.synthesis;
  const intake = kit.intake;

  return (
    <AdminShell active="queue">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Link href="/admin" className="text-xs text-pine-700 underline">← queue</Link>
          <h1 className="mt-1 font-display text-2xl font-semibold">
            {intake?.full_name ?? "Kit request"}{" "}
            <span className="text-base font-normal text-ink/40">· {kit.status.replace(/_/g, " ")}</span>
          </h1>
          <p className="text-sm text-ink/60">
            {order?.email} · ${((order?.amount_total ?? 0) / 100).toFixed(0)} paid
            {order?.bump_purchased && " · +scripts"}
            {order?.upsell1 && " · +back-and-forth"}
            {order?.radar_sub_id && " · +radar"}
          </p>
        </div>
        {kit.status === "delivered" && (
          <a
            href={signedUrl(`/letter/${kit.id}`, kit.id, "kit")}
            target="_blank"
            className="rounded-full bg-pine-100 px-4 py-2 text-sm font-semibold text-pine-800"
          >
            View customer kit ↗
          </a>
        )}
      </div>

      {(kit.rent_regulated || (syn?.riskFlags.length ?? 0) > 0) && (
        <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <strong>Review care:</strong>{" "}
          {[...(kit.rent_regulated ? ["rent-regulated ZIP"] : []), ...(syn?.riskFlags ?? [])].join(" · ")}
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* LEFT: intake + research */}
        <div className="space-y-6">
          <section className="rounded-2xl border border-pine-100 bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">Intake</h2>
            {intake ? (
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                <dt className="text-ink/50">Property</dt>
                <dd>
                  {intake.property_name && <>{intake.property_name}<br /></>}
                  {intake.street_address}{intake.unit && ` #${intake.unit}`}<br />
                  {intake.city}, {intake.state} {intake.zip}
                </dd>
                <dt className="text-ink/50">Unit</dt>
                <dd>{intake.bedrooms}bd / {intake.bathrooms}ba</dd>
                <dt className="text-ink/50">Rent</dt>
                <dd>${intake.current_rent} → <strong>${intake.proposed_rent}</strong> (+${intake.proposed_rent - intake.current_rent})</dd>
                <dt className="text-ink/50">Fees</dt>
                <dd>{intake.fee_changes || "—"}</dd>
                <dt className="text-ink/50">Landlord</dt>
                <dd>{intake.landlord_type.replace(/_/g, " ")}{intake.manager_name && ` · ${intake.manager_name}`}{intake.manager_email && ` (${intake.manager_email})`}</dd>
                <dt className="text-ink/50">Tenure</dt>
                <dd>since {intake.lease_start} · deadline {intake.renewal_deadline}</dd>
                <dt className="text-ink/50">Payment</dt>
                <dd>{intake.payment_history.replace(/_/g, " ")}</dd>
                <dt className="text-ink/50">Strengths</dt>
                <dd>{intake.tenant_strengths || "—"}</dd>
                <dt className="text-ink/50">Tone</dt>
                <dd>{intake.tone}</dd>
                <dt className="text-ink/50">Renewal letter</dt>
                <dd>{intake.renewal_letter_url ? <span className="font-mono text-xs">{intake.renewal_letter_url}</span> : "not uploaded"}</dd>
              </dl>
            ) : (
              <p className="mt-2 text-sm text-ink/40">Intake not submitted yet.</p>
            )}
          </section>

          <section className="rounded-2xl border border-pine-100 bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">Market research (Stage A)</h2>
            {r.rentEstimate ? (
              <div className="mt-3 space-y-2 text-sm">
                <p>
                  <strong>Estimate:</strong> ${r.rentEstimate.rent}/mo (${r.rentEstimate.rentRangeLow}–$
                  {r.rentEstimate.rentRangeHigh}, {r.rentEstimate.confidence})
                </p>
                {r.trends && (
                  <p>
                    <strong>Trend {r.trends.zip}:</strong> median ${r.trends.medianRent} ·{" "}
                    {r.trends.yoyChangePct >= 0 ? "+" : ""}{r.trends.yoyChangePct}% YoY ({r.trends.direction})
                  </p>
                )}
                <p><strong>Comps:</strong> {r.comps?.length ?? 0}</p>
                <ul className="max-h-40 space-y-1 overflow-y-auto text-xs text-ink/60">
                  {(r.comps ?? []).map((c, i) => (
                    <li key={i}>
                      {c.address} — {c.bedrooms}/{c.bathrooms}, ${c.rent}/mo, {c.distanceMiles} mi
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="mt-2 text-sm text-ink/40">No market data yet.</p>
            )}
            <div className="mt-3">
              <ResearchJsonEditor kitId={kit.id} researchJson={JSON.stringify(r, null, 2)} />
            </div>
          </section>

          <section className="rounded-2xl border border-pine-100 bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">
              Concession research (Stage B — manual in v1)
            </h2>
            <div className="mt-3">
              {intake ? (
                <ConcessionPanel
                  kitId={kit.id}
                  concessions={r.concessions ?? []}
                  links={buildResearchLinks(intake, r.comps ?? [])}
                />
              ) : (
                <p className="text-sm text-ink/40">Available after intake.</p>
              )}
            </div>
          </section>

          {syn && (
            <section className="rounded-2xl border border-pine-100 bg-white p-5">
              <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">Synthesis (Stage C)</h2>
              <div className="mt-3 space-y-2 text-sm">
                <p><strong>Score:</strong> {syn.leverageScore} · {syn.marketPosition}</p>
                <ul className="list-disc space-y-1 pl-5 text-ink/70">
                  {syn.topArguments.map((a, i) => (
                    <li key={i}>{a.argument} <span className="text-xs text-ink/40">({a.dataPoint})</span></li>
                  ))}
                </ul>
                <p>
                  <strong>Ask:</strong> ${syn.suggestedAsk.counterOffer}/mo · fallbacks{" "}
                  {syn.suggestedAsk.fallbackPositions.map((f) => `$${f}`).join(", ")} · non-rent:{" "}
                  {syn.suggestedAsk.nonRentAsks.join("; ")}
                </p>
                <p>
                  <strong>Vacancy math:</strong> ${syn.vacancyMath.estimatedTurnoverCost.toLocaleString()}{" "}
                  <span className="text-xs text-ink/40">({syn.vacancyMath.assumptions})</span>
                </p>
              </div>
            </section>
          )}

          <section className="rounded-2xl border border-pine-100 bg-white p-5">
            <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">Pipeline log</h2>
            <ul className="mt-2 space-y-1 text-xs text-ink/60">
              {(r.stageLog ?? []).map((s, i) => (
                <li key={i}>
                  <span className="font-mono">{s.stage}</span> · {new Date(s.at).toLocaleString()}
                  {s.note && <span className="text-amber-700"> — {s.note}</span>}
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* RIGHT: letter */}
        <div className="space-y-4">
          <section className="rounded-2xl border border-pine-100 bg-white p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wide text-ink/50 uppercase">
                Letter (Stage D) — {kit.letter_versions.length} version{kit.letter_versions.length === 1 ? "" : "s"}
              </h2>
            </div>
            <div className="mt-3">
              {intake && <RegenButtons kitId={kit.id} />}
            </div>
            <div className="mt-4">
              {kit.letter_text ? (
                <LetterEditor
                  kitId={kit.id}
                  letterText={kit.letter_text}
                  validatorFlags={kit.validator_flags ?? []}
                  delivered={kit.status === "delivered"}
                />
              ) : (
                <p className="text-sm text-ink/40">No letter drafted yet — pipeline running or intake pending.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </AdminShell>
  );
}
