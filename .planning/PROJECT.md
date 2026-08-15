# LeetCode Company-Wise Problem Hub

## Core Value
Transform static markdown and scattered CSV files from 470+ companies into a premium, interactive, ultra-fast web application and analytics dashboard for mastering company-specific Data Structures & Algorithms (DSA) interview questions.

## Context
- **Source Data**: `leetcode-company-wise-problems/` containing 470 company folders, each with 5 segregated CSV files (`1. Thirty Days.csv`, `2. Three Months.csv`, `3. Six Months.csv`, `4. More Than Six Months.csv`, `5. All.csv`).
- **Dataset Scale**: 470 companies, 3,257 unique LeetCode problems, 32,922 total problem-company records, 75 distinct DSA topics.
- **Target User**: Software engineering candidates preparing for technical interviews at FAANG, Big Tech, Quant firms, Startups, and top tech companies globally.

## Key Capabilities & Features

### 1. Pre-Build Data Pipeline
- Automated Node.js script compiling 2,350 CSV files into optimized JSON search indexes and chunks.
- Smart categorization of companies (FAANG/MAANG, Quant, Big Tech, Indian Tech, Fintech, E-Commerce, etc.).
- Normalized problem metadata (ID, title, difficulty, acceptance rate, frequency %, topics, LeetCode URL).

### 2. Modern & Premium UI/UX (React + Vite + Modern Vanilla CSS)
- **Aesthetic**: Modern dark-mode-first theme, glassmorphism, HSL color tokens, subtle micro-animations, Inter/Outfit typography.
- **Responsive Layout**: Seamless experience across Desktop, Tablet, and Mobile.

### 3. Company Explorer & Discovery Hub
- Instant search by company name.
- Filter companies by industry category (FAANG, Quant, Fintech, Unicorns, etc.).
- Company cards displaying total question count, difficulty distribution bar (Easy/Med/Hard), and top frequency topics.

### 4. Interactive Problem Table & Time-Window Tabs
- Seamless tab switching between time periods: **30 Days**, **3 Months**, **6 Months**, **> 6 Months**, and **All Time**.
- Instant filtering by **Difficulty** (Easy, Medium, Hard) and **DSA Topics** (DP, Graphs, Trees, Monotonic Stack, etc.).
- Search within company questions by title or keyword.
- Visual frequency progress indicators and acceptance rate badges.
- Direct external links to LeetCode problem pages.

### 5. Personal Study Companion & Tracker
- "Mark as Solved" and "Bookmark/Star" functionality with local storage persistence.
- Per-company completion progress bars (e.g. "Google: 45/174 solved (25%)").
- Global user stats (Total Solved, Easy/Medium/Hard breakdown).
- Reset and Export/Import progress data as JSON.

### 6. Company Analytics & Insights
- Interactive charts (Recharts) showing company question difficulty breakdown.
- Topic distribution charts per company.
- Comparative analytics across major tech companies.

## Tech Stack
- **Frontend Framework**: React 18 + Vite (SPA)
- **Styling**: Vanilla CSS (Custom Design System with CSS variables, Flexbox/Grid, Glassmorphism, animations)
- **Icons**: Lucide React (`lucide-react`)
- **Charts**: Recharts
- **Data Ingestion**: Custom Node.js pre-build script (`scripts/build-data.js`)
- **Persistence**: Browser `localStorage`

## Key Decisions
| Decision | Rationale | Outcome |
|----------|-----------|---------|
| React + Vite SPA | Provides sub-millisecond client search, fast HMR, instant page transitions, and effortless static deployment | Approved |
| Pre-build Data Pipeline | Pre-parsing 2,350 CSV files into compressed JSON at build time eliminates runtime CSV overhead and guarantees instant loading | Approved |
| Client-Side LocalStorage | Allows users to track their progress privately without requiring account creation or backend database overhead | Approved |

## Requirements

### Active
- [ ] Implement data build script (`scripts/build-data.js`) to parse all 470 company folders into `src/data/companies.json` and `src/data/problems.json`.
- [ ] Initialize React + Vite application with custom design system in `src/index.css`.
- [ ] Build navigation header with global search, category filters, and user progress stats summary.
- [ ] Build Company Discovery Grid with industry filter pills and search bar.
- [ ] Build Company Detail view with time-window tabs (30D, 3M, 6M, >6M, All), problem table, topic filters, difficulty filter, and text search.
- [ ] Build Problem Row component with status toggle (Solved/Unsolved/Bookmarked), frequency meter, topic tags, and LeetCode link.
- [ ] Build Personal Tracker state hook with `localStorage` sync and export/import.
- [ ] Build Analytics Dashboard view with Recharts visualization for top companies & topic distribution.
- [ ] Add mobile responsiveness and UI micro-animations.

---
*Last updated: 2026-08-15 after GSD project initialization*
