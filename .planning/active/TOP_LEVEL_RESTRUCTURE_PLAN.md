# Milestone Plan: Top-Level Website Restructuring & Pill-Badge Elimination

**Branch Scope:** New follow-up restructuring (after or stacked on `feat/tracker-workbench-redesign` / fresh branch from latest base)
**Status:** Draft — Ready for User Sign-Off Before Execution

---

## 1. Strategic Objectives

1. **Simplify Top-Level Information Architecture to 4 Core Tabs:**
   Replace the current split navigation (`Companies`, `Analytics`, `Tracker`) with a clear, 4-tab global navbar:
   - **`Companies`** (`/`) — Company-wise DSA Explorer & detail drilldown (`/company/:companyId`). Kept functionally unchanged for now.
   - **`Analytics`** (`/analytics`) — **Single unified workspace** combining Problem Tracking + Interview Intelligence & Analytics (eliminating the redundant split between `/analytics` and `/tracker`). Legacy `/tracker` URL remains supported as a clean redirect/alias to `/analytics`.
   - **`Profile`** (`/profile`, `/profile/edit`) — Promoted into the top-level navbar so students can access their dashboard directly without hunting for the small header avatar.
   - **`About`** (`/about`) — New dedicated institutional & platform overview page (DGI AI & ML Dept mission, Batch 2028 workflow, sync architecture, FAQ, and Academic Portal gateway).

2. **Eliminate Pill Badges Site-Wide:**
   Audit and remove every rounded capsule badge (`border-radius: 999px` / `var(--radius-full)`, `.badge` pills, `Cloud Synced` status pills, navbar count pills, identity/tech pills, topic pills). Replace necessary semantic labels with:
   - **Remove outright** where redundant (`Cloud Synced` / `Local Storage` pill, navbar solved count pill, footer `"Real-time Sync Active • v1.2.0"` pill wrapper, `Verified Candidate` / `Verified Student Portal` pill borders).
   - **Restructure into clean flat primitives** where information matters:
     - *Difficulty:* subtle colored dot + crisp label (`● Easy`, `● Medium`, `● Hard`) or unrounded hairline `4px` tag — no capsule/pill borders.
     - *Academic metadata / Sectors / Languages:* inline `•`-separated text (`2028-AIML-002 • Batch 2028 • 3rd Year`) or flat `4px` monospace micro-tokens without rounded capsule borders.
     - *Filters (`CategoryFilterBar`, active explorer filters):* clean rectangular `6px` border buttons / flat underline tabs instead of `999px` pills.

---

## 2. Top-Level Navigation & Route Map

### Proposed `Header.jsx` Layout
- **Left:** Brand mark (`DGI LeetCode Tracker` / `Company-Wise DSA Questions`) → navigates to `/`.
- **Center (`<nav>` — 4 tabs only):**
  1. `Companies` (`/`)
  2. `Analytics` (`/analytics`) — Houses both **Tracking** & **Analytics** inside one unified tab.
  3. `Profile` (`/profile`)
  4. `About` (`/about`)
- **Right:** Utility actions:
  - `Academic Portal` button (for Faculty / H.O.D. / Cohort Portal — *open design question: keep subtle right-side button vs move entry into `About` / Profile?*).
  - Auth action (`Log In` button when signed out; clean avatar + `Log Out` when signed in).
  - Light / Dark theme toggle.

### Route Mapping (`App.jsx`)
| Route | View | Auth Gate | Notes |
|---|---|---|---|
| `/` | `CompanyExplorerView` | Public | Same behavior as today, pill badges removed |
| `/company/:companyId` | `CompanyDetailView` | Public | Same behavior as today, pill badges removed |
| `/analytics` | `AnalyticsAndTrackerView` *(new unified shell)* | `LockedFeatureGate` | Combines Problem Tracker + Analytics seamlessly |
| `/tracker` | Redirect / alias → `/analytics?tab=tracker` (or renders Tracker section) | `LockedFeatureGate` | Preserves bookmarks & Company Readiness deep links |
| `/profile`, `/profile/edit` | `ProfileView` | `LockedFeatureGate` | Same multi-panel dashboard, pill badges removed |
| `/about` | `AboutView` *(new page)* | Public | Platform overview, DGI AI & ML Dept info, sync docs |
| `/portal/*` | Institutional Portal views | `InstitutionalRouteGate` | Kept intact; pill badges cleaned up |

---

## 3. Page-by-Page Plan ("First Pages First")

### Stage 1 — Shell + Page 1 (`Companies`) + Page 2 (`Analytics` = Unified Tracking & Analytics)

#### A. Global CSS & De-Pill Refactor (`src/index.css`, `Header.jsx`, `Footer.jsx`)
- Redefine `.badge` / `.badge-*` in `src/index.css` away from `var(--radius-full)` capsule pills, or replace `.badge` usage cleanly across components with:
  - `.meta-dot-easy` / `.meta-dot-medium` / `.meta-dot-hard` (8px dot + crisp label).
  - `.flat-tag` (`border-radius: 4px`, subtle `1px` border or plain muted surface, zero capsule curves) reserved strictly for interactive/monospace items like languages or active filter tokens.
- Update `Header.jsx`:
  - Render the 4 centered tabs: `Companies`, `Analytics`, `Profile`, `About`.
  - Remove the green `{solvedCount}` rounded pill from the navbar.
- Update `Footer.jsx`:
  - Remove the `"Real-time Sync Active • v1.2.0"` pill wrapper (render plain inline text with a subtle status dot).
  - Update footer navigation links to match `/`, `/analytics`, `/profile`, `/about`.

