import { promises as fs } from "node:fs"
import path from "node:path"
import { randomUUID } from "node:crypto"
import { buildSeed, DEMO_ACCOUNTS, type DemoDb, type DemoUser } from "@/lib/data/seed"
import { haversineKm } from "@/lib/geo"
import { hashPassword, verifyPassword } from "@/lib/auth/passwords"
import { SEVERITIES, type Assignment, type AssignmentStatus, type AuditEntry, type Incident, type IncidentUpdate, type SessionUser, type SignupPayload, type Triage, type Volunteer } from "@/lib/types"
import type { IncidentPatch, NewIncidentData, ResqStore } from "@/lib/data/types"

interface DemoState {
  db: DemoDb | null
  init: Promise<DemoDb> | null
  lock: Promise<void>
  persistDisabled: boolean
}

const globalState = globalThis as unknown as { __resqDemoState?: DemoState }
const state =
  globalState.__resqDemoState ??
  (globalState.__resqDemoState = {
    db: null,
    init: null,
    lock: Promise.resolve(),
    persistDisabled: false,
  })

function dbPath() {
  return process.env.RESQ_DEMO_DB_PATH || path.join(process.cwd(), ".data", "resq-demo.json")
}

async function persist(db: DemoDb) {
  if (state.persistDisabled) return
  try {
    const target = dbPath()
    await fs.mkdir(path.dirname(target), { recursive: true })
    await fs.writeFile(target, JSON.stringify(db, null, 2), "utf8")
  } catch (error) {
    state.persistDisabled = true
    console.warn("[resq] demo database is in-memory only:", error instanceof Error ? error.message : error)
  }
}

async function loadDb(): Promise<DemoDb> {
  if (state.db) return state.db
  if (state.init) return state.init

  state.init = (async () => {
    try {
      const raw = await fs.readFile(dbPath(), "utf8")
      const parsed = JSON.parse(raw) as DemoDb
      if (parsed?.version !== 1 || !Array.isArray(parsed.users) || !Array.isArray(parsed.incidents)) {
        throw new Error("Unrecognised demo database format")
      }
      state.db = parsed
      return parsed
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if (code !== "ENOENT") {
        console.warn("[resq] reseeding demo database:", error instanceof Error ? error.message : error)
        try {
          await fs.rename(dbPath(), `${dbPath()}.corrupt-${Date.now()}`)
        } catch {
          // Nothing to preserve.
        }
      }
      const seeded = buildSeed()
      state.db = seeded
      await persist(seeded)
      return seeded
    }
  })()

  return state.init
}

async function withLock<T>(fn: () => Promise<T> | T): Promise<T> {
  const previous = state.lock
  let release!: () => void
  state.lock = new Promise<void>((resolve) => {
    release = resolve
  })
  await previous
  try {
    return await fn()
  } finally {
    release()
  }
}

async function mutate<T>(fn: (db: DemoDb) => T | Promise<T>): Promise<T> {
  return withLock(async () => {
    const db = await loadDb()
    const result = await fn(db)
    await persist(db)
    return result
  })
}

function addAudit(
  db: DemoDb,
  value: Omit<AuditEntry, "id" | "createdAt">,
): AuditEntry {
  const entry: AuditEntry = {
    ...value,
    id: randomUUID(),
    createdAt: new Date().toISOString(),
  }
  db.audit.unshift(entry)
  return entry
}

function addUpdate(
  incident: Incident,
  actor: { id: string; name: string; role: SessionUser["role"] } | null,
  kind: IncidentUpdate["kind"],
  body: string,
) {
  const entry: IncidentUpdate = {
    id: randomUUID(),
    incidentId: incident.id,
    authorId: actor?.id ?? "system",
    authorName: actor?.name ?? "ResQ intake",
    authorRole: actor?.role ?? "volunteer",
    kind,
    body,
    createdAt: new Date().toISOString(),
  }
  incident.updates.push(entry)
  incident.updatedAt = entry.createdAt
  return entry
}

function bumpSeverity(triage: Triage, incidentType: string, confirmations: number): Triage {
  if (confirmations < 3) return triage
  const index = SEVERITIES.indexOf(triage.severity)
  const next = SEVERITIES[Math.min(SEVERITIES.length - 1, index + 1)]
  return {
    ...triage,
    severity: next,
    summary: `${triage.summary} ${confirmations} independent reports describe the same ${incidentType.toLowerCase()}.`,
  }
}

function toVolunteer(user: DemoUser, activeAssignments: number): Volunteer {
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    skills: user.skills,
    available: user.available,
    latitude: user.latitude,
    longitude: user.longitude,
    joinedAt: user.createdAt,
    activeAssignments,
  }
}

