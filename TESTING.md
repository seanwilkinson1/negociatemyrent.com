# TESTING.md — Full funnel walkthrough (mock mode)

Everything below works with zero API keys. Start fresh any time by deleting
`.mockdata/` (the file-backed mock database).

```bash
npm install
npm run dev          # http://localhost:3000
```

Emails don't actually send in mock mode — they're appended to the `emails`
array in `.mockdata/db.json` (and logged to the console) so you can inspect
exactly what a customer would receive, including the signed links.

---

## 1. The happy path (buyer)

1. **Landing →** http://localhost:3000 — scroll the full page, click
   **"Check My Leverage — Free"**.
2. **Reality Check** (`/check`): use ZIP `98901`, apartment, current rent
   `2000`, proposed `2270`, any future lease end date, 2–3 years tenure, any
   email. Submit.
3. **Results** (`/check/results/…`): leverage dial animates, 3 drivers, comp
   tease, CTA → **"Build My Counter-Offer Kit — $149"**.
4. **Checkout** (`/checkout?checkId=…`):
   - Toggle the **$39 Landlord Response Scripts** bump (default unchecked).
   - Click **"Pay $188 (test mode)"** — mock order is created instantly.
   - *Exit-intent:* move the mouse out of the top of the window (or press
     Back) → DIY downsell modal appears once per session.
5. **Upsell 1** (`/upgrade`): one-click **$149 We Handle the Back-and-Forth**
   or the decline link — either way you land on…
6. **Upsell 2** (`/radar`): one-click **$69/yr Renewal Radar** or skip →
7. **Intake** (`/welcome`): fill the form (ZIP/rents are prefilled from the
   check). Optionally attach any image/PDF as the renewal letter. Submit —
   the 24-hour SLA countdown appears and the research pipeline (Stages A–D)
   runs in the background (~instant in mock mode).

Verify in `.mockdata/db.json`: `orders` (bump/upsell1/radar fields),
`kit_requests` (status `letter_drafted`, research with comps/synthesis/letter),
`emails` (order confirmation), `events` (purchase_kit, bump_added, …).

## 2. Admin review + delivery

1. Go to **/admin** — any email, password **`admin`**.
2. **Queue:** your kit shows with SLA countdown and any flags. Click **Open**.
3. **Request detail:**
   - Intake + Stage A market data + synthesis are all visible.
   - **Concession panel:** click a research link (opens Apartments.com etc.),
     then add one manually — e.g. *Parkview Flats / "6 weeks free on 13-month
     lease"*.
   - Click **"Regenerate synthesis + letter"** — the concession now appears in
     the letter's evidence.
   - Edit the letter in the editor; **Save edits**. (Try typing "my lawyer
     says this is illegal" and saving — validator flags appear and
     **Approve & Deliver** refuses without an explicit override.)
   - Click **✓ Approve & Deliver**.
4. The delivery email (with signed kit link) is in the mock outbox; the
   queue marks SLA met/missed.

## 3. The customer kit

Open the kit URL from the delivery email (in `.mockdata/db.json` →
`emails` → `kit_delivery` → the `/letter/…?t=…` link; replace the port if you
run on a different one).

- Letter with **Copy** + **Download PDF**
- Market Leverage Report (score, ZIP trend, comps table, concessions,
  vacancy math) + **Download PDF**
- Send Playbook; Response Scripts section if the bump was purchased
- Upsell-1 CTA at the bottom if it wasn't purchased (one-click works here too)
- Tamper check: change a character in `?t=` → 404.

## 4. Guarantee claim

1. **/guarantee-claim** — use the buyer email. Proposed increase `270`,
   final `250` → auto-eligible (250 > 75% of 270, inside 45-day window).
2. **/admin/claims** — the claim shows reduction math and auto-eligibility.
   **Approve + refund** → order flips to `refunded`, apologetic email sent.
   (Deny requires a written reason ≥10 chars, sent verbatim to the customer.)
3. Record an outcome in **"Record a customer-reported outcome"** — the
   landing-page savings counter updates.

## 5. Routing edge cases

- **Small increase:** run `/check` with current `2000` → proposed `2070`
  (< $100/mo). Honest verdict page, no purchase CTA, free template email in
  the outbox, lead tagged `small_increase`.
- **Rent-regulated:** use ZIP `94110` (SF) or `10001` (NYC). Results show the
  legal-limits banner; purchase still allowed; the order/kit carry
  `rent_regulated=true` and the admin queue shows a review-care banner.

## 6. Downsell + upgrade credit

1. From checkout, trigger the exit-intent modal → **DIY Kit $49** → pay
   (test mode). Delivery is instant: comp report + fill-in template, no
   custom letter, no guarantee (page says so explicitly).
2. The DIY delivery email contains an **upgrade link**
   (`/checkout?upgradeFrom=…`): the full Kit shows **−$49 credit** ($100)
   for 7 days.

