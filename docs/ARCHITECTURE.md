# Architecture (Milestone v2.0)

This document describes the technical architecture of the **DGI LeetCode Tracker & Institutional Academic Portal**.

## System Overview
The system is a React 18 + Vite 5 web application paired with a normalized static/IndexedDB data engine, Vercel Serverless BFF proxies (`/api/leetcode`, `/api/github`), and a multi-tenant Supabase PostgreSQL backend for live institutional cohort monitoring.

## Technical Stack
- **Frontend**: React 18, Vite 5 (`HashRouter`)
- **Styling**: Custom Vanilla CSS Design System (`src/index.css`)
- **Data Visualization**: Recharts
- **Backend / Database**: Supabase (PostgreSQL + Row Level Security + Auth Triggers)
- **Serverless BFF**: Vercel Functions (`api/leetcode.js`, `api/github.js`)
- **Build Pipeline**: Node.js CSV-to-Normalized-JSON compiler (`scripts/build-data.mjs`)

## Data Flow
1. **Ingestion**: 2,350 CSV files across 470 company directories in `resources/company-problems/` $\rightarrow$ `scripts/build-data.mjs`.
2. **Normalized Compilation**:
   - Metadata written to `src/data/companies.json` and `src/data/topics.json`.
   - Normalized compact problem dictionary and company-period tuples written to `public/data/problems-compact.json` ($1.40\text{ MB}$ raw vs $8.37\text{ MB}$ unnormalized).
3. **Client Hydration & Caching**:
   - `src/services/problemsLoaderService.js` checks **IndexedDB** (`dgi_leetcode_tracker_db`) first, fetches `problems-compact.json` on cache miss, expands it in memory into `problemsMap`, and persists the compact payload in IndexedDB.
4. **Live Institutional Cohort Sync**:
   - Students sign up with their University Roll Number, Batch, and LeetCode/GitHub handles via `AuthModal.jsx`.
   - `on_auth_user_created_institutional` trigger and `academicDataService.js` synchronize `academic_profiles`, `synced_coding_metrics`, and `batch_assignments` across devices so the H.O.D. (`/portal/hod`) and Faculty Mentors (`/portal/faculty`) view real-time cohort analytics.
