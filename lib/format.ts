export const SITE_TIMEZONE = "America/Los_Angeles"

export function formatDateTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value
  return new Intl.DateTimeFormat("en-US", {
    timeZone: SITE_TIMEZONE,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

export function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value
  return new Intl.DateTimeFormat("en-US", {
    timeZone: SITE_TIMEZONE,
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date)
}

export function formatTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value
  return new Intl.DateTimeFormat("en-US", {
    timeZone: SITE_TIMEZONE,
    hour: "numeric",
    minute: "2-digit",
  }).format(date)
}

export function formatRelative(value: string | Date, now = Date.now()) {
  const date = typeof value === "string" ? new Date(value) : value
  const diffMs = date.getTime() - now
  const abs = Math.abs(diffMs)
  const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" })

  const minute = 60_000
  const hour = 3_600_000
  const day = 86_400_000

  if (abs < minute) return "just now"
  if (abs < hour) return rtf.format(Math.round(diffMs / minute), "minute")
  if (abs < day) return rtf.format(Math.round(diffMs / hour), "hour")
  if (abs < day * 30) return rtf.format(Math.round(diffMs / day), "day")
  return formatDate(date)
}

export function formatMinutes(minutes: number | null) {
  if (minutes === null || Number.isNaN(minutes)) return "—"
  if (minutes < 60) return `${Math.round(minutes)} min`
  const hours = minutes / 60
  return hours < 24 ? `${hours.toFixed(1)} hr` : `${(hours / 24).toFixed(1)} d`
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

export function truncate(value: string, max = 140) {
  if (value.length <= max) return value
  return `${value.slice(0, max - 1).trimEnd()}…`
}

export function pluralize(count: number, singular: string, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}
