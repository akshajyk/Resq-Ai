import { STATUS_META } from "@/lib/constants"
import type { AssignmentStatus, IncidentStatus } from "@/lib/types"
import { cn } from "@/lib/utils"

export function StatusBadge({
  status,
  className,
}: {
  status: IncidentStatus | AssignmentStatus
  className?: string
}) {
  const meta =
    status in STATUS_META
      ? STATUS_META[status as IncidentStatus]
      : { label: status === "en_route" ? "En route" : status === "on_scene" ? "On scene" : status, soft: "rgba(255,255,255,0.06)", border: "rgba(255,255,255,0.14)", text: "#C4CDD5" }

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium capitalize",
        className,
      )}
      style={{ background: meta.soft, borderColor: meta.border, color: meta.text }}
    >
      {meta.label}
    </span>
  )
}
