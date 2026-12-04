import { NextResponse } from "next/server"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"
import { apiError } from "@/lib/api"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    const store = getStore()
    const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
    return NextResponse.json({ stats: computeStats(incidents, volunteers) })
  } catch (error) {
    return apiError(error)
  }
}
