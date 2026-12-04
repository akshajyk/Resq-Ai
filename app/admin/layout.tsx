import type React from "react"
import { DashboardShell, type DashboardNavItem } from "@/components/dashboard-shell"
import { requireUser } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

const NAV: DashboardNavItem[] = [
  { href: "/admin", label: "Overview", icon: "overview", exact: true },
  { href: "/admin/incidents", label: "Incidents", icon: "incidents" },
  { href: "/admin/volunteers", label: "Volunteers", icon: "volunteers" },
  { href: "/admin/map", label: "Operations map", icon: "map" },
  { href: "/admin/audit", label: "Audit log", icon: "audit" },
]

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["admin"])

  return (
    <DashboardShell user={user} variant="admin" nav={NAV}>
      {children}
    </DashboardShell>
  )
}
