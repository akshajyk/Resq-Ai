import { after, NextResponse, type NextRequest } from "next/server"
import { getStore } from "@/lib/data"
import { heuristicTriage, isGroqConfigured, refineWithGroq } from "@/lib/ai/triage"
import { decodeImageDataUrl } from "@/lib/images"
import { createIncidentSchema } from "@/lib/types"
import { apiError, publicIncident, tooManyRequests } from "@/lib/api"
import { clientKey, rateLimit } from "@/lib/rate-limit"
import { isDemoMode } from "@/lib/env"
import { getCurrentUser } from "@/lib/auth/session"
import { uploadIncidentImage } from "@/lib/supabase/storage"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const [user, incidents] = await Promise.all([getCurrentUser(), getStore().listIncidents()])
    return NextResponse.json({ incidents: user ? incidents : incidents.map(publicIncident) })
  } catch (error) {
    return apiError(error)
  }
}

export async function POST(request: NextRequest) {
  try {
    const limit = rateLimit(clientKey(request, "report"), 8, 10 * 60_000)
    if (!limit.ok) {
      return tooManyRequests(limit.retryAfterSeconds, "Too many reports from this network. Wait a few minutes and try again.")
    }

    const payload = createIncidentSchema.parse(await request.json())

    let imageUrl: string | null = null
    if (payload.imageDataUrl) {
      const decoded = decodeImageDataUrl(payload.imageDataUrl)
      if (!decoded) {
        return NextResponse.json({ error: "Photos must be JPEG, PNG or WebP and under 2.5 MB." }, { status: 422 })
      }
      imageUrl = isDemoMode() ? payload.imageDataUrl : await uploadIncidentImage(decoded)
    }

    const triage = heuristicTriage({
      description: payload.description,
      type: payload.type,
      address: payload.address,
    })

    const store = getStore()
    const incident = await store.createIncident({
      title: payload.title,
      description: payload.description,
      type: payload.type,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      address: payload.address ?? null,
      peopleAffected: payload.peopleAffected ?? 0,
      reporterName: payload.reporterName ?? null,
      reporterContact: payload.reporterContact ?? null,
      imageUrl,
      triage,
    })

    if (isGroqConfigured()) {
      after(async () => {
        try {
          const refined = await refineWithGroq({
            description: payload.description,
            type: payload.type,
            address: payload.address,
            peopleAffected: payload.peopleAffected,
          })
          if (refined.provider === "groq") {
            await store.setTriage(incident.id, refined, null)
          }
        } catch (error) {
          console.error("[resq] background triage failed:", error)
        }
      })
    }

    return NextResponse.json(
      { incident, mode: isDemoMode() ? "demo" : "cloud" },
      { status: 201 },
    )
  } catch (error) {
    return apiError(error)
  }
}
