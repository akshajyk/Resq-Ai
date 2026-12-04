import Link from "next/link"
import { Siren } from "lucide-react"
import { cn } from "@/lib/utils"

export function Brand({
  href = "/",
  compact = false,
  className,
}: {
  href?: string
  compact?: boolean
  className?: string
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none", className)}
      aria-label="ResQ home"
    >
      <span className="grid size-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-[0_8px_24px_-10px_rgba(255,92,53,0.85)] transition-transform duration-200 group-hover:-rotate-3">
        <Siren className="size-[18px]" strokeWidth={2.4} aria-hidden />
      </span>
      <span className="flex flex-col leading-none">
        <span className="text-[1.05rem] font-semibold tracking-[-0.03em] text-foreground">ResQ</span>
        {!compact && (
          <span className="mt-1 font-mono text-[9px] uppercase tracking-[0.22em] text-muted-foreground">
            Disaster operations
          </span>
        )}
      </span>
    </Link>
  )
}
