# 👤 User Profile System & UX Architecture Plan — DGI LeetCode Tracker

## Executive Summary
This document outlines the architecture, data schema, and step-by-step execution plan for the **User Profile System** (`/profile` — `ProfileView.jsx`).

---

## 🎯 Core Features of the User Profile Page

### 1. Circular Avatar Uploader
- Displays a circular avatar profile picture.
- Supports uploading `.jpg`, `.jpeg`, `.png` image files.
- Generates a base64 preview and saves it to user profile state.

### 2. Social & Technical Links
- **LinkedIn Profile**: e.g., `https://linkedin.com/in/abhijeetjha`
- **GitHub Profile**: e.g., `https://github.com/jhaabhijeet864`
- **LeetCode Profile**: e.g., `https://leetcode.com/u/abhijeet`

### 3. Bio / Summary with Character Limit
- Textarea for candidates to introduce themselves.
- Enforces strict character limit (Max 280 characters).
- Live character counter: `140 / 280 characters`.

### 4. Integrated Target Company Readiness
- Displays the user's target company readiness meters directly in their profile overview.

### 5. Data Persistence
- Saves profile info to `localStorage` under `dgi_user_profile` and syncs with Supabase user metadata.

---

## 🛠️ Step-by-Step Execution Plan

- [x] **Step 1**: Create `.planning/USER_PROFILE_PLAN.md`.
- [ ] **Step 2**: Create `ProfileView.jsx` with image uploader, social inputs, bio limit, and target readiness.
- [ ] **Step 3**: Update `Header.jsx` so clicking user badge navigates to `/#/profile`.
- [ ] **Step 4**: Update `App.jsx` to register `/profile` route wrapped with `LockedFeatureGate`.
- [ ] **Step 5**: Run production build verification (`npm run build`).
- [ ] **Step 6**: Commit and push changes to GitHub and Vercel.
