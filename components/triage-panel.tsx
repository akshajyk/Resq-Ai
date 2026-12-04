import { CheckCircle2, Sparkles } from "lucide-react"
import { RerunTriageButton } from "@/components/rerun-triage-button"
import { formatRelative } from "@/lib/format"
import type { Triage } from "@/lib/types"

export function TriagePanel({
  triage,
  incidentId,
  showRerun = false,
}: {
  triage: Triage
  incidentId: string
  showRerun?: boolean
}) {
  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] px-4 py-3 sm:px-5">
        <span className="flex items-center gap-2 text-[12px] font-medium text-[#c3ccd4]">
          <Sparkles className="size-3.5 text-accent" aria-hidden />
          Automated triage
        </span>
        <div className="flex items-center gap-1.5">
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.12em] text-[#98a4ae]">
            {triage.provider === "groq" ? "AI refined" : "Rules engine"}
          </span>
          {showRerun && <RerunTriageButton incidentId={incidentId} />}
        </div>
      </div>

      <div className="p-4 sm:p-5">
        <p className="text-[13px] leading-relaxed text-[#c3ccd4]">{triage.summary}</p>

        <div className="mt-4 flex items-center gap-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-[#ff8a3d]"
              style={{ width: `${Math.min(100, Math.max(4, triage.confidence))}%` }}
            />
          </div>
          <span className="tabular text-[10.5px] text-muted-foreground">{triage.confidence}% confidence</span>
        </div>

        <div className="mt-5 grid gap-5 sm:grid-cols-2">
          <div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">First actions</p>
            <ul className="mt-2.5 space-y-2">
              {triage.actions.map((action) => (
                <li key={action} className="flex gap-2 text-[12px] leading-snug text-[#c3ccd4]">
                  <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                  {action}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">Resource needs</p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {triage.needs.map((need) => (
                <span
                  key={need}
                  className="rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 text-[11px] text-[#c3ccd4]"
                >
                  {need}
                </span>
              ))}
            </div>
          </div>
        </div>

        <p className="mt-5 border-t border-white/[0.07] pt-3 text-[10.5px] text-muted-foreground">
          Refined {formatRelative(triage.updatedAt)}. Rules triage always runs; AI refinement is optional.
        </p>
      </div>
    </div>
  )
}
