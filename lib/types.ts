import { z } from "zod"

export const DISASTER_TYPES = [
  "Flood",
  "Fire",
  "Earthquake",
  "Accident",
  "Medical Emergency",
  "Landslide",
  "Severe Storm",
  "Other",
] as const
export type DisasterType = (typeof DISASTER_TYPES)[number]

export const SEVERITIES = ["low", "medium", "high", "critical"] as const
export type Severity = (typeof SEVERITIES)[number]

export const INCIDENT_STATUSES = ["open", "assigned", "in_progress", "resolved"] as const
export type IncidentStatus = (typeof INCIDENT_STATUSES)[number]

export const ASSIGNMENT_STATUSES = ["assigned", "en_route", "on_scene", "resolved"] as const
export type AssignmentStatus = (typeof ASSIGNMENT_STATUSES)[number]

export const ROLES = ["volunteer", "admin"] as const
export type Role = (typeof ROLES)[number]

export const SKILLS = [
  "Swift-water rescue",
  "Medical",
  "Heavy rescue",
  "Fire support",
  "Logistics",
  "Translation",
  "Mental health",
  "Drone mapping",
  "Incident command",
] as const

export const UPDATE_KINDS = ["note", "status", "resource"] as const
export type UpdateKind = (typeof UPDATE_KINDS)[number]

export interface Triage {
  severity: Severity
  summary: string
  actions: string[]
  needs: string[]
  confidence: number
  provider: "heuristic" | "groq"
  updatedAt: string
}

export interface Assignment {
  id: string
  incidentId: string
  volunteerId: string
  volunteerName: string
  status: AssignmentStatus
  createdAt: string
  updatedAt: string
}

export interface IncidentUpdate {
  id: string
  incidentId: string
  authorId: string
  authorName: string
  authorRole: Role
  kind: UpdateKind
  body: string
  createdAt: string
}

export interface Incident {
  id: string
  ref: string
  title: string
  description: string
  type: DisasterType
  severity: Severity
  status: IncidentStatus
  latitude: number | null
  longitude: number | null
  address: string | null
  peopleAffected: number
  imageUrl: string | null
  reporterName: string | null
  reporterContact: string | null
  confirmations: number
  triage: Triage
  assignments: Assignment[]
  updates: IncidentUpdate[]
  createdAt: string
  updatedAt: string
  resolvedAt: string | null
}

export interface Volunteer {
  id: string
  name: string
  email: string
  phone: string | null
  role: Role
  skills: string[]
  available: boolean
  latitude: number | null
  longitude: number | null
  joinedAt: string
  activeAssignments: number
}

export interface SessionUser {
  id: string
  email: string
  name: string
  role: Role
}

export interface AuditEntry {
  id: string
  actorId: string | null
  actorName: string
  action: string
  targetType: string
  targetId: string | null
  detail: string
  createdAt: string
}

export interface DailyPoint {
  day: string
  reported: number
  resolved: number
}

export interface Stats {
  total: number
  open: number
  criticalOpen: number
  resolved24h: number
  avgResponseMinutes: number | null
  volunteers: number
  availableVolunteers: number
  bySeverity: Record<Severity, number>
  byType: Record<string, number>
  last7Days: DailyPoint[]
  updatedAt: string
}

export interface CreateIncidentInput {
  title: string
  description: string
  type: DisasterType
  latitude?: number | null
  longitude?: number | null
  address?: string | null
  peopleAffected?: number
  imageDataUrl?: string | null
  reporterName?: string | null
  reporterContact?: string | null
}

export const createIncidentSchema = z
  .object({
    title: z.string().trim().min(6, "Give the incident a clear title (6+ characters).").max(120),
    description: z.string().trim().min(20, "Add at least 20 characters of detail.").max(2000),
    type: z.enum(DISASTER_TYPES, { message: "Choose a disaster type." }),
    latitude: z.number().min(-90).max(90).nullable().optional(),
    longitude: z.number().min(-180).max(180).nullable().optional(),
    address: z.string().trim().max(160).optional().nullable(),
    peopleAffected: z.number().int().min(0).max(100000).optional(),
    reporterName: z.string().trim().max(80).optional().nullable(),
    reporterContact: z.string().trim().max(120).optional().nullable(),
    imageDataUrl: z.string().max(4_000_000).optional().nullable(),
  })
  .refine(
    (value) =>
      (value.latitude === undefined || value.latitude === null) ===
      (value.longitude === undefined || value.longitude === null),
    { message: "Provide both latitude and longitude, or neither.", path: ["latitude"] },
  )

export type CreateIncidentPayload = z.infer<typeof createIncidentSchema>

export const updateIncidentSchema = z.object({
  status: z.enum(INCIDENT_STATUSES).optional(),
  severity: z.enum(SEVERITIES).optional(),
})

export const assignmentStatusSchema = z.object({
  status: z.enum(ASSIGNMENT_STATUSES),
})

export const createUpdateSchema = z.object({
  body: z.string().trim().min(3, "Write a short update.").max(600),
  kind: z.enum(UPDATE_KINDS).default("note"),
})

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  password: z.string().min(1, "Enter your password."),
})

export const signupSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name.").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email."),
  phone: z.string().trim().max(40).optional().nullable(),
  password: z.string().min(8, "Use at least 8 characters.").max(200),
  skills: z.array(z.enum(SKILLS)).max(SKILLS.length).default([]),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
})

export type SignupPayload = z.infer<typeof signupSchema>
