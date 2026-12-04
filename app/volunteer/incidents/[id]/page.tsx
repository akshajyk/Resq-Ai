import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { IncidentRecord } from "@/components/incident-record"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  robots: { index: false },
}

export default async function VolunteerIncidentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireUser(["volunteer", "admin"])
  const incident = await getStore().getIncident(id)
  if (!incident) notFound()

  return (
    <IncidentRecord
      incident={incident}
      user={user}
      backHref="/volunteer/incidents"
      backLabel="Responder board"
      basePath="/volunteer/incidents"
    />
  )
}
