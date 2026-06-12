import type { Comp, Concession, IntakeData } from "@/lib/types";

/**
 * Stage B — concession intel.
 *
 * v1 is human-in-the-loop: the admin dashboard surfaces pre-built search
 * links and a structured entry form; entries land in research.concessions[].
 *
 * This interface exists so an automated agent (Playwright, or Claude with
 * web access) can replace the manual step later WITHOUT schema changes —
 * implement ConcessionScraper, register it in getConcessionScraper(), and
 * the pipeline picks it up.
 */
export interface ConcessionScraper {
  findConcessions(params: {
    intake: IntakeData;
    comps: Comp[];
  }): Promise<Concession[]>;
}

/** v1: no automated scraper — concessions are entered by the admin. */
class ManualConcessionEntry implements ConcessionScraper {
  async findConcessions(): Promise<Concession[]> {
    return [];
  }
}

export function getConcessionScraper(): ConcessionScraper {
  return new ManualConcessionEntry();
}

/** Pre-built research links for the admin "Concession Research" panel. */
export function buildResearchLinks(intake: IntakeData, comps: Comp[]): { label: string; url: string }[] {
  const area = `${intake.city}, ${intake.state} ${intake.zip}`;
  const links = [
    {
      label: `Apartments.com — ${intake.zip}`,
      url: `https://www.apartments.com/${intake.zip}/`,
    },
    {
      label: `Zillow Rentals — ${area}`,
      url: `https://www.zillow.com/homes/for_rent/${encodeURIComponent(area)}`,
    },
    {
      label: `Property site — "${intake.property_name || intake.street_address}"`,
      url: `https://www.google.com/search?q=${encodeURIComponent(
        `${intake.property_name || intake.street_address} ${intake.city} apartments specials`
      )}`,
    },
  ];
  for (const comp of comps.slice(0, 3)) {
    links.push({
      label: `Comp: ${comp.address}`,
      url: `https://www.google.com/search?q=${encodeURIComponent(
        `${comp.address} ${intake.city} rent specials concessions`
      )}`,
    });
  }
  return links;
}
