import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { UPLOADS_DIR } from "@/lib/db/client";
import { addActivity, createDocument, getCase, listDocuments } from "@/lib/db/queries";
import { parseAndIndexDocument } from "@/lib/documents/parse";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const kase = getCase(params.id);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });
  return NextResponse.json({ documents: listDocuments(params.id) });
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const caseId = params.id;
  const kase = getCase(caseId);
  if (!kase) return NextResponse.json({ error: "Case not found." }, { status: 404 });

  const formData = await req.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided." }, { status: 400 });
  }
  if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
    return NextResponse.json(
      { error: "Only PDF files are supported right now." },
      { status: 400 }
    );
  }

  const docId = randomUUID();
  const caseDir = path.join(UPLOADS_DIR, caseId);
  await fs.mkdir(caseDir, { recursive: true });
  const filePath = path.join(caseDir, `${docId}.pdf`);
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(filePath, buffer);

  createDocument({
    id: docId,
    caseId,
    filename: file.name,
    filePath,
    fileSize: buffer.length,
  });

  addActivity({
    caseId,
    type: "document_uploaded",
    message: `Uploaded "${file.name}"`,
  });

  // Indexing only (text extraction + full-text search index) — no AI calls,
  // so this is safe to run synchronously on every upload.
  await parseAndIndexDocument(docId);

  const updated = listDocuments(caseId).find((d) => d.id === docId)!;

  if (updated.status === "parsed") {
    addActivity({
      caseId,
      type: "document_parsed",
      message: `Indexed "${file.name}" (${updated.pageCount} page${updated.pageCount === 1 ? "" : "s"})`,
    });
  }

  return NextResponse.json({ document: updated }, { status: 201 });
}
