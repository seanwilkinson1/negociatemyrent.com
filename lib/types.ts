// ─── Domain types shared across the app ────────────────────────────────────

export type PropertyType = "apartment" | "condo" | "single_family" | "townhome";

export type LeadRoute = "full" | "small_increase" | "rent_regulated";

export interface Lead {
  id: string;
  email: string;
  zip: string;
  property_type: PropertyType;
  current_rent: number;
  proposed_rent: number;
  lease_end: string | null; // ISO date
  tenure_months: number | null;
  leverage_score: number | null;
  route: LeadRoute;
  attribution?: Record<string, unknown> | null;
  created_at: string;
}

export type ProductType = "kit" | "diy";

export type OrderStatus = "paid" | "refunded" | "failed";

export interface Order {
  id: string;
  lead_id: string | null;
  email: string;
  stripe_payment_intent: string | null;
  product: ProductType;
  bump_purchased: boolean;
  upsell1: boolean;
  radar_sub_id: string | null;
  amount_total: number; // cents
  status: OrderStatus;
  rent_regulated: boolean;
  attribution?: Record<string, unknown> | null;
  created_at: string;
}

export type KitStatus =
  | "research_pending"
  | "research_done"
  | "letter_drafted"
  | "in_review"
  | "delivered";

export type LandlordType = "large_pm" | "small_landlord" | "individual_owner";
export type TonePreference = "professional" | "firm" | "friendly";

export interface IntakeData {
  full_name: string;
  property_name: string;
  street_address: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  bedrooms: number;
  bathrooms: number;
  landlord_type: LandlordType;
  manager_name?: string;
  manager_email?: string;
  current_rent: number;
  proposed_rent: number;
  fee_changes?: string;
  lease_start: string; // ISO date
  renewal_deadline: string; // ISO date
  payment_history: "never_late" | "occasionally_late";
  tenant_strengths?: string;
  renewal_letter_url?: string;
  tone: TonePreference;
}

// ─── Market data (provider-agnostic shapes) ─────────────────────────────────

export interface RentEstimate {
  rent: number;
  rentRangeLow: number;
  rentRangeHigh: number;
  confidence: "low" | "medium" | "high";
}

export interface Comp {
  address: string;
  bedrooms: number;
  bathrooms: number;
  sqft: number | null;
  rent: number;
  distanceMiles: number;
  listedDate?: string;
  propertyType?: string;
}

export interface MarketTrends {
  zip: string;
  medianRent: number;
  yoyChangePct: number; // e.g. 2.1 = +2.1% YoY
  direction: "rising" | "flat" | "falling";
  vacancyNote?: string;
  dataDate: string;
}

export interface Concession {
  propertyName: string;
  offerText: string; // e.g. "6 weeks free on 13-month lease"
  sourceUrl: string;
  dateSeen: string;
}

// ─── Research pipeline output ───────────────────────────────────────────────

export interface VacancyMath {
  estimatedTurnoverCost: number;
  assumptions: string;
}

export interface SuggestedAsk {
  counterOffer: number;
  fallbackPositions: number[];
  nonRentAsks: string[];
}

export interface LeverageSynthesis {
  leverageScore: number;
  marketPosition: string;
  topArguments: { argument: string; dataPoint: string }[];
  vacancyMath: VacancyMath;
  suggestedAsk: SuggestedAsk;
  riskFlags: string[];
}

export interface ResearchData {
  rentEstimate?: RentEstimate;
  comps?: Comp[];
  trends?: MarketTrends;
  concessions?: Concession[];
  synthesis?: LeverageSynthesis;
  stageLog?: { stage: string; at: string; note?: string }[];
}

export interface KitRequest {
  id: string;
  order_id: string;
  intake: IntakeData | null;
  research: ResearchData;
  letter_text: string | null;
  letter_versions: { text: string; at: string; source: "ai" | "admin" }[];
  status: KitStatus;
  sla_deadline: string | null;
  delivered_at: string | null;
  rent_regulated: boolean;
  validator_flags: string[];
  created_at: string;
}

// ─── Guarantee claims ───────────────────────────────────────────────────────

export type ClaimStatus = "pending" | "approved" | "denied";

export interface Claim {
  id: string;
  order_id: string;
  evidence_url: string | null;
  evidence_text: string | null;
  proposed_increase: number;
  final_increase: number;
  sent_letter_confirmed: boolean;
  eligible_auto: boolean;
  status: ClaimStatus;
  resolution_note: string | null;
  created_at: string;
}

// ─── Misc tables ────────────────────────────────────────────────────────────

export interface MarketCacheRow {
  zip: string;
  payload: MarketTrends;
  fetched_at: string;
}

export interface RentRegulatedZip {
  zip: string;
  jurisdiction: string;
  note: string;
}

export type EventName =
  | "landing_view"
  | "city_page_view"
  | "check_started"
  | "check_completed"
  | "route_small_increase"
  | "route_rent_regulated"
  | "results_view"
  | "checkout_view"
  | "bump_added"
  | "purchase_kit"
  | "purchase_diy"
  | "exit_intent_shown"
  | "upsell1_view"
  | "upsell1_purchase"
  | "radar_view"
  | "radar_purchase"
  | "intake_completed"
  | "kit_delivered"
  | "claim_submitted"
  | "claim_approved";

export interface FunnelEvent {
  id: string;
  session_id: string | null;
  lead_id: string | null;
  name: EventName;
  payload: Record<string, unknown>;
  created_at: string;
}

export interface SavingsLogRow {
  id: string;
  order_id: string | null;
  monthly_savings: number;
  annual_savings: number;
  verified: boolean;
  created_at: string;
}

// ─── Pricing (single source of truth, cents) ────────────────────────────────

export const PRICES = {
  kit: 14900,
  bump: 3900,
  upsell1: 14900,
  radar_annual: 6900,
  diy: 4900,
} as const;

export const GUARANTEE = {
  reductionThreshold: 0.25, // landlord must cut the proposed increase by ≥25%
  claimWindowDays: 45,
} as const;

export const SLA_HOURS = 24;
export const SMALL_INCREASE_THRESHOLD = 100; // $/mo — below this we route to free template
