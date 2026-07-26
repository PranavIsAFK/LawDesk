import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import { getDocument } from "@/lib/db/queries";

export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const doc = getDocument(params.id);
  if (!doc) return NextResponse.json({ error: "Document not found." }, { status: 404 });

  const buffer = await fs.readFile(doc.filePath);
  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${encodeURIComponent(doc.filename)}"`,
    },
  });
}
