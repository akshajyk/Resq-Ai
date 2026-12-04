import Link from "next/link"
import { ArrowRight, MapPinOff } from "lucide-react"
import { Brand } from "@/components/brand"
import { Button } from "@/components/ui/button"

export default function NotFoundPage() {
  return (
    <main className="surface-grid flex min-h-screen flex-col">
      <header className="border-b border-white/[0.06] bg-background/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 w-full max-w-[1200px] items-center px-5 sm:px-6">
          <Brand />
        </div>
      </header>

      <div className="flex flex-1 items-center justify-center px-5 py-16 sm:px-6">
        <div className="w-full max-w-md text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-xl border border-border bg-white/[0.03] text-muted-foreground">
            <MapPinOff className="size-5" aria-hidden />
          </span>
          <p className="mt-5 font-mono text-[10px] uppercase tracking-[0.22em] text-primary">Error 404</p>
          <h1 className="mt-3 text-[clamp(1.8rem,4vw,2.5rem)] font-semibold leading-[1.05] tracking-[-0.04em]">
            Off the map.
          </h1>
          <p className="mt-3 text-[13.5px] leading-relaxed text-muted-foreground">
            That page does not exist, moved, or was removed with its incident. The live board is still where you
            left it.
          </p>
          <div className="mt-6 flex flex-col justify-center gap-2.5 sm:flex-row">
            <Button asChild>
              <Link href="/incidents">
                Open the incident board
                <ArrowRight aria-hidden />
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/">Back home</Link>
            </Button>
          </div>
          <p className="mt-8 text-[11px] text-muted-foreground">
            In an emergency, call 911. ResQ does not replace emergency services.
          </p>
        </div>
      </div>
    </main>
  )
}
