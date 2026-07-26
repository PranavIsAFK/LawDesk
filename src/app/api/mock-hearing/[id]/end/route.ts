import { NextRequest, NextResponse } from "next/server";
import {
  addActivity,
  completeMockHearingSession,
  getMockHearingSession,
  listMockHearingMessages,
} from "@/lib/db/queries";
import { generateHearingFeedback } from "@/lib/ai/mock-hearing";
import { MissingApiKeyError } from "@/lib/ai/groq";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = getMockHearingSession(params.id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  if (session.status === "completed") {
    return NextResponse.json({ session });
  }

  const messages = listMockHearingMessages(params.id);

  try {
    const feedback = await generateHearingFeedback(session.hearingType, messages);
    const updated = completeMockHearingSession(params.id, feedback);
    addActivity({
      caseId: session.caseId,
      type: "mock_hearing_completed",
      message: `Completed a ${session.hearingType} mock hearing`,
    });
    return NextResponse.json({ session: updated });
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
