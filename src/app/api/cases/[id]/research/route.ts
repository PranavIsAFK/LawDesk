import { NextRequest, NextResponse } from "next/server";
import { addActivity, addResearchMessage, getCase, listResearchMessages } from "@/lib/db/queries";
import { askResearchQuestion } from "@/lib/ai/research";
import { isGroqConfigured, MissingApiKeyError } from "@/lib/ai/groq";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });
  return NextResponse.json({
    messages: listResearchMessages(params.id),
    groqConfigured: isGroqConfigured(),
  });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const caseId = params.id;
  const kase = getCase(caseId);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "Question is required." }, { status: 400 });
  }

  addResearchMessage({ caseId, role: "user", content: question });

  try {
    const { answer, citations } = await askResearchQuestion(caseId, question);
    const message = addResearchMessage({ caseId, role: "assistant", content: answer, citations });
    addActivity({ caseId, type: "research_question", message: `Researched: "${question}"` });
    return NextResponse.json({ message });
  } catch (err) {
    if (err instanceof MissingApiKeyError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Something went wrong." },
      { status: 500 }
    );
  }
}
