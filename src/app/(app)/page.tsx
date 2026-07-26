import Link from "next/link";
import clsx from "clsx";
import {
  FolderKanban,
  CheckCircle2,
  CalendarClock,
  CalendarDays,
  ClipboardList,
  Gauge,
} from "lucide-react";
import { listCasesByStatus, getDashboardStats, listUpcomingHearings, listTasks } from "@/lib/db/queries";
import { CaseCard } from "@/components/dashboard/case-card";
import { StatCard } from "@/components/dashboard/stat-card";
import { MiniCalendar } from "@/components/dashboard/mini-calendar";
import { NoticeBoard } from "@/components/dashboard/notice-board";
import { EmptyState } from "@/components/ui/empty-state";
import { CreateFirstCaseButton } from "@/components/dashboard/create-first-case-button";
import { formatHearingDate } from "@/lib/format";
import { caseTypeAccent } from "@/components/ui/badge";
import type { Case, CaseType } from "@/lib/types";

// Reads live SQLite state on every request — must not be statically
// prerendered at build time, or new cases/activity wouldn't show up.
export const dynamic = "force-dynamic";

const CASE_TYPE_ORDER: CaseType[] = ["Criminal", "Civil", "Family", "Corporate", "Other"];

function groupByCaseType(cases: Case[]): Array<{ type: CaseType; cases: Case[] }> {
  const groups = new Map<CaseType, Case[]>();
  for (const c of cases) {
    if (!groups.has(c.caseType)) groups.set(c.caseType, []);
    groups.get(c.caseType)!.push(c);
  }
  return CASE_TYPE_ORDER.filter((type) => groups.has(type)).map((type) => ({
    type,
    cases: groups.get(type)!,
  }));
}

export default function DashboardPage() {
  const activeCases = listCasesByStatus("active");
  const solvedCases = listCasesByStatus("solved");
  const stats = getDashboardStats();
  const upcomingHearings = listUpcomingHearings(5);
  const calendarEvents = listUpcomingHearings(500).map((c) => ({
    id: c.id,
    title: c.title,
    date: c.nextHearingAt!,
    location: c.nextHearingLocation,
  }));
  const totalCases = activeCases.length + solvedCases.length;
  const groupedActive = groupByCaseType(activeCases);
  const previewTasks = listTasks()
    .filter((t) => !t.done)
    .slice(0, 5);

  return (
    <div className="mx-auto flex max-w-6xl gap-8 px-8 py-8">
      <div className="min-w-0 flex-1 space-y-8">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Dashboard</h1>
          <p className="mt-0.5 text-sm text-gray-500">
            An overview of your active cases and recent activity.
          </p>
        </div>

        <section>
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-700">
            <Gauge className="h-4 w-4 text-gray-400" strokeWidth={1.75} />
            Overview
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              icon={FolderKanban}
              label="Active Cases"
              value={stats.activeCount}
              iconClassName="bg-blue-50 text-blue-600"
            />
            <StatCard
              icon={CheckCircle2}
              label="Solved Cases"
              value={stats.solvedCount}
              iconClassName="bg-emerald-50 text-emerald-600"
            />
            <StatCard
              icon={CalendarClock}
              label="Hearings This Week"
              value={stats.hearingsThisWeek}
              iconClassName="bg-amber-50 text-amber-600"
            />
          </div>
        </section>

        <section>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
              <FolderKanban className="h-4 w-4 text-gray-400" strokeWidth={1.75} />
              Active Cases
            </h2>
            {totalCases > 0 && (
              <Link href="/cases" className="text-xs font-medium text-blue-600 hover:underline">
                View all →
              </Link>
            )}
          </div>
          {totalCases === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No cases yet"
              description="Create your first case to start uploading documents and working with LawDesk's AI tools."
              action={<CreateFirstCaseButton />}
            />
          ) : groupedActive.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-white px-4 py-6 text-center text-xs text-gray-400">
              No active cases — nice work! Check Solved Cases below.
            </p>
          ) : (
            <div className="space-y-6">
              {groupedActive.map((group) => (
                <div key={group.type}>
                  <div className="mb-2 flex items-center gap-2">
                    <span
                      className={clsx("h-2 w-2 rounded-full", caseTypeAccent[group.type].dot)}
                    />
                    <h3
                      className={clsx(
                        "text-xs font-semibold uppercase tracking-wide",
                        caseTypeAccent[group.type].text
                      )}
                    >
                      {group.type}
                    </h3>
                    <span className="text-xs text-gray-400">({group.cases.length})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {group.cases.map((c) => (
                      <CaseCard key={c.id} kase={c} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-700">
            <CheckCircle2 className="h-4 w-4 text-emerald-500" strokeWidth={1.75} />
            Solved Cases
          </h2>
          {solvedCases.length === 0 ? (
            <p className="rounded-xl border border-dashed border-gray-200 bg-white px-4 py-6 text-center text-xs text-gray-400">
              No solved cases yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {solvedCases.map((c) => (
                <CaseCard key={c.id} kase={c} />
              ))}
            </div>
          )}
        </section>
      </div>

      <aside className="w-72 shrink-0 space-y-6">
        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-700">
            <CalendarClock className="h-4 w-4 text-gray-400" strokeWidth={1.75} />
            Upcoming Hearings
          </h2>
          {upcomingHearings.length === 0 ? (
            <p className="text-xs text-gray-400">No hearings scheduled.</p>
          ) : (
            <ul className="space-y-3">
              {upcomingHearings.map((c) => (
                <li key={c.id}>
                  <Link href={`/cases/${c.id}`} prefetch={false} className="block hover:opacity-80">
                    <p className="text-xs font-medium text-gray-900">{c.title}</p>
                    <p className="text-xs text-gray-500">
                      {formatHearingDate(c.nextHearingAt!)}
                    </p>
                    {c.nextHearingLocation && (
                      <p className="text-xs text-gray-400">{c.nextHearingLocation}</p>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-700">
            <CalendarDays className="h-4 w-4 text-gray-400" strokeWidth={1.75} />
            Calendar
          </h2>
          <MiniCalendar events={calendarEvents} />
        </section>

        <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <h2 className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-gray-700">
            <ClipboardList className="h-4 w-4 text-gray-400" strokeWidth={1.75} />
            Notice Board
          </h2>
          <NoticeBoard initialTasks={previewTasks} />
        </section>
      </aside>
    </div>
  );
}
