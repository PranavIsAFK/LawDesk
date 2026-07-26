import { notFound } from "next/navigation";
import { getCase } from "@/lib/db/queries";
import { CaseSidebar } from "@/components/case/case-sidebar";

export default function CaseLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: { id: string };
}) {
  const kase = getCase(params.id);
  if (!kase) notFound();

  return (
    <div className="flex h-screen bg-gray-50">
      <CaseSidebar kase={kase} />
      <main className="flex-1 overflow-y-auto">{children}</main>
    </div>
  );
}
