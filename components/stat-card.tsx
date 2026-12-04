import Link from "next/link"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function StatCard({
  label,
  value,
  hint,
  icon,
  accent = "#FF5C35",
  href,
  className,
}: {
  label: string
  value: ReactNode
  hint?: ReactNode
  icon?: ReactNode
  accent?: string
  href?: string
  className?: string
}) {
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">{label}</span>
        {icon && (
          <span
            className="grid size-8 place-items-center rounded-lg border"
            style={{ background: `${accent}14`, borderColor: `${accent}33`, color: accent }}
          >
            {icon}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-2">
        <span className="tabular text-[1.75rem] font-semibold leading-none tracking-[-0.03em] text-foreground">
          {value}
        </span>
      </div>
      {hint && <p className="mt-2 text-[11.5px] leading-relaxed text-muted-foreground">{hint}</p>}
    </>
  )

  const classes = cn("panel relative overflow-hidden p-4 sm:p-5", href && "panel-hover block", className)

  return href ? (
    <Link href={href} className={classes}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  )
}
