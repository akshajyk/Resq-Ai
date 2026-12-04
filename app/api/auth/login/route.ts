import { NextResponse, type NextRequest } from "next/server"
import { loginSchema } from "@/lib/types"
import { apiError, assertSameOrigin, tooManyRequests } from "@/lib/api"
import { clientKey, rateLimit } from "@/lib/rate-limit"
import { isAdminEmail, isDemoMode } from "@/lib/env"
import { demoLogin } from "@/lib/data/demo-store"
import { setDemoSession } from "@/lib/auth/session"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function POST(request: NextRequest) {
  try {
    assertSameOrigin(request)
    const limit = rateLimit(clientKey(request, "login"), 12, 5 * 60_000)
    if (!limit.ok) return tooManyRequests(limit.retryAfterSeconds, "Too many sign-in attempts. Wait a few minutes.")

    const { email, password } = loginSchema.parse(await request.json())

    if (isDemoMode()) {
      const user = await demoLogin(email, password)
      if (!user) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 })
      await setDemoSession(user)
      return NextResponse.json({ user, mode: "demo" })
    }

    const supabase = await createServerSupabase()
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error || !data.user) {
      return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, full_name")
      .eq("id", data.user.id)
      .maybeSingle()

    const role = profile?.role === "admin" || isAdminEmail(data.user.email) ? "admin" : "volunteer"
    const user = {
      id: data.user.id,
      email: data.user.email ?? email,
      name: profile?.full_name || (data.user.user_metadata?.full_name as string) || email,
      role,
    }
    return NextResponse.json({ user, mode: "cloud" })
  } catch (error) {
    return apiError(error)
  }
}
