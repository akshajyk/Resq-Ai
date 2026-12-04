import type { Metadata } from "next"
import Link from "next/link"
import { CheckCircle2, MessageSquareText, PhoneCall, Radio, ShieldCheck, Sparkles } from "lucide-react"
import { ReportForm } from "@/components/report-form"
import { getCurrentUser } from "@/lib/auth/session"

export const dynamic = "force-dynamic"

export const metadata: Metadata = {
  title: "Report an incident",
  description:
    "Report a flood, fire, earthquake, or medical emergency in under a minute. No account required. Automated triage runs immediately.",
}

const NEXT_STEPS = [
  {
    icon: Sparkles,
    title: "Triage runs immediately",
    body: "Rules score severity and list first actions before you close the tab. AI refines the read when connected.",
  },
  {
    icon: Radio,
    title: "Responders see the pin",
    body: "The report appears on the shared board and map. Nearby volunteers can claim it and move.",
  },
  {
    icon: MessageSquareText,
    title: "The record stays live",
    body: "Claims, status changes, and field notes append to one public timeline you can follow.",
  },
]

export default async function ReportPage() {
  const user = await getCurrentUser()

  return (
    <>
      <section className="relative overflow-hidden border-b border-white/[0.06]">
        <div className="surface-grid absolute inset-0 opacity-40" aria-hidden />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent to-background" aria-hidden />
        <div className="relative mx-auto w-full max-w-[1200px] px-5 py-10 sm:px-6 sm:py-12">
          <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Citizen intake</p>
          <div className="mt-3 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h1 className="max-w-2xl text-[clamp(2rem,4.2vw,3.2rem)] font-semibold leading-[1.03] tracking-[-0.04em]">
                Report an incident.
              </h1>
              <p className="mt-3 max-w-xl text-[14px] leading-relaxed text-muted-foreground">
                Under a minute, on any phone, no account. Give responders enough to act — location, severity,
                and what changed.
              </p>
            </div>
            <div className="flex items-center gap-2 rounded-full border border-success/25 bg-success/[0.07] px-3 py-1.5 text-[11px] text-[#a9e8c9]">
              <CheckCircle2 className="size-3.5" aria-hidden />
              Intake open · public board updating live
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-[1200px] gap-8 px-5 py-8 sm:px-6 sm:py-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <ReportForm
          defaultName={user?.name ?? ""}
          defaultContact={user?.email ?? ""}
        />

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <div className="panel p-4 sm:p-5">
            <p className="font-mono text-[9.5px] uppercase tracking-[0.18em] text-muted-foreground">
              What happens next
            </p>
            <ol className="mt-4 space-y-5">
              {NEXT_STEPS.map((step, index) => (
                <li key={step.title} className="flex gap-3">
                  <span className="relative mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg border border-border bg-[#12171c] text-primary">
                    <step.icon className="size-3.5" aria-hidden />
                    {index < NEXT_STEPS.length - 1 && (
                      <span
                        className="absolute left-1/2 top-[calc(100%+2px)] h-[22px] w-px -translate-x-1/2 bg-white/10"
                        aria-hidden
                      />
                    )}
                  </span>
                  <div>
                    <h2 className="text-[12.5px] font-semibold">{step.title}</h2>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className="panel border-destructive/25 p-4 sm:p-5">
            <div className="flex items-center gap-2 text-[#ff9a9b]">
              <PhoneCall className="size-4" aria-hidden />
              <h2 className="text-[12.5px] font-semibold">Immediate danger?</h2>
            </div>
            <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted-foreground">
              Call emergency services now. File the ResQ report when it is safe to do so.
            </p>
            <a
              href="tel:911"
              className="mt-3 flex h-10 items-center justify-center rounded-lg border border-destructive/35 bg-destructive/10 text-[13px] font-semibold tracking-wide text-[#ffb4b5] transition-colors hover:bg-destructive/20"
            >
              Call 911
            </a>
          </div>

          <div className="panel p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="size-4 text-success" aria-hidden />
              <h2 className="text-[12.5px] font-semibold">Privacy, plainly</h2>
            </div>
            <ul className="mt-2.5 space-y-2 text-[11.5px] leading-relaxed text-muted-foreground">
              <li>Reports and updates are public, including photos.</li>
              <li>Your name and contact are hidden from the public board.</li>
              <li>Signed-in responders can see your contact to follow up.</li>
            </ul>
          </div>

          <p className="px-1 text-[10.5px] leading-relaxed text-muted-foreground">
            Prefer to read first?{" "}
            <Link href="/incidents" className="text-primary hover:underline">
              Browse the incident board
            </Link>
            .
          </p>
        </aside>
      </section>
    </>
  )
}
