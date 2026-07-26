import { NextRequest, NextResponse } from "next/server";
import { createCase, listCases } from "@/lib/db/queries";
import type { CaseType } from "@/lib/types";

const VALID_CASE_TYPES: CaseType[] = ["Criminal", "Civil", "Family", "Corporate", "Other"];

export async function GET() {
  return NextResponse.json({ cases: listCases() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";

  if (!title) {
    return NextResponse.json({ error: "Case title is required." }, { status: 400 });
  }

  const caseType: CaseType = VALID_CASE_TYPES.includes(body?.caseType)
    ? body.caseType
    : "Other";

  const created = createCase({
    title,
    court: body?.court || null,
    caseType,
    caseNumber: body?.caseNumber || null,
    nextHearingAt: body?.nextHearingAt || null,
    nextHearingLocation: body?.nextHearingLocation || null,
  });

  return NextResponse.json({ case: created }, { status: 201 });
}
