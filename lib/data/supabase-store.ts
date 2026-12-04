import { getServiceRoleClient } from "@/lib/supabase/service-role-client"
import { haversineKm } from "@/lib/geo"
import { SEVERITIES, type Assignment, type AssignmentStatus, type AuditEntry, type Incident, type IncidentUpdate, type SessionUser, type Severity, type Triage, type Volunteer } from "@/lib/types"
import type { IncidentPatch, NewIncidentData, ResqStore } from "@/lib/data/types"

const INCIDENT_SELECT = `
  id, ref, title, description, type, severity, status, latitude, longitude, address,
  people_affected, image_url, reporter_name, reporter_contact, confirmations, triage,
  created_at, updated_at, resolved_at,
  assignments (id, incident_id, volunteer_id, status, created_at, updated_at, volunteer:profiles(full_name)),
  updates:incident_updates (id, incident_id, author_id, author_name, author_role, kind, body, created_at)
`

function db() {
  return getServiceRoleClient()
}

function escalateTriage(triage: Triage, type: string, confirmations: number): Triage {
  if (confirmations < 3) return triage
  const index = SEVERITIES.indexOf(triage.severity)
  const next = SEVERITIES[Math.min(SEVERITIES.length - 1, index + 1)] as Severity
  return {
    ...triage,
    severity: next,
    summary: `${triage.summary} ${confirmations} independent reports describe the same ${type.toLowerCase()}.`,
  }
}

