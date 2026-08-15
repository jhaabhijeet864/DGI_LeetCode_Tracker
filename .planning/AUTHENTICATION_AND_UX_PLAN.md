# Authentication & UX Architecture Plan — DGI LeetCode Tracker

## Executive Summary
This document outlines the security architecture, authentication workflow, feature gating strategy, and tactile UX design system implemented for **DGI LeetCode Tracker**.

---

## 🔒 1. Feature Gating Architecture

### Access Control Matrix
| Feature | Unauthenticated (Guest Visitor) | Authenticated (Registered / Quick Preview) |
| :--- | :--- | :--- |
| **Browse 470+ Companies** | ✅ Full Access | ✅ Full Access |
| **Search & Industry Filters** | ✅ Full Access | ✅ Full Access |
| **Company Detail Views (30D, 3M, 6M, >6M, All)** | ✅ Full Access | ✅ Full Access |
| **Direct LeetCode External Links** | ✅ Full Access | ✅ Full Access |
| **Personal Study Tracker (`/tracker`)** | 🔒 Blurred Gate + Lock Card | ✅ Full Unlocked Access |
| **Macro Analytics (`/analytics`)** | 🔒 Blurred Gate + Lock Card | ✅ Full Unlocked Access |
| **Progress Persistence & Solved Meters** | 🔒 Requires Auth | ✅ Saved in LocalStorage / Cloud Sync |

### Implementation Mechanism
- `LockedFeatureGate.jsx` wraps protected routes (`/tracker` and `/analytics`).
- If `isAuthenticated` is `false`:
  - Renders the actual view in the background with `filter: blur(6px) grayscale(80%)` and `opacity: 0.35`.
  - Overlays a high-contrast **Auth Gate Card** prompting the user to **Sign In**, **Register**, or click **Quick Guest Preview**.
- Header displays a 🔒 Lock icon on the `Analytics` and `Tracker` tabs when logged out.

---

## 🔑 2. Fast Authentication Implementation Plan

### Phase 1: Client-Side Session & State Management (Implemented)
- `AuthContext.jsx`: Provides global `user`, `login(email, password)`, `signup(name, email, password)`, `guestLogin()`, and `logout()`.
- `AuthModal.jsx`: Modal supporting Sign In, Account Registration, and 1-Click Guest Access.
- `localStorage` persistence under key `dgi_auth_user`.

### Phase 2: Production Backend Integration Plan (Recommended Next Step)

#### Option A: Supabase Auth (Recommended — 10 Minutes Setup)
1. **Setup**:
   - Create a free project at [Supabase](https://supabase.com).
   - Install SDK: `npm install @supabase/supabase-js`.
2. **Database Schema**:
   ```sql
   create table user_progress (
     user_id uuid references auth.users not null primary key,
     solved_problems text[] default '{}',
     bookmarked_problems text[] default '{}',
     updated_at timestamp with time zone default timezone('utc'::text, now())
   );
   ```
3. **Integration**:
   - Replace simulated methods in `AuthContext.jsx` with `supabase.auth.signInWithPassword()` and `supabase.auth.signUp()`.
   - Sync `solved` and `bookmarks` sets directly to Supabase PostgreSQL table on change.

#### Option B: Firebase Auth
1. **Setup**: Install `firebase/auth` and `firebase/firestore`.
2. Connect Google OAuth 1-tap sign-in and Email/Password auth.

---

## 🎨 3. Soft-Touch Tactile UX Design System

### Button Styling Rules (`src/index.css`)
- **No Over-Vibrant AI Gradients**: Replaced loud purple/blue neon glows with subtle, serene linear gradients (`linear-gradient(180deg, #2e2e33 0%, #1f1f23 100%)`).
- **Physical Inset Highlight**: `box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.12)` creates a real physical tactile edge.
- **Tactile Click Feedback**: `:active` state uses `transform: scale(0.98)` for physical button press response.
- **Micro Hover State**: `:hover` applies smooth `transform: translateY(-1px)` elevation.
