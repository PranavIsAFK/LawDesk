import Groq from "groq-sdk";

export const GROQ_MODEL = "llama-3.3-70b-versatile";

export class MissingApiKeyError extends Error {
  constructor() {
    super(
      "GROQ_API_KEY is not set. Add it to .env.local to enable AI features (see README)."
    );
    this.name = "MissingApiKeyError";
  }
}

let client: Groq | null = null;

function getClient(): Groq {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new MissingApiKeyError();
  if (!client) client = new Groq({ apiKey });
  return client;
}

export interface ChatCompletionArgs {
  system: string;
  user: string;
  json?: boolean;
  temperature?: number;
}

/** Single point through which every Groq call in the app flows — every
 * feature that hits this must be triggered explicitly by the user, never
 * automatically, to stay well under the free-tier 30 req/min ceiling. */
export async function chatComplete({
  system,
  user,
  json = false,
  temperature = 0.2,
}: ChatCompletionArgs): Promise<string> {
  const groq = getClient();
  const completion = await groq.chat.completions.create({
    model: GROQ_MODEL,
    temperature,
    messages: [
      { role: "system", content: system },
      { role: "user", content: user },
    ],
    ...(json ? { response_format: { type: "json_object" as const } } : {}),
  });
  const content = completion.choices[0]?.message?.content;
  if (!content) throw new Error("Groq returned an empty response.");
  return content;
}

export function isGroqConfigured(): boolean {
  return !!process.env.GROQ_API_KEY;
}
