import { randomUUID } from "node:crypto";
import { createHash } from "node:crypto";
import { getDb } from "./client";
import type {
  AiFeature,
  AiResultRow,
  AiResultStatus,
  CaseDocument,
  CaseStatus,
  CaseType,
  Case,
  ChatMessage,
  Citation,
  DocumentPage,
  DocumentStatus,
  Draft,
  MockHearingFeedback,
  MockHearingMessage,
  MockHearingRole,
  MockHearingSession,
  MockHearingSpeaker,
  MockHearingStatus,
  ResearchMessage,
  Task,
  TaskPriority,
} from "@/lib/types";

function nowIso(): string {
  return new Date().toISOString();
}

// ---------- Cases ----------

interface CaseRow {
  id: string;
  title: string;
  court: string | null;
  case_type: CaseType;
  case_number: string | null;
  status: CaseStatus;
  next_hearing_at: string | null;
  next_hearing_location: string | null;
  created_at: string;
  updated_at: string;
}

function mapCase(row: CaseRow): Case {
  return {
    id: row.id,
    title: row.title,
    court: row.court,
    caseType: row.case_type,
    caseNumber: row.case_number,
    status: row.status,
    nextHearingAt: row.next_hearing_at,
    nextHearingLocation: row.next_hearing_location,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export interface CreateCaseInput {
  title: string;
  court?: string | null;
  caseType?: CaseType;
  caseNumber?: string | null;
  nextHearingAt?: string | null;
  nextHearingLocation?: string | null;
}

export function createCase(input: CreateCaseInput): Case {
  const db = getDb();
  const id = randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO cases (id, title, court, case_type, case_number, next_hearing_at, next_hearing_location, created_at, updated_at)
     VALUES (@id, @title, @court, @caseType, @caseNumber, @nextHearingAt, @nextHearingLocation, @createdAt, @updatedAt)`
  ).run({
    id,
    title: input.title,
    court: input.court ?? null,
    caseType: input.caseType ?? "Other",
    caseNumber: input.caseNumber ?? null,
    nextHearingAt: input.nextHearingAt ?? null,
    nextHearingLocation: input.nextHearingLocation ?? null,
    createdAt: ts,
    updatedAt: ts,
  });
  return getCase(id)!;
}

export function listCases(): Case[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM cases ORDER BY updated_at DESC`)
    .all() as CaseRow[];
  return rows.map(mapCase);
}

export function listUpcomingHearings(limit = 5): Case[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM cases
       WHERE next_hearing_at IS NOT NULL AND next_hearing_at >= ?
       ORDER BY next_hearing_at ASC
       LIMIT ?`
    )
    .all(nowIso(), limit) as CaseRow[];
  return rows.map(mapCase);
}

export function getCase(id: string): Case | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM cases WHERE id = ?`).get(id) as
    | CaseRow
    | undefined;
  return row ? mapCase(row) : null;
}

