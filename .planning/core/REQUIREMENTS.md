# Project Requirements: LeetCode Company-Wise Problem Hub

## Overview
This document defines the functional and non-functional requirements for the LeetCode Company-Wise Problem Hub web application.

## Functional Requirements (FR)

### Data Ingestion & Build Pipeline
- **FR-1**: Build script MUST parse all 470 company directories and 2,350 CSV files cleanly without dropping valid rows.
- **FR-2**: Data script MUST output lightweight, optimized JSON files (`companies-index.json`, `company-data/*.json` or unified master payload).
- **FR-3**: Company metadata MUST be automatically enriched with industry category tags (FAANG/MAANG, Big Tech, Quant, Fintech, E-Commerce, Indian Tech, etc.) and difficulty counts.

### Company Discovery & Search
- **FR-4**: Users MUST be able to search companies by name with instant auto-filtering.
- **FR-5**: Users MUST be able to filter companies by Industry Category tags.
- **FR-6**: Users MUST see top featured/trending companies (Google, Meta, Amazon, Microsoft, Apple, Bloomberg, Netflix, Uber, Citadel, Jane Street) pinned or highlighted.

### Problem Table & Time Windows
- **FR-7**: Problem view MUST support switching between 5 time windows: 30 Days, 3 Months, 6 Months, >6 Months, All Time.
- **FR-8**: Users MUST be able to filter problems by Difficulty (Easy, Medium, Hard).
- **FR-9**: Users MUST be able to filter problems by DSA Topic tags (e.g. Dynamic Programming, Two Pointers, Graphs).
- **FR-10**: Users MUST be able to search problems by title or keyword.
- **FR-11**: Problem table MUST support sorting by Frequency %, Acceptance Rate, Difficulty, and Title.
- **FR-12**: Each problem row MUST contain a direct, clickable link opening the problem on LeetCode in a new tab.

### Personal Progress & Tracking
- **FR-13**: Users MUST be able to mark any problem as "Solved" or "Bookmarked".
- **FR-14**: Solved and Bookmarked status MUST persist across browser sessions using `localStorage`.
- **FR-15**: Each company page MUST display visual progress meters (e.g. "24/120 Solved - 20%").
- **FR-16**: Global header MUST show overall user progress (Total Solved, Solved by Difficulty).
- **FR-17**: Users MUST be able to reset progress or export/import progress data as JSON.

### Visual Analytics & Dashboard
- **FR-18**: Provide an Analytics tab displaying charts for Difficulty Distribution across top companies.
- **FR-19**: Display Top 10 Most Frequent Topics for selected companies.

## Non-Functional Requirements (NFR)

### Performance & Responsiveness
- **NFR-1**: Initial page load MUST be under 1.5 seconds.
- **NFR-2**: Table filtering and search queries MUST react instantly (< 50ms response time).
- **NFR-3**: Layout MUST be fully responsive on Desktop (1440px+), Laptop (1024px), Tablet (768px), and Mobile (375px+).

### Design & User Interface
- **NFR-4**: Use a sleek dark-mode UI with vibrant accent colors (emerald for Easy, amber for Medium, rose for Hard, indigo for primary accents).
- **NFR-5**: Micro-animations on hover, state transitions, and tab switches.
