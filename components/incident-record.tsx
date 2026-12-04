import Link from "next/link"
import {
  Activity,
  ArrowLeft,
  CalendarClock,
  Clock3,
  MapPin,
  MessageSquare,
  Navigation,
  Package,
  ShieldAlert,
  Users,
} from "lucide-react"
import { OpsMap } from "@/components/ops-map"
import { SeverityBadge } from "@/components/severity-badge"
import { StatusBadge } from "@/components/status-badge"
import { DisasterGlyph } from "@/components/disaster-icon"
import { TriagePanel } from "@/components/triage-panel"
import { AssignmentControls } from "@/components/assignment-controls"
import { AddUpdateForm } from "@/components/add-update-form"
import { AdminIncidentControls } from "@/components/admin-incident-controls"
import { Button } from "@/components/ui/button"
import { TYPE_IMAGES } from "@/lib/constants"
import { formatCoords, directionsUrl, mapsUrl } from "@/lib/geo"
import { formatDateTime, formatRelative, initials, pluralize } from "@/lib/format"
import type { Incident, IncidentUpdate, SessionUser } from "@/lib/types"

const UPDATE_META = {
  note: { icon: MessageSquare, label: "Note", color: "#8a97a3" },
  status: { icon: Activity, label: "Status", color: "#6EA8FE" },
  resource: { icon: Package, label: "Resource", color: "#FFC53D" },
} as const

