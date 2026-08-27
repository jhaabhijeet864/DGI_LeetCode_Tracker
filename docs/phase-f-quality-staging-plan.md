# Phase F: Quality, Security, and Staging Readiness Plan

## 1. Scope and Explicit Non-Goals
**Scope:**
- Comprehensive QA, security auditing, and staging deployment validation for DinoCode before beta launch.
- End-to-end testing of product flows, payments, offline support, and practice loops.
- Setting up staging environments for Supabase and Razorpay.
- Defining analytics and exit criteria.

**Non-Goals:**
- Adding new product features or UI enhancements.
- Implementing production deployment (this is for staging only).
- Performance load testing beyond standard usage limits.
- Writing unit/integration test code (this phase focuses on test matrices and manual/staging QA).

## 2. Product-Flow Test Matrix
| Flow | Test Scenario | Expected Outcome |
|------|---------------|------------------|
| Auth | Sign up new user via email/password | Account created, welcome email sent, redirect to dashboard |
| Auth | Login with valid credentials | Success, session persisted, redirect to dashboard |
| Auth | Login with invalid credentials | Appropriate error message shown |
| Onboarding | Complete initial preferences | Preferences saved to DB, UI updates to reflect choices |
| Content | Browse problem lists | Problems load correctly, filtering/sorting works |
| Content | View specific problem details | Problem description, constraints, and hints render properly |

## 3. Practice-Loop and Spaced-Repetition Test Matrix
| Scenario | Steps to Reproduce | Expected Behavior |
|----------|--------------------|-------------------|
| Mark problem as completed | Open problem, click "Mark Done" | Status updates to completed, next review date calculated |
| Spaced-repetition algorithm | Complete problem, check review date in DB | Date matches FSRS/SM-2 expected interval based on difficulty |
| Daily review queue | Log in on day with due reviews | Dashboard shows correct number of due problems |
| Overdue reviews | Leave problems unreviewed for 5 days | Queue prioritizes overdue problems without breaking |
| Reset progress | Click "Reset" on a completed problem | Progress cleared, removed from review queue |

## 4. Offline Queue, Dead-Letter, Account-Switching, and Multi-Tab Test Matrix
| Category | Test Scenario | Expected Outcome |
|----------|---------------|------------------|
| Offline | Mark problem done without internet | Action queued locally, UI shows "offline/syncing" state |
| Offline Sync | Reconnect to internet | Queue processes, DB updates, UI shows "synced" |
| Dead-Letter | Queue fails to sync 3 times (e.g., server error) | Action moved to dead-letter queue, user prompted to retry/discard |
| Account Switch | Log out User A, Log in User B offline | Local storage cleared/segregated, User B sees only their data |
| Multi-Tab | Open app in Tab 1 and Tab 2, update in Tab 1 | Tab 2 receives real-time update via Supabase subscription/BroadcastChannel |

## 5. Razorpay Test-Mode Payment and Entitlement Test Matrix
| Scenario | Steps | Expected Outcome |
|----------|-------|------------------|
| Successful Checkout | Initiate Pro plan purchase, use test card (success) | Payment success, webhook fired, user granted Pro status immediately |
| Failed Checkout | Initiate purchase, use test card (failure) | Payment fails, error shown, no entitlement granted |
| Webhook Delay/Retry | Simulate delayed webhook delivery | UI polls or updates upon webhook receipt, eventual consistency |
| Subscription Cancel | Cancel active test subscription | Status updates to canceled, access retained until billing cycle ends |
| Upgrade/Downgrade | Switch from monthly to annual plan | Proration applied (if applicable), new plan reflected |

## 6. Security Checklist
- [ ] **Row Level Security (RLS):** All tables have RLS enabled. Policies restrict `INSERT`/`UPDATE`/`DELETE` to authenticated users who own the data.
- [ ] **Edge Functions:** CORS configured correctly. Functions validate user session/JWT before processing.
- [ ] **Webhook Signature Verification:** Razorpay webhook endpoint verifies `x-razorpay-signature` using the webhook secret. Raw body is parsed correctly.
- [ ] **Secrets Management:** No secrets hardcoded in Edge Functions. All keys stored in Supabase Vault / Edge Secrets.
- [ ] **Frontend Env Vars:** Only `NEXT_PUBLIC_` or `VITE_` prefixed variables (like anon key, public project URL) are exposed. No secret keys in client bundle.

