"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { AlertTriangle, LogOut, Trash2, BarChart3, Users, AlertCircle } from "lucide-react"
import { createClient } from "@/lib/supabase/client"
import { deletDisaster } from "@/app/actions/delete-disaster"

interface DisasterWithAssignment {
  id: string
  title: string
  disaster_type: string
  urgency_level: string
  created_at: string
  assignment_status: string | null
}

interface AdminStats {
  totalReports: number
  activeReports: number
  resolvedReports: number
  totalVolunteers: number
}

const URGENCY_BADGE_COLORS: Record<string, string> = {
  low: "bg-green-100 text-green-800",
  medium: "bg-yellow-100 text-yellow-800",
  high: "bg-orange-100 text-orange-800",
  critical: "bg-red-100 text-red-800",
}

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-gray-100 text-gray-800",
  in_progress: "bg-blue-100 text-blue-800",
  closed: "bg-yellow-100 text-yellow-800",
  resolved: "bg-green-100 text-green-800",
}

export default function AdminDashboard() {
  const router = useRouter()
  const [reports, setReports] = useState<DisasterWithAssignment[]>([])
  const [stats, setStats] = useState<AdminStats>({
    totalReports: 0,
    activeReports: 0,
    resolvedReports: 0,
    totalVolunteers: 0,
  })
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchData = async () => {
      const supabase = createClient()

      try {
        // Verify admin access
        const {
          data: { user: currentUser },
        } = await supabase.auth.getUser()

        if (!currentUser || currentUser.email !== "aliveisalive8354@gmail.com") {
          router.push("/admin/login")
          return
        }

        setUser(currentUser)

        // Fetch all reports with their assignment status
        const { data: reportsData } = await supabase
          .from("disaster_reports")
          .select(
            `
            id,
            title,
            disaster_type,
            urgency_level,
            created_at,
            assignments(status)
          `,
          )
          .order("created_at", { ascending: false })
          .limit(10)

        // Transform data to include assignment status
        const transformedReports = (reportsData || []).map((report: any) => ({
          id: report.id,
          title: report.title,
          disaster_type: report.disaster_type,
          urgency_level: report.urgency_level,
          created_at: report.created_at,
          assignment_status: report.assignments?.[0]?.status || "pending",
        }))

        setReports(transformedReports)

        const [allReports, volunteers] = await Promise.all([
          supabase.from("disaster_reports").select("id", { count: "exact", head: true }),
          supabase.from("volunteers").select("id", { count: "exact", head: true }),
        ])

        const { data: assignmentsData } = await supabase.from("assignments").select("status")

        const activeCount = (assignmentsData || []).filter((a) => a.status === "pending").length
        const resolvedCount = (assignmentsData || []).filter(
          (a) => a.status === "resolved" || a.status === "closed",
        ).length

        setStats({
          totalReports: allReports.count || 0,
          activeReports: activeCount,
          resolvedReports: resolvedCount,
          totalVolunteers: volunteers.count || 0,
        })
      } catch (error) {
        console.error("Error fetching admin data:", error)
        router.push("/admin/login")
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [router])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
  }

  const handleDeleteReport = async (reportId: string) => {
    if (!confirm("Are you sure you want to delete this report?")) return

    try {
      console.log("[v0] Deleting report:", reportId)
      const result = await deletDisaster(reportId)

      if (!result.success) {
        alert("Failed to delete report: " + result.error)
        return
      }

      // Remove from local state immediately for better UX
      setReports(reports.filter((r) => r.id !== reportId))

      // Refresh stats
      const supabase = createClient()
      const [allReports, volunteers] = await Promise.all([
        supabase.from("disaster_reports").select("id", { count: "exact", head: true }),
        supabase.from("volunteers").select("id", { count: "exact", head: true }),
      ])

      const { data: assignmentsData } = await supabase.from("assignments").select("status")

      const activeCount = (assignmentsData || []).filter((a) => a.status === "pending").length
      const resolvedCount = (assignmentsData || []).filter(
        (a) => a.status === "resolved" || a.status === "closed",
      ).length

      setStats({
        totalReports: allReports.count || 0,
        activeReports: activeCount,
        resolvedReports: resolvedCount,
        totalVolunteers: volunteers.count || 0,
      })

      alert("Report deleted successfully")
    } catch (error) {
      console.error("[v0] Error deleting report:", error)
      alert("Failed to delete report")
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading admin dashboard...</p>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <AlertTriangle className="w-8 h-8 text-primary" />
            <h1 className="text-2xl font-bold">ResQ Admin</h1>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">{user?.email}</span>
            <Button variant="outline" onClick={handleLogout} className="border-border bg-transparent">
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-6 py-12">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
          <Card className="border border-border bg-card p-6">
            <div className="flex items-center gap-4">
              <BarChart3 className="w-8 h-8 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total Reports</p>
                <p className="text-2xl font-bold">{stats.totalReports}</p>
              </div>
            </div>
          </Card>

          <Card className="border border-border bg-card p-6">
            <div className="flex items-center gap-4">
              <AlertCircle className="w-8 h-8 text-orange-500" />
              <div>
                <p className="text-sm text-muted-foreground">Active Reports</p>
                <p className="text-2xl font-bold">{stats.activeReports}</p>
              </div>
            </div>
          </Card>

          <Card className="border border-border bg-card p-6">
            <div className="flex items-center gap-4">
              <Users className="w-8 h-8 text-accent" />
              <div>
                <p className="text-sm text-muted-foreground">Total Volunteers</p>
                <p className="text-2xl font-bold">{stats.totalVolunteers}</p>
              </div>
            </div>
          </Card>

          <Card className="border border-border bg-card p-6">
            <div className="flex items-center gap-4">
              <AlertTriangle className="w-8 h-8 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Resolved</p>
                <p className="text-2xl font-bold">{stats.resolvedReports}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Recent Reports Table */}
        <Card className="border border-border bg-card">
          <div className="p-6 border-b border-border">
            <h2 className="text-2xl font-bold">Recent Disaster Reports</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Title</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Type</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Urgency</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Status</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Created</th>
                  <th className="px-6 py-4 text-left font-semibold text-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.id} className="border-b border-border hover:bg-card/50">
                    <td className="px-6 py-4">{report.title}</td>
                    <td className="px-6 py-4">{report.disaster_type}</td>
                    <td className="px-6 py-4">
                      <Badge className={URGENCY_BADGE_COLORS[report.urgency_level]}>{report.urgency_level}</Badge>
                    </td>
                    <td className="px-6 py-4">
                      <Badge className={STATUS_COLORS[report.assignment_status || "pending"]}>
                        {report.assignment_status || "pending"}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 text-muted-foreground">
                      {new Date(report.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleDeleteReport(report.id)}
                          className="p-1 hover:bg-destructive/20 rounded text-destructive"
                          title="Delete report"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {reports.length === 0 && <div className="p-12 text-center text-muted-foreground">No reports to display</div>}
          {error && <div className="p-12 text-center text-destructive">{error}</div>}
        </Card>
      </div>
    </main>
  )
}