function TimelineItem({ update, last }: { update: IncidentUpdate; last: boolean }) {
  const meta = UPDATE_META[update.kind]
  const Icon = meta.icon

  return (
    <li className="relative flex gap-3.5 pb-5 last:pb-0">
      {!last && (
        <span className="absolute left-[15px] top-8 h-[calc(100%-1.25rem)] w-px bg-white/[0.08]" aria-hidden />
      )}
      <span
        className="relative z-10 mt-0.5 grid size-[31px] shrink-0 place-items-center rounded-full border"
        style={{ background: `${meta.color}14`, borderColor: `${meta.color}33`, color: meta.color }}
      >
        <Icon className="size-3.5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1 pt-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-[12.5px] font-medium text-foreground">{update.authorName}</span>
          <span className="text-[10px] capitalize text-muted-foreground">{update.authorRole}</span>
          <span className="rounded border border-white/[0.08] px-1.5 py-px font-mono text-[8.5px] uppercase tracking-[0.1em] text-muted-foreground">
            {meta.label}
          </span>
          <span className="ml-auto text-[10.5px] text-muted-foreground">{formatRelative(update.createdAt)}</span>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[#b7c1c9]">{update.body}</p>
      </div>
    </li>
  )
}

export function IncidentRecord({
  incident,
  user,
  backHref = "/incidents",
  backLabel = "Incident board",
  basePath = "/incidents",
}: {
  incident: Incident
  user: SessionUser | null
  backHref?: string
  backLabel?: string
  basePath?: string
}) {
  const myAssignment = user ? incident.assignments.find((assignment) => assignment.volunteerId === user.id) : undefined
  const canPost = Boolean(user && (user.role === "admin" || (myAssignment && myAssignment.status !== "resolved")))
  const updates = [...incident.updates].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const hasCoords = incident.latitude != null && incident.longitude != null
  const image = incident.imageUrl || TYPE_IMAGES[incident.type]
  const nextPath = `${basePath}/${incident.id}`

  return (
    <div className="mx-auto w-full max-w-[1200px] px-5 py-8 sm:px-6 sm:py-10">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-[12px] text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-3.5" aria-hidden />
        {backLabel}
      </Link>

      <header className="mt-5">
        <div className="flex flex-wrap items-center gap-2">
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 text-[11px] text-[#c3ccd4]">
            <DisasterGlyph type={incident.type} className="size-3.5" />
            {incident.type}
          </span>
          <span className="font-mono text-[10.5px] text-muted-foreground">{incident.ref}</span>
        </div>

        <div className="mt-3 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="max-w-3xl text-[clamp(1.75rem,3.6vw,2.7rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
              {incident.title}
            </h1>
            <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5" aria-hidden />
                {incident.address || "Location pending"}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock3 className="size-3.5" aria-hidden />
                Reported {formatRelative(incident.createdAt)}
              </span>
              {incident.peopleAffected > 0 && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="size-3.5" aria-hidden />
                  {pluralize(incident.peopleAffected, "person", "people")} affected
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {hasCoords && (
              <Button asChild variant="outline" size="sm">
                <a
                  href={directionsUrl(incident.latitude as number, incident.longitude as number)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <Navigation aria-hidden />
                  Directions
                </a>
              </Button>
            )}
            <Button asChild size="sm">
              <Link href="/report">Report an incident</Link>
            </Button>
          </div>
        </div>
      </header>

      <div className="mt-7 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_348px]">
        <div className="space-y-5">
          <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-border bg-[#0b0f13]">
            <img src={image} alt="" className="size-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#080a0c]/45 via-transparent to-transparent" />
            <span className="absolute bottom-3 left-3 rounded-md border border-white/15 bg-black/55 px-2 py-1 font-mono text-[9.5px] uppercase tracking-[0.14em] text-white/80 backdrop-blur-sm">
              Report imagery
            </span>
          </div>

          <section className="panel p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-[13px] font-semibold text-foreground">What happened</h2>
              <span className="text-[10.5px] text-muted-foreground">Filed {formatDateTime(incident.createdAt)}</span>
            </div>
            <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-[#c3ccd4]">
              {incident.description}
            </p>

            <dl className="mt-5 grid grid-cols-3 divide-x divide-white/[0.07] rounded-lg border border-white/[0.07] bg-white/[0.015]">
              <div className="px-3 py-3">
                <dt className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">Affected</dt>
                <dd className="tabular mt-1 text-[15px] font-semibold">{incident.peopleAffected || "—"}</dd>
              </div>
              <div className="px-3 py-3">
                <dt className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">Reports</dt>
                <dd className="tabular mt-1 text-[15px] font-semibold">{incident.confirmations}</dd>
              </div>
              <div className="px-3 py-3">
                <dt className="font-mono text-[8.5px] uppercase tracking-[0.14em] text-muted-foreground">Responders</dt>
                <dd className="tabular mt-1 text-[15px] font-semibold">{incident.assignments.length}</dd>
              </div>
            </dl>
          </section>

          <TriagePanel triage={incident.triage} incidentId={incident.id} showRerun={Boolean(user)} />

          <section className="panel p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3">
              <div className="flex items-center gap-2">
                <h2 className="text-[13px] font-semibold text-foreground">Timeline</h2>
                <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[9.5px] text-muted-foreground">
                  {updates.length}
                </span>
              </div>
              <span className="text-[10.5px] text-muted-foreground">Updated {formatRelative(incident.updatedAt)}</span>
            </div>

            {updates.length > 0 ? (
              <ol className="mt-4">
                {updates.map((update, index) => (
                  <TimelineItem key={update.id} update={update} last={index === updates.length - 1} />
                ))}
              </ol>
            ) : (
              <p className="mt-4 text-[12.5px] text-muted-foreground">No field updates yet.</p>
            )}
          </section>

          {canPost && <AddUpdateForm incidentId={incident.id} />}
        </div>

        <aside className="space-y-4">
          <AssignmentControls
            incidentId={incident.id}
            incidentStatus={incident.status}
            assignment={myAssignment}
            user={user}
            nextPath={nextPath}
          />

          <div className="panel overflow-hidden">
            <div className="flex items-center justify-between gap-2 px-4 py-3">
              <h2 className="text-[12.5px] font-semibold">Location</h2>
              {hasCoords && (
                <a
                  href={mapsUrl(incident.latitude as number, incident.longitude as number)}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[10.5px] text-primary hover:underline"
                >
                  Open in maps
                </a>
              )}
            </div>
            {hasCoords ? (
              <div className="px-3 pb-3">
                <OpsMap
                  incidents={[incident]}
                  height="230px"
                  variant="detail"
                  hrefBase={basePath}
                  showLegend={false}
                />
                <div className="mt-2.5 flex items-center justify-between gap-2 px-1 text-[10.5px] text-muted-foreground">
                  <span className="truncate">{incident.address || "Pinned location"}</span>
                  <span className="shrink-0 font-mono">
                    {formatCoords(incident.latitude as number, incident.longitude as number)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-start gap-2 px-4 pb-4 text-[12px] text-muted-foreground">
                <ShieldAlert className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />
                No coordinates were provided. Confirm the location with the reporter before dispatch.
              </div>
            )}
          </div>

          <div className="panel p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[12.5px] font-semibold">Assigned responders</h2>
              <span className="font-mono text-[9.5px] text-muted-foreground">{incident.assignments.length}</span>
            </div>
            {incident.assignments.length > 0 ? (
              <ul className="mt-3 space-y-2.5">
                {incident.assignments.map((assignment) => (
                  <li key={assignment.id} className="flex items-center gap-2.5">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-white/[0.06] text-[9.5px] font-semibold text-[#c3ccd4]">
                      {initials(assignment.volunteerName)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12px] text-foreground">{assignment.volunteerName}</span>
                      <span className="block text-[10px] text-muted-foreground">
                        Since {formatRelative(assignment.createdAt)}
                      </span>
                    </span>
                    <StatusBadge status={assignment.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[12px] text-muted-foreground">No one has claimed this incident yet.</p>
            )}
          </div>

          <div className="panel p-4">
            <h2 className="text-[12.5px] font-semibold">Reported by</h2>
            <div className="mt-2.5 flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-full bg-primary/15 text-[10px] font-semibold text-primary">
                {initials(incident.reporterName || "Anonymous")}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[12.5px] text-foreground">
                  {incident.reporterName || "Anonymous reporter"}
                </p>
                <p className="flex items-center gap-1 text-[10.5px] text-muted-foreground">
                  <CalendarClock className="size-3" aria-hidden />
                  {formatDateTime(incident.createdAt)}
                </p>
              </div>
            </div>
            {user ? (
              incident.reporterContact && (
                <p className="mt-3 break-all rounded-md border border-white/[0.07] bg-white/[0.02] px-2.5 py-2 font-mono text-[10.5px] text-[#c3ccd4]">
                  {incident.reporterContact}
                </p>
              )
            ) : (
              <p className="mt-3 text-[10.5px] leading-relaxed text-muted-foreground">
                Contact details are visible to signed-in responders only.
              </p>
            )}
          </div>

          {user?.role === "admin" && <AdminIncidentControls incident={incident} />}
        </aside>
      </div>
    </div>
  )
}
