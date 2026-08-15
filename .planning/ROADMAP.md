# Project Roadmap: LeetCode Company-Wise Problem Hub

## Overview
This roadmap breaks down the development of the LeetCode Company-Wise Problem Hub into 5 distinct execution phases.

---

## Phase 1: Data Build Pipeline & Environment Setup
**Goal**: Initialize Vite + React workspace and build the Node.js script to compile all 470 company directories into optimized JSON payloads.

### Plans & Tasks:
- [ ] Initialize React + Vite SPA project structure.
- [ ] Install essential packages (`lucide-react`, `recharts`).
- [ ] Write `scripts/build-data.mjs` to ingest 2,350 CSV files from `leetcode-company-wise-problems/`.
- [ ] Enrich company records with category tags, difficulty counts, total problem counts, and normalized topic lists.
- [ ] Output compiled `companies-data.json` into `src/data/`.
- [ ] Verify build script output accuracy and performance.

---

## Phase 2: Design System & Application Layout
**Goal**: Build a stunning, modern dark-themed layout with CSS tokens, responsive navigation header, global stats bar, and container shells.

### Plans & Tasks:
- [ ] Create `src/index.css` design system with CSS custom properties (colors, dark theme gradients, glassmorphism utilities, typography, scrollbar styling).
- [ ] Build `Header` component with logo, navigation tabs (Explorer, Analytics, My Tracker), global search, and user stats pill.
- [ ] Build `Footer` component with project info and GitHub repository credit.
- [ ] Set up state management for active view navigation and user progress tracking.

---

## Phase 3: Company Discovery Hub & Explorer View
**Goal**: Create an interactive Company Explorer grid featuring instant search, industry category pills, featured company cards, and difficulty distribution bars.

### Plans & Tasks:
- [ ] Build `CompanyCard` component with logo initial avatar, name, category tag, total problem count, difficulty badge distribution, and top topics preview.
- [ ] Build `CategoryFilterBar` component allowing users to filter by Big Tech, FAANG, Quant, Fintech, Indian Tech, Startups, All.
- [ ] Build `CompanyGrid` component with pagination / virtualized rendering or infinite scroll for 470 companies.
- [ ] Add quick search input with instant highlight.

---

## Phase 4: Company Detail View & Interactive Problem Table
**Goal**: Build the company detail page with time-window tabs (30D, 3M, 6M, >6M, All), problem filtering, multi-column sorting, and LeetCode link outs.

### Plans & Tasks:
- [ ] Build `CompanyHeader` component showing company stats, category, difficulty breakdown, and overall completion progress.
- [ ] Build `TimeWindowTabs` component (30 Days, 3 Months, 6 Months, >6 Months, All Time).
- [ ] Build `ProblemFilters` component (Search title, Difficulty dropdown, Topic multiselect dropdown).
- [ ] Build `ProblemTable` component with sortable headers (Frequency, Acceptance, Title, Difficulty), frequency meters, solved toggles, bookmark toggles, and direct LeetCode links.
- [ ] Add empty state and no-results feedback.

---

## Phase 5: Personal Tracker & Analytics Dashboard
**Goal**: Implement `localStorage` progress persistence, user solver stats, export/import features, and Recharts interactive graphs.

### Plans & Tasks:
- [ ] Implement `useUserTracker` custom hook for tracking solved and bookmarked question IDs with automatic `localStorage` synchronization.
- [ ] Build `MyTrackerView` component showing overall user progress, solved count by difficulty, solved count by topic, and bookmarked questions list.
- [ ] Build `AnalyticsView` component featuring Recharts graphs (Top 15 Most Asked Topics, Difficulty Breakdown across FAANG, Company Comparison).
- [ ] Build Export/Import modal to backup and restore progress JSON.
- [ ] Run build validation & deployment check.
