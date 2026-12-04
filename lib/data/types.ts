import type {
  Assignment,
  AssignmentStatus,
  AuditEntry,
  CreateIncidentInput,
  Incident,
  IncidentStatus,
  IncidentUpdate,
  SessionUser,
  Triage,
  UpdateKind,
  Volunteer,
} from "@/lib/types"

export type NewIncidentData = Omit<CreateIncidentInput, "imageDataUrl"> & {
  imageUrl: string | null
  triage: Triage
}

export interface IncidentPatch {
  status?: IncidentStatus
  severity?: Incident["severity"]
}

export interface ResqStore {
  listIncidents(): Promise<Incident[]>
  getIncident(id: string): Promise<Incident | null>
  createIncident(data: NewIncidentData): Promise<Incident>
  setTriage(id: string, triage: Triage, actor: SessionUser | null): Promise<Incident | null>
  updateIncident(id: string, patch: IncidentPatch, actor: SessionUser): Promise<Incident | null>
  deleteIncident(id: string, actor: SessionUser): Promise<boolean>
  claimIncident(id: string, actor: SessionUser): Promise<Assignment>
  updateAssignment(id: string, status: AssignmentStatus, actor: SessionUser): Promise<Assignment | null>
  releaseAssignment(id: string, actor: SessionUser): Promise<boolean>
  addUpdate(
    incidentId: string,
    input: { body: string; kind: UpdateKind },
    actor: SessionUser,
  ): Promise<IncidentUpdate | null>
  listVolunteers(): Promise<Volunteer[]>
  setAvailability(userId: string, available: boolean, actor: SessionUser): Promise<void>
  listAudit(limit?: number): Promise<AuditEntry[]>
  addAudit(entry: Omit<AuditEntry, "id" | "createdAt">): Promise<void>
}
