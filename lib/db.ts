/**
 * Data access layer. Every consumer (routes, pipeline, admin) goes through
 * these functions; they branch between Supabase and the file-backed mock
 * store so the whole funnel runs locally with no credentials.
 */
import { useMock } from "@/lib/env";
import { mockStore } from "@/lib/mock/store";
import { supabaseAdmin } from "@/lib/supabase/server";
import type {
  Claim,
  ClaimStatus,
  FunnelEvent,
  EventName,
  IntakeData,
  KitRequest,
  KitStatus,
  Lead,
  MarketTrends,
  Order,
  ResearchData,
  SavingsLogRow,
} from "@/lib/types";

// ─── Leads ──────────────────────────────────────────────────────────────────

export async function createLead(
  lead: Omit<Lead, "id" | "created_at">
): Promise<Lead> {
  if (useMock.db()) return mockStore.insert<Lead>("leads", lead);
  const { data, error } = await supabaseAdmin()
    .from("leads")
    .insert(lead)
    .select()
    .single();
  if (error) throw error;
  return data as Lead;
}

export async function getLead(id: string): Promise<Lead | null> {
  if (useMock.db()) return mockStore.getById<Lead>("leads", id);
  const { data } = await supabaseAdmin().from("leads").select().eq("id", id).maybeSingle();
  return (data as Lead) ?? null;
}

export async function updateLead(id: string, patch: Partial<Lead>): Promise<void> {
  if (useMock.db()) {
    await mockStore.update("leads", id, patch);
    return;
  }
  const { error } = await supabaseAdmin().from("leads").update(patch).eq("id", id);
  if (error) throw error;
}

export async function listLeads(): Promise<Lead[]> {
  if (useMock.db()) return mockStore.findMany<Lead>("leads");
  const { data } = await supabaseAdmin()
    .from("leads")
    .select()
    .order("created_at", { ascending: false });
  return (data as Lead[]) ?? [];
}

// ─── Orders ─────────────────────────────────────────────────────────────────

export async function createOrder(
  order: Omit<Order, "id" | "created_at">
): Promise<Order> {
  if (useMock.db()) return mockStore.insert<Order>("orders", order);
  const { data, error } = await supabaseAdmin()
    .from("orders")
    .insert(order)
    .select()
    .single();
  if (error) throw error;
  return data as Order;
}

export async function getOrder(id: string): Promise<Order | null> {
  if (useMock.db()) return mockStore.getById<Order>("orders", id);
  const { data } = await supabaseAdmin().from("orders").select().eq("id", id).maybeSingle();
  return (data as Order) ?? null;
}

export async function getOrderByEmail(email: string): Promise<Order | null> {
  const norm = email.trim().toLowerCase();
  if (useMock.db()) {
    const all = await mockStore.findMany<Order>(
      "orders",
      (r) => String(r.email).toLowerCase() === norm && r.product === "kit"
    );
    return all.sort((a, b) => b.created_at.localeCompare(a.created_at))[0] ?? null;
  }
  const { data } = await supabaseAdmin()
    .from("orders")
    .select()
    .eq("email", norm)
    .eq("product", "kit")
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Order) ?? null;
}

export async function getOrderByPaymentIntent(pi: string): Promise<Order | null> {
  if (useMock.db())
    return mockStore.findOne<Order>("orders", (r) => r.stripe_payment_intent === pi);
  const { data } = await supabaseAdmin()
    .from("orders")
    .select()
    .eq("stripe_payment_intent", pi)
    .maybeSingle();
  return (data as Order) ?? null;
}

export async function updateOrder(id: string, patch: Partial<Order>): Promise<void> {
  if (useMock.db()) {
    await mockStore.update("orders", id, patch);
    return;
  }
  const { error } = await supabaseAdmin().from("orders").update(patch).eq("id", id);
  if (error) throw error;
}

