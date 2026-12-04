"use client"

import { useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { CheckCircle2, LogIn, Radio, UserPlus, XCircle } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { StatusBadge } from "@/components/status-badge"
import { ASSIGNMENT_META } from "@/lib/constants"
import type { Assignment, AssignmentStatus, IncidentStatus, SessionUser } from "@/lib/types"
import { cn } from "@/lib/utils"

const FLOW: { value: AssignmentStatus; label: string }[] = [
  { value: "assigned", label: "Assigned" },
  { value: "en_route", label: "En route" },
  { value: "on_scene", label: "On scene" },
  { value: "resolved", label: "Resolved" },
]

export function AssignmentControls({
  incidentId,
  incidentStatus,
  assignment,
  user,
  nextPath,
}: {
  incidentId: string
  incidentStatus: IncidentStatus
  assignment: Assignment | undefined
  user: SessionUser | null
  nextPath: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)

  async function claim() {
    setBusy("claim")
    try {
      const response = await fetch(`/api/incidents/${incidentId}/assignments`, { method: "POST" })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not claim this incident.")
      toast.success("You are on this incident")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not claim this incident.")
    } finally {
      setBusy(null)
    }
  }

  async function setStatus(status: AssignmentStatus) {
    if (!assignment) return
    setBusy(status)
    try {
      const response = await fetch(`/api/assignments/${assignment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not update your assignment.")
      toast.success(`Marked ${ASSIGNMENT_META[status].label.toLowerCase()}`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update your assignment.")
    } finally {
      setBusy(null)
    }
  }

  async function release() {
    if (!assignment) return
    setBusy("release")
    try {
      const response = await fetch(`/api/assignments/${assignment.id}`, { method: "DELETE" })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not release your assignment.")
      toast.success("Assignment released")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not release your assignment.")
    } finally {
      setBusy(null)
    }
  }

  if (!user) {
    return (
      <div className="panel p-4 sm:p-5">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">Respond</p>
        <h3 className="mt-2 text-[15px] font-semibold">Join this response</h3>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
          Sign in to claim the incident, update your status, and post field notes.
        </p>
        <div className="mt-4 flex flex-col gap-2">
          <Button asChild>
            <Link href={`/login?next=${encodeURIComponent(nextPath)}`}>
              <LogIn aria-hidden />
              Sign in to respond
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/signup">
              <UserPlus aria-hidden />
              Join as a responder
            </Link>
          </Button>
        </div>
      </div>
    )
  }

  if (incidentStatus === "resolved" && !assignment) {
    return (
      <div className="panel p-4 sm:p-5">
        <div className="flex items-center gap-2 text-[#7BEBB6]">
          <CheckCircle2 className="size-4.5" aria-hidden />
          <h3 className="text-[14px] font-semibold">Incident resolved</h3>
        </div>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
          This record is closed to new assignments. The timeline and full log remain public.
        </p>
      </div>
    )
  }

  if (!assignment) {
    return (
      <div className="panel p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">Respond</p>
          <span className="flex items-center gap-1.5 text-[10.5px] text-muted-foreground">
            <Radio className="size-3 text-success" aria-hidden />
            {incidentStatus === "open" ? "Unclaimed" : "Needs more hands"}
          </span>
        </div>
        <h3 className="mt-2 text-[15px] font-semibold">Claim this incident</h3>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted-foreground">
          Claiming puts your name on the board and unlocks assignment status plus field updates.
        </p>
        <Button className="mt-4 w-full" onClick={claim} disabled={busy !== null}>
          {busy === "claim" ? "Claiming…" : "Claim incident"}
        </Button>
      </div>
    )
  }

  return (
    <div className="panel p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">Your assignment</p>
        <StatusBadge status={assignment.status} />
      </div>

      <div className="mt-4 space-y-1.5">
        {FLOW.map((step, index) => {
          const active = assignment.status === step.value
          const done =
            FLOW.findIndex((item) => item.value === assignment.status) > index && assignment.status !== "resolved"
          return (
            <button
              key={step.value}
              type="button"
              onClick={() => setStatus(step.value)}
              disabled={busy !== null || active}
              className={cn(
                "flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[12.5px] transition-colors",
                active
                  ? "border-white/20 bg-white/[0.08] text-foreground"
                  : "border-white/[0.06] text-muted-foreground hover:border-white/15 hover:bg-white/[0.04] hover:text-foreground",
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "grid size-5 place-items-center rounded-full border text-[9px]",
                    active
                      ? "border-primary/50 bg-primary/15 text-primary"
                      : done
                        ? "border-success/40 bg-success/10 text-success"
                        : "border-white/15 text-[#7d8a96]",
                  )}
                >
                  {done ? <CheckCircle2 className="size-3" aria-hidden /> : index + 1}
                </span>
                {step.label}
              </span>
              {busy === step.value && <span className="text-[10px] text-primary">saving…</span>}
              {active && <span className="size-1.5 rounded-full bg-primary" aria-hidden />}
            </button>
          )
        })}
      </div>

      <button
        type="button"
        onClick={release}
        disabled={busy !== null}
        className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-transparent py-2 text-[11.5px] text-muted-foreground transition-colors hover:border-destructive/25 hover:bg-destructive/10 hover:text-[#ff9a9b]"
      >
        <XCircle className="size-3.5" aria-hidden />
        {busy === "release" ? "Releasing…" : "Release assignment"}
      </button>
    </div>
  )
}
