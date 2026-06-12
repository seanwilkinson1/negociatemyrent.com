import type { Comp, MarketTrends, RentEstimate } from "@/lib/types";
import type { MarketDataProvider } from "./provider";

/**
 * Deterministic fixture provider. Numbers are seeded from the ZIP so the
 * same input always produces the same "market" — repeatable demos and tests.
 */

function seedFrom(str: string): () => number {
  let h = 2166136261;
  for (const c of str) {
    h ^= c.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

const STREETS = [
  "Maple Ave", "Oakwood Dr", "Cedar Ln", "Birch St", "Summit Way",
  "Riverside Blvd", "Parkview Ter", "Willow Ct", "Hillcrest Rd", "Juniper St",
];

const FIXED_DATA_DATE = "2026-05-15"; // stable so cached fixtures don't churn

export class MockMarketDataProvider implements MarketDataProvider {
  async getRentEstimate(params: {
    address: string;
    zip: string;
    bedrooms: number;
    bathrooms: number;
  }): Promise<RentEstimate> {
    const rand = seedFrom(`est-${params.zip}-${params.bedrooms}`);
    // Base market rent: $1,200–$2,800 by zip, scaled by bedrooms.
    const base = 1200 + Math.floor(rand() * 1600);
    const rent = Math.round((base + params.bedrooms * 350 + params.bathrooms * 100) / 5) * 5;
    return {
      rent,
      rentRangeLow: Math.round(rent * 0.93),
      rentRangeHigh: Math.round(rent * 1.07),
      confidence: rand() > 0.4 ? "high" : "medium",
    };
  }

  async getComps(params: {
    address: string;
    zip: string;
    bedrooms: number;
    bathrooms: number;
    limit?: number;
  }): Promise<Comp[]> {
    const rand = seedFrom(`comps-${params.zip}-${params.bedrooms}`);
    const est = await this.getRentEstimate({ ...params, bathrooms: params.bathrooms });
    const n = Math.min(params.limit ?? 10, 7 + Math.floor(rand() * 4));
    const comps: Comp[] = [];
    for (let i = 0; i < n; i++) {
      const drift = (rand() - 0.55) * 0.16; // most comps slightly below estimate
      comps.push({
        address: `${100 + Math.floor(rand() * 4800)} ${STREETS[Math.floor(rand() * STREETS.length)]}`,
        bedrooms: params.bedrooms,
        bathrooms: rand() > 0.5 ? params.bathrooms : Math.max(1, params.bathrooms - 0.5),
        sqft: 600 + params.bedrooms * 250 + Math.floor(rand() * 200),
        rent: Math.round((est.rent * (1 + drift)) / 5) * 5,
        distanceMiles: Math.round((0.2 + rand() * 1.8) * 10) / 10,
        listedDate: FIXED_DATA_DATE,
        propertyType: "apartment",
      });
    }
    return comps.sort((a, b) => a.distanceMiles - b.distanceMiles);
  }

  async getMarketTrends(zip: string): Promise<MarketTrends> {
    const rand = seedFrom(`trends-${zip}`);
    const est = await this.getRentEstimate({ address: "", zip, bedrooms: 2, bathrooms: 1 });
    // YoY between -2.5% and +4.5%, skewing flat — renewal increases usually outpace it.
    const yoy = Math.round((rand() * 7 - 2.5) * 10) / 10;
    return {
      zip,
      medianRent: est.rent,
      yoyChangePct: yoy,
      direction: yoy > 1.5 ? "rising" : yoy < -0.5 ? "falling" : "flat",
      vacancyNote:
        rand() > 0.5
          ? "Days-on-market for rentals in this ZIP has lengthened vs. last year"
          : undefined,
      dataDate: FIXED_DATA_DATE,
    };
  }
}
