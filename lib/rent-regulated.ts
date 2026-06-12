import type { RentRegulatedZip } from "@/lib/types";

/**
 * Seed list of rent-regulated jurisdictions. Entries are 3-digit zip
 * prefixes (jurisdiction-wide) unless 5 digits long. Mirrored in
 * supabase/seed.sql — keep both in sync.
 *
 * This list flags orders for review care and adds a disclosure banner;
 * it is intentionally over-inclusive (a prefix can cover non-regulated
 * suburbs). The product never gives legal advice either way.
 */
export const RENT_REGULATED_SEED: RentRegulatedZip[] = [
  { zip: "100", jurisdiction: "New York City, NY", note: "Rent stabilization may apply (Manhattan prefix)" },
  { zip: "101", jurisdiction: "New York City, NY", note: "Rent stabilization may apply" },
  { zip: "102", jurisdiction: "New York City, NY", note: "Rent stabilization may apply" },
  { zip: "103", jurisdiction: "New York City, NY", note: "Rent stabilization may apply (Staten Island prefix)" },
  { zip: "104", jurisdiction: "New York City, NY", note: "Rent stabilization may apply (Bronx prefix)" },
  { zip: "112", jurisdiction: "New York City, NY", note: "Rent stabilization may apply (Brooklyn prefix)" },
  { zip: "113", jurisdiction: "New York City, NY", note: "Rent stabilization may apply (Queens prefix)" },
  { zip: "114", jurisdiction: "New York City, NY", note: "Rent stabilization may apply (Queens prefix)" },
  { zip: "116", jurisdiction: "New York City, NY", note: "Rent stabilization may apply (Queens prefix)" },
  { zip: "941", jurisdiction: "San Francisco, CA", note: "SF Rent Ordinance may apply; CA statewide cap (AB 1482) may also apply" },
  { zip: "900", jurisdiction: "Los Angeles, CA", note: "LA RSO may apply; CA statewide cap (AB 1482) may also apply" },
  { zip: "901", jurisdiction: "Los Angeles area, CA", note: "Local RSO may apply; CA statewide cap may also apply" },
  { zip: "902", jurisdiction: "Los Angeles area, CA", note: "Local RSO may apply; CA statewide cap may also apply" },
  { zip: "913", jurisdiction: "Los Angeles (Valley), CA", note: "LA RSO may apply in City of LA portions" },
  { zip: "914", jurisdiction: "Los Angeles (Valley), CA", note: "LA RSO may apply in City of LA portions" },
  { zip: "972", jurisdiction: "Portland, OR", note: "Oregon statewide rent cap (SB 608) applies" },
  { zip: "973", jurisdiction: "Oregon", note: "Oregon statewide rent cap (SB 608) applies" },
  { zip: "551", jurisdiction: "St. Paul, MN", note: "St. Paul rent stabilization ordinance may apply" },
  { zip: "200", jurisdiction: "Washington, DC", note: "DC rent control may apply to pre-1976 buildings" },
];
