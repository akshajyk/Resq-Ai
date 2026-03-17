import { AlertTriangle, ArrowLeft, MapPin, Clock, AlertCircle, Phone, Mail } from "lucide-react"
import Link from "next/link"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { createClient } from "@/lib/supabase/server"
import { DisasterAssignmentClient } from "./client"
import { redirect } from "next/navigation"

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

export default async function DisasterDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/volunteer-login")
  }

  const { data: disaster, error: fetchError } = await supabase
    .from("disaster_reports")
    .select("*")
    .eq("id", id)
    .single()

  if (fetchError || !disaster) {
    return (
      <main className="min-h-screen bg-background">
        <header className="border-b border-border">
          <div className="max-w-7xl mx-auto px-6 py-6">
            <Link href="/volunteer/dashboard" className="flex items-center gap-3">
              <AlertTriangle className="w-8 h-8 text-primary" />
              <h1 className="text-2xl font-bold">ResQ</h1>
            </Link>
          </div>
        </header>
        <div className="max-w-4xl mx-auto px-6 py-12">
          <Card className="border border-border bg-card p-8 text-center">
            <h2 className="text-xl font-semibold">Disaster not found</h2>
          </Card>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <Link href="/volunteer/dashboard" className="flex items-center gap-2 text-accent hover:underline">
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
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
            <div className="space-y-3">
              <DisasterAssignmentClient disasterId={id} currentUserId={user.id} />
              <a
                href={`https://maps.google.com/?q=${disaster.latitude},${disaster.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <button className="w-full px-4 py-2 border border-border rounded-md hover:bg-accent/50 transition-colors">
                  <MapPin className="w-4 h-4 inline mr-2" />
                  Open in Maps
                </button>
              </a>
            </div>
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
