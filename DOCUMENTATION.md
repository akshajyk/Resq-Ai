# Resq-Ai — Project Documentation

> Complete 5-page engineering documentation. Part of the Alivelyyy coding-history dossier (generated 2026-10-18).

## Resq-Ai

> *ResQ — a disaster-response coordination platform: citizens report floods, fires, earthquakes and accidents anonymously with GPS + photos, a Groq-powered AI classifies urgency in the background, and volunteers/admins manage, assign and resolve incidents through role-based dashboards with a live canvas map. A Next.js 16 + Supabase + v0.app-generated TypeScript app, live on Vercel.*

| Fact | Value |
|---|---|
| GitHub URL | https://github.com/Alivelyyy/Resq-Ai |
| Visibility | Private |
| Created | 2026-03-17 |
| Last pushed | 2026-03-17 |
| Primary language | TypeScript |
| All languages | TypeScript (27 `.tsx` + 12 `.ts`), CSS (2), JavaScript (1) + SQL/YAML configs, pnpm-lock |
| Total files | 58 |
| Total commits | 1 (`Add files via upload`) |
| Live site | https://resq-ai-peach.vercel.app (repo description notes: https://resq.apex-dev.org) |
| Category | Web app — emergency/disaster reporting & volunteer dispatch platform |

### 📄 Page 1 — Overview & Purpose

The homepage (`app/page.tsx`) states the mission explicitly: **"Rapid Emergency Response for Disaster Situations"** — *"ResQ connects disaster reporters with trained volunteers and emergency responders in real-time. Report incidents, dispatch aid, and save lives."* Metadata title: `"ResQ - Disaster Response Platform"`; description: *"Real-time disaster reporting and volunteer coordination platform"*. The site itself lives at https://resq-ai-peach.vercel.app, while the repo description on GitHub points at the branded domain https://resq.apex-dev.org (the domain of ApeX Development, the dev team the owner runs).

**Intended user flow**, exactly as the hero presents it ("How ResQ Works" — Report / Verify / Respond):

1. **Citizens** report a disaster at `/report-disaster` — no account needed (`created_by: "anonymous"` rows in the DB). They pick one of 7 types (`DISASTER_TYPES = ["Flood", "Fire", "Earthquake", "Accident", "Medical Emergency", "Landslide", "Other"]`), describe the situation, attach a photo (≤5MB), and either type coordinates or click "Use My Location" to auto-fill precise lat/lng from `navigator.geolocation`.
2. **AI verification** — the moment a report is inserted, the client fire-and-forget POSTs to `/api/classify-disaster`, which calls **Groq's `mixtral-8x7b-32768`** with an "emergency response AI" prompt and returns `{ urgencyLevel, recommendedActions, confidence }` (low/medium/high/critical) persisted back onto the report row. The homepage's second card describes exactly this: *"AI analyzes reports for urgency level and disaster type."*
3. **Volunteers** sign up at `/volunteer-signup` (Supabase auth email/password), then browse an `/volunteer/dashboard` grid of every active disaster with badges, images, coordinates and "Assign to Me" one-click self-dispatch, view detail pages at `/volunteer/disaster/[id]`, and move their assignment `pending → in_progress → resolved/closed`.
4. **Admins** log in at `/admin/login` with a hard-coded admin-email constant, see a stats grid (Total Reports / Active / Volunteers / Resolved), a "Recent Disaster Reports" table with delete affordances, and a canvas-rendered Live Disaster Map.

