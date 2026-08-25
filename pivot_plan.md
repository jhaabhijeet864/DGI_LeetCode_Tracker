# Pivot Plan: DGI Placement Readiness OS

This document outlines the strategic pivot from a "LeetCode Company-Wise Tracker" to a **Placement Readiness OS** focused on B2C student acquisition via highly-targeted, deadline-driven prep sprints and a low-friction subscription model.

---

## 1. The Core Pivot: Positioning & Value Proposition
**Old Approach:** "Access 450 company-wise LeetCode question lists." (Competes with free GitHub repos; low retention).
**New Approach:** "Placement Readiness OS: diagnose, prescribe, and prove interview readiness."

### The New Promise
"Tell us your target company type and placement deadline. Get a daily DSA plan, revision schedule, timed practice, and a clear view of what is blocking you."

We are no longer just a tracker. We are a **daily placement-prep copilot** that sells clarity, momentum, and an actionable interview plan.

---

## 2. Product Architecture & MVP Features
We will build **five core user journeys**:

### 1. Onboarding & Diagnosis
* **Inputs:** Target role (e.g., Campus Placement, Product OA), preparation deadline (7, 14, 30 days), current level, and daily available time.
* **Action:** Assign a 45-60 minute baseline diagnostic (3 curated, timed problems: 1 Easy, 2 Mediums).
* **Tracking:** Correctness, time taken, attempts, hints used, and ability to explain the approach.

### 2. "Today" Screen (The Home Screen)
* **Focus:** Extreme simplicity.
* **Content:** 
  * 1 New Problem (based on plan)
  * 1 Revision Problem (spaced repetition)
  * 1 Timed Challenge
* **Motivation:** "18 days to your target date."

### 3. Revision Engine (Spaced Repetition)
* **Value:** Retain patterns under interview pressure.
* **Mechanic:** After solving, ask if it was independent, needed a hint, or needed an editorial. Revisit at intervals (Day 2, Day 7, Day 21).

### 4. Readiness Breakdown (Not just a vanity score)
* **Metrics:**
  * Pattern Coverage (e.g., 68% complete)
  * Timed Execution (e.g., Mediums take 34 mins, goal is 25 mins)
  * Revision Strength (e.g., 42% re-solved without hints)
  * Consistency (e.g., 5 of last 7 days)
* **Actionable Output:** "Not ready for product-company OA yet: graph traversal and DP are blockers."

### 5. Deadline-Based Paid Sprints (The Cash Engine)
* **Templates:** 
  * 7-Day OA Rescue Sprint (₹99)
  * 14-Day Campus Placement Sprint (₹149–₹199)
  * 30-Day Product Company DSA Sprint (₹299–₹499)
* **Contents:** Diagnostic, daily task queue, revision schedule, timed tests, final report.

---

## 3. Monetization & Economics
Start B2C to build a lead engine, monetizing intense, time-bound outcomes.

### Free Tier (Acquisition/SEO)
* Basic LeetCode progress import
* One selected target track & up to 3 recommended problems/day
* Basic topic progress & limited diagnostic
* Streak tracking

### ₹49/Month Pro (The Habit Layer)
* Unlimited daily plans and target tracks
* Unlimited revision queue & full readiness breakdown
* Timed practice history & analytics
* Advanced filters and preparation timelines

### One-Time Packs (The Revenue Engine)
* **OA Rescue (7 days):** ₹99
* **Campus Placement (14 days):** ₹149–₹199
* **Product SDE (30 days):** ₹299–₹499
* **Resume + DSA audit:** ₹199–₹399
* **Evaluated mock:** ₹499–₹999

---

## 4. Technical & Database Restructuring
### Payment Infrastructure (Cashfree / Razorpay)
* **Strict Rule:** Never unlock Pro based on client-side success.
* **Architecture:** 
  * React App -> Supabase Edge Function (`create-order`) -> Gateway Checkout
  * Gateway Webhook -> Supabase Edge Function (`payment-webhook`) -> Verify signature -> Update DB -> Grant Entitlement.

### Database Schema Updates (Supabase PostgreSQL)
* `profiles`: target_type, target_date, daily_minutes, onboarding_complete
* `problems`: source_url, estimated_minutes, quality_status
* `problem_sets` & `problem_set_items`: definition for diagnostics and sprints
* `user_problem_attempts`: duration_seconds, outcome, self_confidence
* `review_queue`: spaced repetition tracking
* `daily_tasks`: today's agenda
* `products`, `orders`, `subscriptions`, `entitlements`: robust billing logic

---

## 5. The 6-Week Execution Plan
* **Week 1 (Validate Paid Outcome):** Manual concierge MVP. Sell a ₹99 7-Day OA Rescue Sprint manually to 25-50 students. Get 5-10 actual payments.
* **Week 2 (Onboarding & Daily Plan):** Supabase Auth, profile onboarding, manual daily plans, "Today" screen, attempt logging.
* **Week 3 (Diagnostics & Revision):** Three-problem diagnostic, timed capture, topic weakness calc, review queue, basic readiness breakdown.
* **Week 4 (Payments):** Gateway onboarding, one-time checkout (sprints), signed webhook processing, orders/entitlements logic.
* **Week 5 (Subscription):** Add ₹49/mo Pro, paywall, cancellation flows, billing-status endpoints.
* **Week 6 (Retention/Referrals):** Weekly report, streaks, shareable progress card. Measure retention before spending on influencers.

### What to Delay (Do not build yet)
* AI voice interviewer, Resume parser, VS Code extension.
* College dashboard (B2B Institutional portal).
* Hundreds of company pages & Gamified leaderboards.
* Elaborate background "continuous" LeetCode sync (make it manual/daily with clear consent).
