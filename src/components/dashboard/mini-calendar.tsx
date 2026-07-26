"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import clsx from "clsx";
import { ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;
  location: string | null;
}

const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

export function MiniCalendar({ events }: { events: CalendarEvent[] }) {
  const [viewDate, setViewDate] = useState(() => startOfMonth(new Date()));
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const eventsByDay = useMemo(() => {
    const map = new Map<string, CalendarEvent[]>();
    for (const e of events) {
      const key = toDateKey(new Date(e.date));
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(e);
    }
    return map;
  }, [events]);

  const monthLabel = viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const startWeekday = viewDate.getDay();
  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();

  const cells: Date[] = [];
  for (let i = 0; i < startWeekday; i++) {
    cells.push(new Date(viewDate.getFullYear(), viewDate.getMonth(), i - startWeekday + 1));
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push(new Date(viewDate.getFullYear(), viewDate.getMonth(), d));
  }
  while (cells.length % 7 !== 0) {
    const next = new Date(cells[cells.length - 1]);
    next.setDate(next.getDate() + 1);
    cells.push(next);
  }

  const todayKey = toDateKey(new Date());
  const selectedEvents = selectedKey ? eventsByDay.get(selectedKey) ?? [] : [];

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1));
            setSelectedKey(null);
          }}
          aria-label="Previous month"
          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>
        <p className="text-xs font-medium text-gray-700">{monthLabel}</p>
        <button
          type="button"
          onClick={() => {
            setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1));
            setSelectedKey(null);
          }}
          aria-label="Next month"
          className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[10px] text-gray-400">
        {WEEKDAY_LABELS.map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1 text-center text-xs">
        {cells.map((date, i) => {
          const key = toDateKey(date);
          const inMonth = date.getMonth() === viewDate.getMonth();
          const dayEvents = eventsByDay.get(key) ?? [];
          const isToday = key === todayKey;
          const isSelected = key === selectedKey;
          const isClash = dayEvents.length > 1;

          return (
            <button
              key={i}
              type="button"
              disabled={dayEvents.length === 0}
              onClick={() => setSelectedKey(isSelected ? null : key)}
              className={clsx(
                "relative mx-auto flex h-7 w-7 flex-col items-center justify-center rounded-full transition-colors",
                !inMonth && "text-gray-300",
                inMonth && !isToday && !isSelected && "text-gray-700",
                isToday && "bg-blue-600 font-semibold text-white",
                isSelected && !isToday && "bg-blue-50 text-blue-700",
                dayEvents.length > 0 && "cursor-pointer hover:bg-gray-100",
                dayEvents.length === 0 && "cursor-default"
              )}
            >
              {date.getDate()}
              {dayEvents.length > 0 && (
                <span
                  className={clsx(
                    "absolute bottom-0.5 h-1 w-1 rounded-full",
                    isClash ? "bg-red-500" : isToday ? "bg-white" : "bg-blue-500"
                  )}
                />
              )}
            </button>
          );
        })}
      </div>

      {selectedKey && selectedEvents.length > 0 && (
        <div className="mt-3 space-y-2 border-t border-gray-100 pt-3">
          {selectedEvents.length > 1 && (
            <p className="flex items-center gap-1 text-[11px] font-medium text-red-600">
              <AlertTriangle className="h-3 w-3" strokeWidth={1.75} />
              {selectedEvents.length} hearings clash on this day
            </p>
          )}
          {selectedEvents.map((e) => (
            <Link
              key={e.id}
              href={`/cases/${e.id}`}
              prefetch={false}
              className="block hover:opacity-80"
            >
              <p className="text-xs font-medium text-gray-900">{e.title}</p>
              {e.location && <p className="text-xs text-gray-400">{e.location}</p>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
