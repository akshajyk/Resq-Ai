import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, ClipboardList } from "lucide-react"
import { AdminIncidentsTable } from "@/components/admin-incidents-table"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Manage incidents",
  robots: { index: false },
}

export default async function AdminIncidentsPage() {
  await requireUser(["admin"])
  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const stats = computeStats(incidents, volunteers)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Incident management</p>
          <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
            Every record, editable.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            Change severity or status inline, open the public record, or delete a false report. All actions are
            attributed in the audit log.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/incidents" target="_blank" rel="noreferrer">
              Public board
              <ArrowUpRight aria-hidden />
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/report">
              <ClipboardList aria-hidden />
              Report
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: "Total", value: stats.total, color: "#8B98A5" },
          { label: "Open", value: stats.open, color: "#FF5C35" },
          { label: "Critical", value: stats.criticalOpen, color: "#FF4D4F" },
          { label: "Unassigned", value: incidents.filter((incident) => incident.assignments.length === 0 && incident.status !== "resolved").length, color: "#FFC53D" },
          { label: "Resolved · 24h", value: stats.resolved24h, color: "#3DD68C" },
        ].map((item) => (
          <span
            key={item.label}
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[11px] text-muted-foreground"
          >
            <span className="size-1.5 rounded-full" style={{ background: item.color }} aria-hidden />
            {item.label}
            <span className="tabular text-foreground">{item.value}</span>
          </span>
        ))}
      </div>

      <AdminIncidentsTable incidents={incidents} />
    </div>
  )
}
