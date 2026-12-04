"use client"

import { useEffect } from "react"
import Link from "next/link"
import { Circle, CircleMarker, MapContainer, Popup, TileLayer, useMap } from "react-leaflet"
import { SeverityBadge } from "@/components/severity-badge"
import { SEVERITY_META } from "@/lib/constants"
import { DEFAULT_CENTER } from "@/lib/geo"
import { formatRelative } from "@/lib/format"
import type { Incident } from "@/lib/types"

export interface OpsMapProps {
  incidents: Incident[]
  height?: string
  hrefBase?: string
  variant?: "board" | "detail"
  zoom?: number
  showLegend?: boolean
}

const RADIUS: Record<Incident["severity"], number> = {
  critical: 11,
  high: 9.5,
  medium: 8,
  low: 6.5,
}

function resolveTileUrl() {
  const base =
    process.env.NEXT_PUBLIC_CARTO_BASEMAP_URL || "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
  const key = process.env.NEXT_PUBLIC_CARTO_API_KEY
  if (!key) return base
  return `${base}${base.includes("?") ? "&" : "?"}api_key=${encodeURIComponent(key)}`
}

const TILE_URL = resolveTileUrl()

function FitToIncidents({ incidents, variant }: { incidents: Incident[]; variant: "board" | "detail" }) {
  const map = useMap()

  useEffect(() => {
    const points = incidents
      .filter((incident) => incident.latitude != null && incident.longitude != null)
      .map((incident) => [incident.latitude as number, incident.longitude as number] as [number, number])

    if (points.length === 0) return
    if (points.length === 1) {
      map.setView(points[0], variant === "detail" ? 14 : 12)
      return
    }
    map.fitBounds(points, { padding: [42, 42], maxZoom: 13 })
  }, [incidents, map, variant])

  return null
}

export default function OpsMapClient({
  incidents,
  height = "560px",
  hrefBase = "/incidents",
  variant = "board",
  zoom = 11,
  showLegend = true,
}: OpsMapProps) {
  const located = incidents.filter((incident) => incident.latitude != null && incident.longitude != null)
  const counts = incidents.reduce(
    (acc, incident) => {
      acc[incident.severity] += 1
      return acc
    },
    { low: 0, medium: 0, high: 0, critical: 0 },
  )

  return (
    <div className="relative overflow-hidden rounded-xl border border-border" style={{ height }}>
      <MapContainer
        center={[DEFAULT_CENTER.latitude, DEFAULT_CENTER.longitude]}
        zoom={zoom}
        scrollWheelZoom={false}
        className="size-full"
        attributionControl
      >
        <TileLayer
          url={TILE_URL}
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          subdomains="abcd"
          maxZoom={20}
        />
        <FitToIncidents incidents={located} variant={variant} />

        {located.map((incident) => {
          const meta = SEVERITY_META[incident.severity]
          return (
            <CircleMarker
              key={incident.id}
              center={[incident.latitude as number, incident.longitude as number]}
              radius={variant === "detail" ? 12 : RADIUS[incident.severity]}
              pathOptions={{
                color: meta.color,
                fillColor: meta.color,
                fillOpacity: incident.status === "resolved" ? 0.16 : 0.38,
                weight: 1.6,
                opacity: incident.status === "resolved" ? 0.45 : 0.95,
              }}
            >
              <Popup autoPan closeButton>
                <div className="min-w-[190px]">
                  <div className="flex items-center gap-2">
                    <SeverityBadge severity={incident.severity} size="sm" />
                    <span className="font-mono text-[9.5px] text-[#8a97a3]">{incident.ref}</span>
                  </div>
                  <p className="mt-2 text-[12.5px] font-semibold leading-snug text-[#f4f6f8]">{incident.title}</p>
                  <p className="mt-1 text-[10.5px] text-[#8a97a3]">
                    {incident.address || "Location pending"} · {formatRelative(incident.createdAt)}
                  </p>
                  <Link
                    href={`${hrefBase}/${incident.id}`}
                    className="mt-2 inline-block text-[11px] font-medium text-[#ff7a57] hover:underline"
                  >
                    Open incident record →
                  </Link>
                </div>
              </Popup>
            </CircleMarker>
          )
        })}

        {variant === "detail" &&
          located.map((incident) => (
            <Circle
              key={`${incident.id}-radius`}
              center={[incident.latitude as number, incident.longitude as number]}
              radius={350}
              pathOptions={{
                color: SEVERITY_META[incident.severity].color,
                fillColor: SEVERITY_META[incident.severity].color,
                fillOpacity: 0.07,
                weight: 1,
                dashArray: "4 6",
              }}
            />
          ))}
      </MapContainer>

      {showLegend && (
      <div className="pointer-events-none absolute bottom-3 left-3 z-[500] rounded-lg border border-white/10 bg-[#0b0f13]/90 px-3 py-2 backdrop-blur-md">
        <p className="font-mono text-[8.5px] uppercase tracking-[0.16em] text-[#8a97a3]">Severity</p>
        <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
          {(["critical", "high", "medium", "low"] as const).map((severity) => (
            <span key={severity} className="flex items-center gap-1.5 text-[10px] text-[#c3ccd4]">
              <span
                className="size-1.5 rounded-full"
                style={{ background: SEVERITY_META[severity].color }}
                aria-hidden
              />
              {SEVERITY_META[severity].label}
              <span className="tabular text-[9.5px] text-[#8a97a3]">{counts[severity]}</span>
            </span>
          ))}
        </div>
      </div>
      )}

      {located.length === 0 && (
        <div className="pointer-events-none absolute inset-0 z-[450] grid place-items-center">
          <p className="rounded-lg border border-white/10 bg-[#0b0f13]/90 px-4 py-2 text-[11.5px] text-[#8a97a3]">
            No incidents with coordinates to map.
          </p>
        </div>
      )}
    </div>
  )
}