export function listCasesByStatus(status: CaseStatus): Case[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM cases WHERE status = ? ORDER BY updated_at DESC`)
    .all(status) as CaseRow[];
  return rows.map(mapCase);
}

export function updateCaseStatus(id: string, status: CaseStatus): Case | null {
  const db = getDb();
  db.prepare(`UPDATE cases SET status = ?, updated_at = ? WHERE id = ?`).run(
    status,
    nowIso(),
    id
  );
  return getCase(id);
}

export function updateCaseHearing(
  id: string,
  input: { nextHearingAt: string | null; nextHearingLocation: string | null }
): Case | null {
  const db = getDb();
  db.prepare(
    `UPDATE cases SET next_hearing_at = ?, next_hearing_location = ?, updated_at = ? WHERE id = ?`
  ).run(input.nextHearingAt, input.nextHearingLocation, nowIso(), id);
  return getCase(id);
}

export interface DashboardStats {
  activeCount: number;
  solvedCount: number;
  hearingsThisWeek: number;
}

export function getDashboardStats(): DashboardStats {
  const db = getDb();
  const activeCount = (
    db.prepare(`SELECT COUNT(*) AS n FROM cases WHERE status = 'active'`).get() as {
      n: number;
    }
  ).n;
  const solvedCount = (
    db.prepare(`SELECT COUNT(*) AS n FROM cases WHERE status = 'solved'`).get() as {
      n: number;
    }
  ).n;
  const now = new Date();
  const weekFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const hearingsThisWeek = (
    db
      .prepare(
        `SELECT COUNT(*) AS n FROM cases
         WHERE next_hearing_at IS NOT NULL AND next_hearing_at >= ? AND next_hearing_at <= ?`
      )
      .get(now.toISOString(), weekFromNow.toISOString()) as { n: number }
  ).n;
  return { activeCount, solvedCount, hearingsThisWeek };
}

// ---------- Documents ----------

interface DocumentRow {
  id: string;
  case_id: string;
  filename: string;
  file_path: string;
  file_size: number;
  status: DocumentStatus;
  error_message: string | null;
  page_count: number | null;
  low_confidence_pages: number;
  content_hash: string | null;
  created_at: string;
  updated_at: string;
}

function mapDocument(row: DocumentRow): CaseDocument {
  return {
    id: row.id,
    caseId: row.case_id,
    filename: row.filename,
    filePath: row.file_path,
    fileSize: row.file_size,
    status: row.status,
    errorMessage: row.error_message,
    pageCount: row.page_count,
    lowConfidencePages: row.low_confidence_pages,
    contentHash: row.content_hash,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createDocument(input: {
  id?: string;
  caseId: string;
  filename: string;
  filePath: string;
  fileSize: number;
}): CaseDocument {
  const db = getDb();
  const id = input.id ?? randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO documents (id, case_id, filename, file_path, file_size, status, created_at, updated_at)
     VALUES (@id, @caseId, @filename, @filePath, @fileSize, 'uploaded', @createdAt, @updatedAt)`
  ).run({ id, ...input, createdAt: ts, updatedAt: ts });
  return getDocument(id)!;
}

export function listDocuments(caseId: string): CaseDocument[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM documents WHERE case_id = ? ORDER BY created_at ASC`)
    .all(caseId) as DocumentRow[];
  return rows.map(mapDocument);
}

export function getDocument(id: string): CaseDocument | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM documents WHERE id = ?`).get(id) as
    | DocumentRow
    | undefined;
  return row ? mapDocument(row) : null;
}

export function updateDocument(
  id: string,
  patch: Partial<{
    status: DocumentStatus;
    errorMessage: string | null;
    pageCount: number | null;
    lowConfidencePages: number;
    contentHash: string | null;
  }>
): void {
  const db = getDb();
  const current = getDocument(id);
  if (!current) return;
  db.prepare(
    `UPDATE documents SET
      status = @status,
      error_message = @errorMessage,
      page_count = @pageCount,
      low_confidence_pages = @lowConfidencePages,
      content_hash = @contentHash,
      updated_at = @updatedAt
     WHERE id = @id`
  ).run({
    id,
    status: patch.status ?? current.status,
    errorMessage: patch.errorMessage !== undefined ? patch.errorMessage : current.errorMessage,
    pageCount: patch.pageCount !== undefined ? patch.pageCount : current.pageCount,
    lowConfidencePages:
      patch.lowConfidencePages !== undefined
        ? patch.lowConfidencePages
        : current.lowConfidencePages,
    contentHash: patch.contentHash !== undefined ? patch.contentHash : current.contentHash,
    updatedAt: nowIso(),
  });
}

export function insertDocumentPages(
  pages: Array<{ documentId: string; caseId: string; pageNumber: number; text: string; lowConfidence: boolean }>
): void {
  const db = getDb();
  const insert = db.prepare(
    `INSERT INTO document_pages (id, document_id, case_id, page_number, text, char_count, low_confidence)
     VALUES (@id, @documentId, @caseId, @pageNumber, @text, @charCount, @lowConfidence)`
  );
  const insertMany = db.transaction((rows: typeof pages) => {
    for (const p of rows) {
      insert.run({
        id: randomUUID(),
        documentId: p.documentId,
        caseId: p.caseId,
        pageNumber: p.pageNumber,
        text: p.text,
        charCount: p.text.length,
        lowConfidence: p.lowConfidence ? 1 : 0,
      });
    }
  });
  insertMany(pages);
}

