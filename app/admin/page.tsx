import Link from "next/link"
import {
  ArrowRight,
  ArrowUpRight,
  CircuitBoard,
  Clock3,
  Radio,
  ScrollText,
  ShieldCheck,
  Siren,
  Users,
} from "lucide-react"
import { AnalyticsCharts } from "@/components/analytics-charts"
import { SeverityBadge } from "@/components/severity-badge"
import { StatusBadge } from "@/components/status-badge"
import { StatCard } from "@/components/stat-card"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"
import { computeStats, statSeries } from "@/lib/data/stats"
import { isDemoMode, isSupabaseConfigured } from "@/lib/env"
import { isGroqConfigured } from "@/lib/ai/triage"
import { formatDateTime, formatMinutes, formatRelative, truncate } from "@/lib/format"

export const dynamic = "force-dynamic"

export default async function AdminOverviewPage() {
  const user = await requireUser(["admin"])
  const store = getStore()
  const [incidents, volunteers, audit] = await Promise.all([
    store.listIncidents(),
    store.listVolunteers(),
    store.listAudit(40),
  ])
  const stats = computeStats(incidents, volunteers)
  const recent = incidents.slice(0, 6)
  const recentAudit = audit.slice(0, 7)
  const demo = isDemoMode()
  const groq = isGroqConfigured()
  const supabase = isSupabaseConfigured()

  const system = [
    {
      label: "Data layer",
      value: demo ? "Demo JSON store" : "Supabase Postgres",
      ok: true,
      hint: demo ? "Local file, seeded" : "Cloud, RLS enforced",
    },
    {
      label: "Authentication",
      value: demo ? "Signed demo cookie" : "Supabase Auth",
      ok: true,
      hint: "Server-side role checks",
    },
    {
      label: "AI refinement",
      value: groq ? "Groq connected" : "Rules only",
      ok: groq,
      hint: groq ? "Background triage enabled" : "Heuristic triage active",
    },
    {
      label: "Image storage",
      value: supabase ? "Supabase Storage" : "Inline demo data",
      ok: true,
      hint: supabase ? "incident-images bucket" : "Base64 in demo store",
    },
  ]

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            <span className="live-dot !size-1.5" style={{ background: "#FF5C35" }} aria-hidden />
            Incident command
          </p>
          <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
            Operations overview.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            Live board as of {formatDateTime(stats.updatedAt)}. Signed in as {user.name}.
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
            <Link href="/report">New report</Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Open incidents"
          value={stats.open}
          hint={`${stats.total} reported all time`}
          icon={<Siren className="size-4" aria-hidden />}
          accent="#FF5C35"
          href="/admin/incidents"
        />
        <StatCard
          label="Critical open"
          value={stats.criticalOpen}
          hint="Immediate attention required"
          icon={<ShieldCheck className="size-4" aria-hidden />}
          accent="#FF4D4F"
          href="/admin/incidents"
        />
        <StatCard
          label="Avg. claim time"
          value={formatMinutes(stats.avgResponseMinutes)}
          hint="Report to first responder"
          icon={<Clock3 className="size-4" aria-hidden />}
          accent="#FFC53D"
        />
        <StatCard
          label="Responders on call"
          value={`${stats.availableVolunteers}/${stats.volunteers}`}
          hint={`${stats.resolved24h} resolved in the last 24h`}
          icon={<Users className="size-4" aria-hidden />}
          accent="#3DD68C"
          href="/admin/volunteers"
        />
      </div>

      <AnalyticsCharts daily={stats.last7Days} severity={statSeries(stats)} />

      <div className="grid gap-4 xl:grid-cols-[1.45fr_1fr]">
        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-[13.5px] font-semibold">Recent incidents</h2>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">Newest reports across every status</p>
            </div>
            <Link href="/admin/incidents" className="flex items-center gap-1 text-[11px] font-medium text-primary">
              Manage
              <ArrowRight className="size-3" aria-hidden />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.06] text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium sm:px-5">Incident</th>
                  <th className="px-3 py-2.5 font-medium">Severity</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                  <th className="px-3 py-2.5 font-medium">Crew</th>
                  <th className="px-4 py-2.5 text-right font-medium sm:px-5">Updated</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.05]">
                {recent.map((incident) => (
                  <tr key={incident.id} className="transition-colors hover:bg-white/[0.025]">
                    <td className="max-w-[290px] px-4 py-3 sm:px-5">
                      <Link href={`/admin/incidents#${incident.id}`} className="group block">
                        <span className="flex items-center gap-2">
                          <span className="font-mono text-[9.5px] text-muted-foreground">{incident.ref}</span>
                          <span className="truncate text-[12px] text-muted-foreground">{incident.type}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-[12.5px] font-medium text-foreground group-hover:text-white">
                          {truncate(incident.title, 54)}
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3">
                      <SeverityBadge severity={incident.severity} size="sm" />
                    </td>
                    <td className="px-3 py-3">
                      <StatusBadge status={incident.status} />
                    </td>
                    <td className="px-3 py-3">
                      <span className="tabular text-[12px] text-[#c3ccd4]">{incident.assignments.length}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right text-[10.5px] text-muted-foreground sm:px-5">
                      {formatRelative(incident.updatedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5">
            <div>
              <h2 className="text-[13.5px] font-semibold">Recent activity</h2>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">Every mutation is logged</p>
            </div>
            <ScrollText className="size-4 text-muted-foreground" aria-hidden />
          </div>
          <ul className="divide-y divide-white/[0.05]">
            {recentAudit.map((entry) => (
              <li key={entry.id} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded border border-white/[0.08] bg-white/[0.02] px-1.5 py-px font-mono text-[8.5px] uppercase tracking-[0.08em] text-[#9fb0bd]">
                    {entry.action}
                  </span>
                  <span className="shrink-0 text-[9.5px] text-muted-foreground">{formatRelative(entry.createdAt)}</span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-snug text-[#c3ccd4]">{entry.detail}</p>
                <p className="mt-0.5 text-[9.5px] text-muted-foreground">by {entry.actorName}</p>
              </li>
            ))}
          </ul>
          <div className="border-t border-white/[0.07] p-3">
            <Link href="/admin/audit" className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-primary">
              Full audit log
              <ArrowRight className="size-3" aria-hidden />
            </Link>
          </div>
        </section>
      </div>

      <section className="panel p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <CircuitBoard className="size-4 text-muted-foreground" aria-hidden />
          <h2 className="text-[12.5px] font-semibold">System status</h2>
          <span className="ml-auto rounded-full border border-white/10 bg-white/[0.03] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-muted-foreground">
            {demo ? "Demo mode" : "Cloud mode"}
          </span>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {system.map((item) => (
            <div key={item.label} className="rounded-lg border border-white/[0.06] bg-white/[0.015] px-3 py-2.5">
              <div className="flex items-center gap-1.5">
                <span
                  className={`size-1.5 rounded-full ${item.ok ? "bg-success" : "bg-accent"}`}
                  aria-hidden
                />
                <p className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">
                  {item.label}
                </p>
              </div>
              <p className="mt-1.5 text-[12px] font-medium text-foreground">{item.value}</p>
              <p className="mt-0.5 text-[10px] text-muted-foreground">{item.hint}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[0.06] pt-3 text-[10.5px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <Radio className="size-3 text-success" aria-hidden />
            Realtime polling: 25s on public and responder boards
          </span>
          <span className="flex items-center gap-1.5">
            <Siren className="size-3 text-primary" aria-hidden />
            Rules triage is always available if AI is offline
          </span>
        </div>
      </section>
    </div>
  )
}
