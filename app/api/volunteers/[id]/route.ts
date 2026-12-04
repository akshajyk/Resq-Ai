import { NextResponse, type NextRequest } from "next/server"
import { z } from "zod"
import { getStore } from "@/lib/data"
import { apiError, assertSameOrigin, requireApiUser } from "@/lib/api"

export const dynamic = "force-dynamic"

const schema = z.object({ available: z.boolean() })

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(request)
    const { id } = await params
    const user = await requireApiUser(["volunteer", "admin"])
    const { available } = schema.parse(await request.json())
    await getStore().setAvailability(id, available, user)
    return NextResponse.json({ ok: true })
  } catch (error) {
    return apiError(error)
  }
}
