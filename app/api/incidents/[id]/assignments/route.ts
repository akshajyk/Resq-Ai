import { NextResponse, type NextRequest } from "next/server"
import { getStore } from "@/lib/data"
import { apiError, requireApiUser } from "@/lib/api"
import { clientKey, rateLimit } from "@/lib/rate-limit"
import { tooManyRequests } from "@/lib/api"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await requireApiUser(["volunteer", "admin"])
    const limit = rateLimit(clientKey(request, `claim:${user.id}`), 20, 60_000)
    if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds, "Slow down before claiming another incident.")

    const assignment = await getStore().claimIncident(id, user)
    return NextResponse.json({ assignment }, { status: 201 })
  } catch (error) {
    return apiError(error)
  }
}
