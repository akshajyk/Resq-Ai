import { NextResponse, type NextRequest } from "next/server"
import { getStore } from "@/lib/data"
import { updateIncidentSchema } from "@/lib/types"
import { apiError, publicIncident, requireApiUser } from "@/lib/api"
import { getCurrentUser } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const [user, incident] = await Promise.all([getCurrentUser(), getStore().getIncident(id)])
    if (!incident) return NextResponse.json({ error: "Incident not found." }, { status: 404 })
    return NextResponse.json({ incident: user ? incident : publicIncident(incident) })
  } catch (error) {
    return apiError(error)
  }
}

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await requireApiUser(["admin"])
    const patch = updateIncidentSchema.parse(await request.json())
    const incident = await getStore().updateIncident(id, patch, user)
    if (!incident) return NextResponse.json({ error: "Incident not found." }, { status: 404 })
    return NextResponse.json({ incident })
  } catch (error) {
    return apiError(error)
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await requireApiUser(["admin"])
    const deleted = await getStore().deleteIncident(id, user)
    if (!deleted) return NextResponse.json({ error: "Incident not found." }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
