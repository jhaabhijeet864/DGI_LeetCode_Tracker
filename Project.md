# DGI LeetCode Tracker: Startup & Product Proposal

## 1. Executive Summary
**Product Name:** DGI LeetCode Tracker (Company-Wise DSA Hub)  
**Vision:** To become the definitive, data-driven platform for software engineering candidates to track, analyze, and conquer company-specific coding interviews.  
**Tagline:** "Your roadmap to FAANG, Quant, and Fintech. Track exactly what they ask, and know when you're ready."  

The DGI LeetCode Tracker bridges the gap between generic competitive programming and targeted interview preparation. By providing structured, company-wise problem lists dynamically synced with a user's LeetCode profile, candidates can stop guessing what to study and start executing a precise interview strategy.

---

## 2. Problem Statement
**The "Ocean of Problems" Dilemma:**
1. **Lack of Focus:** LeetCode has over 3,000 problems. Candidates waste hundreds of hours solving random problems that their target companies rarely ask.
2. **Scattered Tracking:** Candidates manually track their progress in messy Excel sheets or Notion templates, which quickly become outdated.
3. **Data Silos:** Existing platforms (including LeetCode Free) lock company-wise tags behind expensive paywalls.
4. **No Institutional Visibility:** Universities and coding bootcamps have zero visibility into their students' actual interview readiness, relying on self-reported, often inaccurate data.

---

## 3. The Solution
DGI LeetCode Tracker is an intelligent, auto-syncing dashboard that aggregates real interview questions asked by top tech companies, maps them against a candidate's personal progress, and provides a clear "Readiness Score."

### Unique Selling Propositions (USPs)
1. **Hybrid Auto-Sync Technology:** Seamlessly fetches a user's solved problems from LeetCode without requiring sensitive session cookies or passwords.
2. **Hyper-Targeted Preparation:** Questions are segmented not just by company, but by difficulty matrix and recency (e.g., asked in the last 6 months).
3. **Institutional Portal:** A dedicated dashboard for universities/bootcamps to track cohort progress, identify struggling students, and export placement readiness reports.
4. **Frictionless Onboarding:** One-click historical data import lets candidates bring years of past LeetCode progress onto the platform in seconds.

---

## 4. Key Features
### For Candidates (B2C)
* **Company-Wise Hub:** Access categorized lists for 450+ companies (FAANG, Unicorns, HFTs).
* **Automated Progress Tracking:** Continuous background sync with LeetCode API.
* **Historical Data Import:** Paste LeetCode API JSON to instantly recover past progress.
* **Readiness Matrix:** Visual heatmaps showing preparedness by topic (Graphs, DP, Trees) and company.
* **Candidate Profile:** A shareable portfolio highlighting the student's LeetCode stats, GitHub, and target companies.

### For Institutions / Bootcamps (B2B)
* **Faculty Dashboard:** Real-time visibility into student progress.
* **Cohort Analytics:** Track which topics an entire class is struggling with.
* **Leaderboards & Gamification:** Drive engagement through competitive cohort tracking.

---

## 5. Technical Architecture & System Design
The platform is built on a modern, highly scalable React-based stack optimized for speed and real-time syncing.

### Frontend Layer
* **Framework:** React.js (Vite)
* **Styling:** Vanilla CSS (Glassmorphism, custom design system, no Tailwind constraints)
* **Routing:** React Router v6 (Protected Routes, Role-Based Access Control)
* **Icons & UI:** Lucide React, dynamic SVG rendering

### Backend & Database Layer (BaaS)
* **Database:** Supabase (PostgreSQL)
* **Authentication:** Supabase Auth (Email/Password, Magic Links, OAuth)
* **State Management:** Hybrid LocalStorage caching + Supabase real-time sync
* **Schema Design:**
  - `users`: Core profile data (Role, Department, Target Companies)
  - `user_progress`: Normalized problem states (id, status, last_solved)
  - `institutional_cohorts`: University batch mapping

### Data Pipeline & Synchronization
* **Static Data Generation:** A Node.js pipeline (`build-data.mjs`) aggregates 470+ company folders and 32,000+ problem entries into a heavily optimized JSON payload (`problems.json`) served via CDN.
* **LeetCode Sync Engine:** 
  - *Continuous:* Polls public LeetCode GraphQL API via a proxy (`alfa-leetcode-api`) throttled by 15-minute `localStorage` timers.
  - *Historical:* Client-side robust JSON parser for bulk importing `stat_status_pairs`.

---

## 6. Target Market & Audience (TAM / SAM / SOM)
* **Total Addressable Market (TAM):** 26 million software developers globally.
* **Serviceable Available Market (SAM):** 5 million active job-seeking developers, CS students, and bootcamp attendees.
* **Serviceable Obtainable Market (SOM):** 100,000 active users in Year 1 (focused on tier-1 and tier-2 engineering colleges and active tech hubs).

**User Personas:**
1. *The Grinder:* 3rd-year CS student preparing for summer internships.
2. *The Pivot:* Self-taught developer targeting their first big tech role.
3. *The Administrator:* University Placement Officer tracking student readiness for campus placements.

---

## 7. Business Model & Monetization
1. **Freemium Candidate Model (B2C):**
   - *Free:* Access to top 50 companies, basic progress tracking, auto-sync.
   - *Pro ($5/mo):* Access to all 450+ companies, advanced topic heatmaps, mock interview scheduler, exact frequency sorting (e.g., questions asked in the last 30 days).
2. **Institutional Licensing (B2B SaaS):**
   - *Tiered Pricing:* Charged per student/cohort to universities and coding bootcamps. Provides full analytics portal, custom branding, and placement prediction metrics.

---

## 8. Go-To-Market (GTM) Strategy
* **Phase 1: Grassroots (Months 1-3)**
  - Launch on Product Hunt, HackerNews, and Reddit (r/csMajors, r/cscareerquestions).
  - Sponsor popular Tech YouTubers and LeetCode influencers.
* **Phase 2: B2B Pilots (Months 3-6)**
  - Onboard 3-5 engineering colleges for free pilot programs of the Institutional Portal.
  - Use case studies to demonstrate higher placement rates.
* **Phase 3: Scale (Months 6-12)**
  - Implement SEO strategies targeting keywords like "Google interview questions 2026".
  - Launch referral program (Invite a friend, get 1 month of Pro).

---

## 9. Future Roadmap & Expansions
* **Q3 2026:** AI Interview Mock Assistant (Voice-based system design and coding mock interviews).
* **Q4 2026:** IDE Integration (VS Code extension to track progress directly from the editor).
* **Q1 2027:** Resume parsing and automated job matching based on solved problem matrix.
