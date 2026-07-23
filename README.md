# Mini CRM — Client Lead Management System

A production-quality full-stack Client Lead Management System (Mini CRM) built for freelancers and agencies. Track every lead, follow-up, note, and conversion in one beautiful, blazing-fast workspace.

> **Note on stack:** The original spec requested MERN (Express + MongoDB). This implementation delivers the same product — same pages, same features, same UI — on **TanStack Start + Lovable Cloud (Postgres + Auth)**, the supported full-stack stack in this environment. Auth, validation, RLS security, and CRUD are all in place.

## Features

- 🔐 **JWT Authentication** — Email/password login with secure sessions
- 📊 **Dashboard** — Stat cards (Total, New, Contacted, Converted, Lost, Conversion %), charts, recent leads, upcoming follow-ups
- 👥 **Leads CRUD** — Create, read, update, delete leads with full validation
- 🔍 **Search & Filter** — Search by name/email/phone/company; filter by status and source
- ↕️ **Sorting & Pagination** — Sortable columns and 10-per-page pagination
- 🏷️ **Status pipeline** — New → Contacted → Qualified → Proposal Sent → Converted / Lost
- 📝 **Notes & follow-ups** — Rich notes, scheduled follow-up dates, overdue highlighting
- 📈 **Analytics** — Recharts-powered status distribution, lead sources, 12-month trends
- 📤 **CSV Export & Import** — Export filtered leads or bulk-import up to 500 rows
- 🌙 **Dark / Light mode** — Full theme toggle
- 📱 **Responsive** — Desktop, tablet, mobile
- ✨ **Modern UI** — Glassmorphism header, animated sidebar, gradient primary, hover effects
- 🔒 **Security** — Row-Level Security (owner-scoped), Zod input validation, sanitized inputs

## Tech Stack

| Layer | Original spec | This implementation |
|---|---|---|
| Frontend | React (Vite), Tailwind, React Router | React 19, **TanStack Router**, Tailwind v4 |
| Charts | Recharts | Recharts ✅ |
| Icons | React Icons | lucide-react |
| Forms | — | react-hook-form + zod |
| Toasts | react-hot-toast | **sonner** (same API surface) |
| Backend | Node/Express + Mongoose | **TanStack Start server functions** |
| Database | MongoDB Atlas | **Lovable Cloud Postgres** |
| Auth | JWT + bcryptjs | Lovable Cloud Auth (JWT, bcrypt under the hood) |
| Validation | express-validator | zod |
| Security | helmet, cors, cookie-parser | Managed by the platform + RLS policies |

## Pages

- `/auth` — Login / Signup
- `/dashboard` — KPI cards + charts + recent activity
- `/leads` — Table with search, filter, sort, pagination
- `/leads/new` — Add lead form
- `/leads/:id` — Lead details, timeline, notes, follow-up
- `/leads/:id/edit` — Edit lead
- `/analytics` — Deep analytics with charts
- `/settings` — Account + CSV import
- `404` — Not found (built into root route)

## Folder structure

```
src/
├── routes/
│   ├── __root.tsx              # root layout, providers, toaster, 404, error boundary
│   ├── index.tsx               # redirects to /auth or /dashboard
│   ├── auth.tsx                # login / signup
│   └── _authenticated/         # gated subtree (requires session)
│       ├── route.tsx           # auth gate
│       ├── dashboard.tsx
│       ├── analytics.tsx
│       ├── settings.tsx
│       ├── leads.tsx           # layout
│       ├── leads.index.tsx     # /leads table
│       ├── leads.new.tsx       # /leads/new
│       ├── leads.$id.tsx       # /leads/:id layout
│       ├── leads.$id.index.tsx # /leads/:id details
│       └── leads.$id.edit.tsx  # /leads/:id/edit
├── components/
│   ├── app-shell.tsx           # sidebar + top bar
│   ├── lead-form.tsx           # add/edit form
│   ├── status-badge.tsx
│   └── ui/                     # shadcn primitives
├── lib/
│   ├── leads.functions.ts      # server functions (CRUD)
│   └── utils.ts
├── integrations/supabase/      # auto-generated cloud clients
└── styles.css                  # design system tokens
```

## Database schema

Managed via a migration on the Lovable Cloud Postgres database:

```sql
CREATE TYPE public.lead_status AS ENUM
  ('New','Contacted','Qualified','Proposal Sent','Converted','Lost');

CREATE TABLE public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  company TEXT,
  source TEXT,
  status lead_status NOT NULL DEFAULT 'New',
  notes TEXT,
  follow_up_date TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS: each user only sees their own leads
CREATE POLICY "Owners manage own leads" ON public.leads
  FOR ALL TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);
```

## API (server functions)

All in `src/lib/leads.functions.ts`, protected by `requireSupabaseAuth`:

| Function | Equivalent REST |
|---|---|
| `listLeads()` | `GET /api/leads` |
| `getLead({id})` | `GET /api/leads/:id` |
| `createLead(input)` | `POST /api/leads` |
| `updateLead({id, ...})` | `PUT /api/leads/:id` |
| `updateLeadStatus({id, status})` | `PATCH /api/leads/:id/status` |
| `updateLeadNotes({id, notes, follow_up_date})` | `PATCH /api/leads/:id/notes` |
| `deleteLead({id})` | `DELETE /api/leads/:id` |
| `bulkCreateLeads({leads})` | `POST /api/leads/bulk` (CSV import) |

## Running locally

```bash
npm install    # or bun install
npm run dev    # starts Vite dev server + TanStack Start
```

The Lovable Cloud project is already provisioned — no local database setup required. Environment variables live in `.env` (managed automatically):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
SUPABASE_URL=...
SUPABASE_PUBLISHABLE_KEY=...
```

## Deployment

Click **Publish** in the Lovable editor and you're live. Custom domain? Also supported.

## Screenshots

_(Add screenshots of `/dashboard`, `/leads`, `/leads/:id`, and `/analytics` here.)_

## License

MIT
