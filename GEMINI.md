# Gemini & LLM Guidance

> For Gemini CLI / Code Assist in this repo. Mirrors `CLAUDE.md`. Registry: `AGENTS.md`.

## Stack
Vite 5 + React 18 SPA (`HashRouter`, port 3000), vanilla CSS (HSL + glassmorphism, no Tailwind), Recharts, lucide-react, Supabase (optional).

## Commands
```bash
npm install
npm run dev
npm run build:data   # rebuild JSON after any CSV change
npm run build        # build:data + vite build
npm test
```

## Best Practices
- **Context first:** read `CLAUDE.md`, then `docs/ARCHITECTURE.md` + `docs/DESIGN.md` before editing UI or data logic.
- **Data pipeline:** raw CSVs in `resources/company-problems/<Company>/` → `scripts/build-data.mjs` → `src/data/companies.json`, `src/data/topics.json`, `public/data/problems.json`. Always update `scripts/build-data.mjs` first if the schema changes; never hand-edit generated JSON.
- **Styling:** follow existing patterns in `src/index.css` (dark tokens, difficulty colors: Easy green / Medium yellow / Hard red). No new CSS frameworks.
- **State/services:** Context in `src/context/`, hooks in `src/hooks/`, API sync in `src/services/` (`profileSyncService.js`).
- **Plans:** use `.planning/active|completed|core/`. Do not write long-lived plans to `.gemini/` or `.claude/plans/`.
- **Secrets:** never read `.env`; refer to `.env.example` and `SUPABASE_SETUP.md`.