export async function listOrders(): Promise<Order[]> {
  if (useMock.db()) return mockStore.findMany<Order>("orders");
  const { data } = await supabaseAdmin()
    .from("orders")
    .select()
    .order("created_at", { ascending: false });
  return (data as Order[]) ?? [];
}

// ─── Kit requests ───────────────────────────────────────────────────────────

export async function createKitRequest(
  req: Omit<KitRequest, "id" | "created_at">
): Promise<KitRequest> {
  if (useMock.db()) return mockStore.insert<KitRequest>("kit_requests", req);
  const { data, error } = await supabaseAdmin()
    .from("kit_requests")
    .insert(req)
    .select()
    .single();
  if (error) throw error;
  return data as KitRequest;
}

export async function getKitRequest(id: string): Promise<KitRequest | null> {
  if (useMock.db()) return mockStore.getById<KitRequest>("kit_requests", id);
  const { data } = await supabaseAdmin()
    .from("kit_requests")
    .select()
    .eq("id", id)
    .maybeSingle();
  return (data as KitRequest) ?? null;
}

export async function getKitRequestByOrder(orderId: string): Promise<KitRequest | null> {
  if (useMock.db())
    return mockStore.findOne<KitRequest>("kit_requests", (r) => r.order_id === orderId);
  const { data } = await supabaseAdmin()
    .from("kit_requests")
    .select()
    .eq("order_id", orderId)
    .maybeSingle();
  return (data as KitRequest) ?? null;
}

export async function updateKitRequest(
  id: string,
  patch: Partial<{
    intake: IntakeData;
    research: ResearchData;
    letter_text: string;
    letter_versions: KitRequest["letter_versions"];
    status: KitStatus;
    sla_deadline: string;
    delivered_at: string;
    rent_regulated: boolean;
    validator_flags: string[];
  }>
): Promise<void> {
  if (useMock.db()) {
    await mockStore.update("kit_requests", id, patch);
    return;
  }
  const { error } = await supabaseAdmin().from("kit_requests").update(patch).eq("id", id);
  if (error) throw error;
}

export async function listKitRequests(): Promise<KitRequest[]> {
  if (useMock.db()) {
    const rows = await mockStore.findMany<KitRequest>("kit_requests");
    return rows.sort((a, b) => a.created_at.localeCompare(b.created_at));
  }
  const { data } = await supabaseAdmin()
    .from("kit_requests")
    .select()
    .order("created_at", { ascending: true });
  return (data as KitRequest[]) ?? [];
}

// ─── Claims ─────────────────────────────────────────────────────────────────

export async function createClaim(
  claim: Omit<Claim, "id" | "created_at">
): Promise<Claim> {
  if (useMock.db()) return mockStore.insert<Claim>("claims", claim);
  const { data, error } = await supabaseAdmin()
    .from("claims")
    .insert(claim)
    .select()
    .single();
  if (error) throw error;
  return data as Claim;
}

export async function getClaim(id: string): Promise<Claim | null> {
  if (useMock.db()) return mockStore.getById<Claim>("claims", id);
  const { data } = await supabaseAdmin().from("claims").select().eq("id", id).maybeSingle();
  return (data as Claim) ?? null;
}

export async function updateClaim(
  id: string,
  patch: Partial<{ status: ClaimStatus; resolution_note: string }>
): Promise<void> {
  if (useMock.db()) {
    await mockStore.update("claims", id, patch);
    return;
  }
  const { error } = await supabaseAdmin().from("claims").update(patch).eq("id", id);
  if (error) throw error;
}

