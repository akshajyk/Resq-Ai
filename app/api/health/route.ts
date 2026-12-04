import { NextResponse } from "next/server"
import { isDemoMode, isSupabaseConfigured } from "@/lib/env"
import { isGroqConfigured } from "@/lib/ai/triage"

export const dynamic = "force-dynamic"

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "resq",
    version: "2.0.0",
    mode: isDemoMode() ? "demo" : "cloud",
    supabase: isSupabaseConfigured(),
    groq: isGroqConfigured(),
    time: new Date().toISOString(),
  })
}
