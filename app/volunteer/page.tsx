import Link from "next/link"
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MapPin,
  Navigation,
  Radio,
  Siren,
} from "lucide-react"
import { AvailabilityToggle } from "@/components/availability-toggle"
import { IncidentCard } from "@/components/incident-card"
import { EmptyState } from "@/components/empty-state"
import { SeverityBadge } from "@/components/severity-badge"
import { StatusBadge } from "@/components/status-badge"
import { StatCard } from "@/components/stat-card"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"
import { haversineKm, formatDistance } from "@/lib/geo"
import { formatRelative, initials } from "@/lib/format"
import type { Incident } from "@/lib/types"

export const dynamic = "force-dynamic"

export default async function VolunteerOverviewPage() {
  const user = await requireUser(["volunteer", "admin"])
  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const stats = computeStats(incidents, volunteers)
  const volunteer = volunteers.find((candidate) => candidate.id === user.id)
  const open = incidents.filter((incident) => incident.status !== "resolved")

  const nearby = volunteer?.latitude != null && volunteer?.longitude != null
    ? open
        .map((incident) => ({
          incident,
          km:
            incident.latitude != null && incident.longitude != null
              ? haversineKm(
                  { latitude: volunteer.latitude as number, longitude: volunteer.longitude as number },
                  { latitude: incident.latitude, longitude: incident.longitude },
                )
              : null,
        }))
        .sort((a, b) => {
          if (a.km === null) return 1
          if (b.km === null) return -1
          return a.km - b.km
        })
    : open.map((incident) => ({ incident, km: null as number | null }))

  const nearCount = nearby.filter((item) => item.km !== null && item.km <= 10).length
  const nearbyPreview = nearby.slice(0, 3).map((item) => item.incident)

  const myIncidents = incidents
    .filter((incident) => incident.assignments.some((assignment) => assignment.volunteerId === user.id))
    .sort((a, b) => {
      const aActive = a.assignments.some((assignment) => assignment.volunteerId === user.id && assignment.status !== "resolved")
      const bActive = b.assignments.some((assignment) => assignment.volunteerId === user.id && assignment.status !== "resolved")
      if (aActive !== bActive) return Number(bActive) - Number(aActive)
      return b.updatedAt.localeCompare(a.updatedAt)
    })

  const activeMine = myIncidents.filter((incident) =>
    incident.assignments.some((assignment) => assignment.volunteerId === user.id && assignment.status !== "resolved"),
  )

  function myAssignment(incident: Incident) {
    return incident.assignments.find((assignment) => assignment.volunteerId === user.id)
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            <span className="live-dot !size-1.5" aria-hidden />
            Responder overview
          </p>
          <h1 className="mt-2.5 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.06] tracking-[-0.035em]">
            Welcome back, {user.name.split(" ")[0]}.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            {activeMine.length > 0
              ? `You have ${activeMine.length} active assignment${activeMine.length === 1 ? "" : "s"}. Keep the board updated as you move.`
              : "No active assignments. Pick up a nearby incident or mark yourself off duty."}
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/volunteer/map">
              <MapPin aria-hidden />
              Map
            </Link>
          </Button>
          <Button asChild size="sm">
            <Link href="/volunteer/incidents">
              <ClipboardList aria-hidden />
              Incident board
            </Link>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="My active"
          value={activeMine.length}
          hint="Assignments you have not resolved"
          icon={<Siren className="size-4" aria-hidden />}
          accent="#FF5C35"
          href="#my-assignments"
        />
        <StatCard
          label="Nearby open"
          value={volunteer?.latitude != null ? nearCount : "—"}
          hint={volunteer?.latitude != null ? "Within 10 km of your base" : "Set a base location to see distance"}
          icon={<Navigation className="size-4" aria-hidden />}
          accent="#6EA8FE"
        />
        <StatCard
          label="Board open"
          value={stats.open}
          hint={`${stats.criticalOpen} critical`}
          icon={<ClipboardList className="size-4" aria-hidden />}
          accent="#FFC53D"
        />
        <StatCard
          label="On call"
          value={`${stats.availableVolunteers}/${stats.volunteers}`}
          hint="Responders available right now"
          icon={<Radio className="size-4" aria-hidden />}
          accent="#3DD68C"
        />
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section id="my-assignments" className="panel overflow-hidden scroll-mt-24">
          <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-[13.5px] font-semibold">My assignments</h2>
              <p className="mt-0.5 text-[10.5px] text-muted-foreground">Active work first, then recent history.</p>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9.5px] text-muted-foreground">
              {myIncidents.length}
            </span>
          </div>

          {myIncidents.length > 0 ? (
            <ul className="divide-y divide-white/[0.05]">
              {myIncidents.map((incident) => {
                const assignment = myAssignment(incident)
                return (
                  <li key={incident.id}>
                    <Link
                      href={`/volunteer/incidents/${incident.id}`}
                      className="flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.03] sm:px-5"
                    >
                      <span className="hidden sm:block">
                        <SeverityBadge severity={incident.severity} size="sm" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="sm:hidden">
                            <SeverityBadge severity={incident.severity} size="sm" />
                          </span>
                          <span className="font-mono text-[9.5px] text-muted-foreground">{incident.ref}</span>
                        </div>
                        <p className="mt-1 truncate text-[13px] font-medium text-foreground">{incident.title}</p>
                        <p className="mt-0.5 flex items-center gap-1.5 truncate text-[10.5px] text-muted-foreground">
                          <MapPin className="size-3 shrink-0" aria-hidden />
                          {incident.address || "Location pending"} · {formatRelative(incident.updatedAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {assignment && <StatusBadge status={assignment.status} />}
                        <ArrowRight className="size-4 text-[#5c6771]" aria-hidden />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
          ) : (
            <div className="p-4">
              <EmptyState
                className="border-0 bg-transparent py-8"
                icon={<ClipboardList className="size-5" aria-hidden />}
                title="No assignments yet"
                description="Open the incident board, pick something you are trained for, and claim it."
                action={
                  <Button asChild size="sm">
                    <Link href="/volunteer/incidents">Find an incident</Link>
                  </Button>
                }
              />
            </div>
          )}
        </section>

        <div className="space-y-3">
          <AvailabilityToggle userId={user.id} available={volunteer?.available ?? false} />

          <div className="panel p-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">Responder</p>
              <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-[#98a4ae]">{user.role}</span>
            </div>
            <div className="mt-3 flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                {initials(user.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-medium">{user.name}</p>
                <p className="truncate text-[10.5px] text-muted-foreground">{user.email}</p>
              </div>
            </div>
            <div className="mt-3 border-t border-white/[0.07] pt-3">
              <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-muted-foreground">Skills</p>
              {volunteer && volunteer.skills.length > 0 ? (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {volunteer.skills.map((skill) => (
                    <span
                      key={skill}
                      className="rounded border border-white/10 bg-white/[0.03] px-1.5 py-1 text-[10px] text-[#c3ccd4]"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
              ) : (
                <p className="mt-1.5 text-[10.5px] text-muted-foreground">No skills listed.</p>
              )}
            </div>
            {volunteer && volunteer.activeAssignments > 0 && (
              <p className="mt-3 flex items-center gap-1.5 border-t border-white/[0.07] pt-3 text-[10.5px] text-[#FFD97A]">
                <CheckCircle2 className="size-3" aria-hidden />
                {volunteer.activeAssignments} active assignment{volunteer.activeAssignments === 1 ? "" : "s"} on file
              </p>
            )}
          </div>

          <div className="rounded-xl border border-white/[0.07] bg-[#101418] p-4">
            <p className="text-[11px] leading-relaxed text-muted-foreground">
              Claim only incidents inside your training. If a scene is unsafe, release the assignment and add a
              field note explaining why.
            </p>
          </div>
        </div>
      </div>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
              {volunteer?.latitude != null ? "Closest to your base" : "Latest open reports"}
            </p>
            <h2 className="mt-1.5 text-lg font-semibold tracking-[-0.02em]">Needs hands</h2>
          </div>
          <Link
            href="/volunteer/incidents"
            className="group inline-flex items-center gap-1.5 text-[12px] font-medium text-primary"
          >
            Full board
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
        </div>

        {nearbyPreview.length > 0 ? (
          <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {nearbyPreview.map((incident) => {
              const distance = nearby.find((item) => item.incident.id === incident.id)?.km
              return (
                <div key={incident.id} className="relative">
                  <IncidentCard incident={incident} hrefBase="/volunteer/incidents" />
                  {distance != null && (
                    <span className="pointer-events-none absolute right-3 top-[52%] z-10 rounded-full border border-white/15 bg-black/60 px-2 py-0.5 font-mono text-[9.5px] text-white/85 backdrop-blur-sm">
                      {formatDistance(distance)}
                    </span>
                  )}
                </div>
              )
            })}
          </div>
        ) : (
          <div className="panel mt-4 p-8 text-center text-sm text-muted-foreground">
            No open incidents on the board right now.
          </div>
        )}
      </section>
    </div>
  )
}
