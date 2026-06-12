import { NextResponse } from "next/server";
import { getAllSettings } from "@/lib/settings";

export const dynamic = "force-dynamic";

/**
 * Public, non-secret tracking config for the client pixel loader.
 * Pixel/measurement IDs are public by nature; tokens and API secrets are
 * NEVER returned here.
 */
export async function GET() {
  const s = await getAllSettings();
  return NextResponse.json(
    {
      enabled: s.tracking_enabled,
      metaPixelId: s.meta_pixel_id,
      tiktokPixelId: s.tiktok_pixel_id,
      ga4MeasurementId: s.ga4_measurement_id,
      googleAdsConversionId: s.google_ads_conversion_id,
      googleAdsLabels: s.google_ads_conversion_labels,
    },
    { headers: { "Cache-Control": "public, max-age=60" } }
  );
}
