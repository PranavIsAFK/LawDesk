import { NextRequest, NextResponse } from "next/server";
import { deleteTask, getTask, updateTaskDone } from "@/lib/db/queries";

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const existing = getTask(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (typeof body?.done !== "boolean") {
    return NextResponse.json({ error: "'done' must be a boolean." }, { status: 400 });
  }

  const updated = updateTaskDone(params.id, body.done);
  return NextResponse.json({ task: updated });
}

export async function DELETE(_req: NextRequest, { params }: { params: { id: string } }) {
  const existing = getTask(params.id);
  if (!existing) {
    return NextResponse.json({ error: "Task not found." }, { status: 404 });
  }

  deleteTask(params.id);
  return NextResponse.json({ ok: true });
}
