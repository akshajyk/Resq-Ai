import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, Navigation } from "lucide-react"
import { OpsMap } from "@/components/ops-map"
import { SeverityBadge } from "@/components/severity-badge"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"
import { haversineKm, formatDistance } from "@/lib/geo"
import { formatRelative } from "@/lib/format"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Responder map",
  robots: { index: false },
}

export default async function VolunteerMapPage() {
  const user = await requireUser(["volunteer", "admin"])
  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const volunteer = volunteers.find((candidate) => candidate.id === user.id)
  const open = incidents.filter((incident) => incident.status !== "resolved")

  const ranked = open
    .map((incident) => ({
      incident,
      km:
        volunteer?.latitude != null &&
        volunteer?.longitude != null &&
        incident.latitude != null &&
        incident.longitude != null
          ? haversineKm(
              { latitude: volunteer.latitude, longitude: volunteer.longitude },
              { latitude: incident.latitude, longitude: incident.longitude },
            )
          : null,
    }))
    .sort((a, b) => {
      if (a.km === null) return 1
      if (b.km === null) return -1
      return a.km - b.km
    })
    .slice(0, 6)

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.2em] text-primary">
            <span className="live-dot !size-1.5" aria-hidden />
            Responder map
          </p>
          <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
            Distance to the work.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            {volunteer?.latitude != null
              ? "Nearest open incidents are ranked against your saved base location."
              : "Add a base location to your responder profile to rank incidents by distance."}
          </p>
        </div>
        <Button asChild size="sm">
          <Link href="/volunteer/incidents">Open incident board</Link>
        </Button>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_330px]">
        <OpsMap incidents={incidents} hrefBase="/volunteer/incidents" height="640px" />

        <aside className="panel flex flex-col overflow-hidden">
          <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
            <div>
              <h2 className="text-[13px] font-semibold">Nearest open</h2>
              <p className="mt-0.5 text-[10px] text-muted-foreground">
                {volunteer?.latitude != null ? "By straight-line distance" : "Newest first — no base location"}
              </p>
            </div>
            <Navigation className="size-4 text-muted-foreground" aria-hidden />
          </div>

          {ranked.length > 0 ? (
            <ul className="divide-y divide-white/[0.05]">
              {ranked.map(({ incident, km }) => (
                <li key={incident.id}>
                  <Link
                    href={`/volunteer/incidents/${incident.id}`}
                    className="block px-4 py-3 transition-colors hover:bg-white/[0.03]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <SeverityBadge severity={incident.severity} size="sm" />
                      {km != null ? (
                        <span className="font-mono text-[10px] text-[#98a4ae]">{formatDistance(km)}</span>
                      ) : (
                        <span className="font-mono text-[9.5px] text-muted-foreground">{incident.ref}</span>
                      )}
                    </div>
                    <p className="mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-snug">{incident.title}</p>
                    <p className="mt-1 flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
                      <span className="truncate">{incident.address || "Location pending"}</span>
                      <span className="shrink-0">{formatRelative(incident.updatedAt)}</span>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-4 text-[12px] text-muted-foreground">Nothing open on the board right now.</p>
          )}

          <div className="mt-auto border-t border-white/[0.07] p-3">
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/volunteer/incidents">
                See every report
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>
        </aside>
      </div>

      <p className="text-[10.5px] text-muted-foreground">
        Distances are straight-line estimates from your saved base, not driving routes — always confirm access
        before moving.
      </p>
    </div>
  )
}
