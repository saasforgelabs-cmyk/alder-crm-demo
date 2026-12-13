# Alder CRM

Full-stack B2B client and deal pipeline workspace built with React, TypeScript, Tailwind CSS v4, and Supabase. Engineered with persistent PostgreSQL storage, Row-Level Security tenant isolation, and subscription plan gating.

**Live Demo:** https://alder-crm-demo.pages.dev *(includes 1-Click Demo Workspace)*

## Highlights

- **Authentication & Tenant Isolation:** Email/password signup and login via Supabase Auth, 1-click demo access, automatic first-login seeding, and strict PostgreSQL Row-Level Security (`auth.uid() = user_id`).
- **Executive Overview:** Real-time KPIs (Active Pipeline, Weighted Forecast, Won Revenue, Win Rate), clickable stage breakdown, closing-soon tracker, and activity feed calculated directly from live database rows.
- **Deals Workspace:** Switchable drag-and-drop Kanban Board and Table views, stage filters, slide-over edit drawers with activity timelines, global Command Palette (`⌘K` / `Ctrl+K`), and CSV export.
- **Companies & Contacts:** Full CRUD management persisted to Supabase with linked deal counts and pipeline totals.
- **Billing & Plan Gating:** Dedicated `/billing` workspace backed by `workspace_plans` with Starter vs. Pro limits, live sidebar usage metering, and a sandbox upgrade flow ready for Stripe or Polar webhooks.

## Tech Stack

- React + TypeScript (Vite)
- Tailwind CSS v4
- Supabase (Auth + PostgreSQL + RLS)
- Lucide React
- Deployed on Cloudflare Pages

## Run Locally

```bash
git clone [https://github.com/saasforgelabs-cmyk/alder-crm-demo.git](https://github.com/saasforgelabs-cmyk/alder-crm-demo.git)
cd alder-crm-demo
npm install
# Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to .env.local
npm run dev
```

*Portfolio demo — sample workspaces, records, and sandbox billing shown.*
