import { searchCasePages } from "@/lib/db/queries";
import { chatComplete } from "@/lib/ai/groq";
import type { Citation } from "@/lib/types";

function citationLabel(c: Pick<Citation, "documentName" | "pageNumber">): string {
  return `${c.documentName} p.${c.pageNumber}`;
}

const SYSTEM_PROMPT = `You are LawDesk's case assistant. You answer questions about a specific legal case using ONLY the document excerpts provided below — never outside knowledge, and never assumptions about facts not in the excerpts.

Rules:
- Every factual claim must be followed by a citation in square brackets copied EXACTLY from the excerpt label, e.g. [Chargesheet.pdf p.3].
- If the excerpts don't contain enough information to answer, say so plainly instead of guessing.
- Be concise and precise — this is for a practicing lawyer, not a general audience.`;

export interface AskCaseQuestionResult {
  answer: string;
  citations: Citation[];
  noContext: boolean;
}

export async function askCaseQuestion(
  caseId: string,
  question: string
): Promise<AskCaseQuestionResult> {
  const matches = searchCasePages(caseId, question, 8);

  if (matches.length === 0) {
    return {
      answer:
        "I couldn't find anything in the uploaded documents that relates to this question. Try rephrasing, or upload the relevant document first.",
      citations: [],
      noContext: true,
    };
  }

  const excerptBlock = matches
    .map((m) => `[${citationLabel({ documentName: m.documentName, pageNumber: m.pageNumber })}]\n${m.text}`)
    .join("\n\n---\n\n");

  const answer = await chatComplete({
    system: SYSTEM_PROMPT,
    user: `Document excerpts:\n\n${excerptBlock}\n\n---\n\nQuestion: ${question}`,
    temperature: 0.1,
  });

  const cited = new Set<string>();
  for (const m of matches) {
    const label = citationLabel({ documentName: m.documentName, pageNumber: m.pageNumber });
    if (answer.includes(`[${label}]`)) cited.add(label);
  }

  const citations: Citation[] = matches
    .filter((m) => cited.has(citationLabel({ documentName: m.documentName, pageNumber: m.pageNumber })))
    .map((m) => ({
      documentId: m.documentId,
      documentName: m.documentName,
      pageNumber: m.pageNumber,
    }));

  // Model didn't echo any bracket labels back — fall back to "excerpts we
  // consulted" so the lawyer can still verify, rather than showing nothing.
  const finalCitations =
    citations.length > 0
      ? citations
      : matches.map((m) => ({
          documentId: m.documentId,
          documentName: m.documentName,
          pageNumber: m.pageNumber,
        }));

  return { answer, citations: finalCitations, noContext: false };
}
