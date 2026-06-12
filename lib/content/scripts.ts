/**
 * Landlord Response Scripts — the $39 order bump. Word-for-word replies for
 * the 5 ways managers respond to a negotiation letter.
 */
export const RESPONSE_SCRIPTS: { scenario: string; theyText: string; youSay: string }[] = [
  {
    scenario: "“Corporate sets the rates”",
    theyText:
      "\"Unfortunately rental rates are set by our corporate office / revenue management system and we can't change them.\"",
    youSay: `"I understand the initial number comes from corporate — that's exactly why I put my request in writing with market data attached. Could you forward my letter to whoever can approve exceptions? In my experience there's usually a retention or exceptions process for residents in good standing, and I'd rather use it than start a move. If it helps, I'm happy for you to pass along that I'm ready to sign immediately at the number I proposed."`,
  },
  {
    scenario: "The stall",
    theyText: "\"Thanks for your note, we'll look into it and get back to you.\" …then silence for a week+.",
    youSay: `"Hi [name] — following up on my note from [date]. My renewal deadline is [date], so to give us both time, could I get a written response by [3 business days out]? If the proposed terms are truly final I need to start making other arrangements, but my strong preference is still to stay at the number I suggested."`,
  },
  {
    scenario: "The lowball counter",
    theyText: "\"We can't do that number, but we can take $25 off the increase.\"",
    youSay: `"I appreciate you moving — that tells me there's flexibility. We're still apart, though. The comps I sent are asking $[X] and [property] is offering [concession]. Can we meet at $[your fallback position]? That's above what I could pay elsewhere, and you keep a resident with zero turnover cost. If we can land there, I'll sign this week."`,
  },
  {
    scenario: "The fee-swap",
    theyText: "\"We can lower the rent increase, but parking/amenity/utility fees are going up.\"",
    youSay: `"Thanks — but I evaluate the total monthly cost, not the line items. With the new fees, the all-in number is actually $[total] — higher than the original proposal. My offer of $[counter] is for total monthly cost. Happy to structure it however works on your side, as long as the all-in lands there."`,
  },
  {
    scenario: "The hard no",
    theyText: "\"The renewal terms are final. Let us know if you'll be renewing.\"",
    youSay: `"Understood — I appreciate the direct answer. Before I make a final decision: is there anything non-rent you CAN do — a free month on a longer term, waived parking, or guaranteed no increase next cycle? If the answer is genuinely no on all fronts, I'll weigh my options. I'd encourage you to run the numbers on a turnover before this is final: vacancy plus make-ready typically costs more than the gap between us."`,
  },
];

export const SEND_PLAYBOOK = [
  {
    title: "When",
    body: "Send on a weekday morning, Tuesday–Thursday. Managers clear email in the morning; Friday letters die in the weekend pile. If your renewal deadline is close, send today — leverage decays as the deadline approaches.",
  },
  {
    title: "How",
    body: "Email, from your own address, letter pasted into the body (not attached). Subject: \"Renewal for [unit] — a proposal\". Calm subject, no ultimatums. Keep a copy; every reply stays in writing.",
  },
  {
    title: "Who",
    body: "The person who signed your renewal notice. Large management company? CC the leasing office's general inbox so the letter gets logged in their system. Individual owner? Send to them directly, warmer tone.",
  },
  {
    title: "Then",
    body: "Give them 5–7 business days. Silence is normal — they're verifying your numbers. Don't fill the silence with concessions against yourself. If you bought Landlord Response Scripts, you already know what to say to whatever comes back.",
  },
];
