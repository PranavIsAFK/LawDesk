import { PDFParse } from "pdf-parse";
import fs from "node:fs/promises";
import {
  getDocument,
  hashFileBuffer,
  insertDocumentPages,
  updateDocument,
} from "@/lib/db/queries";

// A page whose extracted text is this short is almost certainly a scanned
// image rather than digital-native text, since even a mostly-blank filing
// page carries a letterhead/heading of at least this much text.
const LOW_CONFIDENCE_CHAR_THRESHOLD = 40;

/** Parses an uploaded PDF into per-page text and indexes it for search.
 * Runs once per upload — no AI calls, so it never touches the Groq
 * rate limit. Every downstream feature reads from this cached index
 * instead of re-parsing the document. */
export async function parseAndIndexDocument(documentId: string): Promise<void> {
  const doc = getDocument(documentId);
  if (!doc) throw new Error(`Document ${documentId} not found`);

  updateDocument(documentId, { status: "parsing" });

  const parser = new PDFParse({ data: await fs.readFile(doc.filePath) });
  try {
    const result = await parser.getText();

    if (result.pages.length === 0) {
      updateDocument(documentId, {
        status: "error",
        errorMessage: "No pages could be read from this PDF.",
      });
      return;
    }

    let lowConfidenceCount = 0;
    const pageRows = result.pages.map((page) => {
      const trimmed = page.text.trim();
      const lowConfidence = trimmed.length < LOW_CONFIDENCE_CHAR_THRESHOLD;
      if (lowConfidence) lowConfidenceCount += 1;
      return {
        documentId: doc.id,
        caseId: doc.caseId,
        pageNumber: page.num,
        text: trimmed,
        lowConfidence,
      };
    });

    insertDocumentPages(pageRows);

    const fileBuffer = await fs.readFile(doc.filePath);
    updateDocument(documentId, {
      status: "parsed",
      pageCount: result.pages.length,
      lowConfidencePages: lowConfidenceCount,
      contentHash: hashFileBuffer(fileBuffer),
    });
  } catch (err) {
    updateDocument(documentId, {
      status: "error",
      errorMessage: err instanceof Error ? err.message : "Failed to parse PDF.",
    });
  } finally {
    await parser.destroy();
  }
}
