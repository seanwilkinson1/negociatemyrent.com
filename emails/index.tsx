import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactElement, ReactNode } from "react";

/**
 * All transactional + sequence emails. Rendered to HTML via
 * lib/email/templates.ts. One visual system: cream background, deep green,
 * editorial headline, single CTA.
 */

const colors = {
  cream: "#faf7f0",
  ink: "#14201b",
  pine: "#176447",
  pineDark: "#0a2e23",
  muted: "#5b6b63",
  gold: "#e8b54d",
};

const btn = {
  backgroundColor: colors.pine,
  borderRadius: "999px",
  color: "#ffffff",
  display: "inline-block" as const,
  fontSize: "16px",
  fontWeight: 600,
  padding: "14px 28px",
  textDecoration: "none",
};

function Layout({ preview, children }: { preview: string; children: ReactNode }) {
  return (
    <Html>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={{ backgroundColor: colors.cream, fontFamily: "Helvetica, Arial, sans-serif", margin: 0 }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", padding: "32px 20px" }}>
          <Text style={{ color: colors.pine, fontSize: "13px", fontWeight: 700, letterSpacing: "2px", textTransform: "uppercase" as const }}>
            NegotiateMyRent
          </Text>
          <Section style={{ backgroundColor: "#ffffff", borderRadius: "16px", padding: "32px 28px" }}>
            {children}
          </Section>
          <Text style={{ color: colors.muted, fontSize: "12px", lineHeight: "18px", marginTop: "24px" }}>
            We prepare negotiation materials — we&apos;re not a law firm and we never contact your
            landlord. You&apos;re getting this because you used NegotiateMyRent.
            <br />© NegotiateMyRent · negotiatemyrent.com
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const h1 = { color: colors.ink, fontSize: "24px", lineHeight: "32px", fontWeight: 700, margin: "0 0 16px" };
const p = { color: colors.ink, fontSize: "15px", lineHeight: "24px", margin: "0 0 14px" };
const small = { color: colors.muted, fontSize: "13px", lineHeight: "20px" };
const goldBox = {
  backgroundColor: "#fdf6e3",
  border: `1px solid ${colors.gold}`,
  borderRadius: "12px",
  padding: "16px 18px",
  margin: "0 0 16px",
};

// ─── 1. Reality Check non-buyer sequence ────────────────────────────────────

export function CheckSequence1(props: {
  score: number;
  increaseAmount: number;
  increasePct: string;
  resultsUrl: string;
}): ReactElement {
  return (
    <Layout preview={`Your leverage score: ${props.score}/100. Here's the read.`}>
      <Heading style={h1}>Your Leverage Score: {props.score}/100</Heading>
      <Text style={p}>
        Quick recap from your Rent Increase Reality Check: your landlord proposed a{" "}
        <strong>${props.increaseAmount}/mo increase ({props.increasePct}%)</strong>, and based on
        market conditions in your ZIP, you have real room to push back.
      </Text>
      <Text style={p}>
        A renewal increase is an opening offer, not a final price. It came out of revenue
        software and landed on a manager with a renewal quota. The renters who counter — with
        data, in writing — routinely keep hundreds of dollars a year.
      </Text>
      <Button href={props.resultsUrl} style={btn}>
        See my full results
      </Button>
      <Hr style={{ margin: "24px 0" }} />
      <Text style={small}>
        The Renewal Counter-Offer Kit turns your score into a custom letter with named comps and
        concession intel — backed by our 25% guarantee.
      </Text>
    </Layout>
  );
}

export function CheckSequence2(props: { resultsUrl: string }): ReactElement {
  return (
    <Layout preview="The letter that turned $270 into $70">
      <Heading style={h1}>$270 became $70. One letter.</Heading>
      <Text style={p}>
        Before NegotiateMyRent was a company, it was one of us — a multifamily investor —
        staring at a $270/mo renewal increase on our own lease. A 13% &quot;market
        adjustment.&quot; We ran the same analysis we&apos;d run on an acquisition.
      </Text>
      <Text style={p}>
        One letter later: <strong>$70/mo.</strong> No lawyer, no phone calls, no confrontation.
        Just comparable listings, active move-in specials nearby, and one piece of math landlords
        respect:
      </Text>
      <Section style={goldBox}>
        <Text style={{ ...p, margin: 0 }}>
          <strong>Vacancy math.</strong> If you leave, the building eats $2,000–$4,000 in
          turnover — lost rent, make-ready, listing, leasing commission. Your manager is measured
          on exactly this. Keeping you at a fair number is cheaper than replacing you, and now
          you can prove you know it.
        </Text>
      </Section>
      <Button href={props.resultsUrl} style={btn}>
        Build My Counter-Offer Kit
      </Button>
    </Layout>
  );
}

export function CheckSequence3(props: {
  increaseAmount: number;
  resultsUrl: string;
}): ReactElement {
  const monthly = props.increaseAmount;
  return (
    <Layout preview={`Every month you wait costs you $${monthly}`}>
      <Heading style={h1}>The cost of doing nothing: ${monthly}/mo</Heading>
      <Text style={p}>
        If you sign the renewal as-is, that&apos;s ${monthly} more every month — $
        {monthly * 12}/yr — locked in with your signature.
      </Text>
      <Text style={p}>
        Negotiating before you sign is when you have maximum leverage. Once the lease is signed,
        the window closes for a year.
      </Text>
      <Text style={p}>
        Your kit takes 24 hours to build. If your renewal deadline is coming up, now is the
        moment.
      </Text>
      <Button href={props.resultsUrl} style={btn}>
        Build my counter-offer now
      </Button>
      <Hr style={{ margin: "24px 0" }} />
      <Text style={small}>
        If the increase isn&apos;t cut by at least 25%, you pay nothing. We can make that
        promise because we know how much room is in these numbers.
      </Text>
    </Layout>
  );
}

// ─── 2. Order confirmation + intake reminders ───────────────────────────────

export function OrderConfirmation(props: {
  bump: boolean;
  welcomeUrl: string;
}): ReactElement {
  return (
    <Layout preview="You're in — one form stands between you and your kit">
      <Heading style={h1}>Order confirmed. Let&apos;s build your kit.</Heading>
      <Text style={p}>
        Your Renewal Counter-Offer Kit is paid for{props.bump ? " (including Landlord Response Scripts)" : ""}.
        One step left: tell us about your place so our research is dead-on.
      </Text>
      <Text style={p}>
        <strong>Your 24-hour clock starts when you finish the intake form.</strong>
      </Text>
      <Button href={props.welcomeUrl} style={btn}>
        Complete my intake (3 minutes)
      </Button>
      <Hr style={{ margin: "24px 0" }} />
      <Text style={small}>
        Covered by the 25% Guarantee — if your landlord doesn&apos;t cut the proposed increase by
        at least 25%, full refund. negotiatemyrent.com/guarantee-terms
      </Text>
    </Layout>
  );
}

export function IntakeReminder(props: { welcomeUrl: string; hoursSince: number }): ReactElement {
  return (
    <Layout preview="Your kit is waiting on one form">
      <Heading style={h1}>Your kit can&apos;t start without you</Heading>
      <Text style={p}>
        You bought the Renewal Counter-Offer Kit {props.hoursSince >= 24 ? "yesterday" : "a couple hours ago"} —
        but we can&apos;t research your building until you complete the intake form.
      </Text>
      <Text style={p}>It takes about 3 minutes, and your 24-hour delivery clock starts the moment you finish.</Text>
      <Button href={props.welcomeUrl} style={btn}>
        Finish my intake
      </Button>
    </Layout>
  );
}

// ─── 3. Kit delivery ────────────────────────────────────────────────────────

export function KitDelivery(props: {
  name: string;
  kitUrl: string;
  upsell1Purchased: boolean;
  headlineStat?: string;
}): ReactElement {
  return (
    <Layout preview="Your counter-offer is ready. Read this before you send it.">
      <Heading style={h1}>{props.name} — your counter-offer is ready.</Heading>
      {props.headlineStat && (
        <Text style={p}>
          <strong>The headline: {props.headlineStat}</strong>
        </Text>
      )}
      <Text style={p}>
        Your letter and your Market Leverage Report are live. Read the letter once. Tweak
        anything that doesn&apos;t sound like you. Then send it.
      </Text>
      <Button href={props.kitUrl} style={btn}>
        Open my kit
      </Button>
      <Hr style={{ margin: "24px 0" }} />
      <Heading style={{ ...h1, fontSize: "18px", lineHeight: "26px" }}>How to send it</Heading>
      <Text style={p}>
        <strong>1.</strong> Email it on a weekday morning, Tuesday through Thursday — from your
        own address, letter pasted into the body, no attachment. Renewal decisions get batched;
        a clean counter that arrives early in the week gets read before the spreadsheet hardens.
        <br />
        <strong>2.</strong> Send it to the person who signed your renewal notice. Large
        management company? Copy the leasing office so it gets logged in their system.
        <br />
        <strong>3.</strong> Give them 5–7 business days and don&apos;t fill the silence.
        Silence means they&apos;re checking your numbers. The numbers hold.
      </Text>
      <Section style={goldBox}>
        <Text style={{ ...p, margin: 0 }}>
          <strong>When they reply — and they will — forward it to us.</strong>{" "}
          {props.upsell1Purchased
            ? "You have We Handle the Back-and-Forth: send every reply and we'll draft your counter."
            : "Want us writing your counters? Add We Handle the Back-and-Forth from your kit page."}
        </Text>
      </Section>
      <Text style={{ ...small, marginTop: "16px" }}>
        — Sean, NegotiateMyRent. Multifamily investor turned renter&apos;s analyst.
      </Text>
    </Layout>
  );
}

// ─── 4. Day-7 outcome check-in ──────────────────────────────────────────────

export function Day7Checkin(props: { name: string }): ReactElement {
  return (
    <Layout preview="Did your landlord respond yet?">
      <Heading style={h1}>{props.name} — did they respond?</Heading>
      <Text style={p}>
        It&apos;s been a week since your kit was delivered. Most landlords reply within 5–7
        business days of receiving a letter like yours.
      </Text>
      <Text style={p}>
        <strong>Hit reply and tell us what happened</strong> — even a one-liner. We track every
        outcome (it powers the savings counter on our site), and if the response was a stall or a
        lowball, we&apos;ll tell you what we&apos;d do next.
      </Text>
      <Text style={p}>No response yet? Also normal. Reply and we&apos;ll send you the polite nudge that works.</Text>
    </Layout>
  );
}

// ─── 5. Claims ──────────────────────────────────────────────────────────────

export function ClaimReceived(): ReactElement {
  return (
    <Layout preview="We got your guarantee claim">
      <Heading style={h1}>Claim received — we&apos;re on it</Heading>
      <Text style={p}>
        Your 25% Guarantee claim is in. A human reviews every claim — you&apos;ll hear back
        within 3 business days.
      </Text>
      <Text style={p}>
        If anything is unclear about your landlord&apos;s final offer, we&apos;ll email you
        before making a decision.
      </Text>
    </Layout>
  );
}

export function ClaimApproved(): ReactElement {
  return (
    <Layout preview="Your refund is on the way">
      <Heading style={h1}>Claim approved. Your refund is on the way.</Heading>
      <Text style={p}>
        We&apos;re sorry the numbers didn&apos;t move the way they should have. Your full refund
        has been issued to your original payment method — expect it within 5–10 business days.
      </Text>
      <Text style={p}>
        The guarantee exists because we only want to be paid when you win. Thanks for giving it a
        real shot — and if next year&apos;s renewal comes in hot, you know where we are.
      </Text>
    </Layout>
  );
}

export function ClaimDenied(props: { reason: string }): ReactElement {
  return (
    <Layout preview="About your guarantee claim">
      <Heading style={h1}>About your guarantee claim</Heading>
      <Text style={p}>
        We reviewed your claim carefully and weren&apos;t able to approve it. Here&apos;s the
        specific reason:
      </Text>
      <Section style={goldBox}>
        <Text style={{ ...p, margin: 0 }}>{props.reason}</Text>
      </Section>
      <Text style={p}>
        If you believe we got this wrong — or you have additional documentation — just reply to
        this email and a human will take another look.
      </Text>
    </Layout>
  );
}

// ─── 6. Renewal Radar annual trigger ────────────────────────────────────────

export function RadarRenewalSoon(props: { name: string; renewalDate: string; kitUrl: string }): ReactElement {
  return (
    <Layout preview="Your renewal is ~60 days out — we already ran your numbers">
      <Heading style={h1}>{props.name}, renewal season is coming.</Heading>
      <Text style={p}>
        Your lease renews around <strong>{props.renewalDate}</strong>. Per your Renewal Radar
        subscription, we&apos;ve re-run your market analysis and pre-drafted your next
        negotiation letter.
      </Text>
      <Button href={props.kitUrl} style={btn}>
        Review my fresh analysis
      </Button>
      <Text style={{ ...small, marginTop: "16px" }}>
        When the renewal notice lands, you&apos;ll be the most prepared tenant in the building.
      </Text>
    </Layout>
  );
}

// ─── 7. Small-increase route ────────────────────────────────────────────────

export function SmallIncreaseTemplate(props: { templateUrl: string; increaseAmount: number }): ReactElement {
  return (
    <Layout preview="Your free negotiation template (honest verdict inside)">
      <Heading style={h1}>Our honest verdict + your free template</Heading>
      <Text style={p}>
        Your proposed increase is about <strong>${props.increaseAmount}/mo</strong> — small
        enough that our paid kit isn&apos;t worth it for you. So we&apos;re not selling it to
        you.
      </Text>
      <Text style={p}>
        Here&apos;s our free fill-in-the-blank letter instead. It&apos;s polite, business-first,
        and it works on modest increases.
      </Text>
      <Button href={props.templateUrl} style={btn}>
        Take the free template
      </Button>
      <Hr style={{ margin: "24px 0" }} />
      <Text style={small}>
        If your situation changes — a bigger increase, a new building — run the free check again
        and we&apos;ll re-score your leverage.
      </Text>
    </Layout>
  );
}

// ─── 8. DIY kit delivery ────────────────────────────────────────────────────

export function DiyDelivery(props: { kitUrl: string; upgradeUrl: string }): ReactElement {
  return (
    <Layout preview="Your DIY Kit is ready — comp report + template inside">
      <Heading style={h1}>Your DIY Kit is ready.</Heading>
      <Text style={p}>
        Inside: your comp report for your ZIP, the fill-in-the-blank negotiation letter, and the
        Send Playbook.
      </Text>
      <Button href={props.kitUrl} style={btn}>
        Open my DIY Kit
      </Button>
      <Hr style={{ margin: "24px 0" }} />
      <Section style={goldBox}>
        <Text style={{ ...p, margin: 0 }}>
          <strong>Want the full Kit?</strong> For the next 7 days, upgrade for $100 and
          we&apos;ll credit your $49 — you get the custom letter, human-reviewed research, and
          the 25% guarantee.
        </Text>
      </Section>
      <Button href={props.upgradeUrl} style={{ ...btn, backgroundColor: colors.pineDark }}>
        Upgrade to the full Kit ($49 credited)
      </Button>
    </Layout>
  );
}
