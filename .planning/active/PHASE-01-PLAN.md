# Phase 1 Plan: Repo Hygiene, Security Remediation & CI/CD + Gemini PR Review Agent

## Objective
Fix repository security hygiene, make CI checks run on both `push` (`master`/`main`) and `pull_request` with the full test suite, fix broken PR/Issue labeler workflows, and replace the stub `pr-review-agent.yml` with a real Google Gemini-powered PR Review Agent.

## Tasks
1. **Untrack Leaked / Temp Files & Update `.gitignore`**:
   - `git rm -r --cached supabase/.temp supabase/.branches scratch` and remove `src/data/problems.json` duplicate if tracked.
   - Update `.gitignore` to exclude `supabase/.temp/`, `supabase/.branches/`, `scratch/`, `*.pdf`, `*.docx`, `PROJECT_REPORT.md`, `docs/REPORT.md`, `docs/screenshots/`, `public/screenshots/`, and temporary conversion scripts.
2. **Scrub Plaintext Credentials & Fix `README.md`**:
   - Remove hardcoded faculty passwords from `README.md` and document environment-configured institutional access + unlocked AIML student onboarding.
   - Fix the git clone URL in `README.md` to `https://github.com/jhaabhijeet864/DGI_LeetCode_Tracker.git`.
3. **Upgrade `package.json` Test Script & `.github/workflows/ci-checks.yml`**:
   - Include `scripts/tests/run-all-tests.mjs` in `npm test`.
   - Trigger `ci-checks.yml` on `push: branches: [ master, main ]` and `pull_request: branches: [ master, main ]`.
   - Run `npm test` and `npm run build` in `ci-checks.yml`.
4. **Fix `.github/workflows/pr-labeler.yml` & `.github/workflows/issue-labeler.yml`**:
   - Create `.github/labeler.yml` for `actions/labeler@v5`.
   - Add explicit `permissions` (`contents: read`, `pull-requests: write`, `issues: write`) and `await` async GitHub REST calls.
5. **Build Real Google Gemini PR Review Agent (`.github/workflows/pr-review-agent.yml`)**:
   - Run `npm test` and `npm run build` and capture outcomes.
   - Extract the PR diff (excluding large generated JSON files and lockfiles) and invoke the Gemini API (`gemini-2.5-flash`) using `secrets.GEMINI_API_KEY` when configured, posting/updating a rich review comment on the PR.

## Verification Plan
- Run `npm test` and `npm run build` locally and verify exit code `0`.
- Validate YAML syntax and required files (`.github/labeler.yml`, `.github/workflows/*.yml`) via automated tests.
- **Automated Security Check**:
  - **Security Scanner**: Scan newly created/updated files if scanner is active.
  - **Security Audit**: Verify no hardcoded secrets or tokens exist in `.github/workflows/`, `README.md`, or tracked files, and document in the security audit walkthrough.
