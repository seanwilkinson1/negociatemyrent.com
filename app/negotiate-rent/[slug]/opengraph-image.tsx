import { ImageResponse } from "next/og";
import { getCityPageBySlug } from "@/lib/city/data";

export const revalidate = 604800;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "How to negotiate a rent increase";

export default async function OgImage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await getCityPageBySlug(slug);
  const city = page ? `${page.city}, ${page.state}` : "Your City";
  const stat = page?.market_data.medianRent
    ? `Median rent $${page.market_data.medianRent.toLocaleString()}/mo · ${
        (page.market_data.yoyChangePct ?? 0) >= 0 ? "+" : ""
      }${(page.market_data.yoyChangePct ?? 0).toFixed(1)}% YoY`
    : "The data is on your side";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          backgroundColor: "#0a2e23",
          color: "#ffffff",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ fontSize: 28, letterSpacing: 4, color: "#4ba87e", textTransform: "uppercase" }}>
          NegotiateMyRent
        </div>
        <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.1, marginTop: 24 }}>
          {`Negotiating a rent increase in ${city}?`}
        </div>
        <div
          style={{
            marginTop: 40,
            display: "flex",
            backgroundColor: "#14513d",
            borderRadius: 999,
            padding: "18px 36px",
            fontSize: 34,
            color: "#edc15f",
            alignSelf: "flex-start",
          }}
        >
          {stat}
        </div>
      </div>
    ),
    size
  );
}
