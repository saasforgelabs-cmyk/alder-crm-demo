# Alder

A client and deal pipeline workspace (mini-CRM) for small B2B sales teams. React 19, TypeScript, Tailwind CSS v4 and Supabase.

## Features

- Email and password sign-in and sign-up, plus a one-click demo (`demo@aldercrm.dev`, created on first use)
- Sample workspace seeded on first sign-in when an account has no companies and no deals (6 companies, 8 contacts, 9 deals, 14 activities)
- Overview: active pipeline, weighted forecast, won revenue and win rate, all computed from the deal rows; pipeline by stage; deals closing soon; recent activity
- Deals: board and table views, stage filters and search kept in the URL, drag and drop between stages, a stage dropdown on cards and rows for touch screens, CSV export of the visible deals
- Deal drawer: edit every field, delete with confirmation, log notes, calls, emails and meetings. Every stage move writes a `stage_change` activity.
- Companies and contacts: create, edit, delete and search. Companies show linked contacts, deal count, open pipeline and won value.
- Settings: account details, reset sample data, sign out

## Setup

1. `npm install`
2. Create `.env.local`:

   ```
   VITE_SUPABASE_URL=https://<project>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
   ```

3. In the Supabase SQL editor, run [`supabase/grants.sql`](supabase/grants.sql). RLS policies (`auth.uid() = user_id`) only take effect once the `authenticated` role has table privileges. Without them, every query fails with `42501 permission denied`.
4. `npm run dev`

## Scripts

- `npm run dev`: start the dev server
- `npm run build`: type-check and build for production
- `npm run lint`: run oxlint

## Structure

```
src/
  lib/         supabase client, auth, data store, seed, router, metrics, formatting
  components/  app shell, deal drawer, toasts, UI primitives
  pages/       auth, overview, deals, companies, contacts, settings
supabase/      grants.sql
```
