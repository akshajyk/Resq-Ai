import Image from "next/image"
import Link from "next/link"
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  MapPinned,
  Radio,
  ScrollText,
  ShieldCheck,
  Sparkles,
  Siren,
} from "lucide-react"
import { IncidentCard } from "@/components/incident-card"
import { SeverityBadge } from "@/components/severity-badge"
import { Button } from "@/components/ui/button"
import { getStore } from "@/lib/data"
import { computeStats } from "@/lib/data/stats"
import { formatMinutes, formatRelative } from "@/lib/format"
import { SEVERITY_META } from "@/lib/constants"

export const dynamic = "force-dynamic"

const STEPS = [
  {
    n: "01",
    title: "Report",
    body: "Location, photo, what's happening. No account required, on any phone.",
  },
  {
    n: "02",
    title: "Triage",
    body: "Rules score severity instantly. AI refines the read and lists responder actions.",
  },
  {
    n: "03",
    title: "Dispatch",
    body: "Volunteers claim the incident, move through assigned to on scene, and log every update.",
  },
]

const FEATURES = [
  {
    icon: MapPinned,
    title: "One operating picture",
    body: "Every report lands on the same map, with severity, status, and the latest field note attached.",
  },
  {
    icon: Radio,
    title: "Assignments that move",
    body: "Claim, en route, on scene, resolved. The incident status follows the crew without a dispatcher typing.",
  },
  {
    icon: ScrollText,
    title: "A log you can audit",
    body: "Triage changes, claims, releases, and status edits are recorded with actor and timestamp.",
  },
]

