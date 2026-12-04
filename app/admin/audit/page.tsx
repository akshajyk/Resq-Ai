import type { Metadata } from "next"
import { ScrollText } from "lucide-react"
import { AuditTable } from "@/components/audit-table"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Audit log",
  robots: { index: false },
}

export default async function AdminAuditPage() {
  await requireUser(["admin"])
  const entries = await getStore().listAudit(200)

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Audit trail</p>
        <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
          Every change, accounted for.
        </h1>
        <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
          Reports, claims, releases, status changes, availability edits, and deletions are appended here with
          actor and timestamp. Entries are never rewritten.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[11px] text-muted-foreground">
          <ScrollText className="size-3.5" aria-hidden />
          Loaded
          <span className="tabular text-foreground">{entries.length}</span>
          entries
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-[#A8C7FF]" aria-hidden />
          Assignments
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-[#7BEBB6]" aria-hidden />
          Roster changes
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-[#FF8A8B]" aria-hidden />
          Deletions
        </span>
      </div>

      <AuditTable entries={entries} />
    </div>
  )
}