function activeAssignmentCount(db: DemoDb, userId: string) {
  return db.incidents.reduce(
    (count, incident) =>
      count +
      incident.assignments.filter(
        (assignment) => assignment.volunteerId === userId && assignment.status !== "resolved",
      ).length,
    0,
  )
}

export async function demoLogin(email: string, password: string): Promise<SessionUser | null> {
  const db = await loadDb()
  const user = db.users.find((candidate) => candidate.email.toLowerCase() === email.toLowerCase())
  if (!user || !verifyPassword(password, user.passwordHash)) return null
  return { id: user.id, email: user.email, name: user.fullName, role: user.role }
}

export async function demoSignup(payload: SignupPayload): Promise<SessionUser> {
  return mutate((db) => {
    const email = payload.email.toLowerCase()
    if (db.users.some((user) => user.email.toLowerCase() === email)) {
      throw new Error("An account with that email already exists.")
    }

    const user: DemoUser = {
      id: randomUUID(),
      email,
      fullName: payload.fullName,
      phone: payload.phone ?? null,
      role: "volunteer",
      skills: payload.skills,
      available: true,
      latitude: payload.latitude ?? null,
      longitude: payload.longitude ?? null,
      passwordHash: hashPassword(payload.password),
      createdAt: new Date().toISOString(),
    }
    db.users.push(user)

    addAudit(db, {
      actorId: user.id,
      actorName: user.fullName,
      action: "volunteer.joined",
      targetType: "volunteer",
      targetId: user.id,
      detail: `Joined with ${payload.skills.length > 0 ? payload.skills.join(", ") : "no listed skills"}.`,
    })

    return { id: user.id, email: user.email, name: user.fullName, role: user.role }
  })
}

export const demoAccounts = DEMO_ACCOUNTS

class DemoStore implements ResqStore {
  async listIncidents(): Promise<Incident[]> {
    const db = await loadDb()
    return withLock(() => structuredClone([...db.incidents].sort((a, b) => b.createdAt.localeCompare(a.createdAt))))
  }

  async getIncident(id: string): Promise<Incident | null> {
    const db = await loadDb()
    return withLock(() => {
      const incident = db.incidents.find((candidate) => candidate.id === id)
      return incident ? structuredClone(incident) : null
    })
  }

  async createIncident(data: NewIncidentData): Promise<Incident> {
    return mutate((db) => {
      const now = new Date().toISOString()
      const numbers = db.incidents
        .map((incident) => Number.parseInt(incident.ref.replace(/\D/g, ""), 10))
        .filter((value) => Number.isFinite(value))
      const nextNumber = Math.max(2419, ...numbers) + 1

      const nearby =
        data.latitude != null && data.longitude != null
          ? db.incidents.filter(
              (incident) =>
                incident.status !== "resolved" &&
                incident.type === data.type &&
                incident.latitude != null &&
                incident.longitude != null &&
                haversineKm(
                  { latitude: data.latitude!, longitude: data.longitude! },
                  { latitude: incident.latitude, longitude: incident.longitude },
                ) <= 0.4,
            ).length
          : 0

      const confirmations = 1 + nearby
      const triage = bumpSeverity(data.triage, data.type, confirmations)

      const incident: Incident = {
        id: randomUUID(),
        ref: `RSQ-${nextNumber}`,
        title: data.title,
        description: data.description,
        type: data.type,
        severity: triage.severity,
        status: "open",
        latitude: data.latitude ?? null,
        longitude: data.longitude ?? null,
        address: data.address?.trim() || null,
        peopleAffected: data.peopleAffected ?? 0,
        imageUrl: data.imageUrl,
        reporterName: data.reporterName?.trim() || "Anonymous reporter",
        reporterContact: data.reporterContact?.trim() || null,
        confirmations,
        triage,
        assignments: [],
        updates: [],
        createdAt: now,
        updatedAt: now,
        resolvedAt: null,
      }

      addUpdate(
        incident,
        null,
        "status",
        `Report received. Automated triage flagged this as ${triage.severity} urgency (${triage.confidence}% confidence, ${triage.provider === "groq" ? "AI" : "rules"}).`,
      )
      if (confirmations > 1) {
        addUpdate(
          incident,
          null,
          "note",
          `${confirmations - 1} nearby report${confirmations - 1 === 1 ? "" : "s"} of the same type within 400 m. Treat this as a multi-report incident.`,
        )
      }

      db.incidents.unshift(incident)
      addAudit(db, {
        actorId: null,
        actorName: incident.reporterName ?? "Citizen report",
        action: "incident.created",
        targetType: "incident",
        targetId: incident.id,
        detail: `${incident.ref} · ${incident.type} · ${triage.severity} · ${confirmations} report${confirmations === 1 ? "" : "s"}.`,
      })

      return structuredClone(incident)
    })
  }

