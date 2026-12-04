import { NextResponse } from "next/server"
import { clearSessionCookie } from "@/lib/auth/session"
import { isDemoMode } from "@/lib/env"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

export const dynamic = "force-dynamic"

export async function POST() {
  if (isDemoMode()) {
    await clearSessionCookie()
  } else {
    const supabase = await createServerSupabase()
    await supabase.auth.signOut()
  }
  return NextResponse.json({ ok: true })
}
