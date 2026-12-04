"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { ChevronDown, Loader2, Search } from "lucide-react"
import { toast } from "sonner"
import { formatCoords } from "@/lib/geo"
import { formatDate, initials } from "@/lib/format"
import type { Volunteer } from "@/lib/types"
import { cn } from "@/lib/utils"

export function AdminVolunteerTable({ volunteers }: { volunteers: Volunteer[] }) {
  const router = useRouter()
  const [query, setQuery] = useState("")
  const [filter, setFilter] = useState<"all" | "available" | "off" | "admin">("all")
  const [busyId, setBusyId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return volunteers.filter((volunteer) => {
      if (filter === "available" && !volunteer.available) return false
      if (filter === "off" && volunteer.available) return false
      if (filter === "admin" && volunteer.role !== "admin") return false
      if (!needle) return true
      return [volunteer.name, volunteer.email, volunteer.skills.join(" ")].join(" ").toLowerCase().includes(needle)
    })
  }, [volunteers, query, filter])

  async function toggle(volunteer: Volunteer) {
    setBusyId(volunteer.id)
    try {
      const response = await fetch(`/api/volunteers/${volunteer.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ available: !volunteer.available }),
      })
      const payload = (await response.json()) as { error?: string }
      if (!response.ok) throw new Error(payload.error || "Could not update availability.")
      toast.success(`${volunteer.name} is ${volunteer.available ? "off duty" : "available"}`)
      router.refresh()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not update availability.")
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div>
      <div className="panel flex flex-col gap-3 p-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search name, email, or skill"
            aria-label="Search volunteers"
            className="h-9 w-full rounded-lg border border-border bg-[#0d1114] pl-9 pr-3 text-[12px] text-foreground placeholder:text-[#68747f] outline-none focus:border-primary/60"
          />
        </div>
        <div className="relative sm:w-[160px]">
          <select
            aria-label="Filter roster"
            value={filter}
            onChange={(event) => setFilter(event.target.value as "all" | "available" | "off" | "admin")}
            className="h-9 w-full appearance-none rounded-lg border border-border bg-[#0d1114] pl-3 pr-8 text-[11px] text-foreground outline-none focus:border-primary/60"
          >
            <option value="all">Everyone</option>
            <option value="available">Available</option>
            <option value="off">Off duty</option>
            <option value="admin">Admins only</option>
          </select>
          <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
        <span>
          <span className="tabular text-foreground">{filtered.length}</span> of{" "}
          <span className="tabular">{volunteers.length}</span> people
        </span>
        <span className="hidden sm:inline">Availability changes are logged</span>
      </div>

      <div className="panel mt-3 overflow-x-auto">
        <table className="w-full min-w-[840px] border-collapse text-left">
          <thead>
            <tr className="border-b border-white/[0.07] text-[9px] uppercase tracking-[0.14em] text-muted-foreground">
              <th className="px-4 py-3 font-medium">Responder</th>
              <th className="px-3 py-3 font-medium">Skills</th>
              <th className="px-3 py-3 font-medium">Active</th>
              <th className="px-3 py-3 font-medium">Availability</th>
              <th className="px-3 py-3 font-medium">Base</th>
              <th className="px-4 py-3 text-right font-medium">Joined</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.05]">
            {filtered.map((volunteer) => {
              const busy = busyId === volunteer.id
              return (
                <tr key={volunteer.id} className="transition-colors hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/[0.06] text-[10px] font-semibold text-[#c3ccd4]">
                        {initials(volunteer.name)}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-[12.5px] font-medium text-foreground">{volunteer.name}</p>
                          {volunteer.role === "admin" && (
                            <span className="rounded border border-primary/30 bg-primary/10 px-1 py-px font-mono text-[8px] uppercase tracking-[0.1em] text-[#ffb59f]">
                              admin
                            </span>
                          )}
                        </div>
                        <p className="truncate text-[10px] text-muted-foreground">{volunteer.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="max-w-[240px] px-3 py-3">
                    {volunteer.skills.length > 0 ? (
                      <div className="flex flex-wrap gap-1">
                        {volunteer.skills.slice(0, 3).map((skill) => (
                          <span
                            key={skill}
                            className="rounded border border-white/[0.08] bg-white/[0.02] px-1.5 py-0.5 text-[9.5px] text-[#c3ccd4]"
                          >
                            {skill}
                          </span>
                        ))}
                        {volunteer.skills.length > 3 && (
                          <span className="text-[9.5px] text-muted-foreground">+{volunteer.skills.length - 3}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-[10.5px] text-muted-foreground">None listed</span>
                    )}
                  </td>
                  <td className="px-3 py-3">
                    <span className="tabular text-[11.5px] text-[#c3ccd4]">{volunteer.activeAssignments}</span>
                  </td>
                  <td className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => toggle(volunteer)}
                      disabled={busy}
                      aria-pressed={volunteer.available}
                      className={cn(
                        "inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-[10px] transition-colors",
                        volunteer.available
                          ? "border-success/30 bg-success/10 text-[#a9e8c9]"
                          : "border-white/10 bg-white/[0.03] text-muted-foreground",
                      )}
                    >
                      {busy ? (
                        <Loader2 className="size-3 animate-spin" aria-hidden />
                      ) : (
                        <span
                          className={cn("size-1.5 rounded-full", volunteer.available ? "bg-success" : "bg-[#5c6771]")}
                          aria-hidden
                        />
                      )}
                      {volunteer.available ? "Available" : "Off duty"}
                    </button>
                  </td>
                  <td className="px-3 py-3">
                    {volunteer.latitude != null && volunteer.longitude != null ? (
                      <span className="font-mono text-[9.5px] text-muted-foreground">
                        {formatCoords(volunteer.latitude, volunteer.longitude)}
                      </span>
                    ) : (
                      <span className="text-[10px] text-muted-foreground">Not set</span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right text-[10px] text-muted-foreground">
                    {formatDate(volunteer.joinedAt)}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {filtered.length === 0 && (
          <p className="px-4 py-10 text-center text-[12px] text-muted-foreground">No responders match the filters.</p>
        )}
      </div>
    </div>
  )
}
