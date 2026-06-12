import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { IntakeData, KitRequest } from "@/lib/types";

/** Stage E — PDF assembly for the letter and the Market Leverage Report. */

const s = StyleSheet.create({
  page: { padding: 48, fontSize: 11, fontFamily: "Helvetica", color: "#14201b", lineHeight: 1.5 },
  brand: { fontSize: 9, color: "#176447", letterSpacing: 2, marginBottom: 18 },
  h1: { fontSize: 20, fontFamily: "Helvetica-Bold", marginBottom: 4 },
  sub: { fontSize: 10, color: "#5b6b63", marginBottom: 16 },
  h2: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 16, marginBottom: 6, color: "#0e3d2e" },
  p: { marginBottom: 8 },
  letter: { fontSize: 11, lineHeight: 1.6 },
  scoreBox: {
    backgroundColor: "#eef7f2",
    borderRadius: 8,
    padding: 14,
    marginBottom: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  scoreNum: { fontSize: 28, fontFamily: "Helvetica-Bold", color: "#176447" },
  row: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: "#dcefe5", paddingVertical: 5 },
  th: { fontFamily: "Helvetica-Bold", fontSize: 9, color: "#5b6b63" },
  cellAddr: { width: "44%", paddingRight: 6 },
  cellSm: { width: "14%" },
  box: { borderWidth: 1, borderColor: "#176447", borderRadius: 8, padding: 12, marginTop: 8 },
  flag: { fontSize: 10, color: "#92400e", marginBottom: 3 },
  foot: { position: "absolute", bottom: 28, left: 48, right: 48, fontSize: 8, color: "#9aa8a1" },
});

function fmt(n: number): string {
  return `$${Math.round(n).toLocaleString()}`;
}

export function LetterPdf({ kit }: { kit: KitRequest }) {
  return (
    <Document title="Renewal Negotiation Letter">
      <Page size="LETTER" style={s.page}>
        <Text style={s.letter}>{kit.letter_text ?? ""}</Text>
      </Page>
    </Document>
  );
}

export function ReportPdf({ kit }: { kit: KitRequest }) {
  const r = kit.research;
  const intake = kit.intake as IntakeData;
  const syn = r.synthesis;

  return (
    <Document title="Market Leverage Report">
      <Page size="LETTER" style={s.page}>
        <Text style={s.brand}>NEGOTIATEMYRENT · MARKET LEVERAGE REPORT</Text>
        <Text style={s.h1}>
          {intake?.street_address}
          {intake?.unit ? ` #${intake.unit}` : ""}
        </Text>
        <Text style={s.sub}>
          {intake?.city}, {intake?.state} {intake?.zip} · {intake?.bedrooms}bd/{intake?.bathrooms}ba ·
          Current {fmt(intake?.current_rent ?? 0)}/mo → Proposed {fmt(intake?.proposed_rent ?? 0)}/mo
        </Text>

        {syn && (
          <View style={s.scoreBox}>
            <View style={{ width: "70%" }}>
              <Text style={{ fontFamily: "Helvetica-Bold", marginBottom: 2 }}>Leverage Score</Text>
              <Text style={{ fontSize: 10, color: "#5b6b63" }}>{syn.marketPosition}</Text>
            </View>
            <Text style={s.scoreNum}>{syn.leverageScore}</Text>
          </View>
        )}

        {r.rentEstimate && (
          <>
            <Text style={s.h2}>Market Rent Estimate</Text>
            <Text style={s.p}>
              Estimated market rent: {fmt(r.rentEstimate.rent)}/mo (range {fmt(r.rentEstimate.rentRangeLow)}–
              {fmt(r.rentEstimate.rentRangeHigh)}, confidence: {r.rentEstimate.confidence}).
            </Text>
          </>
        )}

        {r.trends && (
          <>
            <Text style={s.h2}>ZIP Trend — {r.trends.zip}</Text>
            <Text style={s.p}>
              Median rent {fmt(r.trends.medianRent)}/mo · {r.trends.yoyChangePct >= 0 ? "+" : ""}
              {r.trends.yoyChangePct}% year-over-year ({r.trends.direction}).{" "}
              {r.trends.vacancyNote ?? ""}
            </Text>
          </>
        )}

        {(r.comps?.length ?? 0) > 0 && (
          <>
            <Text style={s.h2}>Comparable Units ({r.comps!.length})</Text>
            <View style={s.row}>
              <Text style={[s.cellAddr, s.th]}>Address</Text>
              <Text style={[s.cellSm, s.th]}>Bd/Ba</Text>
              <Text style={[s.cellSm, s.th]}>Sqft</Text>
              <Text style={[s.cellSm, s.th]}>Rent</Text>
              <Text style={[s.cellSm, s.th]}>Distance</Text>
            </View>
            {r.comps!.slice(0, 10).map((c, i) => (
              <View key={i} style={s.row}>
                <Text style={s.cellAddr}>{c.address}</Text>
                <Text style={s.cellSm}>
                  {c.bedrooms}/{c.bathrooms}
                </Text>
                <Text style={s.cellSm}>{c.sqft ?? "—"}</Text>
                <Text style={s.cellSm}>{fmt(c.rent)}</Text>
                <Text style={s.cellSm}>{c.distanceMiles} mi</Text>
              </View>
            ))}
          </>
        )}

        {(r.concessions?.length ?? 0) > 0 && (
          <>
            <Text style={s.h2}>Active Concessions Nearby</Text>
            {r.concessions!.map((c, i) => (
              <Text key={i} style={s.p}>
                • {c.propertyName}: {c.offerText} (seen {c.dateSeen})
              </Text>
            ))}
          </>
        )}

        {syn && (
          <>
            <Text style={s.h2}>Vacancy Math</Text>
            <View style={s.box}>
              <Text style={{ fontFamily: "Helvetica-Bold", marginBottom: 3 }}>
                Estimated cost to your landlord if you leave: {fmt(syn.vacancyMath.estimatedTurnoverCost)}
              </Text>
              <Text style={{ fontSize: 10, color: "#5b6b63" }}>{syn.vacancyMath.assumptions}</Text>
            </View>

            <Text style={s.h2}>Your Ask</Text>
            <Text style={s.p}>
              Counter-offer: {fmt(syn.suggestedAsk.counterOffer)}/mo. Fallback positions:{" "}
              {syn.suggestedAsk.fallbackPositions.map(fmt).join(", ")}. Non-rent asks:{" "}
              {syn.suggestedAsk.nonRentAsks.join("; ")}.
            </Text>
          </>
        )}

        <Text style={s.foot}>
          Prepared from market data current as of {r.trends?.dataDate ?? "report date"}. Research
          tool only — not legal advice and not a promise of any outcome.
        </Text>
      </Page>
    </Document>
  );
}

export async function renderLetterPdf(kit: KitRequest): Promise<Buffer> {
  return renderToBuffer(<LetterPdf kit={kit} />);
}

export async function renderReportPdf(kit: KitRequest): Promise<Buffer> {
  return renderToBuffer(<ReportPdf kit={kit} />);
}