export function listDocumentPages(documentId: string): DocumentPage[] {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT * FROM document_pages WHERE document_id = ? ORDER BY page_number ASC`
    )
    .all(documentId) as Array<{
    id: string;
    document_id: string;
    case_id: string;
    page_number: number;
    text: string;
    char_count: number;
    low_confidence: number;
  }>;
  return rows.map((r) => ({
    id: r.id,
    documentId: r.document_id,
    caseId: r.case_id,
    pageNumber: r.page_number,
    text: r.text,
    charCount: r.char_count,
    lowConfidence: !!r.low_confidence,
  }));
}

export function listAllCasePages(
  caseId: string
): Array<DocumentPage & { documentName: string }> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT dp.*, d.filename AS document_name
       FROM document_pages dp
       JOIN documents d ON d.id = dp.document_id
       WHERE dp.case_id = ?
       ORDER BY d.created_at ASC, dp.page_number ASC`
    )
    .all(caseId) as Array<{
    id: string;
    document_id: string;
    case_id: string;
    page_number: number;
    text: string;
    char_count: number;
    low_confidence: number;
    document_name: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    documentId: r.document_id,
    caseId: r.case_id,
    pageNumber: r.page_number,
    text: r.text,
    charCount: r.char_count,
    lowConfidence: !!r.low_confidence,
    documentName: r.document_name,
  }));
}

/** FTS5 full-text search over a case's parsed pages, ranked by relevance (bm25). */
export function searchCasePages(
  caseId: string,
  query: string,
  limit = 8
): Array<DocumentPage & { documentName: string }> {
  const db = getDb();
  const matchQuery = buildFtsQuery(query);
  if (!matchQuery) return [];

  const rows = db
    .prepare(
      `SELECT dp.*, d.filename AS document_name, bm25(document_pages_fts) AS rank
       FROM document_pages_fts
       JOIN document_pages dp ON dp.rowid = document_pages_fts.rowid
       JOIN documents d ON d.id = dp.document_id
       WHERE document_pages_fts MATCH ? AND dp.case_id = ?
       ORDER BY rank
       LIMIT ?`
    )
    .all(matchQuery, caseId, limit) as Array<{
    id: string;
    document_id: string;
    case_id: string;
    page_number: number;
    text: string;
    char_count: number;
    low_confidence: number;
    document_name: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    documentId: r.document_id,
    caseId: r.case_id,
    pageNumber: r.page_number,
    text: r.text,
    charCount: r.char_count,
    lowConfidence: !!r.low_confidence,
    documentName: r.document_name,
  }));
}

/** Turns free-text user input into a safe FTS5 MATCH expression (OR of quoted terms). */
function buildFtsQuery(input: string): string | null {
  const terms = input
    .split(/[^\p{L}\p{N}]+/u)
    .map((t) => t.trim())
    .filter((t) => t.length > 1);
  if (terms.length === 0) return null;
  return terms.map((t) => `"${t.replace(/"/g, '""')}"`).join(" OR ");
}

// ---------- Doc version hash (drives AI result caching/staleness) ----------

export function computeCaseDocVersionHash(caseId: string): string {
  const docs = listDocuments(caseId)
    .filter((d) => d.status === "parsed")
    .map((d) => `${d.id}:${d.contentHash ?? ""}`)
    .sort();
  const hash = createHash("sha256");
  hash.update(docs.join("|"));
  return hash.digest("hex");
}

