# NegotiateMyRent — Renewal Counter-Offer Kit

A single-offer sales funnel for renters facing lease-renewal rent increases.
$149 buys a custom, data-backed negotiation letter + Market Leverage Report,
delivered within 24 hours, backed by a 25%-reduction-or-refund guarantee.

**Scope:** lease renewals only. The renter always sends the letter themselves —
we prepare materials, we never represent anyone or contact landlords, and
nothing we produce is legal advice.

## Stack

- **Next.js 16 (App Router) + TypeScript + Tailwind v4**
- **Supabase** — Postgres + RLS + storage (`supabase/migrations/`, `supabase/seed.sql`)
- **Stripe** — Payment Element checkout, saved-card one-click upsells, annual subscription, refunds
- **Resend + React Email** — all transactional + sequence email (`emails/`)
- **Anthropic API** (`claude-sonnet-4-6`) — leverage synthesis + letter generation
- **RentCast** — rent estimates, comps, ZIP trends, behind a swappable `MarketDataProvider`

## Quick start (no keys needed)

```bash
npm install
cp .env.example .env.local   # MOCK_MODE=true is the default
npm run dev
```

Open http://localhost:3000. With `MOCK_MODE=true` (or any key missing) every
provider runs on realistic fixtures:

| Subsystem | Mock behavior |
|---|---|
| Database | File-backed store at `.mockdata/db.json` (inspectable JSON) |
| Market data | Deterministic fixtures seeded by ZIP (same ZIP → same market) |
| Stripe | "Pay (test mode)" button; orders fulfill instantly; upsells/sub/refunds are no-op charges |
| Anthropic | Deterministic synthesis + letter built from the real research data |
| Resend | Emails land in the `emails` array of `.mockdata/db.json` + console log |
| Admin auth | Any email, password `admin` |

See **TESTING.md** for a full funnel walkthrough.

## Going live

1. **Supabase:** create a project, run `supabase/migrations/*.sql` then
   `supabase/seed.sql` (SQL editor or CLI). Create an admin user under
   Authentication → Users.
2. **Stripe:** set the three keys; point a webhook at `/api/stripe/webhook`
   with event `payment_intent.succeeded`.
3. **Resend:** verify your sending domain; update `FROM` in `lib/email/send.ts`.
4. **RentCast:** API key from https://developers.rentcast.io (free tier: 50
   calls/mo — trends are cached 7 days per ZIP in `market_cache`; the AVM call
   doubles as the comps call).
5. **Anthropic:** `ANTHROPIC_API_KEY`.
6. Set every var from `.env.example`, set `MOCK_MODE=false`, set
   `NEXT_PUBLIC_BASE_URL` and a strong `LINK_SIGNING_SECRET`, deploy to Vercel.
   `vercel.json` schedules the hourly email cron (`/api/cron`).

## Architecture map

```
app/
  page.tsx                 Landing (long-form sales page)
  check/                   Free Reality Check + results/[id] (lead magnet)
  checkout/                Core offer + $39 bump + exit-intent downsell
  upgrade/  radar/         Post-purchase one-click upsells (1: $149, 2: $69/yr)
  welcome/                 Order confirmation + full intake form (post-purchase)
  diy/                     $49 DIY downsell (instant, no guarantee)
  letter/[id]/             Customer kit (HMAC-signed links, no accounts)
  guarantee-claim/         Claim form (auto-eligibility computation)
  template/                Free letter template (honest small-increase routing)
  admin/                   Queue · request detail · claims · metrics
  api/                     check, checkout(+resolve), stripe/webhook, upsell,
                           radar, intake, claim, kit/[id]/pdf, events, cron,
                           admin/{login,kit,claims}
lib/
  db.ts                    Data access layer — Supabase ⇄ mock store branch
  market/                  MarketDataProvider: RentCast impl + fixtures + ZIP cache
  research/                Pipeline stages A–D + ConcessionScraper stub + validator
  pdf/                     Stage E: letter + Market Leverage Report PDFs
  email/ + emails/         Send infra + React Email templates
  stripe.ts  anthropic.ts  Provider wrappers (mock-aware)
  signed-links.ts          HMAC tokens for customer pages
  leverage.ts  metrics.ts  Scoring + funnel analytics
```

### The research pipeline (per kit)

