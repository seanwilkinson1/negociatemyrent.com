/**
 * HARD GUARDRAIL validator for generated letters.
 *
 * The letter must be pure market/business negotiation:
 * - no legal claims, statutes, rent-control assertions, threats of legal
 *   action, fair-housing claims, or "tenant rights" framing
 * - never mentions NegotiateMyRent
 *
 * Enforced both in the generation system prompt AND here post-generation.
 */

const BANNED_PATTERNS: { pattern: RegExp; label: string }[] = [
  { pattern: /negotiatemyrent/i, label: "mentions NegotiateMyRent" },
  { pattern: /\bstatutes?\b/i, label: "statute reference" },
  { pattern: /\billegal\b/i, label: "legality claim" },
  { pattern: /\bunlawful\b/i, label: "legality claim" },
  { pattern: /\blawyers?\b/i, label: "lawyer reference" },
  { pattern: /\battorneys?\b/i, label: "attorney reference" },
  { pattern: /\bsue\b|\bsuing\b|\blawsuits?\b/i, label: "litigation threat" },
  { pattern: /\blegal\s+(action|advice|counsel|recourse|remedy|remedies)\b/i, label: "legal action/advice" },
  { pattern: /\btenant'?s?\s+rights?\b/i, label: "tenant-rights framing" },
  { pattern: /\bmy\s+rights\b/i, label: "rights framing" },
  { pattern: /\bdiscriminat\w*/i, label: "discrimination claim" },
  { pattern: /\bfair\s+housing\b/i, label: "fair-housing claim" },
  { pattern: /\brent[\s-]*control\w*/i, label: "rent-control assertion" },
  { pattern: /\brent[\s-]*stabiliz\w*/i, label: "rent-stabilization assertion" },
  { pattern: /\bordinances?\b/i, label: "ordinance reference" },
  { pattern: /\bhabitabilit\w*/i, label: "habitability claim" },
  { pattern: /\bretaliat\w*/i, label: "retaliation claim" },
  { pattern: /\bhousing\s+code\b|\bcode\s+violations?\b/i, label: "code-violation claim" },
  { pattern: /\bAB\s*1482\b|\bSB\s*608\b/i, label: "specific statute citation" },
];

export interface ValidationResult {
  ok: boolean;
  flags: string[];
}

export function validateLetter(letterText: string): ValidationResult {
  const flags: string[] = [];
  for (const { pattern, label } of BANNED_PATTERNS) {
    const m = letterText.match(pattern);
    if (m) flags.push(`${label} ("${m[0]}")`);
  }
  return { ok: flags.length === 0, flags };
}

/** Instruction block appended on regeneration after a validator hit. */
export function stricterInstruction(flags: string[]): string {
  return `\n\nYOUR PREVIOUS DRAFT WAS REJECTED by an automated compliance check for: ${flags.join(
    "; "
  )}. Rewrite the letter with ZERO references to laws, statutes, ordinances, legality, lawyers, lawsuits, rights, discrimination, fair housing, rent control, rent stabilization, habitability, retaliation, or housing codes. The letter is a pure business negotiation about market prices and turnover costs. Do not mention any company or service that helped prepare it.`;
}
