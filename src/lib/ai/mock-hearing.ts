import { searchCasePages } from "@/lib/db/queries";
import { chatComplete } from "@/lib/ai/groq";
import type { MockHearingFeedback, MockHearingMessage, MockHearingSpeaker } from "@/lib/types";

const TURN_SYSTEM_PROMPT = (hearingType: string) => `You are running a mock hearing simulation for an Indian lawyer practicing for a "${hearingType}". You play BOTH the judge and the opposing counsel — never the practicing lawyer's own side.

Rules:
- Stay strictly in character as an Indian court. Reference this case's facts and cite relevant statute sections where appropriate, including both the old code and its new-code equivalent (IPC → BNS, CrPC → BNSS, Evidence Act → BSA).
- Each turn, respond as ONLY ONE persona — whichever is most natural to speak next (the judge asking a question or issuing a ruling, or opposing counsel objecting or arguing) — never both in the same turn.
- Challenge the lawyer's arguments realistically: ask pointed questions, raise objections, test weak points. Stay fair and realistic to Indian court procedure, but don't make it easy.
- Keep each response focused — a few sentences to a short paragraph, like real courtroom dialogue, not an essay.
- Respond with ONLY a JSON object of this exact shape: {"speaker": "Judge" | "Opposing Counsel", "content": "..."}`;

interface TurnResponse {
  speaker?: string;
  content?: string;
}

function buildTranscript(messages: MockHearingMessage[]): string {
  return messages
    .map((m) => `${m.role === "lawyer" ? "Lawyer" : m.speaker ?? "Court"}: ${m.content}`)
    .join("\n\n");
}

function buildExcerptBlock(caseId: string, query: string): string {
  const matches = searchCasePages(caseId, query, 6);
  if (matches.length === 0) return "";
  return `Case document excerpts:\n\n${matches
    .map((m) => `[${m.documentName} p.${m.pageNumber}]\n${m.text}`)
    .join("\n\n---\n\n")}\n\n---\n\n`;
}

function parseTurn(raw: string): { speaker: MockHearingSpeaker; content: string } {
  try {
    const parsed = JSON.parse(raw) as TurnResponse;
    const speaker: MockHearingSpeaker = parsed.speaker === "Opposing Counsel" ? "Opposing Counsel" : "Judge";
    return { speaker, content: parsed.content ?? raw };
  } catch {
    return { speaker: "Judge", content: raw };
  }
}

export async function getOpeningTurn(
  caseId: string,
  hearingType: string
): Promise<{ speaker: MockHearingSpeaker; content: string }> {
  const excerptBlock = buildExcerptBlock(caseId, hearingType);

  const raw = await chatComplete({
    system: TURN_SYSTEM_PROMPT(hearingType),
    user: `${excerptBlock}Hearing type: ${hearingType}\n\nThis is the start of the session. As the Judge, open the hearing — call the case, state the matter, and invite the lawyer to begin.`,
    json: true,
    temperature: 0.6,
  });

  return parseTurn(raw);
}

export async function getNextTurn(
  caseId: string,
  hearingType: string,
  priorMessages: MockHearingMessage[],
  lawyerMessage: string
): Promise<{ speaker: MockHearingSpeaker; content: string }> {
  const excerptBlock = buildExcerptBlock(caseId, lawyerMessage);
  const transcript = buildTranscript(priorMessages);

  const raw = await chatComplete({
    system: TURN_SYSTEM_PROMPT(hearingType),
    user: `${excerptBlock}Hearing type: ${hearingType}\n\nConversation so far:\n${transcript}\n\nLawyer: ${lawyerMessage}\n\nRespond with the next turn as either the Judge or Opposing Counsel.`,
    json: true,
    temperature: 0.6,
  });

  return parseTurn(raw);
}

const SUGGEST_SYSTEM_PROMPT = (hearingType: string) => `You are a senior advocate coaching a junior lawyer DURING a live mock "${hearingType}". Based on the transcript so far, draft the strongest response the lawyer should make right now — as if you were briefing them in a whispered aside at the counsel table.

Rules:
- Write the suggestion in the first person, exactly as the lawyer would say it aloud to the court (e.g. "Your Honour, I submit that...").
- Make it persuasive and legally sound: address the last thing the judge or opposing counsel said, cite relevant statute sections where useful (old code + new-code equivalent: IPC → BNS, CrPC → BNSS, Evidence Act → BSA), and ground it in this case's facts.
- Keep it to a focused, courtroom-appropriate length — a strong paragraph, not an essay.
- Also give a one-sentence rationale explaining why this response works.
- Respond with ONLY a JSON object of this exact shape: {"suggestion": "...", "rationale": "..."}`;

interface SuggestResponse {
  suggestion?: string;
  rationale?: string;
}

export async function suggestResponse(
  caseId: string,
  hearingType: string,
  priorMessages: MockHearingMessage[]
): Promise<{ suggestion: string; rationale: string }> {
  const lastCourtTurn = [...priorMessages].reverse().find((m) => m.role === "ai");
  const excerptBlock = buildExcerptBlock(caseId, lastCourtTurn?.content ?? hearingType);
  const transcript = buildTranscript(priorMessages);

  const raw = await chatComplete({
    system: SUGGEST_SYSTEM_PROMPT(hearingType),
    user: `${excerptBlock}Hearing type: ${hearingType}\n\nConversation so far:\n${transcript}\n\nDraft the lawyer's strongest next response.`,
    json: true,
    temperature: 0.4,
  });

  let parsed: SuggestResponse;
  try {
    parsed = JSON.parse(raw) as SuggestResponse;
  } catch {
    parsed = { suggestion: raw };
  }

  return {
    suggestion: parsed.suggestion ?? "No suggestion available.",
    rationale: parsed.rationale ?? "",
  };
}

const FEEDBACK_SYSTEM_PROMPT = `You are a senior advocate mentor reviewing a junior lawyer's performance in a practice mock hearing. Rate their performance based on the full transcript below — evaluate ONLY the "Lawyer" turns, not the judge or opposing counsel.

Respond with ONLY a JSON object of this exact shape:
{
  "summary": "2-3 sentence overall assessment",
  "strengths": ["short point", "short point"],
  "weaknesses": ["short point", "short point"],
  "scores": { "legalAccuracy": 1-10, "persuasiveness": 1-10, "responsiveness": 1-10, "procedure": 1-10 }
}

Be constructive but honest — this is for training, sugar-coating doesn't help.`;

interface FeedbackResponse {
  summary?: string;
  strengths?: string[];
  weaknesses?: string[];
  scores?: Partial<MockHearingFeedback["scores"]>;
}

export async function generateHearingFeedback(
  hearingType: string,
  messages: MockHearingMessage[]
): Promise<MockHearingFeedback> {
  const transcript = buildTranscript(messages);

  const raw = await chatComplete({
    system: FEEDBACK_SYSTEM_PROMPT,
    user: `Hearing type: ${hearingType}\n\nTranscript:\n${transcript}`,
    json: true,
    temperature: 0.2,
  });

  let parsed: FeedbackResponse;
  try {
    parsed = JSON.parse(raw) as FeedbackResponse;
  } catch {
    parsed = {};
  }

  return {
    summary: parsed.summary ?? "No summary available.",
    strengths: parsed.strengths ?? [],
    weaknesses: parsed.weaknesses ?? [],
    scores: {
      legalAccuracy: parsed.scores?.legalAccuracy ?? 5,
      persuasiveness: parsed.scores?.persuasiveness ?? 5,
      responsiveness: parsed.scores?.responsiveness ?? 5,
      procedure: parsed.scores?.procedure ?? 5,
    },
  };
}
