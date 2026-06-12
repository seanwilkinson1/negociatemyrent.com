import { useMock } from "@/lib/env";
import { mockStore } from "@/lib/mock/store";
import type { Concession } from "@/lib/types";

/**
 * City pages data layer. Adding city #6 is a DB row + refresh — no code.
 */

export interface CityConcession extends Concession {
  needs_research?: boolean; // placeholder until real intel is entered
}

export interface CityMarketData {
  medianRent?: number;
  yoyChangePct?: number;
  direction?: "rising" | "flat" | "falling";
  perZip?: { zip: string; medianRent: number; yoyChangePct: number }[];
  leverageRead?: string; // computed editorial verdict — never hallucinated
  concessions?: CityConcession[];
  dataDate?: string;
}

export interface CityGeneratedContent {
  howTo?: string; // editorial section (markdown-lite: ## headings + paragraphs)
  faq?: { q: string; a: string }[];
  concessionSummary?: string;
  metaDescription?: string;
  critique?: string; // last quality-gate critique (admin visibility)
}

export interface CityPage {
  id: string;
  slug: string;
  city: string;
  state: string;
  status: "draft" | "published";
  hero_zip_list: string[];
  market_data: CityMarketData;
  generated_content: CityGeneratedContent;
  content_version: number;
  quality_score: number | null;
  last_data_refresh: string | null;
  created_at: string;
  updated_at: string;
}

/** v1 launch set — exactly these 5 high-concession metros. */
export const CITY_SEEDS: Pick<CityPage, "slug" | "city" | "state" | "hero_zip_list">[] = [
  { slug: "austin-tx", city: "Austin", state: "TX", hero_zip_list: ["78701", "78704", "78741", "78758", "78745"] },
  { slug: "nashville-tn", city: "Nashville", state: "TN", hero_zip_list: ["37203", "37206", "37211", "37013"] },
  { slug: "denver-co", city: "Denver", state: "CO", hero_zip_list: ["80202", "80203", "80211", "80219"] },
  { slug: "phoenix-az", city: "Phoenix", state: "AZ", hero_zip_list: ["85008", "85015", "85032", "85051"] },
  { slug: "atlanta-ga", city: "Atlanta", state: "GA", hero_zip_list: ["30309", "30318", "30324", "30331"] },
];

export function placeholderConcessions(city: string): CityConcession[] {
  return [1, 2, 3].map(() => ({
    propertyName: `Tracking — ${city}`,
    offerText: "",
    sourceUrl: "",
    dateSeen: "",
    needs_research: true,
  }));
}

// ─── DB accessors ───────────────────────────────────────────────────────────

export async function listCityPages(): Promise<CityPage[]> {
  if (useMock.db()) {
    const rows = await mockStore.findMany<CityPage>("city_pages");
    return rows.sort((a, b) => a.city.localeCompare(b.city));
  }
  const { supabaseAdmin } = await import("@/lib/supabase/server");
  const { data } = await supabaseAdmin().from("city_pages").select().order("city");
  return (data as CityPage[]) ?? [];
}

export async function listPublishedCityPages(): Promise<CityPage[]> {
  return (await listCityPages()).filter((c) => c.status === "published");
}

export async function getCityPageBySlug(slug: string): Promise<CityPage | null> {
  if (useMock.db()) {
    return mockStore.findOne<CityPage>("city_pages", (r) => r.slug === slug);
  }
  const { supabaseAdmin } = await import("@/lib/supabase/server");
  const { data } = await supabaseAdmin().from("city_pages").select().eq("slug", slug).maybeSingle();
  return (data as CityPage) ?? null;
}

export async function updateCityPage(slug: string, patch: Partial<CityPage>): Promise<void> {
  const withTs = { ...patch, updated_at: new Date().toISOString() };
  if (useMock.db()) {
    const existing = await getCityPageBySlug(slug);
    if (existing) await mockStore.update("city_pages", existing.id, withTs);
    return;
  }
  const { supabaseAdmin } = await import("@/lib/supabase/server");
  const { error } = await supabaseAdmin().from("city_pages").update(withTs).eq("slug", slug);
  if (error) throw error;
}

/** Insert the 5 launch cities (skips ones that already exist). */
export async function seedCityPages(): Promise<number> {
  const existing = new Set((await listCityPages()).map((c) => c.slug));
  let added = 0;
  for (const seed of CITY_SEEDS) {
    if (existing.has(seed.slug)) continue;
    const row = {
      ...seed,
      status: "draft" as const,
      market_data: { concessions: placeholderConcessions(seed.city) },
      generated_content: {},
      content_version: 0,
      quality_score: null,
      last_data_refresh: null,
      updated_at: new Date().toISOString(),
    };
    if (useMock.db()) {
      await mockStore.insert("city_pages", row);
    } else {
      const { supabaseAdmin } = await import("@/lib/supabase/server");
      const { error } = await supabaseAdmin().from("city_pages").insert(row);
      if (error) throw error;
    }
    added++;
  }
  return added;
}
