"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Loader2, Power } from "lucide-react"
import { toast } from "sonner"

export function AvailabilityToggle({
  userId,
  available,
}: {
  userId: string
  available: boolean
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [value, setValue] = useState(available)

  async function toggle() {
    const next = !value
    setBusy(true)
    setValue(next)
    try {
      const response = await fetch(`/api/volunteers/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ available: next }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not update availability.")
      toast.success(next ? "You are marked available" : "You are off duty")
      router.refresh()
    } catch (error) {
      setValue(!next)
      toast.error(error instanceof Error ? error.message : "Could not update availability.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="panel p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">Duty status</p>
          <p className="mt-1 text-[13px] font-medium">{value ? "Available for dispatch" : "Off duty"}</p>
          <p className="mt-0.5 text-[10.5px] text-muted-foreground">
            {value ? "You appear in the responders-on-call count." : "You stay on the roster but are not counted on call."}
          </p>
        </div>
        <button
          type="button"
          onClick={toggle}
          disabled={busy}
          aria-pressed={value}
          aria-label="Toggle availability"
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${
            value ? "border-success/40 bg-success/20" : "border-white/15 bg-white/[0.05]"
          }`}
        >
          <span
            className={`grid size-5 place-items-center rounded-full bg-[#0b0e11] transition-transform ${
              value ? "translate-x-6 text-success" : "translate-x-1 text-muted-foreground"
            }`}
          >
            {busy ? <Loader2 className="size-3 animate-spin" /> : <Power className="size-3" />}
          </span>
        </button>
      </div>
    </div>
  )
}
