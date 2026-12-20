# Roadmap

This document outlines the evolution of the DGI LeetCode Tracker & Institutional Academic Portal.

## Milestone v1.0: Foundation (Completed)
- [x] Core CSV-to-JSON data pipeline (470+ companies).
- [x] Company-wise DSA Explorer & Time-Window Problem Table.
- [x] Personal Tracker & Recharts Analytics View.

## Milestone v2.0: Institutional Scale, Performance & CI/CD (Completed)
- [x] **Phase 1**: Repo hygiene, security header configuration (`vercel.json`), CI checks on `push` + `pull_request`, PR/Issue labelers, and Google Gemini AI PR Review Agent (`pr-review-agent.yml`).
- [x] **Phase 2**: Normalized compact dataset (`problems-compact.json` — 83.3% smaller), IndexedDB caching, loading skeletons, per-user storage isolation, `<canvas>` avatar compression, and real solve timestamp heatmaps.
- [x] **Phase 3**: Supabase v2 cohort migration (`20261220_institutional_v2_sync.sql`), `on_auth_user_created` trigger, and unlocked AIML Student Cohort Sign-Up with Roll Number, Batch, and Coding Handles.
- [x] **Phase 4**: Vercel Serverless BFF proxies (`api/leetcode.js`, `api/github.js`) with 15-minute edge + client TTL caching to eliminate CORS errors and GitHub API rate limits.
- [x] **Phase 5**: Two-way Supabase synchronization in `academicDataService.js`, full role navigation in `InstitutionalPortalLayout.jsx`, 1-click batch profile sync, assignment completion tracking, and formula-safe CSV export.
