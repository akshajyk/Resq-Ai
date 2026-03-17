"use client"

import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LogOut, ArrowLeft } from "lucide-react"
import LiveDisasterMap from "@/components/live-disaster-map"
import { createClient } from "@/lib/supabase/client"
import { useEffect, useState } from "react"

export default function AdminMapPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    const checkAuth = async () => {
      const supabase = createClient()
      const {
        data: { user: currentUser },
      } = await supabase.auth.getUser()

      if (!currentUser || currentUser.email !== "aliveisalive8354@gmail.com") {
        router.push("/admin/login")
      } else {
        setUser(currentUser)
      }
    }

    checkAuth()
  }, [router])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push("/")
  }

  return (
    <main className="min-h-screen bg-background flex flex-col">
      <header className="border-b border-border">
        <div className="max-w-7xl mx-auto w-full px-6 py-6 flex items-center justify-between">
          <Link href="/admin/dashboard" className="flex items-center gap-2 text-accent hover:underline">
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </Link>
          <h1 className="text-2xl font-bold">Live Disaster Map</h1>
          <Button variant="outline" onClick={handleLogout} className="border-border bg-transparent">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <div className="flex-1 p-6">
        <div className="w-full h-full rounded-lg overflow-hidden">
          <LiveDisasterMap />
        </div>
      </div>
    </main>
  )
}
