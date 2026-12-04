import type React from "react"
import { DashboardShell, type DashboardNavItem } from "@/components/dashboard-shell"
import { requireUser } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

const NAV: DashboardNavItem[] = [
  { href: "/volunteer", label: "Overview", icon: "overview", exact: true },
  { href: "/volunteer/incidents", label: "Incident board", icon: "incidents" },
  { href: "/volunteer/map", label: "Responder map", icon: "map" },
]

export default async function VolunteerLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser(["volunteer", "admin"])

  return (
    <DashboardShell user={user} variant="volunteer" nav={NAV}>
      {children}
    </DashboardShell>
  )
}
