import type { AssignmentStatus, DisasterType, IncidentStatus, Severity } from "./types"

export const SEVERITY_META: Record<
  Severity,
  { label: string; color: string; soft: string; border: string; text: string; rank: number }
> = {
  low: {
    label: "Low",
    color: "#3DD68C",
    soft: "rgba(61, 214, 140, 0.12)",
    border: "rgba(61, 214, 140, 0.35)",
    text: "#7BEBB6",
    rank: 0,
  },
  medium: {
    label: "Medium",
    color: "#FFC53D",
    soft: "rgba(255, 197, 61, 0.12)",
    border: "rgba(255, 197, 61, 0.35)",
    text: "#FFD97A",
    rank: 1,
  },
  high: {
    label: "High",
    color: "#FF8A3D",
    soft: "rgba(255, 138, 61, 0.13)",
    border: "rgba(255, 138, 61, 0.38)",
    text: "#FFB07A",
    rank: 2,
  },
  critical: {
    label: "Critical",
    color: "#FF4D4F",
    soft: "rgba(255, 77, 79, 0.14)",
    border: "rgba(255, 77, 79, 0.42)",
    text: "#FF8A8B",
    rank: 3,
  },
}

export const STATUS_META: Record<
  IncidentStatus,
  { label: string; color: string; soft: string; border: string; text: string }
> = {
  open: {
    label: "Open",
    color: "#8B98A5",
    soft: "rgba(139, 152, 165, 0.12)",
    border: "rgba(139, 152, 165, 0.3)",
    text: "#B8C2CC",
  },
  assigned: {
    label: "Assigned",
    color: "#6EA8FE",
    soft: "rgba(110, 168, 254, 0.12)",
    border: "rgba(110, 168, 254, 0.32)",
    text: "#A8C7FF",
  },
  in_progress: {
    label: "In progress",
    color: "#FFC53D",
    soft: "rgba(255, 197, 61, 0.12)",
    border: "rgba(255, 197, 61, 0.32)",
    text: "#FFD97A",
  },
  resolved: {
    label: "Resolved",
    color: "#3DD68C",
    soft: "rgba(61, 214, 140, 0.12)",
    border: "rgba(61, 214, 140, 0.32)",
    text: "#7BEBB6",
  },
}

export const ASSIGNMENT_META: Record<AssignmentStatus, { label: string; color: string }> = {
  assigned: { label: "Assigned", color: "#6EA8FE" },
  en_route: { label: "En route", color: "#FFC53D" },
  on_scene: { label: "On scene", color: "#FF8A3D" },
  resolved: { label: "Resolved", color: "#3DD68C" },
}

export const TYPE_IMAGES: Record<DisasterType, string> = {
  Flood: "/seed/flood.webp",
  Fire: "/seed/fire.webp",
  Earthquake: "/seed/quake.webp",
  Accident: "/seed/accident.webp",
  "Medical Emergency": "/seed/relief.webp",
  Landslide: "/seed/quake.webp",
  "Severe Storm": "/seed/storm.webp",
  Other: "/seed/relief.webp",
}

export const TYPE_BASE_SEVERITY: Record<DisasterType, Severity> = {
  Flood: "high",
  Fire: "high",
  Earthquake: "high",
  Accident: "medium",
  "Medical Emergency": "high",
  Landslide: "high",
  "Severe Storm": "medium",
  Other: "medium",
}

export const EMERGENCY_NUMBERS = [
  { label: "Police / Fire / Medical", value: "911" },
  { label: "Poison control", value: "1-800-222-1222" },
  { label: "Crisis lifeline", value: "988" },
]
