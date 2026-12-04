import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { IncidentRecord } from "@/components/incident-record"
import { getStore } from "@/lib/data"
import { getCurrentUser } from "@/lib/auth/session"
import { truncate } from "@/lib/format"

export const dynamic = "force-dynamic"

type PageProps = { params: Promise<{ id: string }> }

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params
  const incident = await getStore().getIncident(id)
  if (!incident) return { title: "Incident not found" }
  return {
    title: `${incident.ref} · ${incident.title}`,
    description: truncate(incident.description, 160),
    openGraph: {
      title: `${incident.ref} · ${incident.title}`,
      description: truncate(incident.description, 160),
    },
    robots: { index: false },
  }
}

export default async function IncidentDetailPage({ params }: PageProps) {
  const { id } = await params
  const store = getStore()
  const [incident, user] = await Promise.all([store.getIncident(id), getCurrentUser()])
  if (!incident) notFound()

  return <IncidentRecord incident={incident} user={user} backHref="/incidents" backLabel="Incident board" />
}
