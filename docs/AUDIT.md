# Security & Performance Audit Log

This document logs security and performance audits across project milestones.

## Performance Audits (Milestone v2.0)
- **Normalized Problem Dataset (`problems-compact.json`)**: Reduced problem dataset from **8.37 MB** (`problems.json`) to **1.40 MB** (`problems-compact.json`, **83.3% reduction**) by normalizing the 3,257 unique LeetCode problem definitions and indexing topic arrays.
- **IndexedDB Client Cache**: `problemsLoaderService.js` caches the compact dataset in IndexedDB (`dgi_leetcode_tracker_db`), eliminating repeat network downloads.
- **Avatar Compression**: `ProfileView.jsx` resizes and compresses uploaded profile images to $160\times160$ JPEG ($<25\text{ KB}$) via HTML5 `<canvas>`, preventing `localStorage` `QuotaExceededError`.

## Security Audits (Milestone v2.0)
- **Plaintext Credential Scrub**: Removed plaintext passwords from `README.md` and added `VITE_ACADEMIC_PORTAL_PASSCODE` + Supabase Auth role support.
- **Tracked Secret / Temp Cleanup**: Untracked `supabase/.temp/`, `supabase/.branches/`, and `scratch/`, and added strict exclusions to `.gitignore`.
- **Per-User Storage Isolation**: Scoped `useUserTracker.js` keys by user ID/email (`dgi_solved_<userId>`) and purged state on logout to prevent cross-account data leaks on shared lab PCs.
- **Password Recovery Hardening**: Removed client-side simulated OTP fallback in `AuthContext.jsx`.
- **CSV Formula Injection Protection**: Added `sanitizeCsvCell()` in `academicDataService.js` to neutralize `=`, `+`, `-`, `@` prefixes in exported cohort CSV files.
- **Serverless BFF Input Validation & Headers**: Added strict regex allow-lists and security headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Content-Security-Policy`) in `api/leetcode.js`, `api/github.js`, and `vercel.json`.
