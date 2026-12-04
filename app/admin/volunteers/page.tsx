import type { Metadata } from "next"
import Link from "next/link"
import { UserPlus } from "lucide-react"
import { AdminVolunteerTable } from "@/components/admin-volunteer-table"
import { Button } from "@/components/ui/button"
import { requireUser } from "@/lib/auth/session"
import { getStore } from "@/lib/data"
import { isDemoMode } from "@/lib/env"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Volunteer roster",
  robots: { index: false },
}

export default async function AdminVolunteersPage() {
  await requireUser(["admin"])
  const volunteers = await getStore().listVolunteers()
  const available = volunteers.filter((volunteer) => volunteer.available).length
  const admins = volunteers.filter((volunteer) => volunteer.role === "admin").length

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-primary">Responder roster</p>
          <h1 className="mt-2 text-[clamp(1.7rem,3vw,2.2rem)] font-semibold leading-[1.05] tracking-[-0.035em]">
            Who is on call.
          </h1>
          <p className="mt-2 max-w-xl text-[13px] leading-relaxed text-muted-foreground">
            {available} of {volunteers.length} responders are available. Toggle duty status here; the change is
            attributed to your admin account.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/signup" target="_blank" rel="noreferrer">
              <UserPlus aria-hidden />
              Sign-up page
            </Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { label: "On roster", value: volunteers.length, color: "#8B98A5" },
          { label: "Available", value: available, color: "#3DD68C" },
          { label: "Off duty", value: volunteers.length - available, color: "#FFC53D" },
          { label: "Admins", value: admins, color: "#FF5C35" },
        ].map((item) => (
          <span
            key={item.label}
            className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-white/[0.02] px-3 py-1.5 text-[11px] text-muted-foreground"
          >
            <span className="size-1.5 rounded-full" style={{ background: item.color }} aria-hidden />
            {item.label}
            <span className="tabular text-foreground">{item.value}</span>
          </span>
        ))}
        {isDemoMode() && (
          <span className="ml-auto hidden items-center gap-2 rounded-full border border-accent/20 bg-accent/[0.05] px-3 py-1.5 text-[10.5px] text-[#c9b98c] sm:inline-flex">
            Demo roster is seeded locally
          </span>
        )}
      </div>

      <AdminVolunteerTable volunteers={volunteers} />
    </div>
  )
}