`research_pending → research_done → letter_drafted → in_review → delivered`

- **A — RentCast pull:** estimate + comps + cached ZIP trends
- **B — Concessions:** human-in-the-loop in v1 (admin panel with pre-built
  search links + structured entry). `ConcessionScraper` interface is ready for
  a future automated agent — no schema changes needed.
- **C — Synthesis (Claude):** strategy JSON — score, ranked arguments with
  data points, vacancy math, counter-offer + fallbacks, risk flags
- **D — Letter (Claude):** fixed skeleton, renter's first-person voice.
  **Guardrails enforced twice:** in the system prompt and in
  `lib/research/validator.ts` (regex over banned legal topics). A flagged
  letter is regenerated once with stricter instructions; if still flagged it
  is blocked from delivery unless the admin explicitly overrides.
- **E — Assembly:** web kit page + PDFs via `@react-pdf/renderer`

### Milestone 7 — tracking + city pages

- **Settings layer** (`lib/settings.ts`): pixel IDs and API tokens live in the
  `settings` table, managed at /admin → Tracking — no env vars, no deploys.
  Secrets are write-only; a master kill switch no-ops everything.
- **Attribution** (`lib/tracking/attribution.ts`): UTMs + fbclid/ttclid/gclid
  captured to the `nmr_attr` cookie (first-touch preserved, last-touch
  updated), stamped on leads/orders/events, threaded through Stripe metadata.
- **Conversions**: client pixels (Meta/TikTok/GA4/Google Ads) via
  `components/TrackingScripts.tsx`; server-side truth via `lib/tracking/server.ts`
  (Meta CAPI, TikTok Events API, GA4 MP) fired from fulfillment — never the
  client — deduped by shared event_ids (`purchase:<orderId>`). Sends logged
  to `tracking_log` (/admin/tracking-log).
- **Channels report**: /admin/metrics groups orders by first-touch
  source/medium/campaign with a date filter.
- **City pages** (`lib/city/`): programmatic SEO at /negotiate-rent/[slug]
  (weekly ISR + OG image + Article/FAQPage JSON-LD), generated from RentCast
  aggregates + Anthropic editorial on a fixed outline, gated by a 0–100
  quality score (code-checked numeric traceability + banned-topic validator
  + LLM rubric; <80 stays draft). Adding city #6 = a DB row + refresh.

### Brand voice (Milestone 8 — "The Insider Pass")

Position: **we switched sides.** Built by multifamily real estate people who
have set renewal numbers, owned units, and eaten vacancies — now running the
same models for the renter. Three pillars: we've sat on the other side of the
table; we read the signals managers hope you can't; we know what they can
actually say yes to.

Voice: the sharp friend from the industry. Calm, specific, a little
dangerous. Numbers do the talking ("$270 became $70," never "save big").
Short declarative sentences. The manager is a person with a quota, not a
villain. Honesty rules are hard constraints: never claim building-level
books/occupancy (market data and public signals only, said exactly that),
no invented credentials, every statistic real or framed as industry-typical.
Banned words live in `lib/brand.ts` and are enforced on generated copy by
the city-page quality gate. No exclamation marks in body copy, no emoji.

Design: "The Document" — paper (#FAF8F4), ink (#1A1A18), green reserved for
money saved/verdicts/CTAs, red-clay only for the landlord's numbers.
Newsreader for headlines, Inter for UI, IBM Plex Mono with tabular figures
for every dollar amount. Radius ≤4px; shadows only on paper artifacts
(hero letter, verdict stamps, ledgers).

### Non-negotiables (enforced in code)

- The letter never mentions NegotiateMyRent and never contains legal claims
  (validator blocks delivery).
- No fabricated testimonials/comps/concessions/savings — mock data is clearly
  fixture-derived; the savings counter is admin-entered from customer reports.
- Small increases (<$100/mo) are honestly routed to the free template.
- Guarantee terms (`/guarantee-terms`) match checkout copy: 25% of the
  proposed increase, 45-day window, letter must have been sent, one claim per
  order.
- Purchase conversions are never client-sourced — Stripe-verified server
  fulfillment fires them; client pixels are dedupe companions only.
- City pages contain zero fabricated statistics: every number must trace to
  market_data (enforced by a code check inside the quality gate), and missing
  data renders an honest reduced section.
