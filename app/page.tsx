"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { AlertTriangle, MapPin, Users } from "lucide-react"
import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"

export default function HomePage() {
  const [stats, setStats] = useState({ reports: 0, activeVolunteers: 0, resolved: 0 })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchStats() {
      const supabase = createClient()
      try {
        const [reportsRes, volunteersRes, resolvedRes] = await Promise.all([
          supabase.from("disaster_reports").select("id", { count: "exact", head: true }),
          supabase.from("volunteers").select("id", { count: "exact", head: true }).eq("availability", true),
          supabase
            .from("assignments")
            .select("id", { count: "exact", head: true })
            .or("status.eq.resolved,status.eq.closed"),
        ])

        setStats({
          reports: reportsRes.count || 0,
          activeVolunteers: volunteersRes.count || 0,
          resolved: resolvedRes.count || 0,
        })
      } catch (error) {
        console.error("Error fetching stats:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchStats()
  }, [])

  return (
    <main className="min-h-screen bg-background text-foreground">
      {/* Header */}
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">ResQ</h1>
          </div>
          <nav className="flex items-center gap-4">
            <Link href="/volunteer-login">
              <Button variant="outline">Volunteer Login</Button>
            </Link>
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-6 py-20 md:py-32">
        <div className="flex flex-col items-center text-center gap-8">
          <div className="space-y-4">
            <h2 className="text-5xl md:text-6xl font-bold text-balance">
              Rapid Emergency Response for Disaster Situations
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto text-pretty">
              ResQ connects disaster reporters with trained volunteers and emergency responders in real-time. Report
              incidents, dispatch aid, and save lives.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Link href="/report-disaster">
              <Button size="lg" className="bg-primary hover:bg-primary/90">
                Report a Disaster
              </Button>
            </Link>
            <Link href="/volunteer-login">
              <Button size="lg" variant="outline">
                I'm a Volunteer
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="bg-card/50 border-y border-border">
        <div className="max-w-7xl mx-auto px-6 py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="flex flex-col items-center text-center">
              <div className="text-4xl font-bold text-primary mb-2">{stats.reports}</div>
              <p className="text-muted-foreground">Active Reports</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-4xl font-bold text-accent mb-2">{stats.activeVolunteers}</div>
              <p className="text-muted-foreground">Available Volunteers</p>
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-4xl font-bold text-secondary mb-2">{stats.resolved}</div>
              <p className="text-muted-foreground">Resolved Disasters</p>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="max-w-7xl mx-auto px-6 py-20">
        <h3 className="text-3xl font-bold text-center mb-12">How ResQ Works</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <Card className="border border-border bg-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <AlertTriangle className="w-6 h-6 text-primary" />
              <h4 className="font-semibold">Report</h4>
            </div>
            <p className="text-muted-foreground">
              Citizens quickly report disasters with location, images, and details without needing to create an account.
            </p>
          </Card>

          <Card className="border border-border bg-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <MapPin className="w-6 h-6 text-accent" />
              <h4 className="font-semibold">Verify</h4>
            </div>
            <p className="text-muted-foreground">
              AI analyzes reports for urgency level and disaster type. Volunteers receive notifications with map
              locations.
            </p>
          </Card>

          <Card className="border border-border bg-card p-6">
            <div className="flex items-center gap-3 mb-4">
              <Users className="w-6 h-6 text-secondary" />
              <h4 className="font-semibold">Respond</h4>
            </div>
            <p className="text-muted-foreground">
              Trained volunteers coordinate dispatch, assign tasks, and track incident status in real-time.
            </p>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border">
        <div className="max-w-7xl mx-auto px-6 py-12 text-center text-muted-foreground">
          <p>ResQ - Emergency Response Platform. Save lives, faster.</p>
        </div>
      </footer>
    </main>
  )
}
