"use client"

import { useMemo, useState } from "react"
import { ChevronDown, Search } from "lucide-react"
import { formatDateTime, formatRelative } from "@/lib/format"
import type { AuditEntry } from "@/lib/types"

function actionColor(action: string) {
  if (action.includes("deleted")) return { color: "#FF8A8B", bg: "rgba(255,77,79,0.1)", border: "rgba(255,77,79,0.28)" }
  if (action.startsWith("assignment")) return { color: "#A8C7FF", bg: "rgba(110,168,254,0.1)", border: "rgba(110,168,254,0.26)" }
  if (action.startsWith("volunteer")) return { color: "#7BEBB6", bg: "rgba(61,214,140,0.1)", border: "rgba(61,214,140,0.26)" }
  if (action.includes("created")) return { color: "#FFB07A", bg: "rgba(255,138,61,0.1)", border: "rgba(255,138,61,0.26)" }
  return { color: "#B8C2CC", bg: "rgba(255,255,255,0.04)", border: "rgba(255,255,255,0.1)" }
}

export function AuditTable({ entries }: { entries: AuditEntry[] }) {
  const [query, setQuery] = useState("")
  const [action, setAction] = useState("all")

  const actions = useMemo(() => Array.from(new Set(entries.map((entry) => entry.action))).sort(), [entries])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return entries.filter((entry) => {
      if (action !== "all" && entry.action !== action) return false
      if (!needle) return true
      return [entry.actorName, entry.action, entry.detail, entry.targetId ?? "", entry.targetType]
        .join(" ")
        .toLowerCase()
        .includes(needle)
    })
  }, [entries, query, action])

  return (
    <div>
      <div className="panel flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search actor, detail, or action"
            aria-label="Search audit log"
            className="h-9 w-full rounded-lg border border-border bg-[#0d1114] pl-9 pr-3 text-[12px] text-foreground placeholder:text-[#68747f] outline-none focus:border-primary/60"
          />
        </div>
        <div className="relative sm:w-[230px]">
          <select
            aria-label="Filter action"
            value={action}
            onChange={(event) => setAction(event.target.value)}
            className="h-9 w-full appearance-none rounded-lg border border-border bg-[#0d1114] pl-3 pr-8 font-mono text-[10.5px] text-foreground outline-none focus:border-primary/60"
          >
            <option value="all">All actions</option>
            {actions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
        <span>
          <span className="tabular text-foreground">{filtered.length}</span> entries
        </span>
        <span>Newest first · append-only</span>
      </div>

      <div className="panel mt-3 overflow-x-auto">
        <table className="w-full min-w-[840px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.07] text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              <th className="px-4 py-3 font-medium">When</th>
              <th className="px-3 py-3 font-medium">Action</th>
              <th className="px-3 py-3 font-medium">Actor</th>
              <th className="px-3 py-3 font-medium">Detail</th>
              <th className="px-4 py-3 text-right font-medium">Target</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((entry) => {
              const tone = actionColor(entry.action)
              return (
                <tr key={entry.id} className="transition-colors hover:bg-white/[0.02]">
                  <td className="whitespace-nowrap px-4 py-3">
                    <p className="text-[11px] text-[#c3ccd4]">{formatRelative(entry.createdAt)}</p>
                    <p className="mt-0.5 font-mono text-[9px] text-muted-foreground">{formatDateTime(entry.createdAt)}</p>
                  </td>
                  <td className="px-3 py-3">
                    <span
                      className="inline-block whitespace-nowrap rounded border px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-[0.08em]"
                      style={{ color: tone.color, background: tone.bg, borderColor: tone.border }}
                    >
                      {entry.action}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 text-[11px] text-[#c3ccd4]">{entry.actorName}</td>
                  <td className="max-w-[420px] px-3 py-3 text-[11px] leading-snug text-[#c3ccd4]">{entry.detail}</td>
                  <td className="px-4 py-3 text-right">
                    <span className="font-mono text-[9px] text-muted-foreground">
                      {entry.targetType}
                      {entry.targetId ? `:${entry.targetId.slice(0, 8)}` : ""}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">No audit entries match.</p>
        )}
      </div>
    </div>
  )
}
