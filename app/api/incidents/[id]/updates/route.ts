import { NextResponse, type NextRequest } from "next/server"
import { getStore } from "@/lib/data"
import { createUpdateSchema } from "@/lib/types"
import { apiError, requireApiUser } from "@/lib/api"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const user = await requireApiUser(["volunteer", "admin"])
    const input = createUpdateSchema.parse(await request.json())
    const update = await getStore().addUpdate(id, input, user)
    if (!update) return NextResponse.json({ error: "Incident not found." }, { status: 404 })
    return NextResponse.json({ update }, { status: 201 })
  } catch (error) {
    return apiError(error)
  }
}
