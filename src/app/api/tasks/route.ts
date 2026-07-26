import { NextRequest, NextResponse } from "next/server";
import { createTask, listTasks } from "@/lib/db/queries";
import type { TaskPriority } from "@/lib/types";

const VALID_PRIORITIES: TaskPriority[] = ["low", "normal", "high"];

export async function GET() {
  return NextResponse.json({ tasks: listTasks() });
}

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const title = typeof body?.title === "string" ? body.title.trim() : "";

  if (!title) {
    return NextResponse.json({ error: "Task title is required." }, { status: 400 });
  }

  const priority: TaskPriority = VALID_PRIORITIES.includes(body?.priority)
    ? body.priority
    : "normal";

  const created = createTask({
    title,
    caseId: body?.caseId || null,
    dueDate: body?.dueDate || null,
    priority,
  });

  return NextResponse.json({ task: created }, { status: 201 });
}
