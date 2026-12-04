import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, ShieldAlert } from "lucide-react"
import { OpsMap } from "@/components/ops-map"
import { SeverityBadge } from "@/components/severity-badge"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"
import { SEVERITY_META } from "@/lib/constants"
import { SEVERITIES } from "@/lib/types"
import { formatRelative } from "@/lib/format"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Operations map",
  robots: { index: false },
}

export default async function AdminMapPage() {
  await requireUser(["admin"])
  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const stats = computeStats(incidents, volunteers)
  const critical = incidents
    .filter((incident) => incident.status !== "resolved" && incident.severity === "critical")
    .slice(0, 5)
  const unassigned = incidents.filter(
    (incident) => incident.status !== "resolved" && incident.assignments.length === 0,
  )
  const unlocated = incidents.filter((incident) => incident.latitude == null || incident.longitude == null).length

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            <span className="live-dot !size-1.5" style={{ background: "#FF5C35" }} aria-hidden />
            Operations map
          </p>
          <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
            The whole response picture.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            {stats.open} open incidents · {unassigned.length} unassigned · {stats.availableVolunteers} responders
            available. Markers are coloured by severity.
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
            <Link href="/admin/incidents">Manage incidents</Link>
          </Button>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <OpsMap incidents={incidents} hrefBase="/incidents" height="640px" />

        <aside className="space-y-3">
          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Critical open
              </p>
              <span className="tabular rounded-full bg-destructive/10 px-1.5 py-0.5 text-[10px] text-[#ff9a9b]">
                {stats.criticalOpen}
              </span>
            </div>
            {critical.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {critical.map((incident) => (
                  <li key={incident.id}>
                    <Link href={`/incidents/${incident.id}`} className="group block">
                      <div className="flex items-center justify-between gap-2">
                        <SeverityBadge severity={incident.severity} size="sm" />
                        <span className="text-[9.5px] text-muted-foreground">{formatRelative(incident.updatedAt)}</span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[11.5px] font-medium leading-snug text-[#dfe5ea] group-hover:text-white">
                        {incident.title}
                      </p>
                      <p className="mt-0.5 truncate text-[9.5px] text-muted-foreground">
                        {incident.assignments.length} responder{incident.assignments.length === 1 ? "" : "s"} ·{" "}
                        {incident.address || "No address"}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-[11.5px] text-muted-foreground">No critical incidents open.</p>
            )}
          </div>

          <div className="panel p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">Severity mix</p>
            <div className="mt-3 space-y-2.5">
              {SEVERITIES.map((severity) => {
                const meta = SEVERITY_META[severity]
                const count = stats.bySeverity[severity]
                const share = stats.open > 0 ? Math.round((count / stats.open) * 100) : 0
                return (
                  <div key={severity}>
                    <div className="flex items-center justify-between text-[10.5px]">
                      <span className="flex items-center gap-1.5" style={{ color: meta.text }}>
                        <span className="size-1.5 rounded-full" style={{ background: meta.color }} aria-hidden />
                        {meta.label}
                      </span>
                      <span className="tabular text-muted-foreground">{count}</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/[0.06]">
                      <div className="h-full rounded-full" style={{ width: `${share}%`, background: meta.color }} />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="panel p-4">
            <div className="flex items-start gap-2">
              <ShieldAlert className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
              <div>
                <p className="text-[11.5px] font-medium text-foreground">Coverage gaps</p>
                <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted-foreground">
                  {unassigned.length} open incident{unassigned.length === 1 ? "" : "s"} without a responder.{" "}
                  {unlocated > 0
                    ? `${unlocated} record${unlocated === 1 ? "" : "s"} cannot be plotted.`
                    : "Every record has coordinates."}
                </p>
                <Link
                  href="/admin/incidents"
                  className="mt-2 inline-flex items-center gap-1 text-[10.5px] font-medium text-primary"
                >
                  Review the table
                  <ArrowUpRight className="size-3" aria-hidden />
                </Link>
              </div>
            </div>
          </div>
        </aside>
      </div>

      <p className="text-[10.5px] text-muted-foreground">
        Map tiles © OpenStreetMap contributors, © CARTO. Reporter-supplied coordinates may be approximate.
      </p>
    </div>
  )
}