## 7. Email sequences (cron)

```bash
curl http://localhost:3000/api/cron
```

Idempotent — safe to run repeatedly. Sends, when due: non-buyer sequence
(1h / 2d / 4d after a check), intake reminders (2h / 24h after purchase
without intake), day-7 outcome check-in after delivery, and the Renewal
Radar 60-days-before-renewal email for subscribers. To see one fire, edit
the relevant `created_at` in `.mockdata/db.json` back a few days and re-run.

## 8. Metrics

**/admin/metrics** — leads, conversion %, bump/upsell/radar take rates, AOV,
refund rate, SLA hit rate, routed counts, claimed savings, and the funnel
bar chart — all computed live from the `events` table.

## 9. Real-mode smoke test (optional, needs keys)

Set keys in `.env.local`, `MOCK_MODE=false`. Stripe test cards:
`4242 4242 4242 4242` (success), `4000 0000 0000 9995` (decline). Use
`stripe listen --forward-to localhost:3000/api/stripe/webhook` for webhooks.
The post-redirect resolver also fulfills orders if the webhook is delayed,
so checkout works even without `stripe listen` running.

---

# MILESTONE 7 — Tracking layer + city pages

## 10. Tracking settings (no-code config)

1. **/admin → Tracking** — all pixel IDs and API tokens live here, in the
   `settings` table. No env vars, no deploys to change them.
2. Secrets (CAPI token, TikTok token, GA4 API secret) are **write-only**:
   the UI shows SET / NOT SET and never echoes values back.
3. **Master kill switch** at the top — when OFF, no pixels load and no
   server events send anywhere (dev- and consent-friendly). Everything
   no-ops cleanly while fields are empty.
4. **Send test event** per platform fires a real server-side conversion and
   shows the raw API response inline. For Meta, set a **Test event code**
   (Events Manager → Test events) and watch the event appear there live.

## 11. Verifying pixels fire (browser devtools)

1. Enter a Meta Pixel ID (any numeric string works for plumbing checks) in
   admin → Tracking, keep the switch ON.
2. Open the site with devtools → Network. Filter requests:
   - Meta: `facebook.com/tr` — look for `ev=PageView`, `ev=Lead`,
     `ev=Purchase` + `eid=` (the shared event_id)
   - TikTok: `analytics.tiktok.com`
   - GA4: `google-analytics.com/g/collect`
3. Walk the funnel: landing (PageView) → /check submit (Lead, with
   `eid=check_completed:<leadId>`) → checkout (InitiateCheckout) → pay →
   /upgrade (Purchase with `eid=purchase:<orderId>`).
4. **Dedupe check:** the server fires the same conversions with the same
   event_ids via CAPI — in Meta Test Events you'll see browser + server
   pairs deduplicated. Server sends are logged at **/admin/tracking-log**
   (status, response, filterable by platform/errors).

## 12. Attribution + Channels report

1. Visit any page with tags, e.g.
   `/?utm_source=tiktok&utm_medium=paid&utm_campaign=launch&ttclid=test123`
   — devtools → Application → Cookies → `nmr_attr` shows first+last touch.
2. Run a check + purchase. The lead and order rows carry `attribution`;
   first-touch survives later tagged visits (last-touch updates).
3. **/admin/metrics → Channels** groups orders by first-touch
   source/medium/campaign with leads, purchases, revenue, conversion %, and
   a date-range filter. Untagged traffic lands in "(none)"; city-page leads
   show as `city:<slug>`.

## 13. City pages

1. **/admin → City Pages** → "Seed the 5 launch cities" (Austin, Nashville,
   Denver, Phoenix, Atlanta — drafts).
2. Open a city → **Refresh market data** (RentCast per hero ZIP, cached
   7 days — full 5-city refresh ≤ ~25 calls) → **Generate / refresh
   content**.
3. The **quality gate** scores 0–100: numeric traceability (every number in
   the copy must exist in market_data — checked in code, not just by the
   LLM), banned legal topics (same validator as the letter pipeline),
   city-specificity, length. Score < 80 → one auto-regeneration with the
   critique injected → still < 80 → stays draft with the critique shown in
   admin.
4. Edit any section inline (editorial, FAQ JSON, concession summary, meta
   description) — saving **re-scores** the content.
5. **Concession panel:** seeds ship as `needs_research` placeholders that
   render as "we're tracking concessions in {city}" — real entries replace
   them one-for-one and appear on the page + in the summary.
6. **Publish** (blocked below 80 without explicit override) →
   `/negotiate-rent/<slug>` goes live, joins `/negotiate-rent` hub,
   `sitemap.xml`, and gets OG image + Article/FAQPage JSON-LD
   (view-source to verify).
7. The embedded Reality Check on a city page tags leads with
   `source_city_page=<slug>` — visible per-page in the City Pages list
   (leads/purchases columns) and in the Channels report.
