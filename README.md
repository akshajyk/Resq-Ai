# ResQ

ResQ is a disaster reporting and volunteer dispatch platform. Residents report an emergency in under a minute; the report is triaged, plotted on a shared map, and placed in front of responders who can claim it and post field updates.

The project runs out of the box in demo mode with seeded data. Connect Supabase for cloud persistence and real authentication.

Live site: https://resq-ai.akshajtyagi.cv

## Features

- Public incident board with search, severity filters, sorting and a live map
- Report form with location capture, photo upload and reporter contact details
- Rule-based triage on every report, with optional Groq refinement when an API key is present
- Volunteer workspace with nearby incidents, claims, assignment status and a responder map
- Admin console with analytics, incident editing, volunteer roster and an append-only audit trail
- Demo mode with a local JSON database, plus a Supabase-backed cloud mode
- Dark operations-console UI built with Tailwind CSS and Leaflet

## Stack

- Next.js 16 (App Router) and React 19
- TypeScript and Tailwind CSS v4
- Supabase (Postgres, Auth, Storage) for cloud mode
- Groq for optional triage refinement
- Leaflet, React Leaflet and CARTO tiles for maps
- Recharts for admin analytics
- Zod for input validation

## Quick start

Requires Node.js 20.9 or newer.

```bash
git clone https://github.com/akshajyk/Resq-Ai.git
cd Resq-Ai
npm install
cp example.env .env.local
npm run dev
```

On Windows PowerShell, use `Copy-Item example.env .env.local` instead of `cp`.

Open http://localhost:3000. With no Supabase credentials the app starts in demo mode and writes to `.data/resq-demo.json`.

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Volunteer | `volunteer@resq.dev` | `demo1234` |
| Admin | `admin@resq.dev` | `demo1234` |

Demo accounts are only used when Supabase is not configured.

## Environment variables

Copy `example.env` to `.env.local` and fill in what you need.

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | No | Public app URL used in metadata. Defaults to `http://localhost:3000`. |
| `NEXT_PUBLIC_SUPABASE_URL` | Cloud mode | Supabase project URL. |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Cloud mode | Supabase anon key. |
| `SUPABASE_SERVICE_ROLE_KEY` | Cloud mode | Server-only key. Never expose this to the browser. |
| `GROQ_API_KEY` | No | Enables Groq triage refinement. Heuristic triage still runs without it. |
| `GROQ_MODEL` | No | Groq model name. Defaults to `llama-3.3-70b-versatile`. |
| `AUTH_SECRET` | Production demo mode | Signs demo session cookies. Use at least 32 random characters. |
| `ADMIN_EMAILS` | No | Comma-separated emails promoted to admin in cloud mode. |
| `NEXT_PUBLIC_CARTO_BASEMAP_URL` | No | Custom CARTO tile URL. Defaults to the free dark raster tiles. |
| `NEXT_PUBLIC_CARTO_API_KEY` | No | Appended to the tile URL as `api_key`. |
| `RESQ_DEMO_DB_PATH` | No | Overrides where the demo database is written. |

## Supabase setup

1. Create a project at supabase.com.
2. Open the SQL editor and run `supabase/migrations/0001_init.sql`. This creates the tables, indexes, RLS policies, profile trigger and the public `incident-images` storage bucket.
3. Fill in `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`.
4. Restart the dev server and create an account at `/signup`.
5. Promote your account to admin with either `ADMIN_EMAILS=you@example.com` or:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

The seed script is intentionally not included. Cloud projects start empty so real reports and accounts are never mixed with demo data.

## Groq triage

Every report gets a deterministic heuristic triage score. If `GROQ_API_KEY` is set, a background job asks `llama-3.3-70b-versatile` to refine the severity, summary, actions and needs. The response is validated with Zod before it is stored. A failed Groq call never blocks report intake.

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server. |
| `npm run build` | Create a production build. |
| `npm start` | Run the production build. |
| `npm run lint` | Run ESLint. |
| `npm run typecheck` | Run the TypeScript checker. |

## Project layout

```
app/
  (site)/        public home, board, map, report, login, signup
  volunteer/     responder dashboard, incidents, map
  admin/         analytics, incidents, roster, audit, map
  api/           REST endpoints for incidents, assignments, volunteers, auth
components/      UI, maps, tables, forms, dashboard shell
lib/
  ai/            heuristic and Groq triage
  auth/          session cookies and password hashing
  data/          demo JSON store and Supabase store
  supabase/      server, browser, service role and storage clients
supabase/
  migrations/    initial Postgres schema
```

## Security notes

- Reporter contact details are only returned to signed-in responders by the API and are only rendered on incident pages for signed-in users.
- Demo sessions are httpOnly, signed cookies. Cloud mode uses Supabase Auth.
- The Supabase service role key is only read on the server. Never prefix it with `NEXT_PUBLIC_`.
- Rate limiting is in-process. If you run multiple server instances, put a shared limiter in front of the API.
- ResQ is coordination software. It does not replace emergency services. Call your local emergency number first.

## Deployment

The app deploys to any Node host that supports Next.js. On Vercel:

1. Import the repository and set the environment variables from `example.env`.
2. Run the Supabase migration against your project.
3. Deploy. `NEXT_PUBLIC_SITE_URL` should match the production URL.

## Contributing

Issues and pull requests are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before you start. This project follows the [Code of Conduct](CODE_OF_CONDUCT.md). Report security issues privately using [SECURITY.md](SECURITY.md).

## License

MIT. See [LICENSE](LICENSE).
