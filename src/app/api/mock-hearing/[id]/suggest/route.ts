import { NextRequest, NextResponse } from "next/server";
import { getMockHearingSession, listMockHearingMessages } from "@/lib/db/queries";
import { suggestResponse } from "@/lib/ai/mock-hearing";
import { MissingApiKeyError } from "@/lib/ai/groq";

export async function POST(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = getMockHearingSession(params.id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  if (session.status === "completed") {
    return NextResponse.json({ error: "This session has already ended." }, { status: 400 });
  }

  const messages = listMockHearingMessages(params.id);

  try {
    const { suggestion, rationale } = await suggestResponse(
      session.caseId,
      session.hearingType,
      messages
    );
    return NextResponse.json({ suggestion, rationale });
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
