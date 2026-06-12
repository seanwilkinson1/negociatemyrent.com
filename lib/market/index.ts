import { useMock } from "@/lib/env";
import { getCachedTrends, setCachedTrends } from "@/lib/db";
import type { MarketTrends } from "@/lib/types";
import type { MarketDataProvider } from "./provider";
import { MockMarketDataProvider } from "./mock";
import { RentCastProvider } from "./rentcast";

let provider: MarketDataProvider | null = null;

export function getMarketDataProvider(): MarketDataProvider {
  if (!provider) {
    provider = useMock.market() ? new MockMarketDataProvider() : new RentCastProvider();
  }
  return provider;
}

/**
 * ZIP trends with a 7-day cache (market_cache table). Always go through
 * this — it's what protects the 50-call RentCast free tier.
 *
 * If the live provider fails (e.g. RentCast subscription inactive), we fall
 * back to fixture trends rather than breaking the free Reality Check —
 * fallbacks are NOT cached, so real data takes over as soon as it works.
 */
export async function getTrendsCached(zip: string): Promise<MarketTrends> {
  const cached = await getCachedTrends(zip);
  if (cached) return cached;
  try {
    const fresh = await getMarketDataProvider().getMarketTrends(zip);
    await setCachedTrends(zip, fresh);
    return fresh;
  } catch (e) {
    console.error(`[market] live trends failed for ${zip}, using fixture fallback:`, e);
    return new MockMarketDataProvider().getMarketTrends(zip);
  }
}

export type { MarketDataProvider } from "./provider";
