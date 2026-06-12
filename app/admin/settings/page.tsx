import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import TrackingSettingsForm from "@/components/admin/TrackingSettingsForm";

export const dynamic = "force-dynamic";

export default function AdminSettingsPage() {
  return (
    <AdminShell active="tracking">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-semibold">Tracking Settings</h1>
        <Link href="/admin/tracking-log" className="text-sm text-pine-700 underline">
          View tracking log →
        </Link>
      </div>
      <p className="mt-1 max-w-prose text-sm text-ink/60">
        Pixel IDs and API tokens live here — no deploys needed to change them. Everything
        no-ops cleanly while fields are empty. Secrets are write-only: the browser only ever
        sees set/not-set.
      </p>
      <div className="mt-6">
        <TrackingSettingsForm />
      </div>
    </AdminShell>
  );
}
