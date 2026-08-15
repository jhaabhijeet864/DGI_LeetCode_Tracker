# 🎯 Personal Study Tracker Redesign & UX Plan — DGI LeetCode Tracker

## Executive Summary
This document outlines the product-UX design, feature set, and execution plan for the **Personal Study Tracker** (`/tracker` — `MyTrackerView.jsx`).

---

## 🎯 5 Core Features of the Redesigned Personal Tracker

### 1. Target Company Readiness Progress Gauges
- Select target companies (e.g., *Meta*, *Google*, *Amazon*, *Citadel*).
- Displays real-time solved progress percentage and progress bar against that company's specific question pool.

### 2. Spaced Repetition & Revision Queue
- Categorize solved questions into:
  - **All Solved** (Total questions completed)
  - **Needs Revision** (Questions marked for review before interviews)
  - **Bookmarked Stars** (Starred high-priority questions)

### 3. Multi-Dimensional Problem Filtering & Search
- Live search bar by question title or ID.
- Filters by:
  - **Difficulty** (All, Easy, Medium, Hard)
  - **Topic Category** (DP, Graphs, Trees, Arrays, etc.)
  - **Company Tag** (Filter solved questions by company)

### 4. Interactive Personal Revision Notes & Hints
- Modal/Drawer to add personal trick notes to any question (e.g., *"Key trick: Use Two Pointers + HashMap for O(N) solution"*).
- Saved in user session / cloud DB.

### 5. Backup, Import & Cloud Sync Controls
- 1-Click JSON export / import for device transfer.
- Cloud DB sync status indicator.

---

## 🛠️ Step-by-Step Execution Plan

- [x] **Step 1**: Conduct Product-UX Research & Write Plan.
- [ ] **Step 2**: Build `CompanyReadinessCards.jsx` for target company progress gauges.
- [ ] **Step 3**: Rebuild `MyTrackerView.jsx` incorporating all 5 core features with clean serene styling.
- [ ] **Step 4**: Run production build verification (`npm run build`).
- [ ] **Step 5**: Commit and push changes to GitHub and Vercel.
