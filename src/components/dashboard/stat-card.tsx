import type { LucideIcon } from "lucide-react";
import clsx from "clsx";

export function StatCard({
  icon: Icon,
  label,
  value,
  iconClassName,
}: {
  icon: LucideIcon;
  label: string;
  value: number;
  iconClassName?: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md">
      <div
        className={clsx(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
          iconClassName
        )}
      >
        <Icon className="h-5 w-5" strokeWidth={1.75} />
      </div>
      <div className="min-w-0">
        <p className="text-2xl font-bold tabular-nums text-gray-900">{value}</p>
        <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{label}</p>
      </div>
    </div>
  );
}
