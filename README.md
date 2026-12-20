# ⚡ DGI LeetCode Tracker & Institutional Academic Portal

> A modern, high-performance web application & institutional academic monitoring platform for Data Structures & Algorithms (DSA) interview preparation across **470+ top tech companies**, integrated with real-time profile synchronization for the **Department of Artificial Intelligence & Machine Learning (AI & ML), Batch 2028**.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite)
![Companies](https://img.shields.io/badge/Companies-470%2B-10B981?style=flat-square)
![Problems](https://img.shields.io/badge/Problems-32%2C900%2B-6366F1?style=flat-square)
![Department](https://img.shields.io/badge/Department-AI%20%26%20ML-F59E0B?style=flat-square)
![Real--Time Sync](https://img.shields.io/badge/Live--Sync-LeetCode%20%26%20GitHub-22C55E?style=flat-square)

---

## 🌟 Overview

**DGI LeetCode Tracker** is a dual-purpose platform built for technical interview preparation and institutional academic oversight:

1. **Company-Wise DSA Explorer**: Provides candidates with structured problem lists curated from real technical interview data across **470+ top companies** (Google, Meta, Amazon, Apple, Microsoft, Bloomberg, Quant/HFT firms, Unicorn startups).
2. **Institutional Academic Monitoring Portal**: Enables Faculty Mentors and the Head of Department (H.O.D.) of **Artificial Intelligence & Machine Learning (AI & ML)** to track student sprint velocity, 365-day submission heatmaps, placement readiness benchmarks, and GitHub engineering projects in real-time.

---

## ✨ Key Features

### 🏢 1. Company-Wise DSA Hub (470+ Tech Companies)
- **Industry Sector Categorization**: Filter by **FAANG / MAANG**, **Big Tech**, **Quant & HFT**, **Fintech & Banking**, **E-Commerce**, **Indian Tech / Services**, and **AI & Gaming**.
- **Time-Window Segregation**: Filter problems by recency:
  - **Past 30 Days**
  - **Past 3 Months**
  - **Past 6 Months**
  - **More Than 6 Months**
  - **All Time**
- **Smart Multi-Column Problem Table**: Sort by **Frequency %**, **Acceptance Rate %**, **Difficulty**, or **Title**. Direct outbound links straight to LeetCode.
- **Personal Progress Tracker**: Mark questions as solved, star tricky problems, save notes, and track progress per company.
- **Privacy First & Local Storage Persistence**: Complete local storage sync with instant `.json` backup export and restore.

### 🏛️ 2. Institutional Academic Portal (AI & ML Department — Batch 2028)
- **Executive H.O.D. Dashboard & Faculty Cohort Views**:
  - Live cohort stats: Active streak rate, average solved per student, and Tier-1 placement readiness (based on the 200-question departmental target).
  - **Leaderboards & Podium Cards**: Gold (#1), Silver (#2), and Bronze (#3) medal borders with ambient glows and attached expandable roster dropdown.
- **Candidate Portfolio Inspector**:
  - Detailed student dossier displaying verified handles for LeetCode, GitHub, and LinkedIn.
  - Automatic avatar isolation (pictures only attach to matching candidate identities).
- **100% Automatic Real-Time Live Profile Sync**:
  - Fetches live submission calendars directly from LeetCode via high-speed Vercel & Render proxies without synthetic simulation patterns.
  - Fetches GitHub public activity events to render real 365-day contribution heatmaps.
- **Dynamic 6-Month Progression Velocity**:
  - Recharts area graphs computed 100% dynamically from actual daily submission and commit calendars.
- **Core DSA Topic Mastery Radar**:
  - Evaluates candidate topic coverage against departmental benchmarks.
- **Faculty Evaluation Ledger & Dossier Export**:
  - Record mentor feedback, update academic standing tags (`Exceptional`, `Active`, `Needs Attention`, `At-Risk`), and export complete cohort dossiers to CSV.

---

## 🔒 Security, Onboarding & Route Controls

- **Institutional Route Gate (`InstitutionalRouteGate.jsx`)**: Protects `/portal/hod`, `/portal/faculty`, and `/portal/student` routes.
- **Unlocked Student Cohort Onboarding**: AI & ML Department students (Batch 2027, Batch 2028, Batch 2029) can sign up directly with their **University Roll Number**, **Batch/Section**, and **LeetCode / GitHub handles** to automatically enroll in the live department leaderboard and assignment tracker.
- **Faculty & H.O.D. Access**: Authorized Faculty Mentors (`mukesh_bhardwaj`, `ankita_sharma`) and the Head of Department (`priyanka_asthana`) authenticate using institutional credentials. `VITE_ACADEMIC_PORTAL_PASSCODE` serves as a client-side convenience gate for local demonstrations and offline review; production cohort security is enforced via Supabase Auth roles (`role: 'hod' | 'faculty'`) paired with PostgreSQL Row Level Security (RLS) policies.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite 5 (SPA)
- **Routing**: React Router DOM (HashRouter)
- **Styling**: Modern Vanilla CSS (Custom Design System with dark mode tokens, HSL colors, glassmorphism)
- **Data Visualization**: Recharts (`recharts`)
- **Icons**: Lucide React (`lucide-react`)
- **API Services**: Multi-proxy LeetCode API service (`profileSyncService.js`) + GitHub Public Events API
- **Data Ingestion**: Node.js ES Modules (`scripts/build-data.mjs`)

---

## 🚀 Quick Start

### 1. Prerequisites
Ensure you have **Node.js** (v18+ recommended) and **npm** installed.

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/jhaabhijeet864/DGI_LeetCode_Tracker.git

# Navigate into project directory
cd DGI_LeetCode_Tracker

# Install dependencies
npm install
```

### 3. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

### 4. Build Data Index (Optional)
If you update or add new CSV files in `resources/company-problems/`:
```bash
npm run build:data
```

### 5. Production Build & Verification
```bash
npm run build
```
Generates the optimized static distribution bundle in the `dist/` directory ready for Vercel, Netlify, or GitHub Pages.

---

## 📁 Repository Structure

```
.
├── .github/workflows/          # CI/CD Automation (PR/Issue Labeling, Reviews)
├── docs/                       # Technical Documentation
│   ├── ARCHITECTURE.md          # System Design
│   ├── ROADMAP.md               # Future Milestones
│   ├── DESIGN.md                # UI/UX Specifications
│   ├── AUDIT.md                 # Security & Performance Logs
│   └── ARCHIVE.md               # Deprecated Ideas
├── resources/
│   └── company-problems/        # Raw CSV datasets (470 company folders)
├── .planning/                   # Project Planning & Requirements
│   ├── core/                    # Foundational Specs (PROJECT, REQUIREMENTS)
│   ├── active/                  # Current Feature Plans
│   └── completed/              # Past implementation plans
├── scripts/
│   └── build-data.mjs           # CSV parser & JSON compiler
├── src/                        # Application Source
│   ├── components/              # React UI components
│   ├── services/                # Core business logic & sync engines
│   ├── data/                    # Compiled metadata JSONs
│   ├── hooks/                   # LocalStorage & User tracker hooks
│   └── App.jsx
├── public/                     # Asynchronously served heavy JSON data
├── index.html                  # Application Entry Point
├── package.json                # Project Config
└── vite.config.js              # Build Config
```

## 📖 Project Guides
- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Project Changelog](CHANGELOG.md)
- [LLM/Gemini Usage Guide](GEMINI.md)
- [Autonomous Agents Registry](AGENTS.md)

---

## 🙏 Acknowledgements & Credits
Data sourced and curated from company LeetCode problem lists as of 2025/2026. Special thanks to all contributors maintaining open-source DSA interview question datasets and to the **Department of Artificial Intelligence & Machine Learning (DGI)**.

---

*Happy Coding & Best of Luck with Your Technical Interviews! 🚀*
