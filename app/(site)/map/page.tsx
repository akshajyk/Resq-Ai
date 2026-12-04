import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, ClipboardList, Layers, MapPin } from "lucide-react"
import { OpsMap } from "@/components/ops-map"
import { IncidentCard } from "@/components/incident-card"
import { Button } from "@/components/ui/button"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"
import { SEVERITY_META } from "@/lib/constants"
import { SEVERITIES } from "@/lib/types"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Live map",
  description: "A live geographic view of every active disaster report on ResQ, coloured by severity.",
}

export default async function MapPage() {
  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const stats = computeStats(incidents, volunteers)
  const located = incidents.filter((incident) => incident.latitude != null && incident.longitude != null)
  const open = incidents.filter((incident) => incident.status !== "resolved").slice(0, 3)
  const unmapped = incidents.length - located.length

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
            <span className="live-dot !size-1.5" aria-hidden />
            Live operations map
          </p>
          <h1 className="mt-3 text-[clamp(2rem,4.2vw,3rem)] font-semibold leading-[1.03] tracking-[-0.04em]">
            The whole board, at once.
          </h1>
          <p className="mt-3 max-w-xl text-[13.5px] leading-relaxed text-muted-foreground">
            Every located report is plotted and coloured by severity. Click a marker for the record, status, and
            the latest field note.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/incidents">
              <Layers aria-hidden />
              Card view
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

      <div className="mt-6 grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <OpsMap incidents={incidents} height="620px" />

        <aside className="space-y-3">
          <div className="panel p-4">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">Board snapshot</p>
            <div className="mt-3 grid grid-cols-2 gap-3">
              <div>
                <p className="tabular text-xl font-semibold">{stats.open}</p>
                <p className="text-[10.5px] text-muted-foreground">open incidents</p>
              </div>
              <div>
                <p className="tabular text-xl font-semibold text-[#FF8A8B]">{stats.criticalOpen}</p>
                <p className="text-[10.5px] text-muted-foreground">critical</p>
              </div>
              <div>
                <p className="tabular text-xl font-semibold">{located.length}</p>
                <p className="text-[10.5px] text-muted-foreground">plotted</p>
              </div>
              <div>
                <p className="tabular text-xl font-semibold">{stats.availableVolunteers}</p>
                <p className="text-[10.5px] text-muted-foreground">responders on call</p>
              </div>
            </div>
            {unmapped > 0 && (
              <p className="mt-3 flex items-start gap-1.5 border-t border-white/[0.07] pt-3 text-[10.5px] leading-relaxed text-muted-foreground">
                <MapPin className="mt-0.5 size-3 shrink-0 text-accent" aria-hidden />
                {unmapped} report{unmapped === 1 ? "" : "s"} without coordinates are listed on the board but not
                plotted.
              </p>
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
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${share}%`, background: meta.color }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#101418] p-4">
            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              Map tiles © OpenStreetMap contributors, © CARTO. Locations are reporter-supplied and may be
              approximate.
            </p>
          </div>
        </aside>
      </div>

      {open.length > 0 && (
        <div className="mt-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
                Latest open reports
              </p>
              <h2 className="mt-1.5 text-lg font-semibold tracking-[-0.02em]">From the feed</h2>
            </div>
            <Link
              href="/incidents"
              className="group inline-flex items-center gap-1.5 text-[12px] font-medium text-primary"
            >
              Full board
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {open.map((incident) => (
              <IncidentCard key={incident.id} incident={incident} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
