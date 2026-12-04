import { SEVERITIES, type DailyPoint, type Incident, type Severity, type Stats, type Volunteer } from "@/lib/types"

const DAY = 86_400_000

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

export function computeStats(incidents: Incident[], volunteers: Volunteer[]): Stats {
  const now = Date.now()
  const openIncidents = incidents.filter((incident) => incident.status !== "resolved")

  const bySeverity = Object.fromEntries(SEVERITIES.map((severity) => [severity, 0])) as Record<Severity, number>
  const byType: Record<string, number> = {}

  for (const incident of openIncidents) {
    bySeverity[incident.severity] += 1
    byType[incident.type] = (byType[incident.type] ?? 0) + 1
  }

  const responseSamples = incidents
    .map((incident) => {
      const firstAssignment = [...incident.assignments].sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0]
      if (!firstAssignment) return null
      const minutes = (new Date(firstAssignment.createdAt).getTime() - new Date(incident.createdAt).getTime()) / 60_000
      return minutes >= 0 && minutes < 60 * 24 ? minutes : null
    })
    .filter((value): value is number => value !== null)

  const resolved24h = incidents.filter(
    (incident) =>
      incident.status === "resolved" &&
      incident.resolvedAt !== null &&
      now - new Date(incident.resolvedAt).getTime() <= DAY,
  ).length

  const last7Days: DailyPoint[] = []
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(now - offset * DAY)
    const key = dayKey(date)
    last7Days.push({
      day: key,
      reported: incidents.filter((incident) => dayKey(new Date(incident.createdAt)) === key).length,
      resolved: incidents.filter(
        (incident) => incident.resolvedAt !== null && dayKey(new Date(incident.resolvedAt)) === key,
      ).length,
    })
  }

  return {
    total: incidents.length,
    open: openIncidents.length,
    criticalOpen: openIncidents.filter((incident) => incident.severity === "critical").length,
    resolved24h,
    avgResponseMinutes:
      responseSamples.length > 0
        ? Math.round(responseSamples.reduce((sum, value) => sum + value, 0) / responseSamples.length)
        : null,
    volunteers: volunteers.length,
    availableVolunteers: volunteers.filter((volunteer) => volunteer.available).length,
    bySeverity,
    byType,
    last7Days,
    updatedAt: new Date(now).toISOString(),
  }
}

export function statSeries(stats: Stats) {
  return SEVERITIES.map((severity) => ({
    severity,
    label: severity.charAt(0).toUpperCase() + severity.slice(1),
    count: stats.bySeverity[severity],
  }))
}

export function typeSeries(stats: Stats) {
  return Object.entries(stats.byType)
    .map(([type, count]) => ({ type, count }))
    .sort((a, b) => b.count - a.count)
}
