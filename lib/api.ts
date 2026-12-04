import { NextResponse } from "next/server"
import { ZodError } from "zod"
import { getCurrentUser } from "@/lib/auth/session"
import type { Incident, Role, SessionUser } from "@/lib/types"

export class ApiError extends Error {
  status: number

  constructor(message: string, status = 400) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

export async function requireApiUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) throw new ApiError("Sign in to continue.", 401)
  if (roles && !roles.includes(user.role)) throw new ApiError("You do not have access to this action.", 403)
  return user
}

export function publicIncident(incident: Incident): Incident {
  return incident.reporterContact ? { ...incident, reporterContact: null } : incident
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  const host = request.headers.get("host")
  if (!origin || !host) return
  try {
    if (new URL(origin).host !== host) {
      throw new ApiError("Cross-origin request blocked.", 403)
    }
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError("Invalid request origin.", 403)
  }
}

export function apiError(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return NextResponse.json({ error: error.message }, { status: error.status })
  }
  if (error instanceof ZodError) {
    return NextResponse.json(
      {
        error: error.issues[0]?.message ?? "Check the highlighted fields.",
        issues: error.flatten().fieldErrors,
      },
      { status: 422 },
    )
  }
  console.error("[resq] API error:", error)
  return NextResponse.json({ error: "Something went wrong on our side. Try again." }, { status: 500 })
}

export function tooManyRequests(retryAfterSeconds: number, message: string) {
  return NextResponse.json(
    { error: message },
    { status: 429, headers: { "Retry-After": String(Math.max(1, retryAfterSeconds)) } },
  )
}