export async function listClaims(): Promise<Claim[]> {
  if (useMock.db()) {
    const rows = await mockStore.findMany<Claim>("claims");
    return rows.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const { data } = await supabaseAdmin()
    .from("claims")
    .select()
    .order("created_at", { ascending: false });
  return (data as Claim[]) ?? [];
}

// ─── Market cache ───────────────────────────────────────────────────────────

const CACHE_TTL_DAYS = 7;

export async function getCachedTrends(zip: string): Promise<MarketTrends | null> {
  const cutoff = Date.now() - CACHE_TTL_DAYS * 24 * 3600 * 1000;
  if (useMock.db()) {
    const row = await mockStore.findOne<{ zip: string; payload: MarketTrends; fetched_at: string }>(
      "market_cache",
      (r) => r.zip === zip
    );
    if (!row || new Date(row.fetched_at).getTime() < cutoff) return null;
    return row.payload;
  }
  const { data } = await supabaseAdmin()
    .from("market_cache")
    .select()
    .eq("zip", zip)
    .maybeSingle();
  if (!data || new Date(data.fetched_at).getTime() < cutoff) return null;
  return data.payload as MarketTrends;
}

export async function setCachedTrends(zip: string, payload: MarketTrends): Promise<void> {
  const row = { zip, payload, fetched_at: new Date().toISOString() };
  if (useMock.db()) {
    await mockStore.upsert("market_cache", "zip", row);
    return;
  }
  const { error } = await supabaseAdmin().from("market_cache").upsert(row);
  if (error) throw error;
}

// ─── Rent-regulated zips ────────────────────────────────────────────────────

/**
 * Entries may be full 5-digit zips or 3-digit prefixes (jurisdiction-wide).
 * Mock mode uses the same seed list as supabase/seed.sql.
 */
import { RENT_REGULATED_SEED } from "@/lib/rent-regulated";

export async function checkRentRegulated(
  zip: string
): Promise<{ regulated: boolean; jurisdiction?: string; note?: string }> {
  const prefix = zip.slice(0, 3);
  if (useMock.db()) {
    const hit = RENT_REGULATED_SEED.find((r) => r.zip === zip || r.zip === prefix);
    return hit
      ? { regulated: true, jurisdiction: hit.jurisdiction, note: hit.note }
      : { regulated: false };
  }
  const { data } = await supabaseAdmin()
    .from("rent_regulated_zips")
    .select()
    .in("zip", [zip, prefix]);
  const hit = data?.[0];
  return hit
    ? { regulated: true, jurisdiction: hit.jurisdiction, note: hit.note }
    : { regulated: false };
}

// ─── Events ─────────────────────────────────────────────────────────────────

export async function logEvent(
  name: EventName,
  opts: { sessionId?: string | null; leadId?: string | null; payload?: Record<string, unknown> } = {}
): Promise<void> {
  const row = {
    session_id: opts.sessionId ?? null,
    lead_id: opts.leadId ?? null,
    name,
    payload: opts.payload ?? {},
  };
  try {
    if (useMock.db()) {
      await mockStore.insert("events", row);
      return;
    }
    const { error } = await supabaseAdmin().from("events").insert(row);
    if (error) throw error;
  } catch (e) {
    // Analytics must never break the funnel.
    console.error("[events] failed to log", name, e);
  }
}

export async function listEvents(): Promise<FunnelEvent[]> {
  if (useMock.db()) return mockStore.findMany<FunnelEvent>("events");
  const { data } = await supabaseAdmin()
    .from("events")
    .select()
    .order("created_at", { ascending: false })
    .limit(10000);
  return (data as FunnelEvent[]) ?? [];
}

// ─── Savings log ────────────────────────────────────────────────────────────

export async function addSavings(
  row: Omit<SavingsLogRow, "id" | "created_at">
): Promise<void> {
  if (useMock.db()) {
    await mockStore.insert("savings_log", row);
    return;
  }
  const { error } = await supabaseAdmin().from("savings_log").insert(row);
  if (error) throw error;
}

export async function totalVerifiedSavings(): Promise<number> {
  if (useMock.db()) {
    const rows = await mockStore.findMany<SavingsLogRow>("savings_log", (r) => r.verified === true);
    return rows.reduce((sum, r) => sum + Number(r.annual_savings || 0), 0);
  }
  const { data } = await supabaseAdmin()
    .from("savings_log")
    .select("annual_savings")
    .eq("verified", true);
  return (data ?? []).reduce((sum, r) => sum + Number(r.annual_savings || 0), 0);
}
