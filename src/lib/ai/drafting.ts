import { searchCasePages } from "@/lib/db/queries";
import { chatComplete } from "@/lib/ai/groq";

const SYSTEM_PROMPT = `You are LawDesk's drafting assistant for Indian lawyers. You draft legal filings — bail applications, legal notices, applications, and other case filings — grounded in the case's indexed documents.

Rules:
- Follow proper Indian legal drafting conventions and formatting: headings, numbered paragraphs, and a prayer/relief clause where applicable.
- Ground factual assertions in the case document excerpts provided below. Do not invent facts that aren't present in the case file — if a needed fact is missing, insert a clearly marked placeholder like [INSERT: date of arrest] instead of guessing.
- Cite relevant statute sections where appropriate, including both the old code and its new-code equivalent (IPC → BNS, CrPC → BNSS, Evidence Act → BSA).
- Output ONLY the draft document text — no meta-commentary, no "here is your draft" preamble, no closing remarks after the document ends.`;

export async function generateDraft(caseId: string, request: string): Promise<string> {
  const matches = searchCasePages(caseId, request, 8);

  const excerptBlock =
    matches.length > 0
      ? `Case document excerpts:\n\n${matches
          .map((m) => `[${m.documentName} p.${m.pageNumber}]\n${m.text}`)
          .join("\n\n---\n\n")}\n\n---\n\n`
      : "";

  return chatComplete({
    system: SYSTEM_PROMPT,
    user: `${excerptBlock}Draft the following: ${request}`,
    temperature: 0.3,
  });
}
