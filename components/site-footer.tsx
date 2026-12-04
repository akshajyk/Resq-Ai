import Link from "next/link"
import { Brand } from "@/components/brand"
import { EMERGENCY_NUMBERS } from "@/lib/constants"

const COLUMNS = [
  {
    title: "Platform",
    links: [
      { href: "/incidents", label: "Incident board" },
      { href: "/map", label: "Live map" },
      { href: "/report", label: "Report an incident" },
    ],
  },
  {
    title: "Responders",
    links: [
      { href: "/signup", label: "Join as responder" },
      { href: "/login", label: "Volunteer sign in" },
      { href: "/admin", label: "Admin console" },
    ],
  },
  {
    title: "System",
    links: [
      { href: "/api/health", label: "Service health" },
      { href: "/api/stats", label: "Public statistics" },
      { href: "/incidents?severity=critical", label: "Critical incidents" },
    ],
  },
]

export function SiteFooter() {
  return (
    <footer className="border-t border-white/[0.06] bg-[#0a0d10]">
      <div className="mx-auto w-full max-w-[1200px] px-5 py-14 sm:px-6">
        <div className="grid gap-10 md:grid-cols-[1.25fr_repeat(3,1fr)]">
          <div className="max-w-xs">
            <Brand />
            <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
              Citizen reporting, automated triage, and volunteer dispatch in one shared operating picture.
            </p>
            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-destructive/30 bg-destructive/10 px-3 py-1.5 text-[11px] font-medium text-[#ff9a9b]">
              Life-threatening emergency? Call 911 now.
            </div>
          </div>

          {COLUMNS.map((column) => (
            <div key={column.title}>
              <h3 className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
                {column.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      className="text-[13.5px] text-[#c3ccd4] transition-colors hover:text-foreground"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-6 border-t border-white/[0.06] pt-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {EMERGENCY_NUMBERS.map((item) => (
              <span key={item.label} className="text-[11.5px] text-muted-foreground">
                {item.label} <span className="font-mono text-[#d8e0e6]">{item.value}</span>
              </span>
            ))}
          </div>
          <p className="text-[11.5px] text-muted-foreground">
            © {new Date().getFullYear()} ResQ. Maps © OpenStreetMap contributors, © CARTO. Imagery generated for ResQ.
          </p>
        </div>
      </div>
    </footer>
  )
}
