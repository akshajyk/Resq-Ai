import { NextResponse, type NextRequest } from "next/server"
import { getStore } from "@/lib/data"
import { assignmentStatusSchema } from "@/lib/types"
import { apiError, requireApiUser } from "@/lib/api"

export const dynamic = "force-dynamic"

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await requireApiUser(["volunteer", "admin"])
    const { status } = assignmentStatusSchema.parse(await request.json())
    const assignment = await getStore().updateAssignment(id, status, user)
    if (!assignment) return NextResponse.json({ error: "Assignment not found." }, { status: 404 })
    return NextResponse.json({ assignment })
  } catch (error) {
    return apiError(error)
  }
}

export async function DELETE(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await requireApiUser(["volunteer", "admin"])
    const released = await getStore().releaseAssignment(id, user)
    if (!released) return NextResponse.json({ error: "Assignment not found." }, { status: 404 })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
