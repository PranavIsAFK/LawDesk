"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import {
  ArrowLeft,
  LayoutDashboard,
  FileText,
  ListTree,
  BookOpen,
  PenLine,
  Gavel,
} from "lucide-react";
import { CaseTypeBadge } from "@/components/ui/badge";
import type { Case } from "@/lib/types";

function navItems(caseId: string) {
  const base = `/cases/${caseId}`;
  return [
    { href: base, label: "Overview", icon: LayoutDashboard, exact: true },
    { href: `${base}/documents`, label: "Documents", icon: FileText },
    { href: `${base}/timeline`, label: "Timeline", icon: ListTree },
    { href: `${base}/research`, label: "Research", icon: BookOpen },
    { href: `${base}/drafting`, label: "Drafting", icon: PenLine },
    { href: `${base}/mock-hearing`, label: "Mock Hearing", icon: Gavel },
  ];
}

export function CaseSidebar({ kase }: { kase: Case }) {
  const pathname = usePathname();
  const items = navItems(kase.id);

  return (
    <aside className="flex h-screen w-60 shrink-0 flex-col border-r border-gray-200 bg-white">
      <div className="border-b border-gray-100 px-4 py-3.5">
        <Link
          href="/"
          prefetch={false}
          className="mb-3 flex items-center gap-1.5 text-xs font-medium text-gray-400 hover:text-gray-600"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.75} />
          Dashboard
        </Link>
        <p className="truncate text-sm font-semibold text-gray-900">{kase.title}</p>
        <div className="mt-1.5">
          <CaseTypeBadge caseType={kase.caseType} />
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 px-2 py-2">
        {items.map((item) => {
          const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              prefetch={false}
              className={clsx(
                "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors",
                active
                  ? "bg-blue-50 text-blue-700"
                  : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
              )}
            >
              <item.icon className="h-4 w-4" strokeWidth={1.75} />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
