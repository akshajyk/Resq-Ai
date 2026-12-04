import Link from "next/link"
import { Clock3, MapPin, Users } from "lucide-react"
import { SeverityBadge } from "@/components/severity-badge"
import { StatusBadge } from "@/components/status-badge"
import { DisasterGlyph } from "@/components/disaster-icon"
import { SEVERITY_META, TYPE_IMAGES } from "@/lib/constants"
import { formatRelative } from "@/lib/format"
import type { Incident } from "@/lib/types"
import { cn } from "@/lib/utils"

export function IncidentCard({
  incident,
  className,
  showImage = true,
  hrefBase = "/incidents",
}: {
  incident: Incident
  className?: string
  showImage?: boolean
  hrefBase?: string
}) {
  const image = incident.imageUrl || TYPE_IMAGES[incident.type]
  const meta = SEVERITY_META[incident.severity]

  return (
    <Link
      href={`${hrefBase}/${incident.id}`}
      className={cn(
        "panel panel-hover photo-zoom group relative flex flex-col overflow-hidden focus-visible:outline-none",
        className,
      )}
    >
      <span className="absolute inset-x-0 top-0 z-10 h-0.5" style={{ background: meta.color }} aria-hidden />
      {showImage && (
        <div className="relative aspect-[16/9] overflow-hidden bg-[#0b0f13]">
          <img
            src={image}
            alt=""
            loading="lazy"
            className="size-full object-cover opacity-90 transition-opacity duration-300 group-hover:opacity-100"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0b0e11] via-[#0b0e11]/15 to-transparent" />
          <div className="absolute inset-x-3.5 top-3.5 flex items-start justify-between gap-2">
            <SeverityBadge severity={incident.severity} />
            <StatusBadge status={incident.status} />
          </div>
          <div className="absolute inset-x-4 bottom-3 flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.08em] text-white/90">
              <DisasterGlyph type={incident.type} className="size-3.5" />
              {incident.type}
            </span>
            <span className="font-mono text-[10.5px] text-white/60">{incident.ref}</span>
          </div>
        </div>
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        {!showImage && (
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <SeverityBadge severity={incident.severity} size="sm" />
            <span className="font-mono text-[10.5px] text-muted-foreground">{incident.ref}</span>
          </div>
        )}
        <h3 className="line-clamp-2 text-[15px] font-semibold leading-snug tracking-[-0.01em] text-foreground transition-colors group-hover:text-white">
          {incident.title}
        </h3>
        <p className="mt-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{incident.address || "Location not provided"}</span>
        </p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-white/[0.06] pt-3.5">
          <span className="flex items-center gap-1.5 text-[11.5px] text-muted-foreground">
            <Clock3 className="size-3.5" aria-hidden />
            {formatRelative(incident.createdAt)}
          </span>
          <span className="flex items-center gap-3 text-[11.5px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Users className="size-3.5" aria-hidden />
              {incident.assignments.length}
            </span>
            {incident.confirmations > 1 && (
              <span className="rounded-full bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] text-[#c3ccd4]">
                ×{incident.confirmations}
              </span>
            )}
          </span>
        </div>
      </div>
    </Link>
  )
}