export default async function HomePage() {
  const store = getStore()
  const [incidents, volunteers] = await Promise.all([store.listIncidents(), store.listVolunteers()])
  const stats = computeStats(incidents, volunteers)
  const open = incidents.filter((incident) => incident.status !== "resolved")
  const latest = open.slice(0, 3)
  const featured =
    open.find((incident) => incident.severity === "critical") ?? open[0] ?? incidents[0] ?? null

  const heroStats = [
    { label: "Open incidents", value: stats.open, hint: `${stats.total} reported all time` },
    { label: "Critical open", value: stats.criticalOpen, hint: "Needs immediate attention" },
    { label: "Avg. claim time", value: formatMinutes(stats.avgResponseMinutes), hint: "Report to first responder" },
    {
      label: "Responders on call",
      value: `${stats.availableVolunteers}/${stats.volunteers}`,
      hint: "Available right now",
    },
  ]

  return (
    <>
      <section className="relative isolate overflow-hidden">
        <Image
          src="/seed/hero.webp"
          alt="Emergency responders moving through a flooded street at dusk"
          fill
          priority
          sizes="100vw"
          className="hero-media object-cover object-[64%_center] opacity-85"
        />
        <div className="absolute inset-0 bg-[linear-gradient(90deg,#07090b_0%,rgba(7,9,11,0.94)_36%,rgba(7,9,11,0.5)_68%,rgba(7,9,11,0.72)_100%)]" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#080a0c] via-transparent to-[#080a0c]/55" />

        <div className="relative mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-[1200px] flex-col px-5 sm:px-6">
          <div className="hero-copy flex max-w-[648px] flex-1 flex-col justify-center pb-10 pt-16 sm:pt-20">
            <div className="mb-6 inline-flex w-fit items-center gap-2.5 rounded-full border border-white/15 bg-black/35 py-1.5 pl-2 pr-4 backdrop-blur-md">
              <span className="live-dot ml-1" aria-hidden />
              <span className="text-[11.5px] font-medium tracking-[0.02em] text-white/85">
                Live board · {stats.open} incidents open
              </span>
            </div>

            <p className="font-mono text-[10.5px] uppercase tracking-[0.24em] text-primary">
              Disaster reporting &amp; volunteer dispatch
            </p>
            <h1 className="mt-4 text-[clamp(2.65rem,6.4vw,4.6rem)] font-semibold leading-[0.97] tracking-[-0.045em] text-white text-shadow-hero">
              Report it once.
              <br />
              Get help moving.
            </h1>
            <p className="mt-6 max-w-[480px] text-[15.5px] leading-relaxed text-[#c4cdd5]">
              ResQ turns a 60-second citizen report into a triaged, mapped incident — then puts it in front of
              responders who can act. One shared picture from the first call to the final note.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg">
                <Link href="/report">
                  <Siren aria-hidden />
                  Report an incident
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="border-white/20 bg-white/[0.06] text-white backdrop-blur-md hover:border-white/35 hover:bg-white/[0.12]"
              >
                <Link href="/incidents">
                  Open the live board
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
            </div>

            <p className="mt-6 flex items-start gap-2 text-[12px] leading-relaxed text-[#98a4ae]">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              No account needed to report. For a life-threatening emergency, call 911 first.
            </p>
          </div>

          <div className="pb-8 sm:pb-10">
            <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-white/12 bg-black/45 backdrop-blur-xl sm:grid-cols-4">
              {heroStats.map((item, index) => (
                <div
                  key={item.label}
                  className={`px-4 py-4 sm:px-5 sm:py-5 ${
                    index > 0 ? "border-l border-white/10" : ""
                  } ${index >= 2 ? "max-sm:border-t max-sm:border-white/10" : ""} ${
                    index === 2 ? "max-sm:border-l-0" : ""
                  }`}
                >
                  <dt className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#8a97a3]">{item.label}</dt>
                  <dd className="tabular mt-1.5 text-2xl font-semibold tracking-[-0.03em] text-white">{item.value}</dd>
                  <p className="mt-1 text-[10.5px] text-[#7d8a96]">{item.hint}</p>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {featured && (
          <Link
            href={`/incidents/${featured.id}`}
            className="group absolute bottom-36 right-8 hidden w-[326px] overflow-hidden rounded-xl border border-white/12 bg-[#0c1014]/85 p-4 shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] backdrop-blur-xl transition-colors hover:border-white/25 xl:block"
          >
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.16em] text-[#98a4ae]">
                <span className="live-dot !size-1.5" aria-hidden />
                Priority incident
              </span>
              <ArrowRight className="size-4 text-[#7d8a96] transition-transform group-hover:translate-x-0.5" />
            </div>
            <div className="mt-3 flex items-center gap-2">
              <SeverityBadge severity={featured.severity} size="sm" />
              <span className="font-mono text-[10px] text-[#7d8a96]">{featured.ref}</span>
            </div>
            <p className="mt-2.5 line-clamp-2 text-[13.5px] font-medium leading-snug text-white">{featured.title}</p>
            <p className="mt-1.5 truncate text-[11px] text-[#8a97a3]">
              {featured.address || "Location pending"} · {formatRelative(featured.createdAt)}
            </p>
          </Link>
        )}

        <div className="hazard-stripe h-1 w-full opacity-80" aria-hidden />
      </section>

      <section className="border-b border-white/[0.06] bg-[#0a0d10]">
        <div className="mx-auto grid w-full max-w-[1200px] gap-12 px-5 py-20 sm:px-6 sm:py-24 lg:grid-cols-[0.92fr_1.08fr] lg:gap-16">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">How it works</p>
            <h2 className="mt-3 max-w-md text-[clamp(1.9rem,3.2vw,2.7rem)] font-semibold leading-[1.06] tracking-[-0.035em]">
              A report becomes a plan in under a minute.
            </h2>
            <p className="mt-4 max-w-md text-[14.5px] leading-relaxed text-muted-foreground">
              Intake is built for someone standing in the rain, not a call centre. Triage is built so an
              overstretched team still gets a clear first move. Dispatch is built to survive bad signal.
            </p>

            <ol className="mt-9 space-y-0">
              {STEPS.map((step, index) => (
                <li key={step.n} className="relative flex gap-4 pb-7 last:pb-0">
                  {index < STEPS.length - 1 && (
                    <span className="absolute left-[15px] top-8 h-full w-px bg-gradient-to-b from-white/15 to-white/[0.04]" aria-hidden />
                  )}
                  <span className="relative z-10 grid size-8 shrink-0 place-items-center rounded-full border border-border bg-[#12171c] font-mono text-[10.5px] text-primary">
                    {step.n}
                  </span>
                  <div className="pt-0.5">
                    <h3 className="text-[14px] font-semibold text-foreground">{step.title}</h3>
                    <p className="mt-1 max-w-sm text-[12.5px] leading-relaxed text-muted-foreground">{step.body}</p>
                  </div>
                </li>
              ))}
            </ol>

            <Link
              href="/report"
              className="group mt-8 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary"
            >
              Start a report
              <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>

          <div className="relative">
            <div className="absolute -inset-6 -z-10 rounded-3xl bg-[radial-gradient(60%_60%_at_60%_20%,rgba(255,92,53,0.09),transparent_70%)]" />
            {featured ? (
              <div className="panel overflow-hidden">
                <div className="flex items-center justify-between border-b border-white/[0.07] px-4 py-3">
                  <span className="flex items-center gap-2 text-[11px] font-medium text-[#c3ccd4]">
                    <Sparkles className="size-3.5 text-accent" aria-hidden />
                    Automated triage
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#98a4ae]">
                    {featured.triage.provider === "groq" ? "AI refined" : "Rules engine"}
                  </span>
                </div>

                <div className="p-4 sm:p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={featured.severity} />
                    <span className="font-mono text-[10.5px] text-muted-foreground">{featured.ref}</span>
                    <span className="text-[11px] text-muted-foreground">· {featured.type}</span>
                  </div>
                  <h3 className="mt-3 text-[16px] font-semibold leading-snug text-foreground">{featured.title}</h3>
                  <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">
                    {featured.triage.summary}
                  </p>

                  <div className="mt-4 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.07]">
                      <div
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${Math.min(100, Math.max(6, featured.triage.confidence))}%` }}
                      />
                    </div>
                    <span className="tabular text-[10.5px] text-muted-foreground">
                      {featured.triage.confidence}% confidence
                    </span>
                  </div>

                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    <div>
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
                        First actions
                      </p>
                      <ul className="mt-2 space-y-1.5">
                        {featured.triage.actions.slice(0, 3).map((action) => (
                          <li key={action} className="flex gap-2 text-[11.5px] leading-snug text-[#c3ccd4]">
                            <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-success" aria-hidden />
                            {action}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-muted-foreground">
                        Resource needs
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {featured.triage.needs.slice(0, 4).map((need) => (
                          <span
                            key={need}
                            className="rounded-md border border-white/10 bg-white/[0.04] px-1.5 py-1 text-[10.5px] text-[#c3ccd4]"
                          >
                            {need}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-3.5">
                    <span className="text-[10.5px] text-muted-foreground">
                      Rules triage always runs. AI refines it in the background.
                    </span>
                    <Link
                      href={`/incidents/${featured.id}`}
                      className="flex items-center gap-1 text-[11.5px] font-medium text-primary"
                    >
                      Open
                      <ArrowRight className="size-3" aria-hidden />
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="panel p-8 text-center text-sm text-muted-foreground">No incidents reported yet.</div>
            )}

            <div className="mt-4 grid grid-cols-3 gap-3">
              {(["critical", "high", "medium"] as const).map((severity) => {
                const meta = SEVERITY_META[severity]
                return (
                  <div key={severity} className="panel px-3.5 py-3">
                    <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em]" style={{ color: meta.text }}>
                      <span className="size-1.5 rounded-full" style={{ background: meta.color }} aria-hidden />
                      {meta.label}
                    </span>
                    <p className="tabular mt-1.5 text-xl font-semibold tracking-[-0.03em]">
                      {stats.bySeverity[severity]}
                    </p>
                    <p className="text-[10px] text-muted-foreground">open now</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </section>

      <section className="bg-background">
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-12 px-5 py-20 sm:px-6 sm:py-24 lg:grid-cols-2 lg:gap-16">
          <div className="relative order-2 lg:order-1">
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-white/10">
              <Image
                src="/seed/relief.webp"
                alt="Volunteers organizing relief supplies at a community distribution point"
                fill
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
              <div className="absolute bottom-4 left-4 flex items-center gap-2 rounded-full border border-white/15 bg-black/55 px-3 py-1.5 backdrop-blur-md">
                <span className="live-dot !size-1.5" aria-hidden />
                <span className="text-[10.5px] font-medium text-white/90">Every update, one shared log</span>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">One shared picture</p>
            <h2 className="mt-3 max-w-lg text-[clamp(1.9rem,3.2vw,2.7rem)] font-semibold leading-[1.06] tracking-[-0.035em]">
              The same truth for every responder.
            </h2>
            <p className="mt-4 max-w-lg text-[14.5px] leading-relaxed text-muted-foreground">
              Reports arrive from residents, volunteers, and agencies. ResQ normalizes them into a single
              incident record, so nobody has to reconcile three group chats before moving.
            </p>

            <div className="mt-8 space-y-5">
              {FEATURES.map((feature) => (
                <div key={feature.title} className="flex gap-4">
                  <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg border border-border bg-[#12171c] text-primary">
                    <feature.icon className="size-4" aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-[14px] font-semibold">{feature.title}</h3>
                    <p className="mt-1 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">{feature.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y border-white/[0.06] bg-[#0a0d10]">
        <div className="mx-auto w-full max-w-[1200px] px-5 py-20 sm:px-6 sm:py-24">
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.22em] text-primary">
                <span className="live-dot !size-1.5" aria-hidden />
                Live from the board
              </p>
              <h2 className="mt-3 text-[clamp(1.9rem,3.2vw,2.7rem)] font-semibold leading-[1.06] tracking-[-0.035em]">
                Open reports, right now.
              </h2>
              <p className="mt-3 max-w-lg text-[14px] leading-relaxed text-muted-foreground">
                {stats.criticalOpen > 0
                  ? `${stats.criticalOpen} critical incident${stats.criticalOpen === 1 ? "" : "s"} need attention. Every card links to the live record.`
                  : "No critical incidents open. Every card links to the live record."}
              </p>
            </div>
            <Button asChild variant="outline">
              <Link href="/incidents">
                All incidents
                <ArrowRight aria-hidden />
              </Link>
            </Button>
          </div>

          {latest.length > 0 ? (
            <div className="mt-10 grid gap-5 md:grid-cols-3">
              {latest.map((incident) => (
                <IncidentCard key={incident.id} incident={incident} />
              ))}
            </div>
          ) : (
            <div className="panel mt-10 p-10 text-center text-sm text-muted-foreground">
              The board is clear. New reports will appear here instantly.
            </div>
          )}
        </div>
      </section>

      <section className="relative isolate overflow-hidden">
        <Image
          src="/seed/storm.webp"
          alt=""
          fill
          sizes="100vw"
          className="object-cover object-center opacity-40"
        />
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#080a0c_10%,rgba(8,10,12,0.88)_45%,rgba(8,10,12,0.6)_100%)]" />
        <div className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-8 px-5 py-20 sm:px-6 sm:py-24 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-primary">When it matters</p>
            <h2 className="mt-3 max-w-xl text-[clamp(1.9rem,3.6vw,3rem)] font-semibold leading-[1.04] tracking-[-0.04em] text-white">
              Minutes matter. Start the report.
            </h2>
            <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-[#b7c1c9]">
              Reporting takes under a minute and never requires an account. Responders can join in the same
              minute and see the same board.
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg">
              <Link href="/report">
                <ClipboardList aria-hidden />
                Report an incident
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="border-white/20 bg-white/[0.06] text-white backdrop-blur-md hover:border-white/35 hover:bg-white/[0.12]"
            >
              <Link href="/signup">Join as a responder</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  )
}
