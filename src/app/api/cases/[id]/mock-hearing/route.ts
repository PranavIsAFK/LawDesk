import { NextRequest, NextResponse } from "next/server";
import {
  addActivity,
  addMockHearingMessage,
  createMockHearingSession,
  getCase,
  listMockHearingSessions,
} from "@/lib/db/queries";
import { getOpeningTurn } from "@/lib/ai/mock-hearing";
import { isGroqConfigured, MissingApiKeyError } from "@/lib/ai/groq";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });
  return NextResponse.json({
    sessions: listMockHearingSessions(params.id),
    groqConfigured: isGroqConfigured(),
  });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const caseId = params.id;
  const kase = getCase(caseId);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const hearingType = typeof body?.hearingType === "string" ? body.hearingType.trim() : "";
  if (!hearingType) {
    return NextResponse.json({ error: "Hearing type is required." }, { status: 400 });
  }

  try {
    const session = createMockHearingSession({ caseId, hearingType });
    const opening = await getOpeningTurn(caseId, hearingType);
    const message = addMockHearingMessage({
      sessionId: session.id,
      role: "ai",
      speaker: opening.speaker,
      content: opening.content,
    });
    addActivity({
      caseId,
      type: "mock_hearing_started",
      message: `Started a ${hearingType} mock hearing`,
    });
    return NextResponse.json({ session, messages: [message] }, { status: 201 });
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
