"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"

export function RerunTriageButton({ incidentId }: { incidentId: string }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)

  async function run() {
    setBusy(true)
    try {
      const response = await fetch(`/api/incidents/${incidentId}/triage`, { method: "POST" })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Triage could not be refreshed.")
      toast.success("Triage refreshed")
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Triage could not be refreshed.")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Button variant="ghost" size="sm" onClick={run} disabled={busy} className="-mr-1 h-7 px-2 text-[10.5px]">
      <Sparkles aria-hidden />
      {busy ? "Refining…" : "Re-run"}
    </Button>
  )
}
