import { searchCasePages } from "@/lib/db/queries";
import { chatComplete } from "@/lib/ai/groq";
import type { Citation } from "@/lib/types";

function citationLabel(c: Pick<Citation, "documentName" | "pageNumber">): string {
  return `${c.documentName} p.${c.pageNumber}`;
}

const SYSTEM_PROMPT = `You are LawDesk's legal research assistant for Indian lawyers. You answer research questions about Indian criminal and civil law — offenses, procedure, evidence, punishments, defenses, and general legal doctrine.

Rules:
- Always cite both the old code section and its new-code equivalent when an offense or procedural section comes up, e.g. "Section 302 IPC (now Section 103 BNS)". The mappings are: IPC → BNS (Bharatiya Nyaya Sanhita), CrPC → BNSS (Bharatiya Nagarik Suraksha Sanhita), Evidence Act → BSA (Bharatiya Sakshya Adhiniyam).
- If relevant excerpts from this case's documents are provided below, ground your answer in them where useful and cite them in square brackets copied EXACTLY from the excerpt label, e.g. [FIR.pdf p.2]. If none are provided or none are relevant to this question, answer from general legal knowledge instead — never refuse just because there's no matching case document.
- Be concise and precise — this is for a practicing lawyer, not a general audience.`;

export interface AskResearchQuestionResult {
  answer: string;
  citations: Citation[];
}

export async function askResearchQuestion(
  caseId: string,
  question: string
): Promise<AskResearchQuestionResult> {
  const matches = searchCasePages(caseId, question, 6);

  const excerptBlock =
    matches.length > 0
      ? `Relevant excerpts from this case's documents:\n\n${matches
          .map((m) => `[${citationLabel(m)}]\n${m.text}`)
          .join("\n\n---\n\n")}\n\n---\n\n`
      : "";

  const answer = await chatComplete({
    system: SYSTEM_PROMPT,
    user: `${excerptBlock}Question: ${question}`,
    temperature: 0.2,
  });

  const cited = new Set<string>();
  for (const m of matches) {
    const label = citationLabel(m);
    if (answer.includes(`[${label}]`)) cited.add(label);
  }

  const citations: Citation[] = matches
    .filter((m) => cited.has(citationLabel(m)))
    .map((m) => ({
      documentId: m.documentId,
      documentName: m.documentName,
      pageNumber: m.pageNumber,
    }));

  return { answer, citations };
}
