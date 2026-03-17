"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, LogOut, MapPin, Clock, AlertCircle, CheckCircle2, MapIcon } from "lucide-react"
import { createClient } from "@/lib/supabase/client"

interface DisasterReport {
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
}

interface Assignment {
  id: string
  disaster_report_id: string
  status: string
}

const URGENCY_COLORS: Record<string, string> = {
  low: "bg-green-500",
  medium: "bg-yellow-500",
  high: "bg-orange-500",
  critical: "bg-red-500",
}

const URGENCY_BADGE_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
}

export default function VolunteerDashboard() {
  const router = useRouter()
  const [disasters, setDisasters] = useState<DisasterReport[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [user, setUser] = useState<any>(null)
  const [assignedDisasterIds, setAssignedDisasterIds] = useState<Set<string>>(new Set())
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [isAdmin, setIsAdmin] = useState(false)

  const fetchData = async () => {
    const supabase = createClient()

    try {
      const {
        data: { user: currentUser },
        error: userError,
      } = await supabase.auth.getUser()

      if (!currentUser) {
        router.push("/volunteer-login")
        return
      }

      setUser(currentUser)
      setIsAdmin(currentUser.email === "aliveisalive8354@gmail.com")

      const { data: reports, error: reportsError } = await supabase
        .from("disaster_reports")
        .select("*")
        .order("created_at", { ascending: false })

      if (reportsError) {
        setError(`Failed to load disasters: ${reportsError.message}`)
        setDisasters([])
      } else {
        setDisasters(reports || [])
      }

      const { data: assignmentData, error: assignmentsError } = await supabase
        .from("assignments")
        .select("id, disaster_report_id, status")
        .eq("volunteer_id", currentUser.id)

      if (!assignmentsError && assignmentData) {
        setAssignments(assignmentData)
        setAssignedDisasterIds(new Set(assignmentData.map((a) => a.disaster_report_id)))
      }
    } catch (error) {
      setError(`Unexpected error: ${error instanceof Error ? error.message : String(error)}`)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchData()
  }, [router])

  useEffect(() => {
    const interval = setInterval(fetchData, 3000)
    return () => clearInterval(interval)
  }, [])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
  }

  const handleAssign = async (disasterId: string) => {
    const supabase = createClient()

    try {
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser()

      if (!currentUser) return

      const { data: existingAssignment, error: checkError } = await supabase
        .from("assignments")
        .select("id")
        .eq("disaster_report_id", disasterId)
        .eq("volunteer_id", currentUser.id)
        .single()

      if (existingAssignment) {
        alert("You are already assigned to this disaster!")
        return
      }

      if (checkError && checkError.code !== "PGRST116") {
        throw checkError
      }

      const { error: insertError } = await supabase.from("assignments").insert({
        disaster_report_id: disasterId,
        volunteer_id: currentUser.id,
        status: "pending",
      })

      if (insertError) throw insertError

      setAssignedDisasterIds(new Set([...assignedDisasterIds, disasterId]))
      alert("You have been assigned to this disaster. Good luck!")
    } catch (error) {
      console.error("Error assigning:", error)
      alert("Failed to assign. Please try again.")
    }
  }

  return (
    <main className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between w-full">
          <Link href="/" className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">ResQ</h1>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user?.email}</span>
            {isAdmin && (
              <Link href="/admin/dashboard">
                <Button variant="outline" className="border-border bg-transparent">
                  Admin Panel
                </Button>
              </Link>
            )}
            <Button variant="outline" onClick={handleLogout} className="border-border bg-transparent">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-12 flex-1 w-full">
        <div className="mb-8">
          <h2 className="text-3xl font-bold mb-2">Active Disasters</h2>
          <p className="text-muted-foreground">View and respond to disaster reports in your area</p>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading disasters...</p>
          </div>
        ) : error ? (
          <Card className="border border-border bg-card p-12">
            <div className="text-center">
              <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
              <h3 className="text-xl font-semibold mb-2 text-red-600">Error Loading Disasters</h3>
              <p className="text-muted-foreground mb-4">{error}</p>
              <Button onClick={() => window.location.reload()} className="bg-primary hover:bg-primary/90">
                Retry
              </Button>
            </div>
          </Card>
        ) : disasters.length === 0 ? (
          <Card className="border border-border bg-card p-12 text-center">
            <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Active Disasters</h3>
            <p className="text-muted-foreground">All is quiet. We'll notify you when a new disaster is reported.</p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {disasters.map((disaster) => (
              <Card
                key={disaster.id}
                className={`border border-border bg-card overflow-hidden hover:shadow-lg transition cursor-pointer`}
              >
                {disaster.image_url && (
                  <div className="relative h-40 overflow-hidden">
                    <img
                      src={disaster.image_url || "/placeholder.svg"}
                      alt={disaster.title}
                      className="w-full h-full object-cover"
                    />
                    <div
                      className={`absolute top-3 right-3 ${URGENCY_COLORS[disaster.urgency_level] || "bg-gray-500"} text-white px-3 py-1 rounded-full text-sm font-semibold`}
                    >
                      {disaster.urgency_level.toUpperCase()}
                    </div>
                  </div>
                )}

                <div className="p-6">
                  <div className="mb-3">
                    <Badge className={`${URGENCY_BADGE_COLORS[disaster.urgency_level] || "bg-gray-100 text-gray-800"}`}>
                      {disaster.disaster_type}
                    </Badge>
                  </div>

                  <h3 className="text-lg font-semibold mb-2 line-clamp-2">{disaster.title}</h3>
                  <p className="text-sm text-muted-foreground mb-4 line-clamp-2">{disaster.description}</p>

                  <div className="space-y-2 mb-4 text-sm">
                    {disaster.latitude && disaster.longitude && (
                      <div className="flex items-start gap-2 text-muted-foreground">
                        <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                        <span>
                          {disaster.latitude.toFixed(4)}, {disaster.longitude.toFixed(4)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <Clock className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span>{new Date(disaster.created_at).toLocaleString()}</span>
                    </div>
                    <div className="flex items-start gap-2 text-muted-foreground">
                      <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                      <span className="capitalize">
                        {assignedDisasterIds.has(disaster.id)
                          ? assignments.find((a) => a.disaster_report_id === disaster.id)?.status || disaster.status
                          : disaster.status}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4 border-t border-border">
                    <Link href={`/volunteer/disaster/${disaster.id}`} className="flex-1">
                      <Button variant="outline" className="w-full border-border bg-transparent">
                        <MapIcon className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                    </Link>
                    <Button
                      onClick={() => handleAssign(disaster.id)}
                      className="flex-1 bg-primary hover:bg-primary/90"
                      disabled={assignedDisasterIds.has(disaster.id)}
                    >
                      {assignedDisasterIds.has(disaster.id) ? "Assigned" : "Assign to Me"}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      <footer className="border-t border-border mt-12">
        <div className="max-w-7xl mx-auto px-6 py-8 text-center text-muted-foreground text-sm">
          <p>ResQ - Emergency Response Platform. Save lives, faster.</p>
        </div>
      </footer>
    </main>
  )
}
