import { NextResponse } from "next/server"
import { getStore } from "@/lib/data"
import { apiError, requireApiUser } from "@/lib/api"

export const dynamic = "force-dynamic"

export async function GET() {
  try {
    await requireApiUser(["volunteer", "admin"])
    const volunteers = await getStore().listVolunteers()
    return NextResponse.json({ volunteers })
  } catch (error) {
    return apiError(error)
  }
}
