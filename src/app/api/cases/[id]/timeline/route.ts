import { NextRequest, NextResponse } from "next/server";
import {
  addActivity,
  computeCaseDocVersionHash,
  getAiResult,
  getCase,
  upsertAiResult,
} from "@/lib/db/queries";
import { generateTimeline } from "@/lib/ai/timeline";
import { isGroqConfigured, MissingApiKeyError } from "@/lib/ai/groq";
import type { TimelineEvent } from "@/lib/types";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const kase = getCase(params.id);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });

  const cached = getAiResult<TimelineEvent[]>(params.id, "timeline");
  const currentHash = computeCaseDocVersionHash(params.id);
  const stale = cached ? cached.docVersionHash !== currentHash : false;

  return NextResponse.json({
    result: cached,
    stale,
    groqConfigured: isGroqConfigured(),
  });
}

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const caseId = params.id;
  const kase = getCase(caseId);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });

  const docVersionHash = computeCaseDocVersionHash(caseId);

  try {
    const events = await generateTimeline(caseId);
    upsertAiResult({
      caseId,
      feature: "timeline",
      docVersionHash,
      status: "complete",
      result: events,
    });
    addActivity({
      caseId,
      type: "timeline_generated",
      message: `Generated timeline (${events.length} event${events.length === 1 ? "" : "s"})`,
    });
    return NextResponse.json({ result: getAiResult<TimelineEvent[]>(caseId, "timeline") });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to generate timeline.";
    upsertAiResult({
      caseId,
      feature: "timeline",
      docVersionHash,
      status: "error",
      errorMessage: message,
    });
    const status = err instanceof MissingApiKeyError ? 503 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
