<div align="center">

# ⚖️ LawDesk

**An AI-native case workspace for Indian litigators.**

Upload a case file once — then research it, chronicle it, draft from it, and argue it in a mock courtroom, all from one workspace that has actually read your documents.

[![Next.js](https://img.shields.io/badge/Next.js-14_App_Router-000000?style=flat-square&logo=next.js&logoColor=white)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-3.4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![SQLite FTS5](https://img.shields.io/badge/SQLite-FTS5-003B57?style=flat-square&logo=sqlite&logoColor=white)](https://www.sqlite.org/fts5.html)
[![Groq](https://img.shields.io/badge/Groq-llama--3.3--70b-F55036?style=flat-square)](https://groq.com/)
[![Status](https://img.shields.io/badge/status-working_MVP-success?style=flat-square)](#-whats-actually-built)

</div>

---

## 📌 Table of contents

- [The problem](#-the-problem-the-research-behind-lawdesk)
- [Why now: the dual-code decade](#-why-now-the-dual-code-decade)
- [What LawDesk does](#-what-lawdesk-does)
- [What's actually built](#-whats-actually-built)
- [Architecture](#-architecture)
- [The design constraint that shaped everything](#-the-design-constraint-that-shaped-everything)
- [How LawDesk avoids making things up](#-how-lawdesk-avoids-making-things-up)
- [Data model](#-data-model)
- [Getting started](#-getting-started)
- [Project structure](#-project-structure)
- [Roadmap](#-roadmap)
- [Disclaimer](#-disclaimer)

---

## 🔍 The problem: the research behind LawDesk

India's judicial system is not slow because its lawyers are lazy. It is slow because the arithmetic is brutal.

| Metric | Figure | Source |
|---|---:|---|
| Cases pending in district courts | **4,98,39,208** (≈49.8 million) | [NJDG](https://njdg.ecourts.gov.in/njdg_v3/), retrieved Jul 2026 |
| — of which criminal | 3,84,93,264 | NJDG |
| — of which civil | 1,13,45,944 | NJDG |
| Pending **more than 10 years** | 48,47,455 (10%) | NJDG |
| Judges per million population | **~15–22** (vs. 50 recommended by the Law Commission in 1987) | [India Justice Report 2025](https://www.etvbharat.com/en/!bharat/2025-india-justice-report-only-15-judges-per-million-population-38-percent-of-judges-in-district-judiciary-are-women-enn25041506047) |
| Judges needed to hit that ratio | 69,600 vs. sanctioned strength of 25,081 | [Tribune / SC report](https://www.tribuneindia.com/news/india/india-needs-69-600-judges-as-against-current-strength-of-25-081-says-sc-report-572590) |
| Registered advocates in India | **~20 lakh** (≈2 million) | [Ministry of Law & Justice](https://lawchakra.in/legal-updates/advocates-in-india-law-ministry-reveals/) |

Roughly **two million advocates** are pushing **fifty million matters** through a bench that is, by its own regulator's benchmark, less than half-staffed.

The consequence is not glamorous. It is a junior advocate at 11 p.m. re-reading a 300-page chargesheet for the fourth time to find the one date that matters, because there is no index and no time to build one. Every case file is a haystack, and every question — *when was the FIR registered? what did the panch witness actually say? which section did they charge under?* — is a needle hunt performed by hand.

**LawDesk's bet:** the bottleneck isn't legal reasoning. It's retrieval. Give a lawyer a case file that can answer questions about itself — with page citations they can verify in one click — and you give back the hours the haystack was eating.

---

## ⚡ Why now: the dual-code decade

On **1 July 2024**, India replaced the spine of its criminal justice system — all three statutes at once:

```
Indian Penal Code, 1860        →  Bharatiya Nyaya Sanhita (BNS)              358 sections
Code of Criminal Procedure     →  Bharatiya Nagarik Suraksha Sanhita (BNSS)  531 sections
Indian Evidence Act, 1872      →  Bharatiya Sakshya Adhiniyam (BSA)          170 sections
```

Here is the part that matters for software, and that most legal-AI tools quietly get wrong:

> **The old codes did not go away.** The date of the offence governs which law applies. Any matter arising before 1 July 2024 — including offences committed earlier but reported later — proceeds under the IPC, CrPC and Evidence Act. With ~10% of the district-court backlog already older than a decade, Indian litigators will be working in **both** code systems simultaneously for the better part of a generation.

A practising lawyer today cannot afford an assistant that speaks only IPC, or only BNS. They need one that speaks both, in the same breath, every time.

So LawDesk hard-codes dual citation into **every** AI feature's system prompt — chat, research, drafting, and the mock hearing all cite the old section and its new-code equivalent together:

> *"Section 302 IPC (now Section 103 BNS)"*

This isn't a formatting preference. It's the single most load-bearing product decision in the codebase, and it falls directly out of the transition above. You can see it enforced in [research.ts:12](src/lib/ai/research.ts#L12), [drafting.ts:9](src/lib/ai/drafting.ts#L9) and [mock-hearing.ts:8](src/lib/ai/mock-hearing.ts#L8).

<sub>Sources: [Drishti IAS — New Criminal Laws Come into Force](https://www.drishtiias.com/daily-updates/daily-news-analysis/new-criminal-laws-come-into-force) · [Niyam — BNS, BNSS, BSA: what changed and when](https://niyam.ai/blog/new-criminal-laws-bns-bnss-bsa)</sub>

---

## 🎯 What LawDesk does

Upload a case's PDFs **once**. Everything else reads from that index.

| | Feature | What it does |
|:---:|---|---|
| 📊 | **Dashboard** | Active/solved case stats, a mini calendar of hearings, upcoming-hearing list, and a notice board of tasks with due dates and priorities |
| 📁 | **Documents** | Drag-and-drop PDF upload → per-page text extraction → full-text index. Per-document parse status, page counts, and a flag for pages that look scanned |
| 💬 | **Case chat** | Ask the case file anything. Answers are grounded **strictly** in your indexed pages, with inline `[Chargesheet.pdf p.3]` citations that link to the source page |
| 🕰️ | **Timeline** | One click extracts every dated event across the whole case file into a chronological, cited timeline. Cached, with a staleness banner when documents change |
| 📚 | **Research** | Legal research grounded in your case where relevant, falling back to general Indian criminal/civil doctrine where not — always with dual IPC↔BNS citation |
| ✍️ | **Draft Studio** | Generates bail applications, legal notices and filings in proper Indian drafting form. Missing facts become visible `[INSERT: date of arrest]` placeholders instead of invented ones. Drafts are saved, editable and re-openable |
| 🧑‍⚖️ | **Mock Hearing** | A live simulated hearing. The AI plays **both** the judge and opposing counsel, pushes back on weak arguments, and — when you're stuck — a "whisper" coach drafts your strongest next submission. End the session for scored feedback across four axes |
| ⌘ | **Command palette** | `⌘K` / `Ctrl+K` to jump between cases or create one |

### The Mock Hearing, in detail

This is the feature that has no real equivalent in Indian legal tech, so it's worth spelling out:

```mermaid
sequenceDiagram
    participant L as 👤 Lawyer
    participant LD as ⚖️ LawDesk
    participant C as 🧑‍⚖️ Court (AI)

    L->>LD: Start "Bail Application" hearing
    LD->>C: Case excerpts + hearing type
    C-->>L: Judge calls the matter, invites submissions
    L->>C: "Your Honour, I submit that..."
    C-->>L: Opposing Counsel objects — cites BNSS §480
    Note over L: Stuck? Tap "Suggest"
    L->>LD: Suggest a response
    LD-->>L: Drafted submission + why it works
    L->>C: Responds
    C-->>L: Judge presses on a weak point
    L->>LD: End session
    LD-->>L: Scored feedback: legal accuracy,<br/>persuasiveness, responsiveness, procedure
```

Each turn is a **single** persona — the judge *or* opposing counsel, never both — which is what keeps it feeling like a courtroom rather than a panel discussion.

---

## ✅ What's actually built

Every item below is implemented, wired end-to-end, and verified working in the app. This section is deliberately honest — see [Roadmap](#-roadmap) for what isn't done.

- [x] Dashboard — stats, mini calendar, hearings, notice board, active/solved toggle
- [x] Case creation, case list, editable next-hearing date & location
- [x] PDF upload → parse → per-page FTS index, with scanned-page detection
- [x] Case-scoped chat with verifiable page citations
- [x] Timeline generator (cached + staleness detection)
- [x] Research assistant with dual-code citation
- [x] Draft Studio — generate, save, edit, delete drafts
- [x] Mock Hearing — live sessions, suggestion coach, scored feedback, session history
- [x] Tasks / notice board with priorities and due dates
- [x] Command palette (`⌘K`)
- [x] Graceful degradation with no API key — everything non-AI still works

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Client["🖥️  Next.js 14 App Router"]
        DASH["Dashboard<br/>stats · calendar · tasks"]
        CASE["Case workspace<br/>overview · documents · timeline<br/>research · drafting · mock hearing"]
    end

    subgraph API["🔌  Route Handlers  ·  /src/app/api"]
        RC["/cases"]
        RD["/cases/:id/documents"]
        RA["/cases/:id/ ...<br/>chat · timeline<br/>research · drafts"]
        RM["/mock-hearing/:id/ ...<br/>messages · suggest · end"]
    end

    subgraph Pipeline["📄  Ingest  ·  zero AI calls"]
        PDF["pdf-parse<br/>per-page text"]
        CONF["scanned-page heuristic<br/>&lt; 40 chars ⇒ flag"]
        FTS[("SQLite FTS5<br/>porter · unicode61<br/>bm25 ranking")]
    end

    subgraph AI["🧠  AI layer  ·  /src/lib/ai"]
        RET["Retrieve top-k pages<br/>for this case only"]
        GROQ["Groq · llama-3.3-70b-versatile<br/>single choke point"]
        CACHE[("ai_results<br/>keyed by doc-version hash")]
    end

    DASH --> RC
    CASE --> RA & RD & RM
    RD --> PDF --> CONF --> FTS
    RA & RM --> RET
    RET -.reads.-> FTS
    RET --> GROQ
    GROQ <--> CACHE

    style Pipeline fill:#e8f5e9,stroke:#43a047,color:#1b5e20
    style AI fill:#fff3e0,stroke:#fb8c00,color:#e65100
    style Client fill:#e3f2fd,stroke:#1e88e5,color:#0d47a1
    style API fill:#f3e5f5,stroke:#8e24aa,color:#4a148c
```

**Stack**

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js 14 (App Router), React 18, TypeScript | Server components keep case data server-side by default |
| Styling | Tailwind CSS 3.4, `lucide-react` icons | — |
| Data | `better-sqlite3` → `data/lawdesk.db` | Synchronous, zero-config, and FTS5 ships in the box |
| Search | SQLite **FTS5**, `porter unicode61` tokenizer, bm25 ranking | Real relevance ranking with **no embeddings API** |
| PDF | `pdf-parse` | Per-page extraction, so citations can point at a page |
| AI | Groq — `llama-3.3-70b-versatile` | Fast, free tier, 128k context |

The entire data layer is isolated behind [`src/lib/db/queries.ts`](src/lib/db/queries.ts). Swapping SQLite for hosted Postgres later means rewriting **one file**, not the app.

---

## 🎛️ The design constraint that shaped everything

Groq's free tier allows **30 requests/minute**. Rather than treat that as a limitation to apologise for, LawDesk is architected so it's genuinely hard to hit — and the result is a *better* app, not a hobbled one.

```mermaid
flowchart LR
    U["📤 Upload PDF"] --> P["Parse + index"]
    P --> Z(["🟢 0 AI calls"])

    C["👆 User clicks<br/>Generate / Send"] --> H{"Cached result<br/>still valid?"}
    H -->|"hash matches"| R(["🟢 0 AI calls<br/>serve cache"])
    H -->|"docs changed"| S["⚠️ Show stale banner<br/>wait for user"]
    H -->|"no cache"| G(["🟠 1 AI call"])
    S -->|"user regenerates"| G

    style Z fill:#c8e6c9,stroke:#2e7d32,color:#1b5e20
    style R fill:#c8e6c9,stroke:#2e7d32,color:#1b5e20
    style G fill:#ffe0b2,stroke:#ef6c00,color:#e65100
    style S fill:#fff9c4,stroke:#f9a825,color:#f57f17
```

Four rules, enforced in code:

1. **Indexing costs zero AI calls.** Upload extracts per-page text and writes it into FTS5. No embeddings, no LLM. This is what "upload once, use everywhere" reads from — see [`parse.ts`](src/lib/documents/parse.ts).
2. **Every AI call is user-triggered.** Nothing fires on page load, on upload, or in a background job. Every call in the app funnels through a single function, [`chatComplete()`](src/lib/ai/groq.ts#L33), which makes this auditable in one place.
3. **Results are cached against a content hash.** The `ai_results` table is keyed by `(case_id, feature)` and stamped with a SHA-256 hash of the case's parsed documents ([`computeCaseDocVersionHash`](src/lib/db/queries.ts#L423)).
4. **Stale ≠ silently regenerated.** If documents change after a result was generated, the hash mismatches and the UI shows a *"may be out of date"* banner with an explicit regenerate button. LawDesk never spends a call — or changes what a lawyer is reading — behind their back.

> 💡 **The side effect is a trust property.** A lawyer who reopens a timeline sees exactly what they saw yesterday, byte for byte, unless they chose to regenerate it. Non-determinism is fine in a chatbot and unacceptable in a case file.

---

## 🛡️ How LawDesk avoids making things up

Hallucination in legal software isn't an annoyance — in India it is now a documented route to judicial censure. LawDesk's defences are structural, not aspirational:

| Guard | Implementation |
|---|---|
| **Case chat is closed-book** | The system prompt permits **only** the supplied excerpts — no outside knowledge, no assumptions. If the excerpts can't answer it, it says so ([`chat.ts:9`](src/lib/ai/chat.ts#L9)) |
| **Citations are verified, not trusted** | The model's bracket labels are matched against the excerpts actually retrieved; only real matches become clickable citations ([`chat.ts:47`](src/lib/ai/chat.ts#L47)) |
| **Citation fallback** | If the model cites nothing, the UI still shows "excerpts consulted" so the lawyer can verify rather than being shown a bare assertion |
| **Drafting can't invent facts** | Missing facts must become a visible `[INSERT: date of arrest]` placeholder instead of a plausible guess ([`drafting.ts:8`](src/lib/ai/drafting.ts#L8)) |
| **Timeline events must be sourced** | Every extracted event requires an exact `documentName` + `pageNumber`; events whose source can't be resolved back to a real indexed page are dropped ([`timeline.ts:72`](src/lib/ai/timeline.ts#L72)) |
| **Scanned pages are flagged, not faked** | A page yielding <40 characters is almost certainly an image. It's flagged *"may be scanned and need OCR"* rather than silently contributing nothing ([`parse.ts:13`](src/lib/documents/parse.ts#L13)) |
| **Case isolation** | Every retrieval query is scoped by `case_id`. One case's documents can never surface in another's answer |

---

## 🗃️ Data model

```mermaid
erDiagram
    CASES ||--o{ DOCUMENTS : "holds"
    CASES ||--o{ DOCUMENT_PAGES : "indexes"
    CASES ||--o{ CHAT_MESSAGES : ""
    CASES ||--o{ RESEARCH_MESSAGES : ""
    CASES ||--o{ DRAFTS : ""
    CASES ||--o{ AI_RESULTS : "caches"
    CASES ||--o{ TASKS : ""
    CASES ||--o{ ACTIVITY_LOG : ""
    CASES ||--o{ MOCK_HEARING_SESSIONS : ""
    DOCUMENTS ||--o{ DOCUMENT_PAGES : "splits into"
    DOCUMENT_PAGES ||--|| DOCUMENT_PAGES_FTS : "mirrored by trigger"
    MOCK_HEARING_SESSIONS ||--o{ MOCK_HEARING_MESSAGES : "transcript"

    CASES {
        text id PK
        text title
        text court
        text case_type
        text status "active or solved"
        text next_hearing_at
    }
    DOCUMENTS {
        text id PK
        text status "uploaded to parsed to error"
        int page_count
        int low_confidence_pages
        text content_hash "SHA-256"
    }
    DOCUMENT_PAGES {
        int page_number
        text text
        int low_confidence
    }
    AI_RESULTS {
        text feature
        text doc_version_hash "staleness key"
        text result_json
    }
    MOCK_HEARING_SESSIONS {
        text hearing_type
        text status
        text feedback_json "scores + critique"
    }
```

The schema lives in [`src/lib/db/client.ts`](src/lib/db/client.ts) and is applied idempotently on first connection, with WAL mode and foreign keys enabled. The connection is memoised on `globalThis` so Next.js hot-reloads don't reopen the file and fight over the WAL lock.

`document_pages_fts` is kept in sync by `AFTER INSERT` / `AFTER DELETE` triggers, so the search index can never drift from the source table.

---

## 🚀 Getting started

**Prerequisites:** Node.js 18+ and npm.

```bash
git clone https://github.com/PranavIsAFK/LawDesk.git
cd LawDesk
npm install

cp .env.local.example .env.local    # Windows: copy .env.local.example .env.local
# add your Groq API key to .env.local

npm run dev
```

Open **http://localhost:3000**.

> **No API key? The app still runs.** Uploads, PDF parsing, full-text search, navigation, tasks and the dashboard all work with zero configuration. AI features show a clear *"add your API key"* message instead of failing silently.

Get a free key at **[console.groq.com/keys](https://console.groq.com/keys)**.

| Script | Does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |

### Where your data lives

Everything stays on your machine, in a gitignored `data/` directory created on first run:

```
data/
├── lawdesk.db        SQLite: cases, documents, page index, chats, drafts, hearings
└── uploads/          the original PDFs
```

**No case data ever leaves your machine except the specific page excerpts sent to Groq when you explicitly trigger an AI feature.**

---

## 📂 Project structure

```
src/
├── app/
│   ├── (app)/                    dashboard · case list · settings
│   ├── cases/[id]/               overview · documents · timeline
│   │                             research · drafting · mock-hearing
│   └── api/
│       ├── cases/[id]/           chat · documents · timeline · research · drafts
│       ├── mock-hearing/[id]/    messages · suggest · end
│       ├── documents/[id]/file   serves the original PDF
│       └── tasks/
├── components/
│   ├── case/                     chat panel · draft studio · mock hearing
│   │                             timeline view · upload dropzone
│   ├── dashboard/                stat cards · mini calendar · notice board
│   ├── shell/                    sidebar · topbar
│   └── ui/                       button · badge · modal · empty state
└── lib/
    ├── ai/                       groq · chat · research · drafting
    │                             timeline · mock-hearing
    ├── db/                       client (schema) · queries (all SQL)
    ├── documents/                parse (PDF → indexed pages)
    └── types.ts                  shared domain types
```

**Two conventions worth knowing before contributing:**
- Every SQL statement lives in [`src/lib/db/queries.ts`](src/lib/db/queries.ts). Nothing else touches the database.
- Every Groq call goes through [`chatComplete()`](src/lib/ai/groq.ts#L33). Nothing else calls the model.

---

## 🗺️ Roadmap

Honest status. Nothing below is claimed as working.

| | Item | Notes |
|:---:|---|---|
| 🔬 | **Evidence Analyzer** | Next up — contradiction and gap detection across witness statements |
| 🔤 | **OCR for scanned PDFs** | Currently detected and flagged, not processed. The single biggest gap for real Indian case files, which are overwhelmingly scanned |
| 🔐 | **Auth, accounts, multi-user** | None today. Single local workspace; the settings page says so plainly rather than showing fake account state |
| 🐘 | **Postgres migration** | SQLite suits a local MVP but won't survive serverless hosting without a persistent filesystem. Contained to one file by design |
| 📤 | **Export** | Drafts and timelines to `.docx` / `.pdf` |
| 🔗 | **Live case-law retrieval** | Research answers from general model knowledge today; no live judgment database is wired in |

---

## ⚠️ Disclaimer

LawDesk is a **drafting and research aid**, not a lawyer, and not legal advice.

Model output can be wrong, incomplete, or subtly misleading in ways that matter. Every citation, every statutory section, every extracted date and every generated draft **must be verified against the source document and the bare Act before it is relied on or filed**. The citation links exist precisely so that verification takes one click — please use them.

The IPC↔BNS mappings the model produces are a convenience, not an authority. Check them.

---

<div align="center">

**Built for the 11 p.m. chargesheet re-read.**

</div>
