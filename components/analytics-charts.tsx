"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"
import type { DailyPoint, Severity } from "@/lib/types"
import { SEVERITY_META } from "@/lib/constants"

const TOOLTIP = {
  background: "#101418",
  border: "1px solid #2a323a",
  borderRadius: 10,
  fontSize: 11,
  color: "#f4f6f8",
  boxShadow: "0 16px 40px -20px rgba(0,0,0,0.9)",
} as const

const AXIS = { fill: "#8a97a3", fontSize: 10 } as const

export function AnalyticsCharts({
  daily,
  severity,
}: {
  daily: DailyPoint[]
  severity: { severity: Severity; label: string; count: number }[]
}) {
  const dailyData = daily.map((point) => ({
    ...point,
    label: new Date(`${point.day}T12:00:00`).toLocaleDateString("en-US", { weekday: "short" }),
  }))

  return (
    <div className="grid gap-4 xl:grid-cols-[1.35fr_1fr]">
      <div className="panel p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[13px] font-semibold">Reported vs resolved</h2>
            <p className="mt-0.5 text-[10.5px] text-muted-foreground">Last seven days across the whole board</p>
          </div>
          <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-primary" aria-hidden />
              Reported
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-success" aria-hidden />
              Resolved
            </span>
          </div>
        </div>
        <div className="mt-4 h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={dailyData} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="reportedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF5C35" stopOpacity={0.3} />
                  <stop offset="100%" stopColor="#FF5C35" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="resolvedFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#3DD68C" stopOpacity={0.22} />
                  <stop offset="100%" stopColor="#3DD68C" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} dy={6} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} width={36} />
              <Tooltip contentStyle={TOOLTIP} labelStyle={{ color: "#f4f6f8" }} itemStyle={{ color: "#c3ccd4" }} />
              <Area
                type="monotone"
                dataKey="reported"
                name="Reported"
                stroke="#FF5C35"
                strokeWidth={1.8}
                fill="url(#reportedFill)"
                dot={false}
              />
              <Area
                type="monotone"
                dataKey="resolved"
                name="Resolved"
                stroke="#3DD68C"
                strokeWidth={1.8}
                fill="url(#resolvedFill)"
                dot={false}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="panel p-4 sm:p-5">
        <div>
          <h2 className="text-[13px] font-semibold">Open by severity</h2>
          <p className="mt-0.5 text-[10.5px] text-muted-foreground">Unresolved incidents only</p>
        </div>
        <div className="mt-4 h-[210px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={severity} margin={{ top: 6, right: 4, left: -22, bottom: 0 }}>
              <CartesianGrid stroke="rgba(255,255,255,0.05)" vertical={false} />
              <XAxis dataKey="label" tick={AXIS} axisLine={false} tickLine={false} dy={6} />
              <YAxis tick={AXIS} axisLine={false} tickLine={false} allowDecimals={false} width={36} />
              <Tooltip
                cursor={{ fill: "rgba(255,255,255,0.03)" }}
                contentStyle={TOOLTIP}
                labelStyle={{ color: "#f4f6f8" }}
                itemStyle={{ color: "#c3ccd4" }}
              />
              <Bar dataKey="count" name="Open" radius={[3, 3, 0, 0]} maxBarSize={38}>
                {severity.map((entry) => (
                  <Cell key={entry.severity} fill={SEVERITY_META[entry.severity].color} fillOpacity={0.85} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
