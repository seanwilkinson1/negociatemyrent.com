import Anthropic from "@anthropic-ai/sdk";
import { env, useMock } from "@/lib/env";

let client: Anthropic | null = null;

function anthropic(): Anthropic {
  if (!client) {
    const key = env.anthropicKey();
    if (!key) throw new Error("ANTHROPIC_API_KEY missing — run in MOCK_MODE");
    client = new Anthropic({ apiKey: key });
  }
  return client;
}

export const MODEL = "claude-sonnet-4-6";

export const anthropicIsMock = () => useMock.anthropic();

export async function complete(params: {
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<string> {
  const msg = await anthropic().messages.create({
    model: MODEL,
    max_tokens: params.maxTokens ?? 2048,
    system: params.system,
    messages: [{ role: "user", content: params.user }],
  });
  const block = msg.content.find((b) => b.type === "text");
  return block && block.type === "text" ? block.text : "";
}

/**
 * Repair common LLM JSON faults: literal newlines/tabs inside string values
 * (invalid JSON, but frequent in long generated text).
 */
function repairJson(raw: string): string {
  let out = "";
  let inString = false;
  let escaped = false;
  for (const ch of raw) {
    if (inString) {
      if (escaped) {
        out += ch;
        escaped = false;
        continue;
      }
      if (ch === "\\") {
        out += ch;
        escaped = true;
        continue;
      }
      if (ch === '"') {
        inString = false;
        out += ch;
        continue;
      }
      if (ch === "\n") {
        out += "\\n";
        continue;
      }
      if (ch === "\t") {
        out += "\\t";
        continue;
      }
      if (ch === "\r") continue;
      out += ch;
    } else {
      if (ch === '"') inString = true;
      out += ch;
    }
  }
  return out;
}

/** Completion that must return JSON parseable as T. Retries once on bad JSON. */
export async function completeJson<T>(params: {
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<T> {
  let text = await complete(params);
  for (let attempt = 0; attempt < 2; attempt++) {
    const cleaned = text.replace(/```(?:json)?/g, "");
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1) {
      const slice = cleaned.slice(start, end + 1);
      try {
        return JSON.parse(slice) as T;
      } catch {
        try {
          return JSON.parse(repairJson(slice)) as T;
        } catch {
          /* fall through to retry */
        }
      }
    }
    if (attempt === 1) {
      console.error("[anthropic] unparseable JSON, first 400 chars:", text.slice(0, 400));
      throw new Error("Claude returned unparseable JSON twice");
    }
    text = await complete({
      ...params,
      user: `${params.user}\n\nIMPORTANT: Respond with ONLY a valid JSON object. No prose, no markdown fences. Escape all newlines inside string values as \\n.`,
    });
  }
  throw new Error("unreachable");
}
