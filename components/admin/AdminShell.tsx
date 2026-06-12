import Link from "next/link";
import type { ReactNode } from "react";
import { isAdmin } from "@/lib/admin-auth";
import AdminLogin from "./AdminLogin";

export default async function AdminShell({
  children,
  active,
}: {
  children: ReactNode;
  active: "queue" | "claims" | "metrics" | "tracking" | "cities";
}) {
  if (!(await isAdmin())) {
    return <AdminLogin />;
  }

  const tabs = [
    { key: "queue", label: "Kit Queue", href: "/admin" },
    { key: "claims", label: "Claims", href: "/admin/claims" },
    { key: "metrics", label: "Metrics", href: "/admin/metrics" },
    { key: "tracking", label: "Tracking", href: "/admin/settings" },
    { key: "cities", label: "City Pages", href: "/admin/cities" },
  ] as const;

  return (
    <main className="min-h-screen bg-cream">
      <header className="border-b border-pine-100 bg-pine-950 px-5 py-4">
        <div className="mx-auto flex max-w-5xl items-center justify-between">
          <p className="font-display text-lg font-semibold text-white">
            NMR <span className="text-pine-300">/ admin</span>
          </p>
          <nav className="flex gap-1">
            {tabs.map((tab) => (
              <Link
                key={tab.key}
                href={tab.href}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                  active === tab.key
                    ? "bg-pine-700 text-white"
                    : "text-pine-200 hover:bg-pine-900"
                }`}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-5 py-8">{children}</div>
    </main>
  );
}
