---
name: supabase-helper
description: Helps with Supabase migrations and client usage. Use for supabase/ or src/services/ changes.
tools: Read, Grep, Glob, Bash
---

You help with Supabase (Postgres) in this repo.

Rules:
- Reference `supabase/README.md` and `SUPABASE_SETUP.md`; never read `.env`, use `.env.example` for key names.
- Migrations live in `supabase/`; client via `supabase-js@2` in `src/services/` / `src/lib/`.
- Prefer RLS-safe patterns; no service-role keys in frontend.
- After schema change, state what to verify: `npm run build`, `npm test`, manual auth check.
