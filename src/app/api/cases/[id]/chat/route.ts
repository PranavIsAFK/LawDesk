import { NextRequest, NextResponse } from "next/server";
import { addActivity, addChatMessage, getCase, listChatMessages } from "@/lib/db/queries";
import { askCaseQuestion } from "@/lib/ai/chat";
import { isGroqConfigured, MissingApiKeyError } from "@/lib/ai/groq";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const kase = getCase(params.id);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });
  return NextResponse.json({
    messages: listChatMessages(params.id),
    groqConfigured: isGroqConfigured(),
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const caseId = params.id;
  const kase = getCase(caseId);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const question = typeof body?.question === "string" ? body.question.trim() : "";
  if (!question) {
    return NextResponse.json({ error: "Question is required." }, { status: 400 });
  }

  addChatMessage({ caseId, role: "user", content: question });

  try {
    const { answer, citations } = await askCaseQuestion(caseId, question);
    const message = addChatMessage({ caseId, role: "assistant", content: answer, citations });
    addActivity({ caseId, type: "chat_question", message: `Asked: "${question}"` });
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
