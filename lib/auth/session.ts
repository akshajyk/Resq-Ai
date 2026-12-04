import { createHmac, timingSafeEqual } from "node:crypto"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import type { Role, SessionUser } from "@/lib/types"
import { isAdminEmail, isDemoMode } from "@/lib/env"
import { createClient as createServerSupabase } from "@/lib/supabase/server"

const COOKIE_NAME = "resq_session"
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7

interface SessionPayload extends SessionUser {
  exp: number
}

function secret() {
  return process.env.AUTH_SECRET || "resq-local-development-secret-change-me"
}

function sign(value: string) {
  return createHmac("sha256", secret()).update(value).digest("base64url")
}

export function createSessionToken(user: SessionUser) {
  const payload: SessionPayload = {
    ...user,
    exp: Math.floor(Date.now() / 1000) + MAX_AGE_SECONDS,
  }
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url")
  return `${body}.${sign(body)}`
}

export function verifySessionToken(token: string | undefined | null): SessionUser | null {
  if (!token) return null
  const [body, signature] = token.split(".")
  if (!body || !signature) return null

  const expected = sign(body)
  const a = Buffer.from(signature)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString()) as SessionPayload
    if (!payload?.id || !payload?.email || !payload?.role) return null
    if (payload.exp * 1000 < Date.now()) return null
    return { id: payload.id, email: payload.email, name: payload.name, role: payload.role }
  } catch {
    return null
  }
}

export async function setDemoSession(user: SessionUser) {
  const store = await cookies()
  store.set(COOKIE_NAME, createSessionToken(user), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  })
}

export async function clearSessionCookie() {
  const store = await cookies()
  store.delete(COOKIE_NAME)
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  if (isDemoMode()) {
    const store = await cookies()
    return verifySessionToken(store.get(COOKIE_NAME)?.value)
  }

  const supabase = await createServerSupabase()
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()
  if (error || !user) return null

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .maybeSingle()

  const role: Role =
    profile?.role === "admin" || isAdminEmail(user.email) ? "admin" : "volunteer"

  return {
    id: user.id,
    email: user.email ?? "",
    name: profile?.full_name || (user.user_metadata?.full_name as string) || user.email || "Responder",
    role,
  }
}

export async function requireUser(roles?: Role[]): Promise<SessionUser> {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  if (roles && !roles.includes(user.role)) redirect("/unauthorized")
  return user
}

export function safeNextPath(value: string | null | undefined, fallback: string) {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return fallback
  return value
}
