/**
 * Brand voice constraints — "the sharp friend from the industry."
 * Applied to generated copy (city pages) via the quality gate, and woven
 * into every generation system prompt.
 */

export const BANNED_PHRASES: string[] = [
  "unlock",
  "empower",
  "seamless",
  "hassle-free",
  "game-changer",
  "journey",
  "in today's market",
  "whether you're",
  "elevate",
  "revolutionize",
  "look no further",
  "supercharge",
  "effortless",
  "we've got you covered",
];

const EMOJI_RE = /\p{Extended_Pictographic}/u;

/** Returns the banned phrases / style violations found in a piece of copy. */
export function checkBannedCopy(text: string): string[] {
  const hits: string[] = [];
  const lower = text.toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    if (lower.includes(phrase)) hits.push(`banned phrase: "${phrase}"`);
  }
  if (/!\s/.test(text) || text.trimEnd().endsWith("!")) {
    hits.push("exclamation mark in body copy");
  }
  if (EMOJI_RE.test(text)) hits.push("emoji in copy");
  return hits;
}

/** Voice block injected into generation system prompts. */
export const VOICE_RULES = `VOICE (non-negotiable):
- You are the sharp friend from the multifamily industry. Calm, specific, a little dangerous. Never hype, never hedge.
- Numbers do the talking. Short declarative sentences. State; don't suggest.
- Talk about the property manager as a person with a job and incentives (occupancy, renewal rate, a vacant unit ruining their quarter) — never a villain.
- Insider vocabulary used naturally and sparingly: occupancy, renewal rate, turnover cost, days on market, concession, submarket, effective rent.
- Second person, present tense.
- BANNED (never use): ${BANNED_PHRASES.join(", ")}. No exclamation marks. No emoji.`;