export function hashFileBuffer(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

// ---------- AI results (cache) ----------

interface AiResultDbRow {
  id: string;
  case_id: string;
  feature: AiFeature;
  doc_version_hash: string;
  status: AiResultStatus;
  result_json: string | null;
  error_message: string | null;
  created_at: string;
}

export function getAiResult<T = unknown>(
  caseId: string,
  feature: AiFeature
): AiResultRow<T> | null {
  const db = getDb();
  const row = db
    .prepare(`SELECT * FROM ai_results WHERE case_id = ? AND feature = ?`)
    .get(caseId, feature) as AiResultDbRow | undefined;
  if (!row) return null;
  return {
    id: row.id,
    caseId: row.case_id,
    feature: row.feature,
    docVersionHash: row.doc_version_hash,
    status: row.status,
    result: row.result_json ? (JSON.parse(row.result_json) as T) : null,
    errorMessage: row.error_message,
    createdAt: row.created_at,
  };
}

export function upsertAiResult(input: {
  caseId: string;
  feature: AiFeature;
  docVersionHash: string;
  status: AiResultStatus;
  result?: unknown;
  errorMessage?: string | null;
}): void {
  const db = getDb();
  const existing = db
    .prepare(`SELECT id FROM ai_results WHERE case_id = ? AND feature = ?`)
    .get(input.caseId, input.feature) as { id: string } | undefined;
  const id = existing?.id ?? randomUUID();
  db.prepare(
    `INSERT INTO ai_results (id, case_id, feature, doc_version_hash, status, result_json, error_message, created_at)
     VALUES (@id, @caseId, @feature, @docVersionHash, @status, @resultJson, @errorMessage, @createdAt)
     ON CONFLICT(case_id, feature) DO UPDATE SET
       doc_version_hash = excluded.doc_version_hash,
       status = excluded.status,
       result_json = excluded.result_json,
       error_message = excluded.error_message,
       created_at = excluded.created_at`
  ).run({
    id,
    caseId: input.caseId,
    feature: input.feature,
    docVersionHash: input.docVersionHash,
    status: input.status,
    resultJson: input.result !== undefined ? JSON.stringify(input.result) : null,
    errorMessage: input.errorMessage ?? null,
    createdAt: nowIso(),
  });
}

// ---------- Chat ----------

export function addChatMessage(input: {
  caseId: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}): ChatMessage {
  const db = getDb();
  const id = randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO chat_messages (id, case_id, role, content, citations_json, created_at)
     VALUES (@id, @caseId, @role, @content, @citationsJson, @createdAt)`
  ).run({
    id,
    caseId: input.caseId,
    role: input.role,
    content: input.content,
    citationsJson: input.citations ? JSON.stringify(input.citations) : null,
    createdAt: ts,
  });
  return {
    id,
    caseId: input.caseId,
    role: input.role,
    content: input.content,
    citations: input.citations ?? [],
    createdAt: ts,
  };
}

export function listChatMessages(caseId: string): ChatMessage[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM chat_messages WHERE case_id = ? ORDER BY created_at ASC`)
    .all(caseId) as Array<{
    id: string;
    case_id: string;
    role: "user" | "assistant";
    content: string;
    citations_json: string | null;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    caseId: r.case_id,
    role: r.role,
    content: r.content,
    citations: r.citations_json ? (JSON.parse(r.citations_json) as Citation[]) : [],
    createdAt: r.created_at,
  }));
}

// ---------- Research chat ----------

export function addResearchMessage(input: {
  caseId: string;
  role: "user" | "assistant";
  content: string;
  citations?: Citation[];
}): ResearchMessage {
  const db = getDb();
  const id = randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO research_messages (id, case_id, role, content, citations_json, created_at)
     VALUES (@id, @caseId, @role, @content, @citationsJson, @createdAt)`
  ).run({
    id,
    caseId: input.caseId,
    role: input.role,
    content: input.content,
    citationsJson: input.citations ? JSON.stringify(input.citations) : null,
    createdAt: ts,
  });
  return {
    id,
    caseId: input.caseId,
    role: input.role,
    content: input.content,
    citations: input.citations ?? [],
    createdAt: ts,
  };
}

export function listResearchMessages(caseId: string): ResearchMessage[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM research_messages WHERE case_id = ? ORDER BY created_at ASC`)
    .all(caseId) as Array<{
    id: string;
    case_id: string;
    role: "user" | "assistant";
    content: string;
    citations_json: string | null;
    created_at: string;
  }>;
  return rows.map((r) => ({
    id: r.id,
    caseId: r.case_id,
    role: r.role,
    content: r.content,
    citations: r.citations_json ? (JSON.parse(r.citations_json) as Citation[]) : [],
    createdAt: r.created_at,
  }));
}

