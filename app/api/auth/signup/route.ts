import { NextResponse, type NextRequest } from "next/server"
import { signupSchema } from "@/lib/types"
import { apiError, assertSameOrigin, tooManyRequests } from "@/lib/api"
import { clientKey, rateLimit } from "@/lib/rate-limit"
import { isDemoMode } from "@/lib/env"
import { demoSignup } from "@/lib/data/demo-store"
import { setDemoSession } from "@/lib/auth/session"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request)
    const limit = rateLimit(clientKey(request, "signup"), 5, 60 * 60_000)
    if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds, "Too many sign-ups from this network. Try again later.")

    const payload = signupSchema.parse(await request.json())

    if (isDemoMode()) {
      const user = await demoSignup(payload)
      await setDemoSession(user)
      return NextResponse.json({ user, mode: "demo", needsConfirmation: false }, { status: 201 })
    }

    const supabase = await createServerSupabase()
    const { data, error } = await supabase.auth.signUp({
      email: payload.email,
      password: payload.password,
      options: {
        data: {
          full_name: payload.fullName,
          phone: payload.phone ?? null,
          skills: payload.skills,
          latitude: payload.latitude ?? null,
          longitude: payload.longitude ?? null,
        },
      },
    })
    if (error) throw error

    return NextResponse.json(
      {
        user: data.user
          ? { id: data.user.id, email: payload.email, name: payload.fullName, role: "volunteer" }
          : null,
        mode: "cloud",
        needsConfirmation: !data.session,
      },
      { status: 201 },
    )
  } catch (error) {
    return apiError(error)
  }
}
