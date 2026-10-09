# CLAUDE.md — LeetCode Tracker

> Source of truth for Claude Code in this repo. `AGENTS.md` is the multi-agent registry. `GEMINI.md` mirrors this for Gemini.

## Stack
- Vite 5 + React 18 SPA, `HashRouter` (see `src/App.jsx`), port 3000 (`vite.config.js`)
- Styling: vanilla CSS design system (`src/index.css`) — dark tokens, HSL, glassmorphism. No Tailwind.
- Viz: `recharts`. Icons: `lucide-react`. DB (optional): Supabase `supabase-js@2` (`supabase/`).
- ESM only (`"type": "module"` in `package.json`).

## Commands
```bash
npm install
npm run dev          # vite :3000
npm run build:data   # node scripts/build-data.mjs — rebuild JSON after CSV change
npm run build        # build:data + vite build → dist/
npm test             # node --test scripts/tests/automated-suite.mjs scripts/tests/full-application-tests.mjs
```

## Data pipeline (do not bypass)
1. Raw CSVs: `resources/company-problems/<Company>/1. Thirty Days.csv … 5. All.csv` (exact names in `FILE_MAP`, `scripts/build-data.mjs:144`)
2. Run `npm run build:data` → writes `src/data/companies.json`, `src/data/topics.json` + `public/data/problems.json`
3. React reads metadata from `src/data/`, heavy dataset from `public/data/` (see `docs/ARCHITECTURE.md:14`)

Rules:
- If you change data shape, edit `scripts/build-data.mjs` first (slugify, `DOMAIN_MAP`, `CATEGORY_RULES`), then rebuild.
- New company = new folder + 5 CSVs with header row. Categories auto-derive via `getCategory()`.
- Never hand-edit generated JSON.

## Conventions
- Docs: `docs/ARCHITECTURE.md`, `docs/DESIGN.md` (Easy=green, Medium=yellow, Hard=red), `docs/ROADMAP.md`, `docs/AUDIT.md`.
- Module notes: `src/README.md`, `supabase/README.md`.
- State: Context providers in `src/context/`, persistence via localStorage hooks in `src/hooks/`.
- Plans live in `.planning/active|completed|core/` — `.claude/plans/` is ephemeral, do not commit there.
- Never read or echo `.env`. Use `.env.example` + `SUPABASE_SETUP.md` for schema reference.
