import { listAllCasePages } from "@/lib/db/queries";
import { chatComplete } from "@/lib/ai/groq";
import type { Citation, TimelineEvent } from "@/lib/types";

// Keeps the prompt safely under the model's context window (128k tokens on
// Groq for llama-3.3-70b-versatile) while leaving headroom for the system
// prompt, instructions, and a large JSON response.
const MAX_CONTEXT_CHARS = 300_000;

const SYSTEM_PROMPT = `You are a legal case timeline extractor. Given excerpts from a case's documents, extract every distinct dated event (filings, hearings, incidents, orders, notices, deadlines, etc.) and return them as chronologically ordered JSON.

Respond with ONLY a JSON object of this exact shape, no markdown:
{
  "events": [
    {
      "date": "human-readable date or date range exactly as it appears or can be inferred, e.g. '12 March 2024'",
      "title": "short event title (max ~8 words)",
      "description": "1-2 sentence factual description, no speculation",
      "sources": [{ "documentName": "exact document name", "pageNumber": 1 }]
    }
  ]
}

Rules:
- Only include events explicitly supported by the excerpts. Do not invent dates or facts.
- Every event must have at least one source with the exact documentName and pageNumber it came from.
- Sort events chronologically (earliest first). If a date is unclear, place it at the end and say so in the description.
- If no dated events can be found, return {"events": []}.`;

interface RawTimelineResponse {
  events?: Array<{
    date?: string;
    title?: string;
    description?: string;
    sources?: Array<{ documentName?: string; pageNumber?: number }>;
  }>;
}

export async function generateTimeline(caseId: string): Promise<TimelineEvent[]> {
  const pages = listAllCasePages(caseId);
  if (pages.length === 0) {
    throw new Error("Upload and index at least one document before generating a timeline.");
  }

  const docIdByNameAndPage = new Map<string, string>();
  for (const p of pages) {
    docIdByNameAndPage.set(`${p.documentName}|${p.pageNumber}`, p.documentId);
  }

  let context = "";
  let truncated = false;
  for (const p of pages) {
    const block = `[${p.documentName} p.${p.pageNumber}]\n${p.text}\n\n`;
    if (context.length + block.length > MAX_CONTEXT_CHARS) {
      truncated = true;
      break;
    }
    context += block;
  }

  const user = `${truncated ? "NOTE: document set was truncated for length — only an earlier portion is included below.\n\n" : ""}Document excerpts:\n\n${context}`;

  const raw = await chatComplete({ system: SYSTEM_PROMPT, user, json: true, temperature: 0.1 });

  let parsed: RawTimelineResponse;
  try {
    parsed = JSON.parse(raw) as RawTimelineResponse;
  } catch {
    throw new Error("The model returned a response that couldn't be parsed as JSON.");
  }

  const events: TimelineEvent[] = (parsed.events ?? []).map((e) => {
    const citations: Citation[] = (e.sources ?? [])
      .filter((s) => s.documentName && s.pageNumber)
      .map((s) => ({
        documentId: docIdByNameAndPage.get(`${s.documentName}|${s.pageNumber}`) ?? "",
        documentName: s.documentName!,
        pageNumber: s.pageNumber!,
      }))
      .filter((c) => c.documentId);

    return {
      date: e.date ?? "Unknown date",
      title: e.title ?? "Untitled event",
      description: e.description ?? "",
      citations,
    };
  });

  return events;
}
