# Rental OS

**AI-powered property management for landlords and tenants.**  
Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, Framer Motion, Supabase (Auth, Postgres, Storage, Realtime), and Google Gemini AI.

---

## Features

### Landlord Workspace (`/landlord`)
- **Portfolio & Units:** Create and manage rental units with rent/deposit tracking, search, occupancy filters, and a collapsible sidebar shell.
- **Two Ways to Onboard Tenants:**
  - **One-Click Invite Links (`/join/[token]`):** Copy a unique unit invite URL that automatically links the tenant and creates their first rent bill.
  - **Unique Tenant Code (`TNT-XXXX-XXXX`):** Link tenants directly by entering their private code via a `SECURITY DEFINER` Postgres RPC (`link_tenant_by_code`) so landlords cannot enumerate tenant codes.
- **Rent Ledger & Upcoming Due Alerts:** Generate monthly rent bills, filter across `Paid`, `Pending`, and `Overdue`, and see `Due Soon (<7d)` / `Overdue` status pills per unit.
- **Lease & Documents Vault:** Upload PDFs and images (Lease, ID Proof, Rules, Inspection, Other) to a private `rental-documents` bucket with strict RLS and 5-minute signed URLs for preview/download.
- **Notices, Rules & Proof of Delivery:** Broadcast property-wide or unit-specific notices (`Rule Update`, `Maintenance`, `Policy`, `General`, `Important`) and inspect an immutable **Delivery & Proof Log** with exact tenant acknowledgement timestamps.
- **Direct Realtime Messaging:** Split-pane inbox listing all occupied units/tenants with unread badges, last-message previews, optimistic UI updates, read receipts, and live delivery via Supabase Realtime.
- **Gemini AI Modules:**
  - **AI Maintenance Triage:** Automatically categorizes incoming tenant issues (`Plumbing`, `Electrical`, `HVAC`, `Appliance`, `Structural`, `General`), assigns urgency (`low`–`emergency`), and suggests immediate action.
  - **Vision Move-In / Move-Out Diff:** Compares move-in baseline notes & photos against move-out notes & photos using Gemini Vision to separate tenant-caused damage from normal wear and tear.
  - **Lease Red-Flag Scanner:** Summarizes lease agreements in plain English and highlights unusual or risky clauses.

### Resident Portal (`/tenant`)
- **Active Residence & Upcoming Rent Highlight (`< 7 Days`):** High-visibility alert banner and card emphasis whenever rent is due in fewer than 7 days or overdue, with one-click **Mark as Paid**.
- **Verified Tenant Passport (`/passport/[id]`):** On-time payments earn `+10 pts` (late `+2 pts`) toward **Starter**, **Silver (20+)**, and **Gold (50+)** tiers, with a public shareable passport URL.
- **Private Tenant Code:** Every tenant receives a cryptographically random `TNT-XXXX-XXXX` code with one-click copy to share privately with their landlord.
- **Documents Vault, Notices & Live Chat:** Download leases and unit files via signed URLs, acknowledge landlord notices with immutable timestamps, and message the landlord in real time.

### Unified Notification Center & Executive UI
- **Top Header Notification Bell:** Available in both Landlord and Tenant headers with live unread badges (`1`–`9+`), urgent accents for overdue/`<7d` rent and important notices, category filters (`All`, `Dues`, `Messages`, `Notices` + `Unread`), **Mark all read**, deep-link navigation, and Realtime updates.
- **Full Light & Dark Mode:** Flicker-free `next-themes` (`attribute="class"`) with smooth `framer-motion` transitions respecting `prefers-reduced-motion`.

---

## Tech Stack

- **Framework:** Next.js `16.5.3` (App Router, Turbopack, Server Components & Server Actions)
- **UI & Motion:** React `19.3.1`, Tailwind CSS `4.3.3` (`@tailwindcss/turbopack`), `framer-motion`, `lucide-react`, `next-themes`
- **Backend & Realtime:** Supabase (`@supabase/ssr`, `@supabase/supabase-js`)
- **AI:** Google Gemini (`@google/genai`)

---

## Project Structure

```text
├── app/
│   ├── actions/             # Server Actions (auth, units, payments, maintenance, inspections, leases, documents, notices, messages, notifications)
│   ├── join/[token]/        # Tenant invite link onboarding
│   ├── landlord/            # Landlord dashboard (Server Component + client shell)
│   ├── login/ & signup/     # Split-screen authentication pages
│   ├── passport/[id]/       # Public shareable Tenant Passport
│   ├── tenant/              # Tenant Resident Portal
│   ├── globals.css          # Tailwind v4 + Light/Dark tokens
│   ├── layout.tsx           # Root layout, Plus Jakarta Sans + ThemeProvider
│   └── page.tsx             # Marketing landing page with interactive preview & reviews
├── components/              # Dashboard shells, NotificationBell, ChatThread, DocumentsVaultPanel, Notices panels, Auth forms, Motion primitives
├── lib/
│   ├── supabase/            # SSR server client, browser client, and Gemini AI wrapper
│   ├── notifications.ts     # Role-specific notification feed builders
│   └── rent.ts              # <7-day rent due & overdue helpers
├── supabase/migrations/     # Idempotent SQL migrations for RLS, RPCs, Storage, and Realtime
└── proxy.ts                 # Next.js 16 session refresh & route guard
```

---

## Getting Started

### 1. Prerequisites
- Node.js 20+
- A [Supabase](https://supabase.com) project
- A [Google Gemini API key](https://aistudio.google.com/apikey)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create `.env.local` in the project root:

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_gemini_api_key
```

### 4. Run Supabase Migrations
Ensure your base tables (`profiles`, `units`, `payments`, `passport_events`, `maintenance_tickets`, `inspections`, `leases`) and public `rental-photos` bucket exist, then run both idempotent migrations in the **Supabase SQL Editor** in order:

1. `supabase/migrations/20261226_five_features.sql` — adds `profiles.tenant_code` + trigger/backfill, `link_tenant_by_code` RPC, `documents` table + private `rental-documents` bucket & RLS, `notices` + `notice_acknowledgements`, and `messages` + Realtime publication.
2. `supabase/migrations/20261226_notification_center.sql` — adds `notification_reads` with per-user RLS and adds `notices` & `maintenance_tickets` to `supabase_realtime`.

### 5. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000).

---

## Scripts

```bash
npm run dev      # Start development server
npm run build    # Production build (Turbopack + TypeScript check)
npm run start    # Start production server
npm run lint     # Run ESLint
```
