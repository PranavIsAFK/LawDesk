export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl px-8 py-8">
      <h1 className="text-xl font-semibold text-gray-900">Settings</h1>
      <p className="mt-0.5 text-sm text-gray-500">Workspace and account settings.</p>

      <div className="mt-6 rounded-lg border border-gray-200 bg-white p-5">
        <h2 className="text-sm font-semibold text-gray-800">This MVP has no accounts yet</h2>
        <p className="mt-1.5 text-sm text-gray-500">
          LawDesk currently runs as a single local workspace with no login and no billing —
          all case data lives in a local SQLite database on this machine. Authentication,
          per-user accounts, and subscription plans (Student / Professional / Firm /
          Enterprise) are planned but not built yet.
        </p>
      </div>
    </div>
  );
}
