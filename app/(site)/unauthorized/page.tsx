import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, LockKeyhole } from "lucide-react"
import { Button } from "@/components/ui/button"
import { getCurrentUser } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Access restricted",
  robots: { index: false },
}

export default async function UnauthorizedPage() {
  const user = await getCurrentUser()

  return (
    <div className="mx-auto flex min-h-[60vh] w-full max-w-[1200px] flex-col items-center justify-center px-5 py-16 text-center sm:px-6">
      <span className="grid size-12 place-items-center rounded-xl border border-border bg-white/[0.03] text-muted-foreground">
        <LockKeyhole className="size-5" aria-hidden />
      </span>
      <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Access restricted</p>
      <h1 className="mt-3 max-w-md text-[clamp(1.7rem,3.4vw,2.4rem)] font-semibold leading-[1.08] tracking-[-0.04em]">
        This area needs a different role.
      </h1>
      <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-muted-foreground">
        {user
          ? `You are signed in as ${user.name} (${user.role}). The page you tried to open is limited to another role.`
          : "Sign in with the right responder or admin account to continue."}
      </p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <Button asChild>
          <Link href={user?.role === "admin" ? "/admin" : user ? "/volunteer" : "/login"}>
            {user ? "Open my workspace" : "Sign in"}
            <ArrowRight aria-hidden />
          </Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/incidents">Back to the public board</Link>
        </Button>
      </div>
    </div>
  )
}
