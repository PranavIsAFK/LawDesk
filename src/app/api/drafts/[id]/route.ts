import { NextRequest, NextResponse } from "next/server";
import { deleteDraft, getDraft, updateDraftContent } from "@/lib/db/queries";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const existing = getDraft(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (typeof body?.content !== "string") {
    return NextResponse.json({ error: "'content' must be a string." }, { status: 400 });
  }

  const updated = updateDraftContent(params.id, body.content);
  return NextResponse.json({ draft: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const existing = getDraft(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Draft not found." }, { status: 404 });
  }

  deleteDraft(params.id);
  return NextResponse.json({ ok: true });
}
