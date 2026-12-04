"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { ArrowRight, ChevronDown, LayoutGrid, Map as MapIcon, RefreshCw, RotateCcw, Search, SlidersHorizontal } from "lucide-react"
import { IncidentCard } from "@/components/incident-card"
import { OpsMap } from "@/components/ops-map"
import { SeverityBadge } from "@/components/severity-badge"
import { EmptyState } from "@/components/empty-state"
import { Button } from "@/components/ui/button"
import { SEVERITIES, DISASTER_TYPES, type DisasterType, type Severity } from "@/lib/types"
import { SEVERITY_META } from "@/lib/constants"
import { formatRelative } from "@/lib/format"
import type { Incident, IncidentStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

const STATUS_OPTIONS: { value: "all" | IncidentStatus; label: string }[] = [
  { value: "all", label: "Any status" },
  { value: "open", label: "Open" },
  { value: "assigned", label: "Assigned" },
  { value: "in_progress", label: "In progress" },
  { value: "resolved", label: "Resolved" },
]

const selectClass =
  "h-10 w-full appearance-none rounded-lg border border-border bg-[#101418] pl-3 pr-8 text-[12.5px] text-foreground outline-none transition-colors focus:border-primary/60"

export function IncidentBoard({
  incidents,
  initialSeverity,
  hrefBase = "/incidents",
  poll = true,
}: {
  incidents: Incident[]
  initialSeverity?: Severity
  hrefBase?: string
  poll?: boolean
}) {
  const [data, setData] = useState(incidents)
  const [query, setQuery] = useState("")
  const [severity, setSeverity] = useState<"all" | Severity>(initialSeverity ?? "all")
  const [status, setStatus] = useState<"all" | IncidentStatus>("all")
  const [type, setType] = useState<"all" | DisasterType>("all")
  const [sort, setSort] = useState<"priority" | "newest">("priority")
  const [view, setView] = useState<"grid" | "map">("grid")
  const [syncedAt, setSyncedAt] = useState("")

  useEffect(() => {
    if (!poll) return
    let cancelled = false

    const refresh = async () => {
      try {
        const response = await fetch("/api/incidents", { cache: "no-store" })
        if (!response.ok) return
        const payload = (await response.json()) as { incidents: Incident[] }
        if (!cancelled && Array.isArray(payload.incidents)) {
          setData(payload.incidents)
          setSyncedAt(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }))
        }
      } catch {
        // Keep the last good board.
      }
    }

    refresh()
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refresh()
    }, 25_000)

    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [poll])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    const matches = data.filter((incident) => {
      if (severity !== "all" && incident.severity !== severity) return false
      if (status !== "all" && incident.status !== status) return false
      if (type !== "all" && incident.type !== type) return false
      if (!needle) return true
      return [incident.title, incident.description, incident.address ?? "", incident.ref, incident.type]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    })

    return matches.sort((a, b) => {
      if (sort === "newest") return b.createdAt.localeCompare(a.createdAt)
      const rank = SEVERITY_META[b.severity].rank - SEVERITY_META[a.severity].rank
      return rank !== 0 ? rank : b.createdAt.localeCompare(a.createdAt)
    })
  }, [data, query, severity, status, type, sort])

  const counts = useMemo(
    () =>
      data.reduce(
        (acc, incident) => {
          acc[incident.severity] += 1
          return acc
        },
        { low: 0, medium: 0, high: 0, critical: 0 },
      ),
    [data],
  )

  const filtersActive = query !== "" || severity !== "all" || status !== "all" || type !== "all"

  function reset() {
    setQuery("")
    setSeverity("all")
    setStatus("all")
    setType("all")
    setSort("priority")
  }

  return (
    <div>
      <div className="panel p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search reports, refs, or streets"
              aria-label="Search incidents"
              className="h-10 w-full rounded-lg border border-border bg-[#101418] pl-9 pr-3 text-[13px] text-foreground placeholder:text-[#68747f] outline-none transition-colors focus:border-primary/60"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 lg:w-auto lg:min-w-[420px]">
            <div className="relative">
              <label className="sr-only" htmlFor="board-type">
                Incident type
              </label>
              <select
                id="board-type"
                value={type}
                onChange={(event) => setType(event.target.value as "all" | DisasterType)}
                className={selectClass}
              >
                <option value="all">All types</option>
                {DISASTER_TYPES.map((item) => (
                  <option key={item} value={item}>
                    {item}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            </div>

            <div className="relative">
              <label className="sr-only" htmlFor="board-status">
                Incident status
              </label>
              <select
                id="board-status"
                value={status}
                onChange={(event) => setStatus(event.target.value as "all" | IncidentStatus)}
                className={selectClass}
              >
                {STATUS_OPTIONS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            </div>

            <div className="relative">
              <label className="sr-only" htmlFor="board-sort">
                Sort incidents
              </label>
              <select
                id="board-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as "priority" | "newest")}
                className={selectClass}
              >
                <option value="priority">Priority</option>
                <option value="newest">Newest</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.06] pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSeverity("all")}
              aria-pressed={severity === "all"}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors",
                severity === "all"
                  ? "border-white/20 bg-white/[0.08] text-foreground"
                  : "border-white/[0.08] bg-transparent text-muted-foreground hover:border-white/15 hover:text-foreground",
              )}
            >
              All severity
              <span className="tabular text-[10px] text-muted-foreground">{data.length}</span>
            </button>
            {SEVERITIES.map((item) => {
              const meta = SEVERITY_META[item]
              const active = severity === item
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setSeverity(active ? "all" : item)}
                  aria-pressed={active}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors"
                  style={{
                    borderColor: active ? meta.border : "rgba(255,255,255,0.08)",
                    background: active ? meta.soft : "transparent",
                    color: active ? meta.text : "#8a97a3",
                  }}
                >
                  <span className="size-1.5 rounded-full" style={{ background: meta.color }} aria-hidden />
                  {meta.label}
                  <span className="tabular text-[10px] opacity-70">{counts[item]}</span>
                </button>
              )
            })}
          </div>

          <div className="flex items-center gap-2">
            {filtersActive && (
              <button
                type="button"
                onClick={reset}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
              >
                <RotateCcw className="size-3" aria-hidden />
                Reset
              </button>
            )}
            <div className="flex rounded-lg border border-border bg-[#101418] p-0.5">
              <button
                type="button"
                onClick={() => setView("grid")}
                aria-pressed={view === "grid"}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] transition-colors",
                  view === "grid" ? "bg-white/[0.08] text-foreground" : "text-muted-foreground",
                )}
              >
                <LayoutGrid className="size-3.5" aria-hidden />
                Grid
              </button>
              <button
                type="button"
                onClick={() => setView("map")}
                aria-pressed={view === "map"}
                className={cn(
                  "flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11px] transition-colors",
                  view === "map" ? "bg-white/[0.08] text-foreground" : "text-muted-foreground",
                )}
              >
                <MapIcon className="size-3.5" aria-hidden />
                Map
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted-foreground">
        <span className="flex items-center gap-2">
          <SlidersHorizontal className="size-3.5" aria-hidden />
          Showing <span className="tabular text-foreground">{filtered.length}</span> of{" "}
          <span className="tabular">{data.length}</span> reports
        </span>
        {poll && (
          <span className="flex items-center gap-1.5">
            <RefreshCw className="size-3" aria-hidden />
            {syncedAt ? `Synced ${syncedAt}` : "Live sync on"}
          </span>
        )}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          className="mt-5"
          icon={<Search className="size-5" aria-hidden />}
          title="No reports match those filters"
          description="Try a broader search, another severity, or reset the filters."
          action={
            <Button variant="outline" onClick={reset}>
              Reset filters
            </Button>
          }
        />
      ) : view === "map" ? (
        <div className="mt-5 grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <OpsMap incidents={filtered} hrefBase={hrefBase} height="620px" />
          <div className="panel flex max-h-[620px] flex-col overflow-hidden">
            <div className="border-b border-white/[0.07] px-4 py-3">
              <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
                Map feed
              </p>
            </div>
            <div className="flex-1 divide-y divide-white/[0.05] overflow-y-auto">
              {filtered.map((incident) => (
                <Link
                  key={incident.id}
                  href={`${hrefBase}/${incident.id}`}
                  className="block px-4 py-3 transition-colors hover:bg-white/[0.04]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <SeverityBadge severity={incident.severity} size="sm" />
                    <span className="font-mono text-[9.5px] text-muted-foreground">{incident.ref}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-[12.5px] font-medium leading-snug">{incident.title}</p>
                  <p className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-muted-foreground">
                    <span className="truncate">{incident.address || "Location pending"}</span>
                    <span className="shrink-0">{formatRelative(incident.createdAt)}</span>
                  </p>
                </Link>
              ))}
            </div>
            <div className="border-t border-white/[0.07] p-3">
              <Button variant="outline" className="w-full" size="sm" onClick={() => setView("grid")}>
                Open full list
                <ArrowRight aria-hidden />
              </Button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((incident) => (
            <IncidentCard key={incident.id} incident={incident} hrefBase={hrefBase} />
          ))}
        </div>
      )}
    </div>
  )
}
