import Groq from "groq-sdk"
import { z } from "zod"
import { SEVERITIES, type DisasterType, type Severity, type Triage } from "@/lib/types"
import { TYPE_BASE_SEVERITY } from "@/lib/constants"

const CRITICAL_TERMS = [
  "trapped",
  "trap",
  "unconscious",
  "not breathing",
  "drowning",
  "drown",
  "children",
  "child",
  "elderly",
  "spreading",
  "explosion",
  "gas leak",
  "collapse",
  "collapsed",
  "multiple injuries",
  "crushing",
  "rising water",
  "swept away",
  "stuck",
  "severe bleeding",
  "chest pain",
  "can't breathe",
  "cannot breathe",
]

const HIGH_TERMS = [
  "injured",
  "injury",
  "bleeding",
  "smoke",
  "fire",
  "evacuate",
  "evacuation",
  "urgent",
  "flood",
  "mudslide",
  "blocked",
  "no power",
  "power line",
  "stranded",
  "missing",
  "pain",
  "burn",
  "hazard",
]

const LOW_TERMS = ["minor", "no injuries", "contained", "small", "under control", "smoldering"]

const ACTIONS: Record<DisasterType, string[]> = {
  Flood: [
    "Move to higher ground away from moving water",
    "Avoid driving or wading through flooded roads",
    "Keep phone lines clear for responders",
  ],
  Fire: [
    "Evacuate upwind if it is safe to leave",
    "Close doors and windows behind you",
    "Report your exact location to 911",
  ],
  Earthquake: [
    "Check for injuries and smell for gas leaks",
    "Stay out of damaged structures and away from glass",
    "Expect aftershocks and keep an exit clear",
  ],
  Accident: [
    "Move to a safe shoulder if you can do so safely",
    "Do not move injured people unless there is immediate danger",
    "Keep hazard lights on and warn approaching traffic",
  ],
  "Medical Emergency": [
    "Call 911 now and stay on the line",
    "Keep the person still, warm and monitored",
    "Send someone to meet responders at the entrance",
  ],
  Landslide: [
    "Move away from the slide path and listen for warnings",
    "Watch for secondary slides and unstable ground",
    "Do not cross debris or flooded gullies",
  ],
  "Severe Storm": [
    "Stay indoors and away from windows",
    "Treat every downed line as live",
    "Unplug sensitive electronics if time allows",
  ],
  Other: [
    "Keep a safe distance and observe from cover",
    "Capture photos only if it is safe to do so",
    "Follow instructions from on-scene responders",
  ],
}

const NEEDS: Record<DisasterType, string[]> = {
  Flood: ["Swift-water rescue", "Shelter", "Water / supplies"],
  Fire: ["Fire suppression", "Evacuation support", "Medical"],
  Earthquake: ["Heavy rescue", "Medical", "Structural assessment"],
  Accident: ["Traffic control", "Medical", "Towing"],
  "Medical Emergency": ["Medical", "Ambulance access"],
  Landslide: ["Heavy rescue", "Road clearing", "Geotechnical assessment"],
  "Severe Storm": ["Road clearing", "Utility crew", "Traffic control"],
  Other: ["Assessment", "Logistics"],
}

const groqSchema = z.object({
  severity: z.enum(SEVERITIES),
  summary: z.string().min(10).max(500),
  actions: z.array(z.string().min(3).max(160)).min(1).max(5),
  needs: z.array(z.string().min(2).max(80)).max(8).optional().default([]),
  confidence: z.number().min(0).max(100),
})

function rank(severity: Severity) {
  return SEVERITIES.indexOf(severity)
}

function byRank(value: number): Severity {
  return SEVERITIES[Math.max(0, Math.min(SEVERITIES.length - 1, value))]
}

function firstSentence(value: string) {
  const cleaned = value.replace(/\s+/g, " ").trim()
  const match = cleaned.match(/^.*?[.!?](?:\s|$)/)
  const sentence = (match?.[0] ?? cleaned).trim()
  return sentence.length > 180 ? `${sentence.slice(0, 177).trimEnd()}…` : sentence
}