  async setTriage(id: string, triage: Triage, actor: SessionUser | null): Promise<Incident | null> {
    return mutate((db) => {
      const incident = db.incidents.find((candidate) => candidate.id === id)
      if (!incident) return null

      incident.triage = triage
      incident.severity = triage.severity
      addUpdate(
        incident,
        actor,
        "note",
        `Triage refined to ${triage.severity} urgency (${triage.confidence}% confidence) by ${triage.provider === "groq" ? "AI" : "rules"}.`,
      )
      addAudit(db, {
        actorId: actor?.id ?? null,
        actorName: actor?.name ?? "ResQ triage",
        action: "incident.triaged",
        targetType: "incident",
        targetId: incident.id,
        detail: `${incident.ref}: ${triage.severity} · ${triage.confidence}% · ${triage.provider}.`,
      })
      return structuredClone(incident)
    })
  }

  async updateIncident(id: string, patch: IncidentPatch, actor: SessionUser): Promise<Incident | null> {
    return mutate((db) => {
      const incident = db.incidents.find((candidate) => candidate.id === id)
      if (!incident) return null

      const changes: string[] = []
      if (patch.severity && patch.severity !== incident.severity) {
        incident.severity = patch.severity
        changes.push(`severity to ${patch.severity}`)
      }
      if (patch.status && patch.status !== incident.status) {
        incident.status = patch.status
        if (patch.status === "resolved") {
          incident.resolvedAt = new Date().toISOString()
          incident.assignments = incident.assignments.map((assignment) => ({
            ...assignment,
            status: assignment.status === "resolved" ? assignment.status : "resolved",
            updatedAt: new Date().toISOString(),
          }))
        } else {
          incident.resolvedAt = null
        }
        changes.push(`status to ${patch.status.replace("_", " ")}`)
      }

      if (changes.length === 0) return structuredClone(incident)

      addUpdate(incident, actor, "status", `${actor.name} changed ${changes.join(" and ")}.`)
      addAudit(db, {
        actorId: actor.id,
        actorName: actor.name,
        action: "incident.updated",
        targetType: "incident",
        targetId: incident.id,
        detail: `${incident.ref}: ${changes.join(", ")}.`,
      })

      return structuredClone(incident)
    })
  }

  async deleteIncident(id: string, actor: SessionUser): Promise<boolean> {
    return mutate((db) => {
      const index = db.incidents.findIndex((incident) => incident.id === id)
      if (index === -1) return false
      const [removed] = db.incidents.splice(index, 1)
      addAudit(db, {
        actorId: actor.id,
        actorName: actor.name,
        action: "incident.deleted",
        targetType: "incident",
        targetId: id,
        detail: `${removed.ref} · ${removed.title}`,
      })
      return true
    })
  }

  async claimIncident(id: string, actor: SessionUser): Promise<Assignment> {
    return mutate((db) => {
      const incident = db.incidents.find((candidate) => candidate.id === id)
      if (!incident) throw new Error("Incident not found.")
      if (incident.status === "resolved") throw new Error("This incident is already resolved.")

      const existing = incident.assignments.find((assignment) => assignment.volunteerId === actor.id)
      if (existing) return structuredClone(existing)

      const now = new Date().toISOString()
      const assignment: Assignment = {
        id: randomUUID(),
        incidentId: incident.id,
        volunteerId: actor.id,
        volunteerName: actor.name,
        status: "assigned",
        createdAt: now,
        updatedAt: now,
      }
      incident.assignments.push(assignment)
      if (incident.status === "open") incident.status = "assigned"
      addUpdate(incident, actor, "status", `${actor.name} claimed this incident.`)
      addAudit(db, {
        actorId: actor.id,
        actorName: actor.name,
        action: "assignment.claimed",
        targetType: "incident",
        targetId: incident.id,
        detail: `Claimed ${incident.ref}.`,
      })
      return structuredClone(assignment)
    })
  }

