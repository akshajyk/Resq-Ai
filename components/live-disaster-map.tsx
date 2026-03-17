"use client"

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { AlertCircle } from "lucide-react"

interface DisasterLocation {
  id: string
  title: string
  latitude: number
  longitude: number
  urgency_level: string
  disaster_type: string
}

const URGENCY_COLORS: Record<string, string> = {
  low: "#22c55e",
  medium: "#eab308",
  high: "#f97316",
  critical: "#ef4444",
}

const URGENCY_Z_INDEX: Record<string, number> = {
  critical: 400,
  high: 300,
  medium: 200,
  low: 100,
}

export default function LiveDisasterMap() {
  const [disasters, setDisasters] = useState<DisasterLocation[]>([])
  const [selectedDisaster, setSelectedDisaster] = useState<DisasterLocation | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [mapLoaded, setMapLoaded] = useState(false)

  useEffect(() => {
    const fetchDisasters = async () => {
      const supabase = createClient()

      try {
        const { data, error: queryError } = await supabase
          .from("disaster_reports")
          .select("id, title, latitude, longitude, urgency_level, disaster_type")
          .not("latitude", "is", null)
          .not("longitude", "is", null)

        if (queryError) {
          setError(`Failed to load map: ${queryError.message}`)
          setDisasters([])
        } else {
          setDisasters(data || [])
        }
      } catch (error) {
        setError(`Unexpected error: ${error instanceof Error ? error.message : String(error)}`)
      } finally {
        setLoading(false)
      }
    }

    fetchDisasters()

    const timeoutId = setTimeout(() => {
      if (loading) {
        setLoading(false)
        setError("Map loading timed out. Please refresh.")
      }
    }, 10000)

    const supabase = createClient()
    const subscription = supabase
      .channel("disaster_reports")
      .on("postgres_changes", { event: "*", schema: "public", table: "disaster_reports" }, () => {
        fetchDisasters()
      })
      .subscribe()

    return () => {
      clearTimeout(timeoutId)
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    const canvas = document.getElementById("disaster-map-canvas") as HTMLCanvasElement
    if (!canvas || disasters.length === 0) return

    const ctx = canvas.getContext("2d")
    if (!ctx) return

    ctx.fillStyle = "#0f172a"
    ctx.fillRect(0, 0, canvas.width, canvas.height)

    ctx.strokeStyle = "#1e293b"
    ctx.lineWidth = 1
    for (let i = 0; i < canvas.width; i += 50) {
      ctx.beginPath()
      ctx.moveTo(i, 0)
      ctx.lineTo(i, canvas.height)
      ctx.stroke()
    }
    for (let i = 0; i < canvas.height; i += 50) {
      ctx.beginPath()
      ctx.moveTo(0, i)
      ctx.lineTo(canvas.width, i)
      ctx.stroke()
    }

    const lats = disasters.map((d) => d.latitude)
    const lons = disasters.map((d) => d.longitude)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLon = Math.min(...lons)
    const maxLon = Math.max(...lons)

    const latRange = maxLat - minLat || 1
    const lonRange = maxLon - minLon || 1

    const padding = 40
    const mapWidth = canvas.width - 2 * padding
    const mapHeight = canvas.height - 2 * padding

    const sortedDisasters = [...disasters].sort(
      (a, b) => URGENCY_Z_INDEX[a.urgency_level] - URGENCY_Z_INDEX[b.urgency_level],
    )

    sortedDisasters.forEach((disaster) => {
      const x = padding + ((disaster.longitude - minLon) / lonRange) * mapWidth
      const y = padding + ((maxLat - disaster.latitude) / latRange) * mapHeight

      if (disaster.urgency_level === "critical") {
        ctx.fillStyle = "rgba(239, 68, 68, 0.1)"
        ctx.beginPath()
        ctx.arc(x, y, 20, 0, Math.PI * 2)
        ctx.fill()
      }

      const color = URGENCY_COLORS[disaster.urgency_level] || "#666"
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, 8, 0, Math.PI * 2)
      ctx.fill()

      ctx.strokeStyle = "#fff"
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(x, y, 8, 0, Math.PI * 2)
      ctx.stroke()
    })

    setMapLoaded(true)
  }, [disasters])

  return (
    <div className="w-full h-full flex flex-col bg-background">
      <div className="flex-1 relative border border-border rounded-lg overflow-hidden">
        {loading ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background">
            <p className="text-muted-foreground">Loading map...</p>
          </div>
        ) : error ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 font-semibold">{error}</p>
              <button
                onClick={() => window.location.reload()}
                className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
              >
                Retry
              </button>
            </div>
          </div>
        ) : disasters.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center bg-background">
            <p className="text-muted-foreground">No disasters to display yet</p>
          </div>
        ) : (
          <>
            <canvas
              id="disaster-map-canvas"
              width={1200}
              height={800}
              className="w-full h-full"
              style={{ display: "block" }}
              onClick={(e) => {
                const canvas = e.currentTarget
                const rect = canvas.getBoundingClientRect()
                const x = e.clientX - rect.left
                const y = e.clientY - rect.top

                const lats = disasters.map((d) => d.latitude)
                const lons = disasters.map((d) => d.longitude)
                const minLat = Math.min(...lats)
                const maxLat = Math.max(...lats)
                const minLon = Math.min(...lons)
                const maxLon = Math.max(...lons)

                const latRange = maxLat - minLat || 1
                const lonRange = maxLon - minLon || 1

                const padding = 40
                const mapWidth = canvas.width - 2 * padding
                const mapHeight = canvas.height - 2 * padding

                disasters.forEach((disaster) => {
                  const dx = padding + ((disaster.longitude - minLon) / lonRange) * mapWidth
                  const dy = padding + ((maxLat - disaster.latitude) / latRange) * mapHeight

                  const distance = Math.sqrt((x - dx) ** 2 + (y - dy) ** 2)
                  if (distance < 15) {
                    setSelectedDisaster(disaster)
                  }
                })
              }}
            />

            <div className="absolute bottom-4 left-4 bg-card border border-border rounded-lg p-4 text-sm space-y-2">
              <p className="font-semibold text-foreground">Urgency Levels</p>
              {Object.entries(URGENCY_COLORS).map(([level, color]) => (
                <div key={level} className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }}></div>
                  <span className="capitalize text-muted-foreground">{level}</span>
                </div>
              ))}
            </div>

            {selectedDisaster && (
              <div className="absolute top-4 right-4 bg-card border border-border rounded-lg p-4 max-w-sm shadow-lg">
                <button
                  onClick={() => setSelectedDisaster(null)}
                  className="absolute top-2 right-2 text-muted-foreground hover:text-foreground"
                >
                  ✕
                </button>
                <h3 className="font-semibold text-foreground mb-2">{selectedDisaster.title}</h3>
                <p className="text-sm text-muted-foreground mb-1">{selectedDisaster.disaster_type}</p>
                <p className="text-sm">
                  <span className="font-semibold">Urgency:</span>{" "}
                  <span className="capitalize font-mono">{selectedDisaster.urgency_level}</span>
                </p>
                <p className="text-sm text-muted-foreground mt-2">
                  {selectedDisaster.latitude.toFixed(4)}, {selectedDisaster.longitude.toFixed(4)}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
