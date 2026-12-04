import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, ClipboardList } from "lucide-react"
import { IncidentBoard } from "@/components/incident-board"
import { Button } from "@/components/ui/button"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"
import { SEVERITIES, type Severity } from "@/lib/types"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Incident board",
  description: "Every open disaster report on ResQ — severity, status, location and the latest field updates.",
}

export default async function IncidentsPage({
  searchParams,
}: {
  searchParams: Promise<{ severity?: string }>
}) {
  const params = await searchParams
  const initialSeverity = SEVERITIES.includes(params.severity as Severity)
    ? (params.severity as Severity)
    : undefined

  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const stats = computeStats(incidents, volunteers)

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="surface-grid absolute inset-0 opacity-40" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" aria-hidden />
        <div className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-6 px-5 py-12 sm:px-6 sm:py-14 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
              <span className="live-dot !size-1.5" aria-hidden />
              Public incident board
            </p>
            <h1 className="mt-3 max-w-2xl text-[clamp(2rem,4.2vw,3.2rem)] font-semibold leading-[1.03] tracking-[-0.04em]">
              Every open report, in the open.
            </h1>
            <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
              Filter by severity, type, or status. Each record shows the automated triage, assigned responders,
              and the latest field note — no login required to read.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-4 rounded-xl border border-border bg-[#101418]/80 px-4 py-2.5 backdrop-blur-md">
              <div>
                <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">Open</p>
                <p className="tabular text-lg font-semibold leading-tight">{stats.open}</p>
              </div>
              <span className="h-7 w-px bg-white/10" aria-hidden />
              <div>
                <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-muted-foreground">Critical</p>
                <p className="tabular text-lg font-semibold leading-tight text-[#FF8A8B]">{stats.criticalOpen}</p>
              </div>
            </div>
            <Button asChild>
              <Link href="/report">
                <ClipboardList aria-hidden />
                Report
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-6 sm:py-10">
        <IncidentBoard incidents={incidents} initialSeverity={initialSeverity} />

        <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-xl border border-white/[0.07] bg-[#101418] px-5 py-4 sm:flex-row sm:items-center">
          <p className="text-[12.5px] text-muted-foreground">
            Need the geographic view? Every located report is plotted on the live map.
          </p>
          <Link
            href="/map"
            className="group inline-flex items-center gap-1.5 text-[12.5px] font-medium text-primary"
          >
            Open the live map
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>
      </section>
    </>
  )
}
