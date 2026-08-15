# ⚡ DGI-LeetCode-Tracker | Company-Wise DSA Hub

> A modern, ultra-fast interactive web application & analytics dashboard for mastering company-specific Data Structures & Algorithms (DSA) interview questions asked across **470+ top tech companies**.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-5.4-646CFF?style=flat-square&logo=vite)
![Companies](https://img.shields.io/badge/Companies-470%2B-10B981?style=flat-square)
![Problems](https://img.shields.io/badge/Problems-32%2C900%2B-6366F1?style=flat-square)
![Topics](https://img.shields.io/badge/DSA%20Topics-75-F59E0B?style=flat-square)

---

## 🌟 Overview

Navigating raw GitHub repositories and thousands of scattered CSV files can be tedious when preparing for tech interviews. **DGI-LeetCode-Tracker** transforms raw company question data into a high-performance, beautiful UI dashboard designed to streamline your DSA prep.

Whether you're targeting **FAANG/MAANG**, **Quant & High-Frequency Trading**, **Fintech**, **Big Tech**, or **Unicorn Startups**, AlgoVault organizes the most frequently asked questions into actionable study lists.

---

## ✨ Key Features

### 🏢 470+ Companies & Industry Categorization
- Browse curated question lists for **Google, Meta, Amazon, Apple, Microsoft, Bloomberg, Netflix, Uber, Citadel, Jane Street**, and 460+ more.
- Filter by industry sector: **FAANG / MAANG**, **Big Tech**, **Quant & HFT**, **Fintech & Banking**, **E-Commerce**, **Indian Tech / Services**, and **AI & Gaming**.

### ⏱️ Time-Window Segregation
- Filter company questions by recency:
  - **Past 30 Days**
  - **Past 3 Months**
  - **Past 6 Months**
  - **More Than 6 Months**
  - **All Time**

### 📊 Smart Problem Table
- Multi-column sorting by **Asking Frequency %**, **Acceptance Rate %**, **Difficulty**, or **Title**.
- Instant search filter by keyword or problem title.
- Filter by **Difficulty** (Easy, Medium, Hard) and **75+ DSA Topics** (Dynamic Programming, Monotonic Stack, Graphs, Two Pointers, etc.).
- Direct outbound links to open problems straight on LeetCode.

### 🎯 Personal Study Companion & Progress Tracker
- **Mark Solved**: Track your completion rate per company (e.g. `Google: 45 / 174 Solved (25%)`).
- **Star & Bookmark**: Save tricky questions for quick revision before your interview.
- **Privacy First & Local Storage Sync**: All your progress stays in your browser.
- **Export & Import Backup**: Save your progress as a `.json` backup file and restore it anytime.

### 📈 Visual Analytics & Insights
- Interactive charts powered by **Recharts** displaying:
  - Global top 12 most frequent DSA topics.
  - Question volume comparison across top companies.

### ⚡ High-Performance Data Pipeline
- Automated Node.js ingestion script (`scripts/build-data.mjs`) pre-compiles 2,350 CSV files into sub-100ms async JSON indexes for instant client search without backend overhead.

---

## 🚀 Quick Start

### 1. Prerequisites
Ensure you have **Node.js** (v18+ recommended) and **npm** installed.

### 2. Installation
```bash
# Clone the repository
git clone https://github.com/jhaabhijeet864/Abhi_Code-LeetCode_Company_Wise_Questions.git

# Navigate into project directory
cd Abhi_Code-LeetCode_Company_Wise_Questions

# Install dependencies
npm install
```

### 3. Run Development Server
```bash
npm run dev
```
Open `http://localhost:3000` in your browser.

### 4. Build Data Index (Optional)
If you update or add new CSV files in `leetcode-company-wise-problems/`:
```bash
npm run build:data
```

### 5. Production Build
```bash
npm run build
```
Generates the optimized static distribution bundle in the `dist/` directory ready for Vercel, Netlify, or GitHub Pages.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite 5 (SPA)
- **Styling**: Modern Vanilla CSS (Custom Design System with dark mode tokens, HSL colors, glassmorphism)
- **Icons**: Lucide React (`lucide-react`)
- **Data Visualization**: Recharts (`recharts`)
- **Data Ingestion**: Node.js ES Modules (`scripts/build-data.mjs`)

---

## 📁 Repository Structure

```
.
├── leetcode-company-wise-problems/   # Raw CSV datasets (470 company folders)
├── .planning/                         # Architecture & Roadmap spec
├── scripts/
│   └── build-data.mjs                 # CSV parser & JSON compiler
├── src/
│   ├── components/                    # React UI components
│   ├── data/                          # Compiled metadata JSONs
│   ├── hooks/                         # LocalStorage tracker hook
│   ├── App.jsx
│   └── index.css                      # Design system stylesheet
├── public/                            # Asynchronously served JSON data
├── index.html
├── package.json
└── vite.config.js
```

---

## 🙏 Acknowledgements & Credits

Data sourced and curated from company LeetCode problem lists as of 2025/2026. Special thanks to all contributors maintaining open-source DSA interview question datasets.

---

*Happy Coding & Best of Luck with Your Technical Interviews! 🚀*
