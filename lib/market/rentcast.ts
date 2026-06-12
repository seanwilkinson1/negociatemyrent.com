import type { Comp, MarketTrends, PropertyType, RentEstimate } from "@/lib/types";
import type { MarketDataProvider } from "./provider";
import { env } from "@/lib/env";

/**
 * RentCast implementation (https://developers.rentcast.io).
 * Server-side only — never call from the client (key + 50-free-call tier).
 * Trends are cached by ZIP in market_cache (see lib/market/index.ts).
 */

const BASE = "https://api.rentcast.io/v1";

const PROPERTY_TYPE_MAP: Record<PropertyType, string> = {
  apartment: "Apartment",
  condo: "Condo",
  single_family: "Single Family",
  townhome: "Townhouse",
};

async function rc<T>(path: string, params: Record<string, string | number | undefined>): Promise<T> {
  const key = env.rentcastKey();
  if (!key) throw new Error("RENTCAST_API_KEY missing");
  const url = new URL(BASE + path);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== "") url.searchParams.set(k, String(v));
  }
  const res = await fetch(url, { headers: { "X-Api-Key": key, Accept: "application/json" } });
  if (!res.ok) {
    throw new Error(`RentCast ${path} failed: ${res.status} ${await res.text().catch(() => "")}`);
  }
  return res.json() as Promise<T>;
}

interface RcAvmResponse {
  rent: number;
  rentRangeLow: number;
  rentRangeHigh: number;
  comparables?: RcComparable[];
}

interface RcComparable {
  formattedAddress: string;
  bedrooms: number;
  bathrooms: number;
  squareFootage?: number;
  price: number;
  distance: number;
  listedDate?: string;
  propertyType?: string;
}

interface RcMarketResponse {
  zipCode: string;
  rentalData?: {
    medianRent?: number;
    averageRent?: number;
    history?: Record<string, { medianRent?: number; averageRent?: number }>;
  };
}

export class RentCastProvider implements MarketDataProvider {
  async getRentEstimate(params: {
    address: string;
    zip: string;
    bedrooms: number;
    bathrooms: number;
    propertyType: PropertyType;
    sqft?: number;
  }): Promise<RentEstimate> {
    const data = await rc<RcAvmResponse>("/avm/rent/long-term", {
      address: params.address,
      bedrooms: params.bedrooms,
      bathrooms: params.bathrooms,
      propertyType: PROPERTY_TYPE_MAP[params.propertyType],
      squareFootage: params.sqft,
    });
    const spreadPct = data.rent ? (data.rentRangeHigh - data.rentRangeLow) / data.rent : 1;
    return {
      rent: data.rent,
      rentRangeLow: data.rentRangeLow,
      rentRangeHigh: data.rentRangeHigh,
      confidence: spreadPct < 0.12 ? "high" : spreadPct < 0.25 ? "medium" : "low",
    };
  }

  async getComps(params: {
    address: string;
    zip: string;
    bedrooms: number;
    bathrooms: number;
    propertyType: PropertyType;
    radiusMiles?: number;
    limit?: number;
  }): Promise<Comp[]> {
    // The AVM endpoint returns the comparables used for the estimate —
    // one call serves both estimate and comps, conserving the free tier.
    const data = await rc<RcAvmResponse>("/avm/rent/long-term", {
      address: params.address,
      bedrooms: params.bedrooms,
      bathrooms: params.bathrooms,
      propertyType: PROPERTY_TYPE_MAP[params.propertyType],
      maxRadius: params.radiusMiles ?? 2,
      compCount: params.limit ?? 10,
    });
    return (data.comparables ?? []).map((c) => ({
      address: c.formattedAddress,
      bedrooms: c.bedrooms,
      bathrooms: c.bathrooms,
      sqft: c.squareFootage ?? null,
      rent: c.price,
      distanceMiles: Math.round(c.distance * 10) / 10,
      listedDate: c.listedDate,
      propertyType: c.propertyType,
    }));
  }

  async getMarketTrends(zip: string): Promise<MarketTrends> {
    const data = await rc<RcMarketResponse>("/markets", {
      zipCode: zip,
      dataType: "Rental",
      historyRange: 12,
    });
    const median = data.rentalData?.medianRent ?? data.rentalData?.averageRent ?? 0;

    // YoY from history: compare latest month vs. ~12 months earlier.
    let yoy = 0;
    const history = data.rentalData?.history ?? {};
    const months = Object.keys(history).sort();
    if (months.length >= 2) {
      const latest = history[months[months.length - 1]];
      const earliest = history[months[0]];
      const latestRent = latest?.medianRent ?? latest?.averageRent;
      const earliestRent = earliest?.medianRent ?? earliest?.averageRent;
      if (latestRent && earliestRent) {
        yoy = Math.round(((latestRent - earliestRent) / earliestRent) * 1000) / 10;
      }
    }

    return {
      zip,
      medianRent: median,
      yoyChangePct: yoy,
      direction: yoy > 1.5 ? "rising" : yoy < -0.5 ? "falling" : "flat",
      dataDate: new Date().toISOString().slice(0, 10),
    };
  }
}
