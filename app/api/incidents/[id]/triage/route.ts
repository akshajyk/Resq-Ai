import { NextResponse, type NextRequest } from "next/server"
import { getStore } from "@/lib/data"
import { refineWithGroq } from "@/lib/ai/triage"
import { apiError, requireApiUser, tooManyRequests } from "@/lib/api"
import { clientKey, rateLimit } from "@/lib/rate-limit"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await requireApiUser(["volunteer", "admin"])
    const limit = rateLimit(clientKey(request, `triage:${user.id}`), 6, 5 * 60_000)
    if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds, "Triage was just refreshed. Try again shortly.")

    const store = getStore()
    const incident = await store.getIncident(id)
    if (!incident) return NextResponse.json({ error: "Incident not found." }, { status: 404 })

    const triage = await refineWithGroq({
      description: incident.description,
      type: incident.type,
      address: incident.address,
      peopleAffected: incident.peopleAffected,
    })
    const updated = await store.setTriage(id, triage, user)
    return NextResponse.json({ incident: updated })
  } catch (error) {
    return apiError(error)
  }
}
