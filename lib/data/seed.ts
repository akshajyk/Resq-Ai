import { hashPassword } from "@/lib/auth/passwords"
import { heuristicTriage } from "@/lib/ai/triage"
import { TYPE_IMAGES } from "@/lib/constants"
import type {
  Assignment,
  AssignmentStatus,
  AuditEntry,
  DisasterType,
  Incident,
  IncidentStatus,
  IncidentUpdate,
  Severity,
} from "@/lib/types"

export interface DemoUser {
  id: string
  email: string
  fullName: string
  phone: string | null
  role: "volunteer" | "admin"
  skills: string[]
  available: boolean
  latitude: number | null
  longitude: number | null
  passwordHash: string
  createdAt: string
}

export interface DemoDb {
  version: 1
  createdAt: string
  users: DemoUser[]
  incidents: Incident[]
  audit: AuditEntry[]
}

const MINUTE = 60_000

export const DEMO_ACCOUNTS = {
  volunteer: { email: "volunteer@resq.dev", password: "demo1234", name: "Jordan Alvarez" },
  admin: { email: "admin@resq.dev", password: "demo1234", name: "Morgan Lee" },
} as const

export function buildSeed(now = Date.now()): DemoDb {
  const id = (prefix: string, n: number) => `${prefix}-0000-4000-8000-${String(n).padStart(12, "0")}`
  const iso = (minutesAgo: number) => new Date(now - minutesAgo * MINUTE).toISOString()
  const password = hashPassword("demo1234")

  const users: DemoUser[] = [
    {
      id: "10000000-0000-4000-8000-000000000001",
      email: "admin@resq.dev",
      fullName: "Morgan Lee",
      phone: "+1 (415) 555-0111",
      role: "admin",
      skills: ["Incident command", "Logistics"],
      available: false,
      latitude: 37.7749,
      longitude: -122.4194,
      passwordHash: password,
      createdAt: iso(60 * 24 * 180),
    },
    {
      id: "10000000-0000-4000-8000-000000000002",
      email: "volunteer@resq.dev",
      fullName: "Jordan Alvarez",
      phone: "+1 (415) 555-0134",
      role: "volunteer",
      skills: ["Swift-water rescue", "Medical", "Incident command"],
      available: true,
      latitude: 37.7785,
      longitude: -122.4056,
      passwordHash: password,
      createdAt: iso(60 * 24 * 120),
    },
    {
      id: "10000000-0000-4000-8000-000000000003",
      email: "priya@resq.dev",
      fullName: "Priya Shah",
      phone: "+1 (415) 555-0177",
      role: "volunteer",
      skills: ["Medical", "Mental health"],
      available: true,
      latitude: 37.7599,
      longitude: -122.4355,
      passwordHash: password,
      createdAt: iso(60 * 24 * 96),
    },
    {
      id: "10000000-0000-4000-8000-000000000004",
      email: "diego@resq.dev",
      fullName: "Diego Ramos",
      phone: "+1 (510) 555-0198",
      role: "volunteer",
      skills: ["Heavy rescue", "Incident command"],
      available: true,
      latitude: 37.8044,
      longitude: -122.2712,
      passwordHash: password,
      createdAt: iso(60 * 24 * 80),
    },
    {
      id: "10000000-0000-4000-8000-000000000005",
      email: "amina@resq.dev",
      fullName: "Amina Yusuf",
      phone: "+1 (415) 555-0150",
      role: "volunteer",
      skills: ["Logistics", "Translation"],
      available: true,
      latitude: 37.7682,
      longitude: -122.4525,
      passwordHash: password,
      createdAt: iso(60 * 24 * 60),
    },
    {
      id: "10000000-0000-4000-8000-000000000006",
      email: "ben@resq.dev",
      fullName: "Ben Hart",
      phone: "+1 (510) 555-0161",
      role: "volunteer",
      skills: ["Fire support", "Drone mapping"],
      available: false,
      latitude: 37.8715,
      longitude: -122.273,
      passwordHash: password,
      createdAt: iso(60 * 24 * 45),
    },
    {
      id: "10000000-0000-4000-8000-000000000007",
      email: "lena@resq.dev",
      fullName: "Lena Park",
      phone: "+1 (408) 555-0142",
      role: "volunteer",
      skills: ["Medical", "Logistics"],
      available: true,
      latitude: 37.3382,
      longitude: -121.8863,
      passwordHash: password,
      createdAt: iso(60 * 24 * 30),
    },
  ]

  const name = (n: number) => users.find((u) => u.id === id("10000000", n))?.fullName ?? "Volunteer"

  const assignment = (
    n: number,
    incidentN: number,
    volunteerN: number,
    status: AssignmentStatus,
    minutesAgo: number,
    updatedMinutesAgo = minutesAgo,
  ): Assignment => ({
    id: id("30000000", n),
    incidentId: id("20000000", incidentN),
    volunteerId: id("10000000", volunteerN),
    volunteerName: name(volunteerN),
    status,
    createdAt: iso(minutesAgo),
    updatedAt: iso(updatedMinutesAgo),
  })

  const update = (
    n: number,
    incidentN: number,
    authorN: number | null,
    kind: IncidentUpdate["kind"],
    body: string,
    minutesAgo: number,
  ): IncidentUpdate => {
    const author = authorN ? users.find((u) => u.id === id("10000000", authorN)) : null
    return {
      id: id("40000000", n),
      incidentId: id("20000000", incidentN),
      authorId: author?.id ?? "system",
      authorName: author?.fullName ?? "ResQ intake",
      authorRole: author?.role ?? "volunteer",
      kind,
      body,
      createdAt: iso(minutesAgo),
    }
  }

  const make = (input: {
    n: number
    ref: string
    title: string
    type: DisasterType
    description: string
    address: string
    latitude: number
    longitude: number
    severity: Severity
    status: IncidentStatus
    minutesAgo: number
    image?: string | null
    peopleAffected: number
    confirmations: number
    assignments?: Assignment[]
    updates?: IncidentUpdate[]
    resolvedMinutesAgo?: number
    reporterName?: string | null
    reporterContact?: string | null
  }): Incident => {
    const createdAt = iso(input.minutesAgo)
    const assignments = input.assignments ?? []
    const updates = input.updates ?? []
    const lastUpdate = updates.reduce((latest, item) => (item.createdAt > latest ? item.createdAt : latest), createdAt)
    const resolvedAt = input.resolvedMinutesAgo !== undefined ? iso(input.resolvedMinutesAgo) : null
    const triage = heuristicTriage({
      description: input.description,
      type: input.type,
      address: input.address,
    })

    return {
      id: id("20000000", input.n),
      ref: input.ref,
      title: input.title,
      description: input.description,
      type: input.type,
      severity: input.severity,
      status: input.status,
      latitude: input.latitude,
      longitude: input.longitude,
      address: input.address,
      peopleAffected: input.peopleAffected,
      imageUrl: input.image === undefined ? TYPE_IMAGES[input.type] : input.image,
      reporterName: input.reporterName ?? "Anonymous reporter",
      reporterContact: input.reporterContact ?? null,
      confirmations: input.confirmations,
      triage: { ...triage, severity: input.severity, updatedAt: createdAt },
      assignments,
      updates,
      createdAt,
      updatedAt: resolvedAt && resolvedAt > lastUpdate ? resolvedAt : lastUpdate,
      resolvedAt,
    }
  }

  const incidents: Incident[] = [
    make({
      n: 1,
      ref: "RSQ-2418",
      title: "Rising water trapping residents on Folsom Street",
      type: "Flood",
      description:
        "Water is chest deep on Folsom near 17th and still rising. An elderly couple is trapped on the porch of a rear unit with a child, and a car is submerged at the corner. Power is out on the block. They can hear the water moving fast and cannot reach the street.",
      address: "Folsom St & 17th St, San Francisco",
      latitude: 37.7655,
      longitude: -122.4142,
      severity: "critical",
      status: "in_progress",
      minutesAgo: 18,
      peopleAffected: 6,
      confirmations: 3,
      reporterName: "Building neighbor",
      reporterContact: "+1 (415) 555-0188",
      assignments: [assignment(1, 1, 2, "on_scene", 14, 6)],
      updates: [
        update(1, 1, null, "status", "Report received from a neighbor. Two nearby reports describe the same block.", 18),
        update(2, 1, 2, "status", "En route from the SoMa staging point with a two-person boat.", 15),
        update(
          3,
          1,
          2,
          "note",
          "On scene. Water is at chest height in the alley. Two adults and one child are in the rear unit; requesting a second boat and a warm blankets kit.",
          6,
        ),
      ],
    }),
    make({
      n: 2,
      ref: "RSQ-2417",
      title: "Brush fire moving toward homes on Grizzly Peak",
      type: "Fire",
      description:
        "A brush fire on Grizzly Peak is spreading uphill toward a row of homes. Winds are pushing embers across the ridge and smoke is visible from Berkeley. At least one neighbor reports hearing propane tanks venting. No injuries reported yet.",
      address: "Grizzly Peak Blvd, Berkeley",
      latitude: 37.882,
      longitude: -122.234,
      severity: "critical",
      status: "in_progress",
      minutesAgo: 34,
      peopleAffected: 40,
      confirmations: 7,
      reporterName: "Ridge resident",
      assignments: [assignment(2, 2, 6, "on_scene", 28, 10), assignment(3, 2, 4, "en_route", 20, 20)],
      updates: [
        update(4, 2, null, "status", "Report received. Cross-checked with three ridge reports and one smoke sighting.", 34),
        update(5, 2, 6, "note", "Drone confirms the head of the fire is roughly 300 m from the nearest homes. Wind is gusting west.", 24),
        update(6, 2, 4, "status", "Evacuation advisory issued for the 12 parcels on the ridge road. En route with heavy rescue.", 12),
      ],
    }),
    make({
      n: 3,
      ref: "RSQ-2416",
      title: "Multi-car collision blocking two lanes on I-880",
      type: "Accident",
      description:
        "Three cars collided on southbound I-880 near Oak Street. Two lanes are blocked and one driver is still inside a vehicle complaining of chest pain. Traffic is backing up quickly. A motorcycle is down on the shoulder.",
      address: "I-880 near Oak St, Oakland",
      latitude: 37.8003,
      longitude: -122.282,
      severity: "high",
      status: "in_progress",
      minutesAgo: 52,
      peopleAffected: 4,
      confirmations: 2,
      assignments: [assignment(4, 3, 3, "en_route", 38, 30)],
      updates: [
        update(7, 3, null, "status", "Report received. CHP notified automatically from the dispatch queue.", 52),
        update(8, 3, 3, "note", "Two patients are walking and talking. One extrication in progress with fire on scene.", 26),
      ],
    }),
    make({
      n: 4,
      ref: "RSQ-2415",
      title: "Partial building collapse with people unaccounted for",
      type: "Earthquake",
      description:
        "The rear wall of a three-story building on Mission near 22nd has collapsed into the alley after the tremor. Dust is still settling. A neighbor says two workers were in the back unit and have not come out. Gas smell is strong near the corner.",
      address: "Mission St & 22nd St, San Francisco",
      latitude: 37.7551,
      longitude: -122.4187,
      severity: "critical",
      status: "assigned",
      minutesAgo: 68,
      peopleAffected: 12,
      confirmations: 4,
      assignments: [assignment(5, 4, 4, "on_scene", 52, 38), assignment(6, 4, 5, "assigned", 40, 40)],
      updates: [
        update(9, 4, null, "status", "Report received. Utility hazard flagged for the gas smell.", 68),
        update(10, 4, 4, "note", "Search dog is working the north face. Two voids marked for manual search. Holding the alley perimeter.", 38),
        update(11, 4, 5, "status", "Family reunification table set up at 22nd and Mission. Bringing water and blankets.", 34),
      ],
    }),
    make({
      n: 5,
      ref: "RSQ-2414",
      title: "Downed power line across Sunset Boulevard",
      type: "Severe Storm",
      description:
        "A large branch brought down a power line across Sunset Boulevard near Kirkham. The line is arcing against a metal fence. Cars are driving around it and neighbors are standing on the sidewalk. No injuries reported.",
      address: "Sunset Blvd & Kirkham St, San Francisco",
      latitude: 37.7603,
      longitude: -122.49,
      severity: "high",
      status: "open",
      minutesAgo: 124,
      peopleAffected: 0,
      confirmations: 2,
      updates: [
        update(12, 5, null, "status", "Report received. Utility hazard flagged; no assignment yet.", 124),
        update(13, 5, 5, "note", "Barricades requested from Public Works. Neighbors asked to stay behind the yellow tape.", 88),
      ],
    }),
    make({
      n: 6,
      ref: "RSQ-2413",
      title: "Man collapsed at Powell Street station entrance",
      type: "Medical Emergency",
      description:
        "A man in his sixties collapsed at the Powell Street station entrance and is breathing but not responsive. A bystander is supporting his head. The crowd is large and an ambulance has not arrived yet.",
      address: "Powell St Station, San Francisco",
      latitude: 37.7844,
      longitude: -122.4079,
      severity: "high",
      status: "resolved",
      minutesAgo: 196,
      peopleAffected: 1,
      confirmations: 1,
      resolvedMinutesAgo: 160,
      assignments: [assignment(7, 6, 3, "resolved", 190, 160)],
      updates: [
        update(14, 6, null, "status", "Report received. 911 call confirmed by bystander.", 196),
        update(15, 6, 3, "status", "On scene with a station attendant. Patient is alert and speaking with medics.", 170),
        update(16, 6, 3, "status", "Patient transported. Assignment resolved.", 160),
      ],
    }),
    make({
      n: 7,
      ref: "RSQ-2412",
      title: "Mudslide blocking Highway 35 near Skyline",
      type: "Landslide",
      description:
        "A mudslide has covered both lanes of Highway 35 near the Skyline junction. A pickup truck is stuck at the edge of the debris and the driver is out and safe. More soil is sliding from the uphill bank. No injuries reported.",
      address: "Highway 35 near Skyline Blvd",
      latitude: 37.81,
      longitude: -122.465,
      severity: "high",
      status: "open",
      minutesAgo: 241,
      peopleAffected: 1,
      confirmations: 1,
      updates: [
        update(17, 7, null, "status", "Report received. CHP and county roads notified from the dispatch queue.", 241),
      ],
    }),
    make({
      n: 8,
      ref: "RSQ-2411",
      title: "Basement flooding with family sheltering upstairs",
      type: "Flood",
      description:
        "Water is pouring into a basement apartment on Julian Street and the family is sheltering on the second floor. The staircase is still dry but the water is rising. A toddler and an older adult are in the home. They need help getting to the street.",
      address: "Julian St, San Jose",
      latitude: 37.3358,
      longitude: -121.89,
      severity: "high",
      status: "assigned",
      minutesAgo: 302,
      peopleAffected: 4,
      confirmations: 1,
      assignments: [assignment(8, 8, 7, "en_route", 260, 240)],
      updates: [
        update(18, 8, null, "status", "Report received from a family member calling from upstairs.", 302),
        update(19, 8, 7, "status", "En route with a portable ladder and dry blankets.", 240),
      ],
    }),
    make({
      n: 9,
      ref: "RSQ-2409",
      title: "Kitchen fire contained in Inner Richmond",
      type: "Fire",
      description:
        "Small kitchen fire in a ground-floor unit, already contained with a extinguisher. Smoke damage only. No injuries. The family is outside and safe, but they are asking for someone to check the wall.",
      address: "Clement St & 6th Ave, San Francisco",
      latitude: 37.7825,
      longitude: -122.4645,
      severity: "low",
      status: "resolved",
      minutesAgo: 420,
      peopleAffected: 3,
      confirmations: 1,
      resolvedMinutesAgo: 380,
      assignments: [assignment(9, 9, 6, "resolved", 410, 380)],
      updates: [
        update(20, 9, null, "status", "Report received; fire already contained according to the caller.", 420),
        update(21, 9, 6, "status", "Wall checked; no extension. Family advised to keep the unit ventilated.", 380),
      ],
    }),
    make({
      n: 10,
      ref: "RSQ-2407",
      title: "Cyclist struck at Broadway and 40th",
      type: "Accident",
      description:
        "A cyclist was struck by a turning car at Broadway and 40th. The rider is conscious and sitting on the curb with a bruised leg. Traffic is moving around them and the driver has stopped. An ambulance is on the way.",
      address: "Broadway & 40th St, Oakland",
      latitude: 37.828,
      longitude: -122.258,
      severity: "high",
      status: "resolved",
      minutesAgo: 540,
      peopleAffected: 1,
      confirmations: 1,
      resolvedMinutesAgo: 470,
      assignments: [assignment(10, 10, 2, "resolved", 530, 470)],
      updates: [
        update(22, 10, 2, "status", "On scene, rider is stable and alert. Keeping traffic off the shoulder.", 510),
        update(23, 10, 2, "status", "Rider transported for evaluation. Assignment resolved.", 470),
      ],
    }),
    make({
      n: 11,
      ref: "RSQ-2405",
      title: "Water main break flooding SoMa sidewalk",
      type: "Other",
      description:
        "A water main break on Howard Street is flooding the sidewalk and the bike lane. Water is clear but moving quickly and the curb is eroding. Pedestrians are stepping into the road to get around it.",
      address: "Howard St & 5th St, San Francisco",
      latitude: 37.779,
      longitude: -122.396,
      severity: "medium",
      status: "open",
      minutesAgo: 660,
      peopleAffected: 0,
      confirmations: 1,
      updates: [
        update(24, 11, null, "status", "Report received. Public Works queue notified.", 660),
      ],
    }),
    make({
      n: 12,
      ref: "RSQ-2402",
      title: "Storm-felled tree crushing parked cars",
      type: "Severe Storm",
      description:
        "A large tree came down on two parked cars on Shattuck during the wind gust. No one was inside. The sidewalk is blocked and a branch is resting on a low cable.",
      address: "Shattuck Ave, Berkeley",
      latitude: 37.869,
      longitude: -122.268,
      severity: "medium",
      status: "resolved",
      minutesAgo: 1440,
      peopleAffected: 0,
      confirmations: 1,
      resolvedMinutesAgo: 1260,
      assignments: [assignment(11, 12, 5, "resolved", 1400, 1260)],
      updates: [
        update(25, 12, 5, "status", "On scene with Public Works. Cable confirmed dead by the utility crew.", 1380),
        update(26, 12, 5, "status", "Road reopened. Assignment resolved.", 1260),
      ],
    }),
    make({
      n: 13,
      ref: "RSQ-2398",
      title: "Two hikers overdue near Marin Headlands",
      type: "Medical Emergency",
      description:
        "Two hikers are overdue from the Coastal Trail near the Marin Headlands. One has a known knee injury and they have limited water. Their last message said they were below the fog line and could hear the road.",
      address: "Coastal Trail, Marin Headlands",
      latitude: 37.828,
      longitude: -122.54,
      severity: "high",
      status: "resolved",
      minutesAgo: 1440,
      peopleAffected: 2,
      confirmations: 1,
      resolvedMinutesAgo: 1320,
      assignments: [assignment(12, 13, 4, "resolved", 1420, 1320)],
      updates: [
        update(27, 13, 4, "note", "Search team moving down the switchbacks with a radio relay at the trailhead.", 1400),
        update(28, 13, 4, "status", "Both hikers located, cold but walking. Escorted to the trailhead.", 1320),
      ],
    }),
    make({
      n: 14,
      ref: "RSQ-2419",
      title: "Community shelter approaching capacity",
      type: "Other",
      description:
        "The community shelter on Valencia is approaching capacity after the storm. They need cots, blankets and a translator for three families. No emergency, but intake is backing up at the door.",
      address: "Valencia St & 18th St, San Francisco",
      latitude: 37.7615,
      longitude: -122.4215,
      severity: "medium",
      status: "open",
      minutesAgo: 9,
      peopleAffected: 60,
      confirmations: 1,
      reporterName: "Shelter coordinator",
      reporterContact: "+1 (415) 555-0129",
      updates: [
        update(29, 14, null, "status", "Resource request received and added to the logistics queue.", 9),
      ],
    }),
  ]

  const audit: AuditEntry[] = [
    {
      id: id("50000000", 1),
      actorId: users[0].id,
      actorName: users[0].fullName,
      action: "incident.created",
      targetType: "incident",
      targetId: incidents[13].id,
      detail: "Shelter resource request added to the logistics queue.",
      createdAt: iso(9),
    },
    {
      id: id("50000000", 2),
      actorId: users[1].id,
      actorName: users[1].fullName,
      action: "assignment.status_changed",
      targetType: "assignment",
      targetId: incidents[0].assignments[0].id,
      detail: "Status moved to on_scene on RSQ-2418.",
      createdAt: iso(6),
    },
    {
      id: id("50000000", 3),
      actorId: users[5].id,
      actorName: users[5].fullName,
      action: "assignment.claimed",
      targetType: "incident",
      targetId: incidents[1].id,
      detail: "Claimed RSQ-2417 with drone mapping.",
      createdAt: iso(28),
    },
    {
      id: id("50000000", 4),
      actorId: users[3].id,
      actorName: users[3].fullName,
      action: "incident.triaged",
      targetType: "incident",
      targetId: incidents[3].id,
      detail: "Heuristic triage elevated to critical: collapse and unaccounted people.",
      createdAt: iso(68),
    },
    {
      id: id("50000000", 5),
      actorId: users[2].id,
      actorName: users[2].fullName,
      action: "incident.resolved",
      targetType: "incident",
      targetId: incidents[5].id,
      detail: "Patient transported from Powell Street station.",
      createdAt: iso(160),
    },
    {
      id: id("50000000", 6),
      actorId: users[2].id,
      actorName: users[2].fullName,
      action: "assignment.released",
      targetType: "assignment",
      targetId: incidents[9].assignments[0].id,
      detail: "Assignment closed after transport on RSQ-2407.",
      createdAt: iso(470),
    },
    {
      id: id("50000000", 7),
      actorId: users[4].id,
      actorName: users[4].fullName,
      action: "incident.resolved",
      targetType: "incident",
      targetId: incidents[11].id,
      detail: "Road reopened after tree removal on Shattuck.",
      createdAt: iso(1260),
    },
  ]

  return {
    version: 1,
    createdAt: new Date(now).toISOString(),
    users,
    incidents,
    audit,
  }
}
