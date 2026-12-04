"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  ArrowUpRight,
  LogOut,
  Map as MapIcon,
  Menu,
  Radio,
  Siren,
  ScrollText,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { initials } from "@/lib/format"
import type { SessionUser } from "@/lib/types"
import { cn } from "@/lib/utils"

export type DashboardIcon = "overview" | "incidents" | "map" | "volunteers" | "audit" | "availability"

export interface DashboardNavItem {
  href: string
  label: string
  icon: DashboardIcon
  exact?: boolean
}

const ICONS: Record<DashboardIcon, LucideIcon> = {
  overview: ShieldCheck,
  incidents: Siren,
  map: MapIcon,
  volunteers: Users,
  audit: ScrollText,
  availability: Radio,
}

export function DashboardShell({
  user,
  variant,
  nav,
  title,
  children,
}: {
  user: SessionUser
  variant: "volunteer" | "admin"
  nav: DashboardNavItem[]
  title?: string
  children: ReactNode
}) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  async function logout() {
    setLoggingOut(true)
    try {
      await fetch("/api/auth/logout", { method: "POST" })
      router.push("/")
      router.refresh()
      toast.success("Signed out")
    } catch {
      toast.error("Could not sign out. Try again.")
      setLoggingOut(false)
    }
  }

  const workspaceLabel = variant === "admin" ? "Incident command" : "Responder workspace"

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/[0.06] px-5">
        <Brand />
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="grid size-8 place-items-center rounded-md text-muted-foreground lg:hidden"
          aria-label="Close navigation"
        >
          <X className="size-4" />
        </button>
      </div>

      <div className="px-4 pt-5">
        <div className="flex items-center justify-between rounded-lg border border-white/[0.06] bg-white/[0.02] px-3 py-2">
          <span className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
            {workspaceLabel}
          </span>
          <span className={cn("live-dot", variant === "admin" && "!bg-primary before:!border-primary")} aria-hidden />
        </div>
      </div>

      <nav className="mt-4 flex-1 space-y-1 px-3" aria-label="Workspace">
        {nav.map((item) => {
          const Icon = ICONS[item.icon]
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`)
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-[13.5px] transition-colors",
                active
                  ? "bg-white/[0.07] text-foreground"
                  : "text-muted-foreground hover:bg-white/[0.04] hover:text-foreground",
              )}
              aria-current={active ? "page" : undefined}
            >
              <Icon className={cn("size-4", active ? "text-primary" : "text-[#7d8a96]")} aria-hidden />
              <span className="flex-1">{item.label}</span>
              {active && <span className="size-1.5 rounded-full bg-primary" aria-hidden />}
            </Link>
          )
        })}
      </nav>

      <div className="shrink-0 border-t border-white/[0.06] p-4">
        <div className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12.5px] font-medium text-foreground">{user.name}</p>
            <p className="truncate text-[10.5px] capitalize text-muted-foreground">
              {user.role} · {user.email}
            </p>
          </div>
        </div>
        <div className="mt-2 flex items-center gap-1">
          <Link
            href="/"
            className="flex flex-1 items-center gap-2 rounded-md px-2.5 py-2 text-[12px] text-muted-foreground transition-colors hover:bg-white/[0.04] hover:text-foreground"
          >
            <ArrowUpRight className="size-3.5" aria-hidden />
            Public site
          </Link>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={logout}
            disabled={loggingOut}
            aria-label="Sign out"
            className="text-muted-foreground"
          >
            <LogOut />
          </Button>
        </div>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#0a0d10] lg:grid lg:grid-cols-[252px_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-screen border-r border-white/[0.06] bg-[#0b0e11] lg:block">
        {sidebar}
      </aside>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            className="absolute inset-0 bg-black/65 backdrop-blur-sm"
            onClick={() => setOpen(false)}
            aria-label="Close navigation"
          />
          <div className="absolute inset-y-0 left-0 w-[272px] border-r border-white/[0.08] bg-[#0b0e11]">
            {sidebar}
          </div>
        </div>
      )}

      <div className="min-w-0">
        <div className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-white/[0.06] bg-[#0a0d10]/90 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="grid size-9 place-items-center rounded-lg border border-border text-muted-foreground lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="size-4" />
            </button>
            <div className="hidden items-center gap-2 text-[12px] text-muted-foreground lg:flex">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em]">{workspaceLabel}</span>
              {title && (
                <>
                  <span className="text-[#3d474f]">/</span>
                  <span className="text-foreground">{title}</span>
                </>
              )}
            </div>
            <span className="text-sm font-medium lg:hidden">{title || workspaceLabel}</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-success/25 bg-success/10 px-2.5 py-1 text-[10.5px] text-[#7BEBB6] sm:inline-flex">
              <span className="live-dot !size-1.5" aria-hidden />
              Live data
            </span>
            <span className="grid size-8 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary lg:hidden">
              {initials(user.name)}
            </span>
          </div>
        </div>

        <main className="mx-auto w-full max-w-[1180px] px-5 py-8 sm:px-8 sm:py-10">{children}</main>
      </div>
    </div>
  )
}