// ---------- Activity log ----------

export function addActivity(input: { caseId: string; type: string; message: string }): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO activity_log (id, case_id, type, message, created_at)
     VALUES (@id, @caseId, @type, @message, @createdAt)`
  ).run({ id: randomUUID(), ...input, createdAt: nowIso() });
}

// ---------- Tasks (notice board) ----------

interface TaskRow {
  id: string;
  case_id: string | null;
  title: string;
  due_date: string | null;
  priority: TaskPriority;
  done: number;
  created_at: string;
  updated_at: string;
}

function mapTask(row: TaskRow): Task {
  return {
    id: row.id,
    caseId: row.case_id,
    title: row.title,
    dueDate: row.due_date,
    priority: row.priority,
    done: !!row.done,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createTask(input: {
  title: string;
  caseId?: string | null;
  dueDate?: string | null;
  priority?: TaskPriority;
}): Task {
  const db = getDb();
  const id = randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO tasks (id, case_id, title, due_date, priority, done, created_at, updated_at)
     VALUES (@id, @caseId, @title, @dueDate, @priority, 0, @createdAt, @updatedAt)`
  ).run({
    id,
    caseId: input.caseId ?? null,
    title: input.title,
    dueDate: input.dueDate ?? null,
    priority: input.priority ?? "normal",
    createdAt: ts,
    updatedAt: ts,
  });
  return getTask(id)!;
}

export function getTask(id: string): Task | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM tasks WHERE id = ?`).get(id) as TaskRow | undefined;
  return row ? mapTask(row) : null;
}

/** All tasks with their linked case's title (if any), open items first, then by due date. */
export function listTasks(): Array<Task & { caseTitle: string | null }> {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT t.*, c.title AS case_title
       FROM tasks t
       LEFT JOIN cases c ON c.id = t.case_id
       ORDER BY t.done ASC, (t.due_date IS NULL) ASC, t.due_date ASC, t.created_at DESC`
    )
    .all() as Array<TaskRow & { case_title: string | null }>;
  return rows.map((r) => ({ ...mapTask(r), caseTitle: r.case_title }));
}

export function updateTaskDone(id: string, done: boolean): Task | null {
  const db = getDb();
  db.prepare(`UPDATE tasks SET done = ?, updated_at = ? WHERE id = ?`).run(
    done ? 1 : 0,
    nowIso(),
    id
  );
  return getTask(id);
}

export function deleteTask(id: string): void {
  const db = getDb();
  db.prepare(`DELETE FROM tasks WHERE id = ?`).run(id);
}

// ---------- Drafts (Draft Studio) ----------

interface DraftRow {
  id: string;
  case_id: string;
  title: string;
  request: string;
  content: string;
  created_at: string;
  updated_at: string;
}