export function heuristicTriage(input: {
  description: string
  type: DisasterType
  address?: string | null
}): Triage {
  const text = input.description.toLowerCase()
  const criticalHits = CRITICAL_TERMS.filter((term) => text.includes(term))
  const highHits = HIGH_TERMS.filter((term) => text.includes(term))
  const lowHits = LOW_TERMS.filter((term) => text.includes(term))

  let score = rank(TYPE_BASE_SEVERITY[input.type])
  if (criticalHits.length > 0) score = Math.max(score, 3)
  else if (highHits.length >= 2) score = Math.max(score, 2)
  else if (highHits.length === 1) score = Math.max(score, 1)
  if (lowHits.length > 0 && criticalHits.length === 0) score -= 1
  if (input.description.length > 400) score = Math.max(score, 1)

  const severity = byRank(score)
  const confidence = Math.min(
    94,
    Math.round(58 + Math.min(18, input.description.length / 45) + criticalHits.length * 6 + highHits.length * 2),
  )

  const actions = [...ACTIONS[input.type]]
  if (criticalHits.length > 0) {
    actions.unshift("Call 911 immediately — this report reads as life-threatening")
    if (text.includes("trapped") || text.includes("stuck") || text.includes("collapse")) {
      actions.push("Tell responders exactly where people are trapped")
    }
  }

  const needs = new Set(NEEDS[input.type])
  if (text.includes("trapped") || text.includes("collapse") || text.includes("rubble")) needs.add("Heavy rescue")
  if (text.includes("injured") || text.includes("bleeding") || text.includes("breathing")) needs.add("Medical")
  if (text.includes("children") || text.includes("family")) needs.add("Family reunification")
  if (text.includes("power") || text.includes("line")) needs.add("Utility crew")

  const place = input.address?.trim() ? ` near ${input.address.trim()}` : ""
  const summary = `${input.type} reported${place}. ${firstSentence(input.description)}`

  return {
    severity,
    summary: summary.slice(0, 420),
    actions: actions.slice(0, 5),
    needs: [...needs].slice(0, 6),
    confidence,
    provider: "heuristic",
    updatedAt: new Date().toISOString(),
  }
}

export function isGroqConfigured() {
  return Boolean(process.env.GROQ_API_KEY)
}

export async function refineWithGroq(input: {
  description: string
  type: DisasterType
  address?: string | null
  peopleAffected?: number
}): Promise<Triage> {
  const fallback = heuristicTriage(input)
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return fallback

  try {
    const client = new Groq({ apiKey, timeout: 12_000, maxRetries: 0 })
    const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile"

    const completion = await client.chat.completions.create({
      model,
      temperature: 0.1,
      max_tokens: 500,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You are a calm, experienced emergency operations dispatcher. Triage citizen reports for urgency. " +
            "Never diagnose, never promise an outcome, and never invent facts. Treat signs of entrapment, " +
            "unconsciousness, breathing difficulty, children or elderly in danger, spreading fire, gas leaks and " +
            "structural collapse as critical. Respond with JSON only.",
        },
        {
          role: "user",
          content: `Classify this disaster report.

Type: ${input.type}
People affected (reporter estimate): ${input.peopleAffected ?? "unknown"}
Location note: ${input.address?.trim() || "not provided"}
Description: ${input.description}

Return JSON with exactly these keys:
{
  "severity": "low" | "medium" | "high" | "critical",
  "summary": "one or two plain sentences for responders",
  "actions": ["2-4 immediate actions for the person on site"],
  "needs": ["short resource or skill needs"],
  "confidence": 0-100
}`,
        },
      ],
    })

    const raw = completion.choices[0]?.message?.content
    if (!raw) return fallback

    const json = raw.match(/\{[\s\S]*\}/)
    if (!json) return fallback

    const parsed = groqSchema.parse(JSON.parse(json[0]))

    return {
      severity: parsed.severity,
      summary: parsed.summary.slice(0, 420),
      actions: parsed.actions.slice(0, 5),
      needs: (parsed.needs ?? []).slice(0, 6),
      confidence: Math.round(parsed.confidence),
      provider: "groq",
      updatedAt: new Date().toISOString(),
    }
  } catch (error) {
    console.error("[resq] Groq triage failed, using heuristic:", error instanceof Error ? error.message : error)
    return fallback
  }
}
