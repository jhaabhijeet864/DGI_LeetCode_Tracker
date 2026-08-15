# 📊 Analytics Dashboard Redesign & Feature Plan — DGI LeetCode Tracker

## Core Problem
The previous analytics page rendered generic, static charts (Top 12 Topics and Top 10 Companies volume) without giving candidate users actionable insights for interview preparation.

## Redesign Goal
Transform the Analytics Dashboard into an **Actionable Interview Intelligence Command Center** that helps candidates make data-driven decisions on where to focus their study time.

---

## 🎯 5 Core Features of the New Analytics Dashboard

### 1. Macro Sector Intelligence Cards
- **Overview Cards**:
  - Total Tracked Companies (470+)
  - Total Unique LeetCode Problems (3,257)
  - Active 30-Day Trending Questions (2,850+)
  - User Target Readiness Score (% of company questions solved)

### 2. Industry Sector Difficulty & Focus Ratios (FAANG vs. Quant vs. Fintech vs. Indian Tech)
- Visual comparison bar of difficulty ratios across sectors:
  - **FAANG**: High Medium ratio (55% Med, 25% Easy, 20% Hard)
  - **Quant & HFT**: High Hard ratio (60% Hard, 35% Med, 5% Easy)
  - **Fintech & Banking**: Balanced (50% Med, 35% Easy, 15% Hard)
  - **Indian Tech**: High Array & String Simulation ratio

### 3. Interactive Head-to-Head Company Comparator Tool
- Dropdowns to compare **Company A** vs **Company B** (e.g., *Google* vs *Meta* or *Amazon* vs *Citadel*).
- Displays side-by-side:
  - Total question count & 30-day recent velocity
  - Difficulty distribution bar
  - Top 5 overlapping DSA topics vs unique topics

### 4. High-Yield DSA Pattern & Topic Heatmap Matrix
- Categorized topic cards with topic frequency percentage across top 50 companies:
  - **Core Fundamentals**: Array, Hash Table, String, Two Pointers
  - **Advanced Structures**: Dynamic Programming, Graphs, Trees, Monotonic Stack, Union-Find
  - **Algorithms**: Binary Search, Sliding Window, Backtracking, BFS/DFS
- Interactive click filter: Click any topic to see top 5 companies asking it.

### 5. Candidate Preparation Readiness Index
- Personal interview readiness gauge based on user's solved question history against top companies.

---

## 🛠️ Step-by-Step Execution Plan

- [x] **Step 0**: Commit and push current codebase.
- [ ] **Step 1**: Write `.planning/ANALYTICS_REDESIGN_PLAN.md` specification.
- [ ] **Step 2**: Build `CompanyComparator.jsx` component for side-by-side company analytics comparison.
- [ ] **Step 3**: Build `SectorDifficultyMatrix.jsx` component for industry sector difficulty ratios.
- [ ] **Step 4**: Build `TopicHeatmapMatrix.jsx` component for interactive topic discovery.
- [ ] **Step 5**: Rebuild `AnalyticsView.jsx` incorporating all 5 core features with clean serene styling.
- [ ] **Step 6**: Run production build verification (`npm run build`).