function mapDraft(row: DraftRow): Draft {
  return {
    id: row.id,
    caseId: row.case_id,
    title: row.title,
    request: row.request,
    content: row.content,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createDraft(input: {
  caseId: string;
  title: string;
  request: string;
  content: string;
}): Draft {
  const db = getDb();
  const id = randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO drafts (id, case_id, title, request, content, created_at, updated_at)
     VALUES (@id, @caseId, @title, @request, @content, @createdAt, @updatedAt)`
  ).run({ id, ...input, createdAt: ts, updatedAt: ts });
  return getDraft(id)!;
}

export function getDraft(id: string): Draft | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM drafts WHERE id = ?`).get(id) as DraftRow | undefined;
  return row ? mapDraft(row) : null;
}

export function listDrafts(caseId: string): Draft[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM drafts WHERE case_id = ? ORDER BY created_at DESC`)
    .all(caseId) as DraftRow[];
  return rows.map(mapDraft);
}

export function updateDraftContent(id: string, content: string): Draft | null {
  const db = getDb();
  db.prepare(`UPDATE drafts SET content = ?, updated_at = ? WHERE id = ?`).run(
    content,
    nowIso(),
    id
  );
  return getDraft(id);
}

export function deleteDraft(id: string): void {
  const db = getDb();
  db.prepare(`DELETE FROM drafts WHERE id = ?`).run(id);
}

// ---------- Mock Hearing Simulator ----------

interface MockHearingSessionRow {
  id: string;
  case_id: string;
  hearing_type: string;
  status: MockHearingStatus;
  feedback_json: string | null;
  created_at: string;
  updated_at: string;
}

function mapMockHearingSession(row: MockHearingSessionRow): MockHearingSession {
  return {
    id: row.id,
    caseId: row.case_id,
    hearingType: row.hearing_type,
    status: row.status,
    feedback: row.feedback_json ? (JSON.parse(row.feedback_json) as MockHearingFeedback) : null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createMockHearingSession(input: {
  caseId: string;
  hearingType: string;
}): MockHearingSession {
  const db = getDb();
  const id = randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO mock_hearing_sessions (id, case_id, hearing_type, status, created_at, updated_at)
     VALUES (@id, @caseId, @hearingType, 'active', @createdAt, @updatedAt)`
  ).run({ id, caseId: input.caseId, hearingType: input.hearingType, createdAt: ts, updatedAt: ts });
  return getMockHearingSession(id)!;
}

export function getMockHearingSession(id: string): MockHearingSession | null {
  const db = getDb();
  const row = db.prepare(`SELECT * FROM mock_hearing_sessions WHERE id = ?`).get(id) as
    | MockHearingSessionRow
    | undefined;
  return row ? mapMockHearingSession(row) : null;
}

export function listMockHearingSessions(caseId: string): MockHearingSession[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM mock_hearing_sessions WHERE case_id = ? ORDER BY created_at DESC`)
    .all(caseId) as MockHearingSessionRow[];
  return rows.map(mapMockHearingSession);
}

export function completeMockHearingSession(
  id: string,
  feedback: MockHearingFeedback
): MockHearingSession | null {
  const db = getDb();
  db.prepare(
    `UPDATE mock_hearing_sessions SET status = 'completed', feedback_json = ?, updated_at = ? WHERE id = ?`
  ).run(JSON.stringify(feedback), nowIso(), id);
  return getMockHearingSession(id);
}

export function deleteMockHearingSession(id: string): void {
  const db = getDb();
  db.prepare(`DELETE FROM mock_hearing_sessions WHERE id = ?`).run(id);
}

interface MockHearingMessageRow {
  id: string;
  session_id: string;
  role: MockHearingRole;
  speaker: MockHearingSpeaker | null;
  content: string;
  created_at: string;
}

function mapMockHearingMessage(row: MockHearingMessageRow): MockHearingMessage {
  return {
    id: row.id,
    sessionId: row.session_id,
    role: row.role,
    speaker: row.speaker,
    content: row.content,
    createdAt: row.created_at,
  };
}

export function addMockHearingMessage(input: {
  sessionId: string;
  role: MockHearingRole;
  speaker?: MockHearingSpeaker | null;
  content: string;
}): MockHearingMessage {
  const db = getDb();
  const id = randomUUID();
  const ts = nowIso();
  db.prepare(
    `INSERT INTO mock_hearing_messages (id, session_id, role, speaker, content, created_at)
     VALUES (@id, @sessionId, @role, @speaker, @content, @createdAt)`
  ).run({
    id,
    sessionId: input.sessionId,
    role: input.role,
    speaker: input.speaker ?? null,
    content: input.content,
    createdAt: ts,
  });
  return {
    id,
    sessionId: input.sessionId,
    role: input.role,
    speaker: input.speaker ?? null,
    content: input.content,
    createdAt: ts,
  };
}

export function listMockHearingMessages(sessionId: string): MockHearingMessage[] {
  const db = getDb();
  const rows = db
    .prepare(`SELECT * FROM mock_hearing_messages WHERE session_id = ? ORDER BY created_at ASC`)
    .all(sessionId) as MockHearingMessageRow[];
  return rows.map(mapMockHearingMessage);
}

