import { NextRequest, NextResponse } from "next/server";
import { deleteMockHearingSession, getMockHearingSession, listMockHearingMessages } from "@/lib/db/queries";

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = getMockHearingSession(params.id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  return NextResponse.json({ session, messages: listMockHearingMessages(params.id) });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const session = getMockHearingSession(params.id);
  if (!session) return NextResponse.json({ error: "Session not found." }, { status: 404 });
  deleteMockHearingSession(params.id);
  return NextResponse.json({ ok: true });
}
