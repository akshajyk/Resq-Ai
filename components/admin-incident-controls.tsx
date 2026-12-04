"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Trash2 } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { SEVERITIES, INCIDENT_STATUSES, type Incident, type IncidentStatus, type Severity } from "@/lib/types"
import { SEVERITY_META, STATUS_META } from "@/lib/constants"

const selectClass =
  "h-9 w-full rounded-md border border-border bg-[#101418] px-2 text-[12px] text-foreground outline-none focus:border-primary/60"

export function AdminIncidentControls({
  incident,
  afterDelete = "/admin/incidents",
}: {
  incident: Pick<Incident, "id" | "ref" | "severity" | "status">
  afterDelete?: string
}) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [confirming, setConfirming] = useState(false)

  async function patch(payload: { severity?: Severity; status?: IncidentStatus }) {
    setBusy(true)
    try {
      const response = await fetch(`/api/incidents/${incident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(data.error || "Could not update the incident.")
      toast.success(`${incident.ref} updated`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update the incident.")
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    setBusy(true)
    try {
      const response = await fetch(`/api/incidents/${incident.id}`, { method: "DELETE" })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(data.error || "Could not delete the incident.")
      toast.success(`${incident.ref} deleted`)
      router.push(afterDelete)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete the incident.")
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <div className="panel border-destructive/20 p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-destructive">Admin only</p>
        <span className="font-mono text-[9.5px] text-muted-foreground">{incident.ref}</span>
      </div>
      <h3 className="mt-2 text-[14px] font-semibold">Incident controls</h3>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="mb-1.5 block text-[10.5px] text-muted-foreground">Severity</span>
          <select
            value={incident.severity}
            disabled={busy}
            onChange={(event) => patch({ severity: event.target.value as Severity })}
            className={selectClass}
            style={{ color: SEVERITY_META[incident.severity].text }}
          >
            {SEVERITIES.map((severity) => (
              <option key={severity} value={severity}>
                {SEVERITY_META[severity].label}
              </option>
            ))}
          </select>
        </label>

        <label className="block">
          <span className="mb-1.5 block text-[10.5px] text-muted-foreground">Status</span>
          <select
            value={incident.status}
            disabled={busy}
            onChange={(event) => patch({ status: event.target.value as IncidentStatus })}
            className={selectClass}
            style={{ color: STATUS_META[incident.status].text }}
          >
            {INCIDENT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_META[status].label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="mt-4 border-t border-white/[0.06] pt-3">
        {confirming ? (
          <div className="flex gap-2">
            <Button variant="destructive" size="sm" onClick={remove} disabled={busy} className="flex-1">
              {busy ? "Deleting…" : "Confirm delete"}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)} disabled={busy}>
              Cancel
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground transition-colors hover:text-[#ff9a9b]"
          >
            <Trash2 className="size-3.5" aria-hidden />
            Delete this incident
          </button>
        )}
      </div>
    </div>
  )
}