## 7. Separate Supabase Staging and Razorpay Test-Mode Deployment Runbook
1. **Supabase Staging:**
   - Create new Supabase project `dinocode-staging`.
   - Run `supabase link --project-ref <staging-ref>`.
   - Apply migrations: `supabase db push`.
   - Set up Edge Function secrets: `supabase secrets set --env-file .env.staging`.
   - Deploy functions: `supabase functions deploy`.
2. **Razorpay Staging:**
   - Generate test mode API keys in Razorpay Dashboard.
   - Configure staging webhook URL to point to staging Edge Function.
   - Add webhook secret to Supabase staging secrets.
3. **Frontend Staging:**
   - Deploy frontend to Vercel/Netlify staging environment.
   - Set environment variables to point to `dinocode-staging` and Razorpay test mode.

## 8. Analytics Event Taxonomy and First-Beta Metrics
**Event Taxonomy:**
- `user_signup`: `method` (email, google)
- `payment_initiated`: `plan` (monthly, annual)
- `payment_success`: `plan`, `amount`
- `problem_attempted`: `problem_id`, `difficulty`
- `problem_completed`: `problem_id`, `time_spent`
- `offline_sync_completed`: `queue_length`

**First-Beta Metrics:**
- **Activation Rate:** % of signups who complete at least one problem.
- **Conversion Rate:** % of active users who attempt payment.
- **Retention (D1/D7):** % of users returning after 1 and 7 days.
- **Error Rate:** Count of dead-letter queue failures per 1,000 actions.

## 9. Mobile, Accessibility, Loading, Empty, Error, and Recovery QA Checklist
- [ ] **Mobile:** UI is responsive. No horizontal scrolling on mobile. Touch targets are at least 44x44px.
- [ ] **Accessibility:** Keyboard navigation works for all interactive elements. ARIA labels present on icon buttons. Contrast ratio meets WCAG AA.
- [ ] **Loading States:** Skeletons or spinners shown during data fetching. No layout shift upon load.
- [ ] **Empty States:** Dashboard, review queue, and problem lists have friendly empty state graphics/copy.
- [ ] **Error States:** Toast notifications or inline errors for failed API calls.
- [ ] **Recovery:** "Retry" buttons available on network failure. Graceful degradation when offline.

## 10. Bug-Severity Definitions
- **Blocker:** System is unusable, data loss occurs, or payments fail completely. Must fix immediately.
- **Critical:** Core feature (auth, practice loop, sync) is broken for a significant portion of users, with no workaround.
- **High:** Important feature is broken, but a workaround exists. Fix in next priority patch.
- **Medium:** Minor feature broken, UI glitch affecting usability, or edge case failure.
- **Low:** Cosmetic issues, typos, or minor annoyances that don't affect core flows.

## 11. Release-Candidate Checklist
- [ ] All P0 (Blocker/Critical) bugs resolved.
- [ ] Staging deployment completed and matches production architecture.
- [ ] End-to-end regression test suite passed on staging.
- [ ] Performance audit (Lighthouse) scores > 80.
- [ ] Database backups configured and tested.
- [ ] Monitoring and error tracking (e.g., Sentry) initialized and verifying alerts.

## 12. Exact Phase F Exit Criteria Before Beta Launch
1. **QA Approval:** 100% pass rate on Product-Flow and Payment test matrices in the staging environment.
2. **Security Sign-off:** Security checklist fully verified, RLS policies tested against unauthorized access.
3. **Zero Blockers/Criticals:** No known open bugs of Blocker or Critical severity.
4. **Offline Resilience:** Verified zero data loss during multi-tab offline/online transitions.
5. **Analytics Validated:** Staging events successfully appearing in analytics dashboard.
6. **Infrastructure Ready:** Production environment provisioned, mirror of staging, awaiting DNS cutover.
