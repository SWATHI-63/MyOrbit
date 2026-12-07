# MyOrbit

Your world. Your progress.

MyOrbit is a responsive personal life management workspace for daily planning, goals, habits, learning, finances, notes, and activity insights. The UI works immediately with browser-local persistence. Configure Supabase to enable account authentication and per-user cloud data.

## Run locally

```sh
npm install
npm run dev
```

Without Supabase credentials the app opens in a local workspace and stores records in this browser. No example records are inserted.

## Supabase setup

1. Create a Supabase project and copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` to your project URL and publishable/anon key.
3. Apply `supabase/migrations/202612070001_initial_schema.sql` using the Supabase SQL editor or Supabase CLI.
4. Restart Vite, then register an account. Configure email confirmation, password recovery, and allowed redirect URLs in Supabase Auth for local and deployed origins.

The migration creates normalized tables, indexes, update timestamps, a profile-on-signup trigger, and owner-only RLS policies. The client uses the public anon key; never put a service-role key in the frontend. RLS is the security boundary for user records.

## Features

- Account registration, sign-in, sign-out, password recovery, and reset when Supabase is configured.
- Persistent CRUD for tasks, goals, habits and daily check-ins, learning paths, transactions, and notes.
- Data-derived overview and insights; weekly activity, category spending, upcoming tasks, and learning progress update from saved records.
- Search, task/transaction/goal filters, task completion, habit check-ins, goal progress, note pinning, and light/dark themes.
- Responsive navigation and layouts for desktop, tablet, and mobile.

The migration includes supporting tables for milestones, learning topics, courses, budgets, savings goals, and reminders, ready for follow-on module work. AI is not connected and no generated AI output is presented as a feature.

## Deployment

Deploy as a Vite application on Vercel with `npm run build` as the build command and `dist` as the output directory. Add the two Supabase environment variables to Vercel and allow the deployed origin in Supabase Auth URL settings.