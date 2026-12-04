import type { Metadata } from "next"
import Link from "next/link"
import { ArrowUpRight, ClipboardList } from "lucide-react"
import { IncidentBoard } from "@/components/incident-board"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Responder incident board",
  robots: { index: false },
}

export default async function VolunteerIncidentsPage() {
  await requireUser(["volunteer", "admin"])
  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const stats = computeStats(incidents, volunteers)

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Responder board</p>
          <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
            Pick your next assignment.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            {stats.open} open incident{stats.open === 1 ? "" : "s"} · {stats.criticalOpen} critical. Open a record
            to read the triage and claim it.
          </p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link href="/incidents" target="_blank" rel="noreferrer">
            Public view
            <ArrowUpRight aria-hidden />
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: "Open", value: stats.open, color: "#8B98A5" },
          { label: "Critical", value: stats.criticalOpen, color: "#FF4D4F" },
          { label: "High", value: stats.bySeverity.high, color: "#FF8A3D" },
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
        <span className="ml-auto hidden items-center gap-1.5 text-[10.5px] text-muted-foreground sm:inline-flex">
          <ClipboardList className="size-3.5" aria-hidden />
          Claimed records unlock status updates and field notes
        </span>
      </div>

      <IncidentBoard incidents={incidents} hrefBase="/volunteer/incidents" />
    </div>
  )
}
