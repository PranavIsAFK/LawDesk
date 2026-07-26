import { NextRequest, NextResponse } from "next/server";
import { addActivity, createDraft, getCase, listDrafts } from "@/lib/db/queries";
import { generateDraft } from "@/lib/ai/drafting";
import { isGroqConfigured, MissingApiKeyError } from "@/lib/ai/groq";

function deriveTitle(request: string): string {
  const trimmed = request.trim();
  return trimmed.length > 60 ? `${trimmed.slice(0, 60)}…` : trimmed;
}

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  const kase = getCase(params.id);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });
  return NextResponse.json({
    drafts: listDrafts(params.id),
    groqConfigured: isGroqConfigured(),
  });
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const caseId = params.id;
  const kase = getCase(caseId);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const request = typeof body?.request === "string" ? body.request.trim() : "";
  if (!request) {
    return NextResponse.json({ error: "A description of what to draft is required." }, { status: 400 });
  }
  const title = typeof body?.title === "string" && body.title.trim() ? body.title.trim() : deriveTitle(request);

  try {
    const content = await generateDraft(caseId, request);
    const draft = createDraft({ caseId, title, request, content });
    addActivity({ caseId, type: "draft_generated", message: `Drafted: "${title}"` });
    return NextResponse.json({ draft }, { status: 201 });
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
