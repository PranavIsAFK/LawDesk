export type CaseType = "Criminal" | "Civil" | "Family" | "Corporate" | "Other";

export type CaseStatus = "active" | "solved";

export interface Case {
  id: string;
  title: string;
  court: string | null;
  caseType: CaseType;
  caseNumber: string | null;
  status: CaseStatus;
  nextHearingAt: string | null;
  nextHearingLocation: string | null;
  createdAt: string;
  updatedAt: string;
}

export type DocumentStatus = "uploaded" | "parsing" | "parsed" | "error";

export interface CaseDocument {
  id: string;
  caseId: string;
  filename: string;
  filePath: string;
  fileSize: number;
  status: DocumentStatus;
  errorMessage: string | null;
  pageCount: number | null;
  lowConfidencePages: number;
  contentHash: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentPage {
  id: string;
  documentId: string;
  caseId: string;
  pageNumber: number;
  text: string;
  charCount: number;
  lowConfidence: boolean;
}

export type AiFeature = "timeline";

export type AiResultStatus = "pending" | "complete" | "error";

export interface AiResultRow<T = unknown> {
  id: string;
  caseId: string;
  feature: AiFeature;
  docVersionHash: string;
  status: AiResultStatus;
  result: T | null;
  errorMessage: string | null;
  createdAt: string;
}

export interface Citation {
  documentId: string;
  documentName: string;
  pageNumber: number;
}

export interface ChatMessage {
  id: string;
  caseId: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
  createdAt: string;
}

export interface ResearchMessage {
  id: string;
  caseId: string;
  role: "user" | "assistant";
  content: string;
  citations: Citation[];
  createdAt: string;
}

export interface TimelineEvent {
  date: string;
  title: string;
  description: string;
  citations: Citation[];
}

export interface ActivityLogEntry {
  id: string;
  caseId: string;
  type: string;
  message: string;
  createdAt: string;
}

export type TaskPriority = "low" | "normal" | "high";

export interface Task {
  id: string;
  caseId: string | null;
  title: string;
  dueDate: string | null;
  priority: TaskPriority;
  done: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Draft {
  id: string;
  caseId: string;
  title: string;
  request: string;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export type MockHearingRole = "lawyer" | "ai";

export type MockHearingSpeaker = "Judge" | "Opposing Counsel";

export type MockHearingStatus = "active" | "completed";

export interface MockHearingScores {
  legalAccuracy: number;
  persuasiveness: number;
  responsiveness: number;
  procedure: number;
}

export interface MockHearingFeedback {
  summary: string;
  strengths: string[];
  weaknesses: string[];
  scores: MockHearingScores;
}

export interface MockHearingSession {
  id: string;
  caseId: string;
  hearingType: string;
  status: MockHearingStatus;
  feedback: MockHearingFeedback | null;
  createdAt: string;
  updatedAt: string;
}

export interface MockHearingMessage {
  id: string;
  sessionId: string;
  role: MockHearingRole;
  speaker: MockHearingSpeaker | null;
  content: string;
  createdAt: string;
}
