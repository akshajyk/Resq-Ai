import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"
import { CheckCircle2, MapPinned, ScrollText, ShieldCheck } from "lucide-react"
import { LoginForm } from "@/components/login-form"
import { getCurrentUser, safeNextPath } from "@/lib/auth/session"
import { isDemoMode } from "@/lib/env"
import { DEMO_ACCOUNTS } from "@/lib/data/seed"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to the ResQ responder workspace to claim incidents, update status, and post field notes.",
}

const POINTS = [
  { icon: MapPinned, text: "The same live board the public sees, with dispatch controls on top." },
  { icon: CheckCircle2, text: "Claim an incident, mark en route, on scene, and resolved in two taps." },
  { icon: ScrollText, text: "Every status change and field note is recorded against your name." },
]

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; role?: string }>
}) {
  const user = await getCurrentUser()
  if (user) redirect(user.role === "admin" ? "/admin" : "/volunteer")

  const params = await searchParams
  const nextPath = params.next ? safeNextPath(params.next, "") : undefined
  const demo = isDemoMode()
  const accounts = demo
    ? [
        {
          label: `Volunteer · ${DEMO_ACCOUNTS.volunteer.name}`,
          email: DEMO_ACCOUNTS.volunteer.email,
          password: DEMO_ACCOUNTS.volunteer.password,
          detail: "Claim and update incidents",
        },
        {
          label: `Admin · ${DEMO_ACCOUNTS.admin.name}`,
          email: DEMO_ACCOUNTS.admin.email,
          password: DEMO_ACCOUNTS.admin.password,
          detail: "Full incident control",
        },
      ]
    : []

  return (
    <section className="mx-auto grid w-full max-w-[1200px] items-center gap-12 px-5 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_1fr] lg:gap-16">
      <div className="flex justify-center lg:justify-start">
        <LoginForm nextPath={nextPath} demo={demo} accounts={accounts} />
      </div>

      <div className="relative hidden overflow-hidden rounded-2xl border border-white/10 lg:block lg:aspect-[4/4.6]">
        <Image
          src="/seed/relief.webp"
          alt="Volunteers coordinating supplies at a relief point"
          fill
          sizes="(min-width: 1024px) 50vw, 100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,10,12,0.35),rgba(8,10,12,0.92))]" />
        <div className="absolute inset-0 flex flex-col justify-end p-7">
          <p className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#ffb59f]">
            <ShieldCheck className="size-3.5" aria-hidden />
            Responder workspace
          </p>
          <h2 className="mt-2.5 text-[1.7rem] font-semibold leading-[1.1] tracking-[-0.035em] text-white">
            The board responders actually use.
          </h2>
          <ul className="mt-4 space-y-2.5">
            {POINTS.map((point) => (
              <li key={point.text} className="flex gap-2.5 text-[12px] leading-relaxed text-[#c4cdd5]">
                <point.icon className="mt-0.5 size-4 shrink-0 text-[#ff8a68]" aria-hidden />
                {point.text}
              </li>
            ))}
          </ul>
          <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
            <span className="live-dot !size-1.5" aria-hidden />
            <span className="text-[10.5px] text-[#98a4ae]">
              Role is enforced server-side. Contact details stay hidden from the public board.
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}
