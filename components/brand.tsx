import Link from "next/link"
import Image from "next/image"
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
      className={cn("group inline-flex items-center gap-2 rounded-lg focus-visible:outline-none", className)}
      aria-label="ResQ home"
    >
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden" aria-hidden>
        <Image
          src="/logo.png"
          alt=""
          width={1536}
          height={1024}
          priority
          sizes="80px"
          className="h-[78px] w-auto max-w-none mix-blend-screen transition-transform duration-300 group-hover:scale-105"
        />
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