#### B. Page 1: `Companies` (`/` and `/company/:companyId`)
Keep the core discovery workflow, search, sector sorting, and company problem table behavior **unchanged**, only stripping pill visual clutter:
- `CategoryFilterBar.jsx`: switch `borderRadius: 'var(--radius-full)'` to clean `6px` rectangular filter tabs; render counts as plain muted text `(42)` instead of nested `999px` count pills.
- `CompanyCard.jsx`:
  - Remove pill styling on the company category tag → render crisp uppercase/muted subtitle text right under the company name.
  - Replace top-topic pill clusters with clean `•`-separated muted text (`Array • DP • Hash Table`) or minimal `4px` flat labels.
- `CompanyDetailView.jsx` & `ProblemTable.jsx`:
  - Replace `Easy` / `Medium` / `Hard` pill capsules with clean dot + colored text (`● Easy`, `● Medium`, `● Hard`).
  - Replace topic pills with compact comma/`•`-separated links or flat `4px` monospace tags (max 2–3).

#### C. Page 2: `Analytics` (`/analytics` — Unified Analytics & Tracking Workspace)
Merge `MyTrackerView` (Tracker Workbench) and `AnalyticsView` (Interview Intelligence) into one cohesive tab without visual bloat or duplicate sections:
- **Recommended Internal Structure:** A clean top workspace header with a sleek inline **2-mode sub-navigation bar** right under the title (so neither Tracking nor Analytics gets buried beneath huge scrolls):
  - **Mode 1: `Problem Tracker`** *(Default — or persisted via `?tab=tracker` / `?tab=insights`)*:
    - Compact header: **`Analytics & Tracking`** + `Actions` overflow menu (`Export JSON Backup`, 2-step `Clear Saved Data`). **No `Cloud Synced` / `Local Storage` pill badge.**
    - 3-card Summary Strip (`Solved`, `Bookmarks`, `Difficulty Mix` segmented bar).
    - Interactive `Company Progress` cards (click to filter Problem Explorer).
    - Full-width `Problem Explorer` (`Solved` / `Bookmarks` / `All` tabs, search, company & difficulty dropdowns, flat `4px` dismissible filter tokens + `Clear all`, independent Solved & Bookmark controls, pagination).
  - **Mode 2: `Intelligence & Insights`**:
    - Quick platform benchmark strip (`470+ Companies`, `3,250+ Unique Problems`, `75 DSA Topics`) — stripped of pill badges.
    - `CompanyComparator` (Head-to-Head Company Comparator).
    - `SectorDifficultyMatrix` (Industry Sector Difficulty Ratios).
    - `TopicHeatmapMatrix` (Interactive Topic Matrix).
    - Recharts Bar Charts (`Top 12 Frequent DSA Topics`, `Top Companies Question Volume`).
  - *(Note: Removed duplicate standalone `ActivityHeatmap` from Analytics because the Student Profile now hosts the authoritative dual live 12-month LeetCode + GitHub heatmaps.)*

---

### Stage 2 — Page 3 (`Profile`) + Page 4 (`About`)

#### D. Page 3: `Profile` (`/profile` and `/profile/edit`)
Keep the new full-width dashboard layout and dual 12-month heatmaps; strip all pill badges:
- Identity Header: replace `Verified Candidate`, Roll No., and Batch `999px` pills with clean inline typography (`Abhijeet Jha` + subtle orange verification checkmark text, followed by `2028-AIML-002  •  Batch 2028 (3rd Year)` in monospace/muted inline text).
- KPI Cards: replace `↑ DSA` green pill with clean plain uppercase text (`DSA` or `All-time`).
- LeetCode & GitHub cards: replace rounded language/technology pills with flat `4px` subtle border tags or clean `•`-separated text list.

#### E. Page 4: `About` (`/about`)
Create a clean, editorial, zero-pill `AboutView.jsx` page covering:
1. **Purpose & DGI AI & ML Initiative:** Why the platform exists for Dronacharya Group of Institutions (Department of Artificial Intelligence & Machine Learning, Batch 2028) — replacing manual Google Form check-ins with real-time DSA preparation & cohort visibility.
2. **How the Platform Works:** Company Dataset (`470+` companies, `3,250+` problems), Unified Analytics & Tracking, and Live LeetCode + GitHub Sync.
3. **Institutional Portal Access:** Direct explanation & gateway cards for Students, Faculty Mentors, and H.O.D.
4. **Data Privacy & Storage:** How `localStorage` isolation + optional Supabase cloud sync works.

---

### Stage 3 — Portal Cleanup & Full Verification
- Remove pill capsules (`border-radius: 999px` / rounded `.badge`) across `src/components/portal/*.jsx` (`FacultyCohortView`, `HODExecutiveView`, `StudentPortalView`, `StudentInspectorPageView`, `StudentDetailInspector`).
- Update & expand `scripts/tests/v2-milestone-tests.mjs` to assert:
  - 4 exact top-level nav tabs (`Companies`, `Analytics`, `Profile`, `About`).
  - Zero `Cloud Synced` / capsule pill badges (`border-radius: 999px` / `9999px` absent from badges/chips).
  - `/analytics` unified view switches cleanly between Tracking and Insights, and `/tracker` redirects/resolves cleanly.
  - `/about` route renders properly.
- Run `npm test`, `npx vite build`, and visually inspect all 4 top-level pages in local preview before committing.