The evidence of provenance is unusually explicit: `app/layout.tsx` contains `export const metadata ... generator: 'v0.app'`, every `console.error` uses a `[v0]` prefix, and the whole shape (App Router server actions on Next 16.0.10, shadcn primitives) matches a **v0.app-generated scaffold that was customized and wired to Supabase + Groq**. One squashed commit (`Add files via upload`, 2026-03-17) means the code was developed elsewhere (v0's hosted editor) and uploaded near-final — the value here is the complete working platform itself rather than a visible iteration narrative.

Notable design choices for a student-scale project: real Row-Level-Security policies tailored per table in SQL, real anonymous reports (an anti-feature most apps avoid but purposeful for emergencies — anyone in distress can report without friction), and an admin identity gate driven by a specific JWT email inside Postgres policies.

### 📄 Page 2 — Technology Stack & Architecture

**Dependencies of note (package.json, name `my-v0-project` v0.1.0, `private: true`):**

| Concern | Package | Version |
|---|---|---|
| Framework | `next` | 16.0.10 |
| UI runtime | `react`, `react-dom` | 19.2.0 |
| DB/auth | `@supabase/supabase-js` / `@supabase/ssr` | 2.89.0 / 0.8.0 |
| AI | `groq-sdk` | 0.37.0 |
| Forms/validation | `react-hook-form` `^7.60.0`, `@hookform/resolvers`, `zod` 3.25.76 | — |
| UI kit | ~25 `@radix-ui/react-*` (accordion…tooltip), `cmdk` 1.0.4, `embla-carousel-react`, `sonner` `^1.7.4`, `vaul`, `recharts` 2.15.4 | — |
| Utility style | `class-variance-authority`, `clsx`, `tailwind-merge`, `lucide-react` `^0.454.0` | — |
| Charts/misc | `recharts`, `date-fns` 4.1.0, `react-day-picker`, `input-otp`, `react-resizable-panels` | — |
| Analytics | `@vercel/analytics` 1.3.1 (mounted as `<Analytics />` in layout) | — |
| Build tools | `tailwindcss` `^4.1.9` + `@tailwindcss/postcss`, `tw-animate-css` 1.3.3, `typescript ^5`, `postcss` | devDeps |

The Radix/shadcn convention is confirmed by `components.json` (shadcn CLI config) and the hand-included shadcn primitives in `components/ui/` (button, card, input, label, textarea, select, badge). Styling: Tailwind v4 tokens with `bg-background`/`bg-card` surfaces and border-first design (`border border-border bg-card` everywhere — a v0 signature).

**Repo architecture walk:**

```
Resq-Ai/
├── package.json / next.config.mjs / tsconfig.json / postcss.config.mjs / components.json
├── proxy.js                        # middleware shim calling updateSession() from lib/supabase/proxy
├── app/
│   ├── layout.tsx                  # Geist fonts + <Analytics/> + v0 metadata
│   ├── page.tsx                    # marketing homepage with LIVE Supabase count stats
│   ├── report-disaster/page.tsx    # the anonymous reporter form (323 lines)
│   ├── report-success/(page + content.tsx)
│   ├── volunteer-login/ volunteer-signup/ volunteer-signup-success/ unauthorized/
│   ├── volunteer/ dashboard/ map/ disaster/[id]/(page.tsx + client.tsx)
│   ├── admin/ login/ dashboard/ map/
│   ├── actions/                    # Next server actions:
│   │   ├── delete-disaster.ts      # service-role delete + revalidate 3 paths
│   │   ├── delete-assignment.ts
│   │   ├── update-assignment-status.ts
│   │   └── create-volunteer.ts     # service-role INSERT into volunteers
│   ├── api/classify-disaster/route.ts  # Groq POST endpoint
│   └── globals.css / not-found.tsx
├── components/
│   ├── live-disaster-map.tsx       # custom <canvas> renderer (252 lines)
│   ├── theme-provider.tsx
│   └── ui/*.tsx                    # 9 shadcn primitives
├── lib/
│   ├── ai/groq-client.ts           # Groq client + classifyDisaster()
│   ├── supabase/{client,server,service-role-client,proxy}.ts  # 3 Supabase clients
│   └── utils.ts
├── scripts/
│   ├── 001_create_tables.sql       # full Postgres schema + RLS policies
│   └── 002_create_storage_bucket.ts # Supabase Storage provisioning script
└── public/ (icons, placeholders)    # + pnpm-lock.yaml, 58 files total
```

**The Supabase triple-client pattern** is the load-bearing architecture:

- `client.ts` → `createBrowserClient` (anon key) for all client components.
- `server.ts` → `createServerClient` wired to Next's `cookies()` for route handlers/server contexts.
- `service-role-client.ts` → a **singleton** service-role client (`autoRefreshToken: false, persistSession: false`) used *only inside `"use server"` actions* to bypass RLS for privileged/destructive writes (deleting reports, creating volunteer profiles).
- `proxy.ts` → a session-refresher invoked by `proxy.js` on every path (`matcher` excludes `/_next/static`, `/_next/image`, `favicon.ico`, and static images).

**Database (`scripts/001_create_tables.sql`)** — four tables with hand-written RLS:

| Table | Purpose | RLS summary |
|---|---|---|
| `disaster_reports` | title/description/disaster_type/lat(10,8)/lng(11,8)/image_url/urgency_level/ai_classification/created_by/status | Anyone can SELECT & INSERT; UPDATE for own rows or anonymous rows |
| `volunteers` | 1:1 with `auth.users` (FK cascade): full_name/email/phone/availability/lat/lng | SELECT public; INSERT/UPDATE restricted to own `auth.uid()` |
| `assignments` | many-to-many reports↔volunteers, `UNIQUE(disaster_report_id, volunteer_id)`, status default 'pending' | SELECT/INSERT/UPDATE only if `auth.uid() = volunteer_id` |
| `action_logs` | admin audit log (admin_id, action, entity_type/id, details JSONB) | **View/insert only when `auth.jwt() ->> 'email' = 'aliveisalive8354@gmail.com'`** |

Plus a `storage.objects` policy pair allowing anonymous INSERT/SELECT on the `disaster-images` bucket. The companion `002_create_storage_bucket.ts` provisions the bucket via the service-role key with a 5MB file-size limit and public read.

### 📄 Page 3 — Features & Functionality (Feature-by-Feature)

**1. Public marketing homepage with live stats** (`app/page.tsx`)
- Hero with "Report a Disaster" + "I'm a Volunteer" CTAs.
- A stats band that queries Supabase **on mount** with three parallel `count` queries (`Promise.all`, `head: true`): total `disaster_reports`, volunteers with `availability = true`, and assignments with `status IN ('resolved','closed')` — real numbers, not decoration.
- Three "How It Works" cards: **Report / Verify / Respond** with lucide icons (`AlertTriangle`, `MapPin`, `Users`).

**2. Anonymous disaster reporting** (`/report-disaster`, the biggest form, 323 lines)
- Fields: Incident Title, Disaster Type (select from 7), Description (textarea), Latitude/Longitude inputs (`step="0.0000001"`), and an optional picture ("Click to upload an image or drag and drop").
- **Geolocation button** "Use My Location": wraps `navigator.geolocation.getCurrentPosition` in a `Promise<GeolocationCoordinates>` for clean async/await, then `.toFixed(8)` fills the coordinate inputs; failure sets a friendly error string ("Unable to get location. Please enter manually or enable location services.").
- Photo flow: FileReader → data-URL preview; validation rejects files > 5,242,880 bytes *before* any network cost.
- Submitting: uploads the image to Supabase Storage (`disaster-<ts>-<rand9>.jpg`), gets its public URL, inserts the `disaster_reports` row with `created_by: "anonymous"`, and routes to `/report-success?id=<id>`.
- **AI side-channel**: after routing, the report's ID/description/type are POSTed to `/api/classify-disaster` with `.catch(() => {})` swallow and a commented "fire and forget" — the user never waits on the LLM.

**3. AI classification endpoint** (`app/api/classify-disaster/route.ts` + `lib/ai/groq-client.ts`)
- Server route accepts `{ reportId, description, disasterType }`, 400s on missing fields.
- `classifyDisaster()` builds the instruction ("You are an emergency response AI that classifies disaster reports") demanding **valid JSON only**, calls `client.messages.create` on `mixtral-8x7b-32768` with `max_tokens: 500`.
- Response is regex-extracted with `/\{[\s\S]*\}/` (handles markdown fences) → `JSON.parse`; any failure returns a **fallback classification** (`urgencyLevel: "medium"`, `["Contact emergency services", "Evacuate if necessary"]`, confidence 50) — the app never blocks on AI failure.
- Result is persisted to the report row: `urgency_level` + `ai_classification` JSON string of `{actions, confidence}`.

**4. Volunteer lifecycle**
- `/volunteer-signup` — email/password/full-name/phone (+ repeat-password match check); signs up via Supabase Auth then calls the `createVolunteerProfile` **service-role server action** to insert the 1:1 profile row, then success page.
- `/volunteer/dashboard` — fetches every report + this volunteer's assignments, polls **every 3 seconds** (`setInterval(fetchData, 3000)`), shows cards with image, urgency pill color mapping, type badge, coordinates, created timestamp, status, and both "View Details" and **"Assign to Me"** (duplicate-assignment checked against `PGRST116` no-row code; success alert "Good luck!").
- `/volunteer/disaster/[id]` — server page reads the report, and a client island (`client.tsx`) polls assignment status every 2s and offers assign/"delete assignment" via the `updateAssignmentStatus` / `deleteAssignment` server actions (ownership-checked).
- **Live Disaster Map** (shared component used by `/admin/map` + `/volunteer/map`) — deliberately *not* Leaflet/Mapbox: it renders a 1200×800 `<canvas>`, scales every report's lat/lng into the data bounding box with 40px padding, color-codes by urgency (green/yellow/orange/red via `URGENCY_COLORS`), draws red glow halos for `critical` incidents, z-orders by `URGENCY_Z_INDEX`, and supports **click hit-testing** (Euclidean distance < 15px → popup card with title/type/urgency/coords). It subscribes to Supabase Realtime (`channel("disaster_reports").on("postgres_changes", {event: "*", schema: "public", table: "disaster_reports"})` → refetch) so new reports appear without reload, and has a 10s "Map loading timed out. Please refresh." retry state.

**5. Admin controls**
- `/admin/login` — client-side gate: the typed email must equal the hardcoded `ADMIN_EMAIL === "aliveisalive8354@gmail.com"` **before** Supabase sign-in even runs; a warning strip reads *"Admin access only. Unauthorized access attempts are logged."*
- `/admin/dashboard` — verifies via `supabase.auth.getUser()`, redirects otherwise; stats + "Recent Disaster Reports" (latest 10 joined to `assignments(status)`) with urgency/status color maps (`URGENCY_BADGE_COLORS`, `STATUS_COLORS`) and a trash-icon delete calling the `deletDisaster` server action (typo carried consistently across 3 files) — it cascade-deletes the report's assignments first with the service-role client (defense-in-depth over `ON DELETE CASCADE`), then the report, then `revalidatePath`s `/`, `/admin/dashboard`, `/volunteer/dashboard`.
- `/unauthorized` and `/not-found` cover gate failures.

**6. Access-control plumbing** — server actions verify `supabase.auth.getUser()` and cross-check `assignment.volunteer_id !== user.id` before update (throwing "Unauthorized to update this assignment"), turning server actions into a mini authorization layer.

### 📄 Page 4 — Code Internals & Systems Design

**Data flow for a single report (end-to-end)**:

```
/report-disaster form (no account required)
  → FileReader (preview) + Storage.upload (5MB cap, public bucket)
  → supabase.from("disaster_reports").insert(...).select().single()   [anon client; RLS allows INSERT]
  → router.push("/report-success?id=...")                            [instant UX]
  → fetch("/api/classify-disaster", ...).catch(()=>{})               [fire-and-forget]
       → groq-sdk messages.create (mixtral-8x7b-32768, max_tokens 500)
       → regex-JSON-extract + parse + hard fallback
       → supabase.update({urgency_level, ai_classification})          [server client]
```

Volunteer/admin surfaces read the same row collections through anon clients; mutations flow through **server actions** with service-role credentials and `revalidatePath` cache invalidation; Realtime subscriptions and aggressive polling keep the maps and dashboards fresh.

**Three-client Supabase posture (the security spine)**:
- Read paths use the **anon browser client** (RLS allows public reads and self-scoped writes).
- Privileged paths use the **service-role client** only inside `"use server"` actions — `create-volunteer.ts` (profile insert during signup), `delete-disaster.ts` (moderation).
- `update-assignment-status.ts` proves **server-side authorization by ownership**: fetch assignment → throw unless `assignment.volunteer_id === user.id` → update.

**Security design & weaknesses** — honest ledger:
- RLS is genuinely enforced in Postgres (not just client checks); `action_logs` keyed to a specific JWT email is a pragmatic identity gate.
- Weaknesses visible in code: the admin email constant is exposed client-side (`ADMIN_EMAIL` in the login page); the `disaster_reports` UPDATE policy allows anyone to update any report whose `created_by = 'anonymous'` (a fabrication vector); the storage bucket allows anonymous uploads (5MB cap mitigates); the Groq response is parsed by regex rather than a typed schema mode; and `dangerouslyAllowBrowser: true` is set in the Groq client (harmless server-side, a scaffold artifact).
- No tests, no CI, single blob commit — the SQL files do double duty as infra-as-code (tables → storage bucket, in the natural order).

**Error handling**: layered — Groq failure → hardcoded fallback classification; Storage failure → skip image, continue report ("Image is optional, so we don't fail the entire submission"); server actions return typed `{ success: false, error }`; UI surfaces render red retry cards with `AlertCircle` icons and `window.location.reload()` buttons. Log lines consistently prefix `[v0]`, making console triage trivial.

**How to run**: `pnpm install`; apply `scripts/001_create_tables.sql` to a fresh Supabase project and run `scripts/002_create_storage_bucket.ts` (needs `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`); set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GROQ_API_KEY`; `npm run dev` (Next 16) or `npm run build && npm start`; deploy to Vercel (`@vercel/analytics` already mounted) with the same env vars.

### 📄 Page 5 — Development Timeline, Skills & Resume Highlights

The git history is deliberately thin — one commit, `Add files via upload` (2026-03-17) — showing the project was built **outside** this repo (v0.app exports work this way) and then shipped into GitHub as a versioned snapshot. The repo's own evidence "timeline" is the code itself: schema-first SQL, then storage provisioning, then app code cleanly separating marketing (anonymous) vs volunteer (auth) vs admin (hard-gated) surfaces. Around the same date, the owner was shipping the parallel ApeX-website batch (`Encore-Website`, `Mimi-Website`, `Mimi-Support`, `Roasting-Website`, `Portofolio`, `drruchi` — several repos created 2026-03-13…17), making Resq-Ai one artifact of a same-week production blitz.

**Technologies practiced & demonstrated**:

- Next.js 16 App Router: mixed server/client components, dynamic `[id]` routes, server actions, `revalidatePath` cache control, API route handlers.
- Supabase full-stack: Auth (email/password), Storage (public bucket, public URLs), Realtime (postgres_changes channels), three-client auth posture (anon/server/service-role), and **hand-written RLS policies + SQL migrations** — rare and resume-worthy at student level.
- Groq LLM API integration with latency-aware UX (background classification, fallback data instead of failure).
- Custom data-viz (`<canvas>`) instead of pulling a map library — a lightweight, dependency-free live map with hit-testing.
- Tailwind v4 + shadcn/radix UI system, lucide iconography, `@vercel/analytics` observability.

**Copy-paste-ready resume bullet points**:

- Built ResQ, a full-stack disaster-response platform (Next.js 16, Supabase, Groq) with anonymous incident reporting, AI urgency triage, and volunteer/admin dashboards — live on Vercel.
- Designed the Postgres schema with hand-written Row Level Security policies for reports, volunteers, assignments and admin audit logs, plus a Supabase Storage bucket provisioning script with a 5MB upload cap.
- Integrated Groq's `mixtral-8x7b-32768` as a background fire-and-forget classifier: JSON-only prompt, regex fence-tolerant parsing, and a hardcoded fallback classification so AI outages never block a disaster report.
- Implemented three Supabase client postures (browser anon, Next cookie-bound server, singleton service-role) so destructive actions run through ownership-checked server actions with `revalidatePath` cache invalidation.
- Rendered a dependency-free live disaster map on HTML `<canvas>` with urgency-color coding, critical-incident glow halos, click hit-testing, and a Supabase Realtime subscription for instant updates.
- Built role-based flows end to end: anonymous reporting with browser-geolocation autofill, volunteer self-dispatch ("Assign to Me" with duplicate-assignment guards and 3-second dashboard polling), and an admin dashboard with stats, recent-report table and delete-cascade procedures.

**Limitations & future work (read off the code honestly)**: client-exposed admin constant; anonymous-row UPDATE permitted by policy (abuse vector); regex-JSON extraction instead of a typed response schema; no image cleanup after report deletion; polling + Realtime running simultaneously; no tests/CI. Overall maturity: a **complete MVP** — production-deployed and feature-complete for its scenario, with the hardening pass still ahead. As a résumé artifact, its most distinctive claim is the *full RLS-by-hand plus AI-in-the-loop emergency workflow* — the two hardest problems in the app were solved properly rather than skipped.
