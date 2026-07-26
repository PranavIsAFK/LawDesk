import { NextRequest, NextResponse } from "next/server";
import { addMockHearingMessage, getMockHearingSession, listMockHearingMessages } from "@/lib/db/queries";
import { getNextTurn } from "@/lib/ai/mock-hearing";
import { MissingApiKeyError } from "@/lib/ai/groq";

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = getMockHearingSession(params.id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  if (session.status === "completed") {
    return NextResponse.json({ error: "This session has already ended." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const content = typeof body?.content === "string" ? body.content.trim() : "";
  if (!content) {
    return NextResponse.json({ error: "A submission is required." }, { status: 400 });
  }

  const priorMessages = listMockHearingMessages(params.id);
  addMockHearingMessage({ sessionId: params.id, role: "lawyer", content });

  try {
    const turn = await getNextTurn(session.caseId, session.hearingType, priorMessages, content);
    const message = addMockHearingMessage({
      sessionId: params.id,
      role: "ai",
      speaker: turn.speaker,
      content: turn.content,
    });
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
