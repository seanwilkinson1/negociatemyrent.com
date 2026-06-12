import type { Comp, MarketTrends, PropertyType, RentEstimate } from "@/lib/types";

/**
 * Provider-agnostic market data interface. RentCast is the v1
 * implementation; HelloData (or others) can be added later by implementing
 * this interface — consumers never import a concrete provider.
 */
export interface MarketDataProvider {
  getRentEstimate(params: {
    address: string;
    zip: string;
    bedrooms: number;
    bathrooms: number;
    propertyType: PropertyType;
    sqft?: number;
  }): Promise<RentEstimate>;

  getComps(params: {
    address: string;
    zip: string;
    bedrooms: number;
    bathrooms: number;
    propertyType: PropertyType;
    radiusMiles?: number;
    limit?: number;
  }): Promise<Comp[]>;

  getMarketTrends(zip: string): Promise<MarketTrends>;
}
