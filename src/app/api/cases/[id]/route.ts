import { NextRequest, NextResponse } from "next/server";
import { getCase, updateCaseHearing, updateCaseStatus } from "@/lib/db/queries";
import type { Case, CaseStatus } from "@/lib/types";

const VALID_STATUSES: CaseStatus[] = ["active", "solved"];

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const existing = getCase(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Case not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let updated: Case = existing;

  if ("status" in body) {
    if (!VALID_STATUSES.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status." }, { status: 400 });
    }
    updated = updateCaseStatus(params.id, body.status)!;
  }

  if ("nextHearingAt" in body) {
    updated = updateCaseHearing(params.id, {
      nextHearingAt: body.nextHearingAt || null,
      nextHearingLocation: body.nextHearingLocation || null,
    })!;
  }

  return NextResponse.json({ case: updated });
}