  async updateAssignment(id: string, status: AssignmentStatus, actor: SessionUser): Promise<Assignment | null> {
    return mutate((db) => {
      for (const incident of db.incidents) {
        const assignment = incident.assignments.find((candidate) => candidate.id === id)
        if (!assignment) continue

        if (actor.role !== "admin" && assignment.volunteerId !== actor.id) {
          throw new Error("You can only update your own assignment.")
        }
        if (incident.status === "resolved" && status !== "resolved") {
          throw new Error("This incident is already resolved.")
        }

        const now = new Date().toISOString()
        assignment.status = status
        assignment.updatedAt = now

        if (status === "resolved") {
          const active = incident.assignments.filter((candidate) => candidate.status !== "resolved")
          if (active.length === 0) {
            incident.status = "resolved"
            incident.resolvedAt = now
          } else {
            incident.status = "in_progress"
          }
        } else if (status === "on_scene") {
          incident.status = "in_progress"
        } else if (incident.status !== "in_progress") {
          incident.status = "assigned"
        }
        if (incident.status !== "resolved") incident.resolvedAt = null

        const label =
          status === "en_route" ? "en route" : status === "on_scene" ? "on scene" : status.replace("_", " ")
        addUpdate(incident, actor, "status", `${actor.name} is ${label}.`)
        addAudit(db, {
          actorId: actor.id,
          actorName: actor.name,
          action: "assignment.status_changed",
          targetType: "assignment",
          targetId: assignment.id,
          detail: `${incident.ref}: ${label}.`,
        })
        return structuredClone(assignment)
      }
      return null
    })
  }

  async releaseAssignment(id: string, actor: SessionUser): Promise<boolean> {
    return mutate((db) => {
      for (const incident of db.incidents) {
        const index = incident.assignments.findIndex((candidate) => candidate.id === id)
        if (index === -1) continue
        const assignment = incident.assignments[index]
        if (actor.role !== "admin" && assignment.volunteerId !== actor.id) {
          throw new Error("You can only release your own assignment.")
        }

        incident.assignments.splice(index, 1)
        if (incident.status !== "resolved" && incident.assignments.length === 0) {
          incident.status = "open"
        }
        addUpdate(incident, actor, "status", `${actor.name} released this assignment.`)
        addAudit(db, {
          actorId: actor.id,
          actorName: actor.name,
          action: "assignment.released",
          targetType: "assignment",
          targetId: id,
          detail: `Released ${incident.ref}.`,
        })
        return true
      }
      return false
    })
  }

  async addUpdate(
    incidentId: string,
    input: { body: string; kind: IncidentUpdate["kind"] },
    actor: SessionUser,
  ): Promise<IncidentUpdate | null> {
    return mutate((db) => {
      const incident = db.incidents.find((candidate) => candidate.id === incidentId)
      if (!incident) return null

      const assigned = incident.assignments.some(
        (assignment) => assignment.volunteerId === actor.id && assignment.status !== "resolved",
      )
      if (actor.role !== "admin" && !assigned) {
        throw new Error("Claim this incident before posting an update.")
      }

      const entry = addUpdate(incident, actor, input.kind, input.body)
      if (input.kind !== "note") {
        addAudit(db, {
          actorId: actor.id,
          actorName: actor.name,
          action: `incident.${input.kind}`,
          targetType: "incident",
          targetId: incident.id,
          detail: `${incident.ref}: ${input.body.slice(0, 120)}`,
        })
      }
      return structuredClone(entry)
    })
  }

  async listVolunteers(): Promise<Volunteer[]> {
    const db = await loadDb()
    return withLock(() =>
      db.users
        .map((user) => toVolunteer(user, activeAssignmentCount(db, user.id)))
        .sort((a, b) => Number(b.available) - Number(a.available) || a.name.localeCompare(b.name)),
    )
  }

  async setAvailability(userId: string, available: boolean, actor: SessionUser): Promise<void> {
    await mutate((db) => {
      if (actor.role !== "admin" && actor.id !== userId) {
        throw new Error("You can only change your own availability.")
      }
      const user = db.users.find((candidate) => candidate.id === userId)
      if (!user) throw new Error("Volunteer not found.")
      user.available = available
      addAudit(db, {
        actorId: actor.id,
        actorName: actor.name,
        action: "volunteer.availability",
        targetType: "volunteer",
        targetId: userId,
        detail: available ? "Marked available." : "Marked unavailable.",
      })
    })
  }

  async listAudit(limit = 100): Promise<AuditEntry[]> {
    const db = await loadDb()
    return withLock(() =>
      structuredClone([...db.audit].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit)),
    )
  }

  async addAudit(entry: Omit<AuditEntry, "id" | "createdAt">): Promise<void> {
    await mutate((db) => {
      addAudit(db, entry)
    })
  }
}

let store: DemoStore | null = null

export function getDemoStore() {
  store ??= new DemoStore()
  return store
}
