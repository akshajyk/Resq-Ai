"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowUpRight, Check, ChevronDown, Loader2, Search, Trash2, X } from "lucide-react"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { SeverityBadge } from "@/components/severity-badge"
import { SEVERITIES, INCIDENT_STATUSES, type Incident, type IncidentStatus, type Severity } from "@/lib/types"
import { SEVERITY_META, STATUS_META } from "@/lib/constants"
import { formatRelative, truncate } from "@/lib/format"
import { cn } from "@/lib/utils"

const selectClass =
  "h-8 appearance-none rounded-md border border-white/10 bg-[#0d1114] pl-2 pr-6 text-[10.5px] outline-none transition-colors focus:border-primary/60"

export function AdminIncidentsTable({ incidents }: { incidents: Incident[] }) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [severity, setSeverity] = useState<"all" | Severity>("all")
  const [status, setStatus] = useState<"all" | IncidentStatus>("all")
  const [busyId, setBusyId] = useState<string | null>(null)
  const [confirmId, setConfirmId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return incidents.filter((incident) => {
      if (severity !== "all" && incident.severity !== severity) return false
      if (status !== "all" && incident.status !== status) return false
      if (!needle) return true
      return [incident.ref, incident.title, incident.address ?? "", incident.type, incident.reporterName ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    })
  }, [incidents, query, severity, status])

  async function patch(incident: Incident, payload: { severity?: Severity; status?: IncidentStatus }) {
    setBusyId(incident.id)
    try {
      const response = await fetch(`/api/incidents/${incident.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(data.error || "Update failed.")
      toast.success(`${incident.ref} updated`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed.")
    } finally {
      setBusyId(null)
    }
  }

  async function remove(incident: Incident) {
    setBusyId(incident.id)
    try {
      const response = await fetch(`/api/incidents/${incident.id}`, { method: "DELETE" })
      const data = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(data.error || "Delete failed.")
      toast.success(`${incident.ref} deleted`)
      setConfirmId(null)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Delete failed.")
    } finally {
      setBusyId(null)
    }
  }

  function reset() {
    setQuery("")
    setSeverity("all")
    setStatus("all")
  }

  return (
    <div>
      <div className="panel flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search ref, title, address, reporter"
            aria-label="Search incidents"
            className="h-9 w-full rounded-lg border border-border bg-[#0d1114] pl-9 pr-3 text-[12px] text-foreground placeholder:text-[#68747f] outline-none focus:border-primary/60"
          />
        </div>
        <div className="flex gap-2">
          <div className="relative">
            <select
              aria-label="Filter severity"
              value={severity}
              onChange={(event) => setSeverity(event.target.value as "all" | Severity)}
              className={cn(selectClass, "h-9 pr-7 text-[11px]")}
            >
              <option value="all">All severity</option>
              {SEVERITIES.map((item) => (
                <option key={item} value={item}>
                  {SEVERITY_META[item].label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
          </div>
          <div className="relative">
            <select
              aria-label="Filter status"
              value={status}
              onChange={(event) => setStatus(event.target.value as "all" | IncidentStatus)}
              className={cn(selectClass, "h-9 pr-7 text-[11px]")}
            >
              <option value="all">Any status</option>
              {INCIDENT_STATUSES.map((item) => (
                <option key={item} value={item}>
                  {STATUS_META[item].label}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
          </div>
          {(query || severity !== "all" || status !== "all") && (
            <Button variant="ghost" size="sm" onClick={reset} className="h-9 text-[11px]">
              <X aria-hidden />
              Reset
            </Button>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
        <span>
          Showing <span className="tabular text-foreground">{filtered.length}</span> of{" "}
          <span className="tabular">{incidents.length}</span>
        </span>
        <span className="hidden sm:inline">Severity and status edits apply immediately</span>
      </div>

      <div className="panel mt-3 overflow-x-auto">
        <table className="w-full min-w-[980px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.07] text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              <th className="px-4 py-3 font-medium">Incident</th>
              <th className="px-3 py-3 font-medium">Type</th>
              <th className="px-3 py-3 font-medium">Severity</th>
              <th className="px-3 py-3 font-medium">Status</th>
              <th className="px-3 py-3 font-medium">Crew</th>
              <th className="px-3 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((incident) => {
              const busy = busyId === incident.id
              const confirming = confirmId === incident.id
              return (
                <tr key={incident.id} id={incident.id} className="scroll-mt-24 transition-colors hover:bg-white/[0.02]">
                  <td className="max-w-[320px] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[9.5px] text-muted-foreground">{incident.ref}</span>
                      <SeverityBadge severity={incident.severity} size="sm" className="sm:hidden" />
                    </div>
                    <Link
                      href={`/admin/incidents#${incident.id}`}
                      className="mt-0.5 block truncate text-[12.5px] font-medium text-foreground hover:text-white"
                      title={incident.title}
                    >
                      {truncate(incident.title, 58)}
                    </Link>
                    <p className="truncate text-[10px] text-muted-foreground">
                      {incident.address || "No address"} · {incident.confirmations} report
                      {incident.confirmations === 1 ? "" : "s"}
                    </p>
                  </td>
                  <td className="px-3 py-3 text-[11px] text-[#c3ccd4]">{incident.type}</td>
                  <td className="px-3 py-3">
                    <div className="relative w-[106px]">
                      <select
                        aria-label={`Severity for ${incident.ref}`}
                        value={incident.severity}
                        disabled={busy}
                        onChange={(event) => patch(incident, { severity: event.target.value as Severity })}
                        className={selectClass}
                        style={{ color: SEVERITY_META[incident.severity].text }}
                      >
                        {SEVERITIES.map((item) => (
                          <option key={item} value={item}>
                            {SEVERITY_META[item].label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <div className="relative w-[106px]">
                      <select
                        aria-label={`Status for ${incident.ref}`}
                        value={incident.status}
                        disabled={busy}
                        onChange={(event) => patch(incident, { status: event.target.value as IncidentStatus })}
                        className={selectClass}
                        style={{ color: STATUS_META[incident.status].text }}
                      >
                        {INCIDENT_STATUSES.map((item) => (
                          <option key={item} value={item}>
                            {STATUS_META[item].label}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="pointer-events-none absolute right-1.5 top-1/2 size-3 -translate-y-1/2 text-muted-foreground" aria-hidden />
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className="tabular text-[11.5px] text-[#c3ccd4]">{incident.assignments.length}</span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[10.5px] text-muted-foreground">
                    {formatRelative(incident.updatedAt)}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      {busy && <Loader2 className="size-3.5 animate-spin text-primary" aria-hidden />}
                      <Link
                        href={`/incidents/${incident.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-white/[0.06] hover:text-foreground"
                        aria-label={`Open ${incident.ref}`}
                      >
                        <ArrowUpRight className="size-3.5" />
                      </Link>
                      {confirming ? (
                        <>
                          <button
                            type="button"
                            onClick={() => remove(incident)}
                            disabled={busy}
                            className="flex h-7 items-center gap-1 rounded-md border border-destructive/40 bg-destructive/15 px-1.5 text-[10px] text-[#ffb4b5]"
                          >
                            <Check className="size-3" aria-hidden />
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmId(null)}
                            className="grid size-7 place-items-center rounded-md text-muted-foreground hover:bg-white/[0.06]"
                            aria-label="Cancel delete"
                          >
                            <X className="size-3.5" />
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmId(incident.id)}
                          disabled={busy}
                          className="grid size-7 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-[#ff9a9b]"
                          aria-label={`Delete ${incident.ref}`}
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">
            No incidents match the current filters.
          </p>
        )}
      </div>
    </div>
  )
}
