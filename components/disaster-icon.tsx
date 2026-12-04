import {
  Activity,
  AlertTriangle,
  Car,
  Droplets,
  Flame,
  HeartPulse,
  Mountain,
  Wind,
  type LucideIcon,
} from "lucide-react"
import type { DisasterType } from "@/lib/types"

const ICONS: Record<DisasterType, LucideIcon> = {
  Flood: Droplets,
  Fire: Flame,
  Earthquake: Activity,
  Accident: Car,
  "Medical Emergency": HeartPulse,
  Landslide: Mountain,
  "Severe Storm": Wind,
  Other: AlertTriangle,
}

export function DisasterGlyph({ type, className }: { type: DisasterType; className?: string }) {
  const Icon = ICONS[type] ?? AlertTriangle
  return <Icon className={className} aria-hidden />
}
