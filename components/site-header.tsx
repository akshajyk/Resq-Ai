"use client"

import { useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { LogOut, Menu, Plus, UserRound, X } from "lucide-react"
import { toast } from "sonner"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { SessionUser } from "@/lib/types"

const LINKS = [
  { href: "/incidents", label: "Incident board" },
  { href: "/map", label: "Live map" },
  { href: "/signup", label: "Join as responder" },
]

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("")
}

export function SiteHeader({ user }: { user: SessionUser | null }) {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  async function logout() {
    setLoggingOut(true)
    try {
      await fetch("/api/auth/logout", { method: "POST" })
      toast.success("Signed out")
      setOpen(false)
      router.push("/")
      router.refresh()
    } catch {
      toast.error("Could not sign out. Try again.")
    } finally {
      setLoggingOut(false)
    }
  }

  const dashboardHref = user?.role === "admin" ? "/admin" : "/volunteer"

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-background/85 backdrop-blur-xl">
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-primary/60 to-transparent" />
      <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-6">
        <Brand />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {LINKS.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`)
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-[13.5px] transition-colors",
                  active ? "bg-white/[0.06] text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {link.label}
              </Link>
            )
          })}
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          {user ? (
            <>
              <Link
                href={dashboardHref}
                className="flex items-center gap-2.5 rounded-full border border-border bg-white/[0.02] py-1 pl-1 pr-3 transition-colors hover:border-[#3a444e] hover:bg-white/[0.05]"
              >
                <span className="grid size-7 place-items-center rounded-full bg-primary/15 text-[11px] font-semibold text-primary">
                  {initials(user.name)}
                </span>
                <span className="flex flex-col leading-none">
                  <span className="text-xs font-medium text-foreground">{user.name}</span>
                  <span className="mt-0.5 text-[10px] capitalize text-muted-foreground">{user.role}</span>
                </span>
              </Link>
              <Button variant="ghost" size="icon" onClick={logout} disabled={loggingOut} aria-label="Sign out">
                <LogOut />
              </Button>
            </>
          ) : (
            <Link
              href="/login"
              className="rounded-lg px-3 py-2 text-[13.5px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Sign in
            </Link>
          )}
          <Button asChild>
            <Link href="/report">
              <Plus aria-hidden />
              Report incident
            </Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          className="grid size-10 place-items-center rounded-lg border border-border text-muted-foreground lg:hidden"
          aria-expanded={open}
          aria-label={open ? "Close menu" : "Open menu"}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/[0.06] bg-[#0b0e11] px-5 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col" aria-label="Mobile">
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "rounded-lg px-3 py-3 text-sm",
                  pathname === link.href ? "bg-white/[0.05] text-foreground" : "text-muted-foreground",
                )}
              >
                {link.label}
              </Link>
            ))}
            {user ? (
              <>
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className="mt-1 flex items-center gap-2 rounded-lg px-3 py-3 text-sm text-foreground"
                >
                  <UserRound className="size-4 text-primary" />
                  {user.role === "admin" ? "Admin console" : "Responder dashboard"}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  disabled={loggingOut}
                  className="flex items-center gap-2 rounded-lg px-3 py-3 text-left text-sm text-muted-foreground"
                >
                  <LogOut className="size-4" />
                  Sign out
                </button>
              </>
            ) : (
              <Link
                href="/login"
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-3 text-sm text-muted-foreground"
              >
                Sign in
              </Link>
            )}
          </nav>
          <Button asChild className="mt-3 w-full" size="lg">
            <Link href="/report" onClick={() => setOpen(false)}>
              <Plus aria-hidden />
              Report an incident
            </Link>
          </Button>
        </div>
      )}
    </header>
  )
}
