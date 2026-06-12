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

/** Completion that must return JSON parseable as T. Retries once on bad JSON. */
export async function completeJson<T>(params: {
  system: string;
  user: string;
  maxTokens?: number;
}): Promise<T> {
  let text = await complete(params);
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const start = text.indexOf("{");
      const end = text.lastIndexOf("}");
      if (start === -1 || end === -1) throw new Error("no JSON object found");
      return JSON.parse(text.slice(start, end + 1)) as T;
    } catch {
      if (attempt === 1) throw new Error("Claude returned unparseable JSON twice");
      text = await complete({
        ...params,
        user: `${params.user}\n\nIMPORTANT: Respond with ONLY a valid JSON object. No prose, no markdown fences.`,
      });
    }
  }
  throw new Error("unreachable");
}
