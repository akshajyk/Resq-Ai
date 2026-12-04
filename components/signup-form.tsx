"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Check, Eye, EyeOff, LocateFixed, Loader2, UserPlus } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { SKILLS } from "@/lib/types"
import { cn } from "@/lib/utils"

const fieldClass =
  "h-11 w-full rounded-lg border border-border bg-[#0d1114] px-3 text-[13.5px] text-foreground placeholder:text-[#68747f] outline-none transition-colors focus:border-primary/60"
const labelClass = "mb-1.5 block font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground"

export function SignupForm() {
  const router = useRouter()
  const [fullName, setFullName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [skills, setSkills] = useState<string[]>([])
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggleSkill(skill: string) {
    setSkills((current) =>
      current.includes(skill) ? current.filter((item) => item !== skill) : [...current, skill],
    )
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      toast.error("This browser does not support location sharing.")
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoords({
          latitude: Number(position.coords.latitude.toFixed(6)),
          longitude: Number(position.coords.longitude.toFixed(6)),
        })
        setLocating(false)
        toast.success("Base location saved for this sign-up")
      },
      () => {
        setLocating(false)
        toast.error("Could not get your location. You can skip this.")
      },
      { enableHighAccuracy: true, timeout: 10_000, maximumAge: 60_000 },
    )
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (fullName.trim().length < 2) return setError("Enter your full name.")
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.")
    if (password.length < 8) return setError("Use at least 8 characters for your password.")

    setBusy(true)
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          password,
          skills,
          latitude: coords?.latitude ?? null,
          longitude: coords?.longitude ?? null,
        }),
      })
      const payload = (await response.json()) as {
        error?: string
        needsConfirmation?: boolean
        mode?: string
      }
      if (!response.ok) throw new Error(payload.error || "Could not create the account.")

      if (payload.needsConfirmation) {
        toast.success("Account created. Confirm your email, then sign in.")
        router.push("/login")
        return
      }

      toast.success("Welcome to the response team")
      router.push("/volunteer")
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the account.")
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-5" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="fullName" className={labelClass}>
            Full name
          </label>
          <input
            id="fullName"
            value={fullName}
            onChange={(event) => setFullName(event.target.value.slice(0, 80))}
            placeholder="Jordan Alvarez"
            autoComplete="name"
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="signup-email" className={labelClass}>
            Email
          </label>
          <input
            id="signup-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.org"
            autoComplete="email"
            className={fieldClass}
          />
        </div>

        <div>
          <label htmlFor="phone" className={labelClass}>
            Phone (optional)
          </label>
          <input
            id="phone"
            type="tel"
            value={phone}
            onChange={(event) => setPhone(event.target.value.slice(0, 40))}
            placeholder="+1 415 555 0100"
            autoComplete="tel"
            className={fieldClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="signup-password" className={labelClass}>
            Password
          </label>
          <div className="relative">
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="At least 8 characters"
              autoComplete="new-password"
              className={cn(fieldClass, "pr-10")}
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
      </div>

      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={labelClass}>Skills you can bring</span>
          <span className="tabular text-[10px] text-muted-foreground">{skills.length} selected</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {SKILLS.map((skill) => {
            const active = skills.includes(skill)
            return (
              <button
                key={skill}
                type="button"
                onClick={() => toggleSkill(skill)}
                aria-pressed={active}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] transition-colors",
                  active
                    ? "border-primary/45 bg-primary/10 text-[#ffd0c4]"
                    : "border-white/10 bg-white/[0.02] text-muted-foreground hover:border-white/20 hover:text-foreground",
                )}
              >
                {active && <Check className="size-3" aria-hidden />}
                {skill}
              </button>
            )
          })}
        </div>
      </div>

      <div className="rounded-lg border border-white/[0.07] bg-white/[0.015] px-3 py-2.5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[11.5px] text-foreground">Base location</p>
            <p className="text-[10px] text-muted-foreground">Used to surface nearby incidents. Optional.</p>
          </div>
          {coords ? (
            <button
              type="button"
              onClick={() => setCoords(null)}
              className="rounded-md border border-success/25 bg-success/10 px-2 py-1 text-[10px] text-[#a9e8c9]"
            >
              Added · clear
            </button>
          ) : (
            <button
              type="button"
              onClick={locate}
              disabled={locating}
              className="flex items-center gap-1.5 rounded-md border border-border px-2.5 py-1.5 text-[10.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              {locating ? <Loader2 className="size-3 animate-spin" /> : <LocateFixed className="size-3" />}
              {locating ? "Locating…" : "Use location"}
            </button>
          )}
        </div>
      </div>

      {error && (
        <p className="rounded-lg border border-destructive/30 bg-destructive/[0.08] px-3 py-2 text-[11.5px] text-[#ffb4b5]">
          {error}
        </p>
      )}

      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {busy ? <Loader2 className="animate-spin" aria-hidden /> : <UserPlus aria-hidden />}
        {busy ? "Creating account…" : "Join the response team"}
      </Button>

      <p className="text-[10.5px] leading-relaxed text-muted-foreground">
        Respond only within your training and physical ability. ResQ is coordination software, not a dispatch
        authority or a substitute for emergency services.
      </p>

      <p className="text-center text-[12px] text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  )
}
