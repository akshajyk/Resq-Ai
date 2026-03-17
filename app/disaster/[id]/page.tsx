import type { Metadata } from "next"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ArrowLeft, MapPin, Clock, AlertCircle, Phone, Mail } from "lucide-react"
import { createClient } from "@/lib/supabase/server"

interface DisasterDetail {
  id: string
  title: string
  description: string
  disaster_type: string
  latitude: number
  longitude: number
  urgency_level: string
  status: string
  created_at: string
  image_url?: string
  ai_classification?: string
}

const URGENCY_COLORS: Record<string, string> = {
  low: "bg-green-500",
  medium: "bg-yellow-500",
  high: "bg-orange-500",
  critical: "bg-red-500",
}

export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const supabase = await createClient()
  const { data: disaster } = await supabase.from("disaster_reports").select("*").eq("id", params.id).single()

  if (!disaster) {
    return {
      title: "Disaster Not Found - ResQ",
      description: "The requested disaster report could not be found.",
    }
  }

  return {
    title: `${disaster.title} - ResQ Disaster Report`,
    description: disaster.description,
  }
}

export default async function PublicDisasterDetailPage({ params }: { params: { id: string } }) {
  const supabase = await createClient()

  const { data: disaster } = await supabase.from("disaster_reports").select("*").eq("id", params.id).single()

  if (!disaster) {
    return (
      <main className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <Link href="/" className="flex items-center gap-2 text-accent hover:underline">
              <ArrowLeft className="w-5 h-5" />
              Back to Home
            </Link>
          </div>
        </header>
        <div className="max-w-4xl mx-auto px-6 py-12">
          <Card className="border border-border bg-card p-8 text-center">
            <h2 className="text-xl font-semibold">Disaster not found</h2>
            <p className="text-muted-foreground mt-2">The disaster report you're looking for doesn't exist.</p>
          </Card>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <Link href="/" className="flex items-center gap-2 text-accent hover:underline">
            <ArrowLeft className="w-5 h-5" />
            Back to Home
          </Link>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-6 py-12">
        {disaster.image_url && (
          <div className="relative h-64 md:h-96 rounded-lg overflow-hidden mb-8">
            <img
              src={disaster.image_url || "/placeholder.svg"}
              alt={disaster.title}
              className="w-full h-full object-cover"
            />
            <div
              className={`absolute top-4 right-4 ${URGENCY_COLORS[disaster.urgency_level] || "bg-gray-500"} text-white px-4 py-2 rounded-full font-semibold`}
            >
              {disaster.urgency_level.toUpperCase()}
            </div>
          </div>
        )}

        <Card className="border border-border bg-card p-8 mb-8">
          <div className="mb-6">
            <Badge className="bg-blue-100 text-blue-800 mb-4">{disaster.disaster_type}</Badge>
            <h1 className="text-4xl font-bold mb-2">{disaster.title}</h1>
            <p className="text-lg text-muted-foreground">{disaster.description}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8 border-y border-border">
            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Location</h3>
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-mono text-sm">{disaster.latitude?.toFixed(6)}</p>
                  <p className="font-mono text-sm">{disaster.longitude?.toFixed(6)}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Timeline</h3>
              <div className="flex items-start gap-3">
                <Clock className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm">{new Date(disaster.created_at).toLocaleDateString()}</p>
                  <p className="text-sm text-muted-foreground">{new Date(disaster.created_at).toLocaleTimeString()}</p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold text-foreground">Status</h3>
              <div className="flex items-start gap-3">
                <AlertCircle className="w-5 h-5 text-primary mt-0.5 flex-shrink-0" />
                <p className="capitalize">{disaster.status}</p>
              </div>
            </div>

            {disaster.ai_classification && (
              <div className="space-y-4">
                <h3 className="font-semibold text-foreground">AI Classification</h3>
                <div className="text-sm">
                  {(() => {
                    try {
                      const parsed = JSON.parse(disaster.ai_classification)
                      return (
                        <div>
                          <p>
                            <strong>Actions:</strong> {parsed.actions?.join(", ") || "N/A"}
                          </p>
                          <p>
                            <strong>Confidence:</strong> {parsed.confidence}%
                          </p>
                        </div>
                      )
                    } catch {
                      return <p>{disaster.ai_classification}</p>
                    }
                  })()}
                </div>
              </div>
            )}
          </div>

          <div className="mt-8 space-y-4">
            <h3 className="font-semibold text-foreground">Quick Actions</h3>
            <a
              href={`https://maps.google.com/?q=${disaster.latitude},${disaster.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Button className="w-full bg-primary hover:bg-primary/90">
                <MapPin className="w-4 h-4 mr-2" />
                Open Location in Maps
              </Button>
            </a>
            <p className="text-xs text-muted-foreground text-center">
              Are you a volunteer? Sign in to help respond to this disaster.
            </p>
            <Link href="/volunteer-login" className="block">
              <Button variant="outline" className="w-full border-border bg-transparent">
                Volunteer Login
              </Button>
            </Link>
          </div>
        </Card>

        <Card className="border border-border bg-card p-8">
          <h3 className="font-semibold text-foreground mb-4">Emergency Resources</h3>
          <div className="space-y-2 text-sm text-muted-foreground">
            <p className="flex items-center gap-2">
              <Phone className="w-4 h-4" />
              Emergency: 911
            </p>
            <p className="flex items-center gap-2">
              <Mail className="w-4 h-4" />
              Incident Report ID: {disaster.id}
            </p>
          </div>
        </Card>
      </div>
    </main>
  )
}
