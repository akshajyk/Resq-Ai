"use client"

import dynamic from "next/dynamic"
import type { OpsMapProps } from "@/components/ops-map-client"

const OpsMapClient = dynamic(() => import("@/components/ops-map-client"), {
  ssr: false,
  loading: () => (
    <div
      className="grid place-items-center rounded-xl border border-border bg-[#0b0f13]"
      style={{ height: "560px" }}
    >
      <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
        <span className="size-2 animate-pulse rounded-full bg-primary" aria-hidden />
        Loading operations map
      </div>
    </div>
  ),
})

export function OpsMap(props: OpsMapProps) {
  return <OpsMapClient {...props} />
}
