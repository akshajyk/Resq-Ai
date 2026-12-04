import type { Metadata } from "next"
import Image from "next/image"
import { redirect } from "next/navigation"
import { BadgeCheck, MapPin, Radio, ScrollText } from "lucide-react"
import { SignupForm } from "@/components/signup-form"
import { getCurrentUser } from "@/lib/auth/session"
import { isDemoMode } from "@/lib/env"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Join as a responder",
  description: "Join ResQ to see nearby incidents, claim assignments, and coordinate with other volunteers.",
}

const POINTS = [
  { icon: MapPin, text: "Nearby incidents, ranked by urgency and distance." },
  { icon: Radio, text: "A clear assignment flow: claimed, en route, on scene, resolved." },
  { icon: ScrollText, text: "One timeline for every field note, visible to the whole team." },
]

export default async function SignupPage() {
  const user = await getCurrentUser()
  if (user) redirect(user.role === "admin" ? "/admin" : "/volunteer")

  return (
    <section className="mx-auto grid w-full max-w-[1200px] items-start gap-12 px-5 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
      <div className="w-full max-w-[560px]">
        <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Responder sign-up</p>
        <h1 className="mt-3 text-[clamp(1.9rem,3.6vw,2.6rem)] font-semibold leading-[1.04] tracking-[-0.04em]">
          Join the response team.
        </h1>
        <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
          Tell us what you can do and roughly where you are based. You can change both later.
        </p>

        {isDemoMode() && (
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-accent/25 bg-accent/[0.06] px-3 py-1.5 text-[10.5px] text-[#FFD97A]">
            <BadgeCheck className="size-3.5" aria-hidden />
            Demo mode — the account is stored in the local demo database
          </div>
        )}

        <div className="mt-7 rounded-xl border border-white/[0.07] bg-[#101418] p-4 sm:p-6">
          <SignupForm />
        </div>
      </div>

      <div className="relative hidden overflow-hidden rounded-2xl border border-white/10 lg:mt-16 lg:block lg:aspect-[4/4.4]">
        <Image
          src="/seed/flood.webp"
          alt="Responders working through a flooded neighborhood"
          fill
          sizes="(min-width: 1024px) 45vw, 100vw"
          className="object-cover"
        />
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(8,10,12,0.25),rgba(8,10,12,0.94))]" />
        <div className="absolute inset-0 flex flex-col justify-end p-7">
          <p className="font-mono text-[9.5px] uppercase tracking-[0.2em] text-[#ffb59f]">Why join</p>
          <h2 className="mt-2.5 text-[1.6rem] font-semibold leading-[1.12] tracking-[-0.035em] text-white">
            Show up where you are actually needed.
          </h2>
          <ul className="mt-4 space-y-3">
            {POINTS.map((point) => (
              <li key={point.text} className="flex gap-2.5 text-[12px] leading-relaxed text-[#c4cdd5]">
                <point.icon className="mt-0.5 size-4 shrink-0 text-[#ff8a68]" aria-hidden />
                {point.text}
              </li>
            ))}
          </ul>
          <p className="mt-5 border-t border-white/10 pt-4 text-[10.5px] leading-relaxed text-[#98a4ae]">
            Volunteers coordinate; they do not replace professional emergency services. Never self-deploy into
            an unsafe scene.
          </p>
        </div>
      </div>
    </section>
  )
}
