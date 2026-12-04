"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowRight, Eye, EyeOff, Loader2, LockKeyhole, Mail, ShieldCheck } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

interface DemoAccount {
  label: string
  email: string
  password: string
  detail: string
}

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-[#0d1114] pl-10 pr-10 text-[13.5px] text-foreground placeholder:text-[#68747f] outline-none transition-colors focus:border-primary/60"

export function LoginForm({
  nextPath,
  demo,
  accounts,
}: {
  nextPath?: string
  demo: boolean
  accounts: DemoAccount[]
}) {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      })
      const payload = (await response.json()) as {
        user?: { name: string; role: "volunteer" | "admin" }
        error?: string
      }
      if (!response.ok || !payload.user) throw new Error(payload.error || "Sign-in failed.")

      const fallback = payload.user.role === "admin" ? "/admin" : "/volunteer"
      const target = nextPath && nextPath.startsWith("/") ? nextPath : fallback
      toast.success(`Signed in as ${payload.user.name}`)
      router.push(target)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.")
      setBusy(false)
    }
  }

  return (
    <div className="w-full max-w-[420px]">
      <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Responder access</p>
      <h1 className="mt-3 text-[clamp(1.8rem,3.4vw,2.4rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
        Sign in to the board.
      </h1>
      <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
        Volunteers claim and update incidents. Admins manage the full record.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <div>
          <label htmlFor="email" className="mb-1.5 block font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#68747f]" aria-hidden />
            <input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.org"
              className={fieldClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
            Password
          </label>
          <div className="relative">
            <LockKeyhole className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-[#68747f]" aria-hidden />
            <input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="••••••••"
              className={fieldClass}
            />
            <button
              type="button"
              onClick={() => setShowPassword((value) => !value)}
              className="absolute right-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground hover:text-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </div>

        {error && (
          <p className="rounded-lg border border-destructive/30 bg-destructive/[0.08] px-3 py-2 text-[11.5px] text-[#ffb4b5]">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="w-full" disabled={busy}>
          {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {busy ? "Signing in…" : "Sign in"}
          {!busy && <ArrowRight aria-hidden />}
        </Button>
      </form>

      {demo && accounts.length > 0 && (
        <div className="mt-6 rounded-xl border border-accent/25 bg-accent/[0.05] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#FFD97A]">
              <ShieldCheck className="size-3.5" aria-hidden />
              Demo workspace
            </p>
            <span className="font-mono text-[9px] text-[#9a8a5b]">local data</span>
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-[#c9b98c]">
            Supabase is not configured, so these seeded accounts work immediately.
          </p>
          <div className="mt-3 grid gap-2">
            {accounts.map((account) => (
              <button
                key={account.email}
                type="button"
                onClick={() => {
                  setEmail(account.email)
                  setPassword(account.password)
                  setError(null)
                }}
                className="flex items-center justify-between gap-3 rounded-lg border border-accent/20 bg-black/20 px-3 py-2 text-left transition-colors hover:border-accent/40 hover:bg-black/30"
              >
                <span>
                  <span className="block text-[11.5px] font-medium text-[#f4f6f8]">{account.label}</span>
                  <span className="block font-mono text-[9.5px] text-[#9a8a5b]">{account.email}</span>
                </span>
                <span className="flex items-center gap-1.5 font-mono text-[9.5px] text-[#c9b98c]">
                  Fill
                  <ArrowRight className="size-3" aria-hidden />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      <p className="mt-6 text-center text-[12px] text-muted-foreground">
        New responder?{" "}
        <Link href="/signup" className="font-medium text-primary hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  )
}
