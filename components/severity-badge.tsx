import { SEVERITY_META } from "@/lib/constants"
import type { Severity } from "@/lib/types"
import { cn } from "@/lib/utils"

export function SeverityBadge({
  severity,
  className,
  size = "default",
}: {
  severity: Severity
  className?: string
  size?: "sm" | "default"
}) {
  const meta = SEVERITY_META[severity]
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border font-medium uppercase tracking-[0.08em]",
        size === "sm" ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[10.5px]",
        className,
      )}
      style={{ background: meta.soft, borderColor: meta.border, color: meta.text }}
    >
      <span
        className={cn("size-1.5 rounded-full", severity === "critical" && "animate-pulse")}
        style={{ background: meta.color }}
        aria-hidden
      />
      {meta.label}
    </span>
  )
}
