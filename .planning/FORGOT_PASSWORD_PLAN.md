# 🔐 Forgot Password & OTP Password Reset Workflow Plan — DGI LeetCode Tracker

## Executive Summary
This document outlines the step-by-step architecture for the **Forgot Password & OTP Recovery Workflow** integrated into `AuthModal.jsx` and `AuthContext.jsx`.

---

## 🎯 3-Step Password Reset State Machine

```
[Sign In Screen] --(Clicks "Forgot Password?")--> [Step 1: Email Request]
                                                           |
                                                (Sends OTP Code via Supabase/Email)
                                                           v
                                              [Step 2: 6-Digit OTP Verification]
                                                           |
                                                (Verifies OTP Token)
                                                           v
                                              [Step 3: New Password & Confirm]
                                                           |
                                                (Updates DB & Logs In User)
                                                           v
                                                    [Dashboard Unlocked]
```

---

## 🛠️ Step-by-Step Execution Plan

- [x] **Step 1**: Write `.planning/FORGOT_PASSWORD_PLAN.md`.
- [ ] **Step 2**: Update `AuthContext.jsx` with methods:
  - `sendPasswordResetOTP(email)`
  - `verifyPasswordResetOTP(email, code)`
  - `updatePassword(newPassword)`
- [ ] **Step 3**: Update `AuthModal.jsx` to render the 3-step OTP password reset UI screens with smooth transitions.
- [ ] **Step 4**: Run production build verification (`npm run build`).
- [ ] **Step 5**: Commit and push changes to GitHub and Vercel.