function mapAssignment(row: any): Assignment {
  return {
    id: row.id,
    incidentId: row.incident_id,
    volunteerId: row.volunteer_id,
    volunteerName: row.volunteer?.full_name ?? row.volunteerName ?? "Volunteer",
    status: row.status as AssignmentStatus,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

function mapUpdate(row: any): IncidentUpdate {
  return {
    id: row.id,
    incidentId: row.incident_id,
    authorId: row.author_id ?? "system",
    authorName: row.author_name,
    authorRole: row.author_role,
    kind: row.kind,
    body: row.body,
    createdAt: row.created_at,
  }
}

function mapIncident(row: any): Incident {
  const triage: Triage =
    typeof row.triage === "string" ? JSON.parse(row.triage) : row.triage ?? {
      severity: row.severity ?? "medium",
      summary: row.description?.slice(0, 240) ?? "",
      actions: [],
      needs: [],
      confidence: 50,
      provider: "heuristic",
      updatedAt: row.created_at,
    }

  return {
    id: row.id,
    ref: row.ref,
    title: row.title,
    description: row.description,
    type: row.type,
    severity: row.severity ?? triage.severity,
    status: row.status,
    latitude: row.latitude,
    longitude: row.longitude,
    address: row.address,
    peopleAffected: row.people_affected ?? 0,
    imageUrl: row.image_url,
    reporterName: row.reporter_name,
    reporterContact: row.reporter_contact,
    confirmations: row.confirmations ?? 1,
    triage,
    assignments: (row.assignments ?? []).map(mapAssignment),
    updates: (row.updates ?? [])
      .map(mapUpdate)
      .sort((a: IncidentUpdate, b: IncidentUpdate) => a.createdAt.localeCompare(b.createdAt)),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    resolvedAt: row.resolved_at,
  }
}

function mapVolunteer(row: any, activeAssignments: number): Volunteer {
  return {
    id: row.id,
    name: row.full_name ?? row.email ?? "Volunteer",
    email: row.email ?? "",
    phone: row.phone ?? null,
    role: row.role ?? "volunteer",
    skills: row.skills ?? [],
    available: row.availability ?? false,
    latitude: row.latitude,
    longitude: row.longitude,
    joinedAt: row.created_at,
    activeAssignments,
  }
}

async function writeAudit(entry: Omit<AuditEntry, "id" | "createdAt">) {
  await db().from("audit_logs").insert({
    actor_id: entry.actorId,
    actor_name: entry.actorName,
    action: entry.action,
    target_type: entry.targetType,
    target_id: entry.targetId,
    detail: entry.detail,
  })
}

class SupabaseStore implements ResqStore {
  async listIncidents(): Promise<Incident[]> {
    const { data, error } = await db()
      .from("incidents")
      .select(INCIDENT_SELECT)
      .order("created_at", { ascending: false })
    if (error) throw new Error(error.message)
    return (data ?? []).map(mapIncident)
  }

  async getIncident(id: string): Promise<Incident | null> {
    const { data, error } = await db().from("incidents").select(INCIDENT_SELECT).eq("id", id).maybeSingle()
    if (error) throw new Error(error.message)
    return data ? mapIncident(data) : null
  }

  async createIncident(input: NewIncidentData): Promise<Incident> {
    let confirmations = 1
    if (input.latitude != null && input.longitude != null) {
      const { data: nearby } = await db()
        .from("incidents")
        .select("latitude, longitude")
        .eq("type", input.type)
        .neq("status", "resolved")
        .not("latitude", "is", null)
        .not("longitude", "is", null)

      confirmations += (nearby ?? []).filter(
        (row: any) =>
          row.latitude != null &&
          row.longitude != null &&
          haversineKm(
            { latitude: input.latitude!, longitude: input.longitude! },
            { latitude: row.latitude, longitude: row.longitude },
          ) <= 0.4,
      ).length
    }

    const triage = escalateTriage(input.triage, input.type, confirmations)

    const { data, error } = await db()
      .from("incidents")
      .insert({
        title: input.title,
        description: input.description,
        type: input.type,
        severity: triage.severity,
        status: "open",
        latitude: input.latitude ?? null,
        longitude: input.longitude ?? null,
        address: input.address?.trim() || null,
        people_affected: input.peopleAffected ?? 0,
        image_url: input.imageUrl,
        reporter_name: input.reporterName?.trim() || "Anonymous reporter",
        reporter_contact: input.reporterContact?.trim() || null,
        confirmations,
        triage,
      })
      .select("id, ref")
      .single()

    if (error || !data) throw new Error(error?.message ?? "Failed to create incident")

    await db().from("incident_updates").insert({
      incident_id: data.id,
      author_id: null,
      author_name: "ResQ intake",
      author_role: "volunteer",
      kind: "status",
      body: `Report received. Automated triage flagged this as ${triage.severity} urgency (${triage.confidence}% confidence, ${triage.provider === "groq" ? "AI" : "rules"}).`,
    })

    if (confirmations > 1) {
      await db().from("incident_updates").insert({
        incident_id: data.id,
        author_id: null,
        author_name: "ResQ intake",
        author_role: "volunteer",
        kind: "note",
        body: `${confirmations - 1} nearby report${confirmations - 1 === 1 ? "" : "s"} of the same type within 400 m.`,
      })
    }

    await writeAudit({
      actorId: null,
      actorName: input.reporterName?.trim() || "Citizen report",
      action: "incident.created",
      targetType: "incident",
      targetId: data.id,
      detail: `${data.ref} · ${input.type} · ${triage.severity} · ${confirmations} report${confirmations === 1 ? "" : "s"}.`,
    })

    const created = await this.getIncident(data.id)
    if (!created) throw new Error("Incident created but could not be read back")
    return created
  }

  async setTriage(id: string, triage: Triage, actor: SessionUser | null): Promise<Incident | null> {
    const incident = await this.getIncident(id)
    if (!incident) return null

    const { error } = await db()
      .from("incidents")
      .update({ triage, severity: triage.severity, updated_at: new Date().toISOString() })
      .eq("id", id)
    if (error) throw new Error(error.message)

    await db().from("incident_updates").insert({
      incident_id: id,
      author_id: actor?.id ?? null,
      author_name: actor?.name ?? "ResQ triage",
      author_role: actor?.role ?? "volunteer",
      kind: "note",
      body: `Triage refined to ${triage.severity} urgency (${triage.confidence}% confidence) by ${triage.provider === "groq" ? "AI" : "rules"}.`,
    })

    await writeAudit({
      actorId: actor?.id ?? null,
      actorName: actor?.name ?? "ResQ triage",
      action: "incident.triaged",
      targetType: "incident",
      targetId: id,
      detail: `${incident.ref}: ${triage.severity} · ${triage.confidence}% · ${triage.provider}.`,
    })

    return this.getIncident(id)
  }

  async updateIncident(id: string, patch: IncidentPatch, actor: SessionUser): Promise<Incident | null> {
    const existing = await this.getIncident(id)
    if (!existing) return null

    const changes: string[] = []
    const update: Record<string, unknown> = { updated_at: new Date().toISOString() }
    if (patch.severity && patch.severity !== existing.severity) {
      update.severity = patch.severity
      changes.push(`severity to ${patch.severity}`)
    }
    if (patch.status && patch.status !== existing.status) {
      update.status = patch.status
      if (patch.status === "resolved") {
        update.resolved_at = new Date().toISOString()
        await db()
          .from("assignments")
          .update({ status: "resolved", updated_at: new Date().toISOString() })
          .eq("incident_id", id)
          .neq("status", "resolved")
      } else {
        update.resolved_at = null
      }
      changes.push(`status to ${patch.status.replace("_", " ")}`)
    }

    if (changes.length === 0) return existing

    const { error } = await db().from("incidents").update(update).eq("id", id)
    if (error) throw new Error(error.message)

    await db().from("incident_updates").insert({
      incident_id: id,
      author_id: actor.id,
      author_name: actor.name,
      author_role: actor.role,
      kind: "status",
      body: `${actor.name} changed ${changes.join(" and ")}.`,
    })

    await writeAudit({
      actorId: actor.id,
      actorName: actor.name,
      action: "incident.updated",
      targetType: "incident",
      targetId: id,
      detail: `${existing.ref}: ${changes.join(", ")}.`,
    })

    return this.getIncident(id)
  }

  async deleteIncident(id: string, actor: SessionUser): Promise<boolean> {
    const existing = await this.getIncident(id)
    if (!existing) return false
    const { error } = await db().from("incidents").delete().eq("id", id)
    if (error) throw new Error(error.message)
    await writeAudit({
      actorId: actor.id,
      actorName: actor.name,
      action: "incident.deleted",
      targetType: "incident",
      targetId: id,
      detail: `${existing.ref} · ${existing.title}`,
    })
    return true
  }

  async claimIncident(id: string, actor: SessionUser): Promise<Assignment> {
    const incident = await this.getIncident(id)
    if (!incident) throw new Error("Incident not found.")
    if (incident.status === "resolved") throw new Error("This incident is already resolved.")

    const existing = incident.assignments.find((assignment) => assignment.volunteerId === actor.id)
    if (existing) return existing

    const { data, error } = await db()
      .from("assignments")
      .insert({ incident_id: id, volunteer_id: actor.id, status: "assigned" })
      .select("id, incident_id, volunteer_id, status, created_at, updated_at")
      .single()
    if (error || !data) throw new Error(error?.message ?? "Could not claim incident")

    if (incident.status === "open") {
      await db().from("incidents").update({ status: "assigned", updated_at: new Date().toISOString() }).eq("id", id)
    }

    await db().from("incident_updates").insert({
      incident_id: id,
      author_id: actor.id,
      author_name: actor.name,
      author_role: actor.role,
      kind: "status",
      body: `${actor.name} claimed this incident.`,
    })

    await writeAudit({
      actorId: actor.id,
      actorName: actor.name,
      action: "assignment.claimed",
      targetType: "incident",
      targetId: id,
      detail: `Claimed ${incident.ref}.`,
    })

    return mapAssignment({ ...data, volunteer: { full_name: actor.name } })
  }

  async updateAssignment(id: string, status: AssignmentStatus, actor: SessionUser): Promise<Assignment | null> {
    const { data: assignment, error: fetchError } = await db()
      .from("assignments")
      .select("id, incident_id, volunteer_id, status, created_at, updated_at")
      .eq("id", id)
      .maybeSingle()
    if (fetchError) throw new Error(fetchError.message)
    if (!assignment) return null

    if (actor.role !== "admin" && assignment.volunteer_id !== actor.id) {
      throw new Error("You can only update your own assignment.")
    }

    const { data: incident } = await db()
      .from("incidents")
      .select("id, ref, status")
      .eq("id", assignment.incident_id)
      .maybeSingle()
    if (!incident) return null
    if (incident.status === "resolved" && status !== "resolved") {
      throw new Error("This incident is already resolved.")
    }

    const now = new Date().toISOString()
    const { error } = await db().from("assignments").update({ status, updated_at: now }).eq("id", id)
    if (error) throw new Error(error.message)

    let nextIncidentStatus: string | null = null
    let resolvedAt: string | null = null
    if (status === "resolved") {
      const { count } = await db()
        .from("assignments")
        .select("id", { count: "exact", head: true })
        .eq("incident_id", assignment.incident_id)
        .neq("status", "resolved")
      if ((count ?? 0) === 0) {
        nextIncidentStatus = "resolved"
        resolvedAt = now
      } else {
        nextIncidentStatus = "in_progress"
      }
    } else if (status === "on_scene") {
      nextIncidentStatus = "in_progress"
    } else if (incident.status !== "in_progress") {
      nextIncidentStatus = "assigned"
    }

    if (nextIncidentStatus) {
      await db()
        .from("incidents")
        .update({ status: nextIncidentStatus, resolved_at: resolvedAt, updated_at: now })
        .eq("id", assignment.incident_id)
    }

    const label = status === "en_route" ? "en route" : status === "on_scene" ? "on scene" : status.replace("_", " ")
    await db().from("incident_updates").insert({
      incident_id: assignment.incident_id,
      author_id: actor.id,
      author_name: actor.name,
      author_role: actor.role,
      kind: "status",
      body: `${actor.name} is ${label}.`,
    })

    await writeAudit({
      actorId: actor.id,
      actorName: actor.name,
      action: "assignment.status_changed",
      targetType: "assignment",
      targetId: id,
      detail: `${incident.ref}: ${label}.`,
    })

    return mapAssignment({ ...assignment, status, updated_at: now, volunteer: { full_name: actor.name } })
  }

  async releaseAssignment(id: string, actor: SessionUser): Promise<boolean> {
    const { data: assignment, error } = await db()
      .from("assignments")
      .select("id, incident_id, volunteer_id")
      .eq("id", id)
      .maybeSingle()
    if (error) throw new Error(error.message)
    if (!assignment) return false
    if (actor.role !== "admin" && assignment.volunteer_id !== actor.id) {
      throw new Error("You can only release your own assignment.")
    }

    const { data: incident } = await db()
      .from("incidents")
      .select("id, ref, status")
      .eq("id", assignment.incident_id)
      .maybeSingle()

    const { error: deleteError } = await db().from("assignments").delete().eq("id", id)
    if (deleteError) throw new Error(deleteError.message)

    if (incident && incident.status !== "resolved") {
      const { count } = await db()
        .from("assignments")
        .select("id", { count: "exact", head: true })
        .eq("incident_id", assignment.incident_id)
      if ((count ?? 0) === 0) {
        await db().from("incidents").update({ status: "open", updated_at: new Date().toISOString() }).eq("id", incident.id)
      }
    }

    await db().from("incident_updates").insert({
      incident_id: assignment.incident_id,
      author_id: actor.id,
      author_name: actor.name,
      author_role: actor.role,
      kind: "status",
      body: `${actor.name} released this assignment.`,
    })

    await writeAudit({
      actorId: actor.id,
      actorName: actor.name,
      action: "assignment.released",
      targetType: "assignment",
      targetId: id,
      detail: `Released ${incident?.ref ?? "incident"}.`,
    })
    return true
  }

  async addUpdate(
    incidentId: string,
    input: { body: string; kind: IncidentUpdate["kind"] },
    actor: SessionUser,
  ): Promise<IncidentUpdate | null> {
    const incident = await this.getIncident(incidentId)
    if (!incident) return null

    const assigned = incident.assignments.some(
      (assignment) => assignment.volunteerId === actor.id && assignment.status !== "resolved",
    )
    if (actor.role !== "admin" && !assigned) {
      throw new Error("Claim this incident before posting an update.")
    }

    const { data, error } = await db()
      .from("incident_updates")
      .insert({
        incident_id: incidentId,
        author_id: actor.id,
        author_name: actor.name,
        author_role: actor.role,
        kind: input.kind,
        body: input.body,
      })
      .select("id, incident_id, author_id, author_name, author_role, kind, body, created_at")
      .single()
    if (error || !data) throw new Error(error?.message ?? "Could not save update")

    await db().from("incidents").update({ updated_at: new Date().toISOString() }).eq("id", incidentId)
    return mapUpdate(data)
  }

  async listVolunteers(): Promise<Volunteer[]> {
    const { data, error } = await db()
      .from("profiles")
      .select("id, email, full_name, phone, role, skills, availability, latitude, longitude, created_at")
      .order("full_name", { ascending: true })
    if (error) throw new Error(error.message)

    const { data: assignments } = await db()
      .from("assignments")
      .select("volunteer_id, status")
      .neq("status", "resolved")
    const counts = new Map<string, number>()
    for (const row of assignments ?? []) {
      counts.set(row.volunteer_id, (counts.get(row.volunteer_id) ?? 0) + 1)
    }

    return (data ?? [])
      .map((row: any) => mapVolunteer(row, counts.get(row.id) ?? 0))
      .sort((a, b) => Number(b.available) - Number(a.available) || a.name.localeCompare(b.name))
  }

  async setAvailability(userId: string, available: boolean, actor: SessionUser): Promise<void> {
    if (actor.role !== "admin" && actor.id !== userId) {
      throw new Error("You can only change your own availability.")
    }
    const { error } = await db().from("profiles").update({ availability: available }).eq("id", userId)
    if (error) throw new Error(error.message)
    await writeAudit({
      actorId: actor.id,
      actorName: actor.name,
      action: "volunteer.availability",
      targetType: "volunteer",
      targetId: userId,
      detail: available ? "Marked available." : "Marked unavailable.",
    })
  }

  async listAudit(limit = 100): Promise<AuditEntry[]> {
    const { data, error } = await db()
      .from("audit_logs")
      .select("id, actor_id, actor_name, action, target_type, target_id, detail, created_at")
      .order("created_at", { ascending: false })
      .limit(limit)
    if (error) throw new Error(error.message)
    return (data ?? []).map((row: any) => ({
      id: row.id,
      actorId: row.actor_id,
      actorName: row.actor_name,
      action: row.action,
      targetType: row.target_type,
      targetId: row.target_id,
      detail: row.detail,
      createdAt: row.created_at,
    }))
  }

  async addAudit(entry: Omit<AuditEntry, "id" | "createdAt">): Promise<void> {
    await writeAudit(entry)
  }
}

let store: SupabaseStore | null = null

export function getSupabaseStore() {
  store ??= new SupabaseStore()
  return store
}
