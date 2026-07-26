import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "lawdesk.db");
export const UPLOADS_DIR = path.join(DATA_DIR, "uploads");

const SCHEMA = `
CREATE TABLE IF NOT EXISTS cases (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  court TEXT,
  case_type TEXT NOT NULL DEFAULT 'Other',
  case_number TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  next_hearing_at TEXT,
  next_hearing_location TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS documents (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  filename TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'uploaded',
  error_message TEXT,
  page_count INTEGER,
  low_confidence_pages INTEGER NOT NULL DEFAULT 0,
  content_hash TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS document_pages (
  id TEXT PRIMARY KEY,
  document_id TEXT NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  page_number INTEGER NOT NULL,
  text TEXT NOT NULL,
  char_count INTEGER NOT NULL,
  low_confidence INTEGER NOT NULL DEFAULT 0
);

CREATE VIRTUAL TABLE IF NOT EXISTS document_pages_fts USING fts5(
  text,
  content='document_pages',
  content_rowid='rowid',
  tokenize='porter unicode61'
);

CREATE TRIGGER IF NOT EXISTS document_pages_ai AFTER INSERT ON document_pages BEGIN
  INSERT INTO document_pages_fts(rowid, text) VALUES (new.rowid, new.text);
END;

CREATE TRIGGER IF NOT EXISTS document_pages_ad AFTER DELETE ON document_pages BEGIN
  INSERT INTO document_pages_fts(document_pages_fts, rowid, text) VALUES('delete', old.rowid, old.text);
END;

CREATE TABLE IF NOT EXISTS ai_results (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  feature TEXT NOT NULL,
  doc_version_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'complete',
  result_json TEXT,
  error_message TEXT,
  created_at TEXT NOT NULL,
  UNIQUE(case_id, feature)
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  citations_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_log (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS tasks (
  id TEXT PRIMARY KEY,
  case_id TEXT REFERENCES cases(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  due_date TEXT,
  priority TEXT NOT NULL DEFAULT 'normal',
  done INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS research_messages (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  content TEXT NOT NULL,
  citations_json TEXT,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS drafts (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  request TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mock_hearing_sessions (
  id TEXT PRIMARY KEY,
  case_id TEXT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
  hearing_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  feedback_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS mock_hearing_messages (
  id TEXT PRIMARY KEY,
  session_id TEXT NOT NULL REFERENCES mock_hearing_sessions(id) ON DELETE CASCADE,
  role TEXT NOT NULL,
  speaker TEXT,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_documents_case_id ON documents(case_id);
CREATE INDEX IF NOT EXISTS idx_document_pages_case_id ON document_pages(case_id);
CREATE INDEX IF NOT EXISTS idx_document_pages_document_id ON document_pages(document_id);
CREATE INDEX IF NOT EXISTS idx_chat_messages_case_id ON chat_messages(case_id);
CREATE INDEX IF NOT EXISTS idx_activity_log_case_id ON activity_log(case_id);
CREATE INDEX IF NOT EXISTS idx_tasks_case_id ON tasks(case_id);
CREATE INDEX IF NOT EXISTS idx_research_messages_case_id ON research_messages(case_id);
CREATE INDEX IF NOT EXISTS idx_drafts_case_id ON drafts(case_id);
CREATE INDEX IF NOT EXISTS idx_mock_hearing_sessions_case_id ON mock_hearing_sessions(case_id);
CREATE INDEX IF NOT EXISTS idx_mock_hearing_messages_session_id ON mock_hearing_messages(session_id);
`;

declare global {
  // eslint-disable-next-line no-var
  var __lawdeskDb: Database.Database | undefined;
}

function createConnection(): Database.Database {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });

  const db = new Database(DB_PATH);
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  db.exec(SCHEMA);
  migrateSchema(db);
  return db;
}

// Handles columns added after a DB file was first created — CREATE TABLE IF
// NOT EXISTS above only applies to brand-new databases.
function migrateSchema(db: Database.Database): void {
  const caseColumns = db.prepare(`PRAGMA table_info(cases)`).all() as Array<{ name: string }>;
  if (!caseColumns.some((c) => c.name === "status")) {
    db.exec(`ALTER TABLE cases ADD COLUMN status TEXT NOT NULL DEFAULT 'active'`);
  }
}

// Reused across hot-reloads in dev so we don't reopen the file (and lose the
// WAL-mode lock) on every request.
export function getDb(): Database.Database {
  if (!global.__lawdeskDb) {
    global.__lawdeskDb = createConnection();
  }
  return global.__lawdeskDb;
}
