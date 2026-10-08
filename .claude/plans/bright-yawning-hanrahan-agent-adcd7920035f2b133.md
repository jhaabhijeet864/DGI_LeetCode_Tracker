# Project Structure Upgrade & CI/CD Implementation Plan

This plan outlines the structural reorganization of the LeetCode Tracker project, the implementation of GitHub Actions for CI/CD, and the establishment of a comprehensive documentation architecture.

## 1. CI/CD Implementation (.github/workflows)

We will implement a set of automated workflows to improve PR quality and repository management.

### Workflows to be created:
- `.github/workflows/pr-labeler.yml`:
    - **Trigger**: Pull Request opened/synchronized.
    - **Logic**: 
        - `src/**` -> `frontend`
        - `supabase/**` -> `backend`
        - `*.md` -> `documentation`
- `.github/workflows/issue-labeler.yml`:
    - **Trigger**: Issue created.
    - **Logic**:
        - Keywords "bug", "crash", "error" -> `bug`
        - Keywords "feature", "add", "enhance" -> `enhancement`
- `.github/workflows/pr-review-agent.yml`:
    - **Trigger**: Pull Request opened/synchronized.
    - **Logic**: Run `npm run lint` (if applicable) and `npm run test`. Post a summary comment to the PR highlighting results and a "mock" AI review of the changes.
- `.github/workflows/standard-checks.yml`:
    - **Trigger**: Every PR.
    - **Logic**: Run `npm run build` to ensure Vite compilation succeeds.

## 2. Documentation Architecture

### docs/ folder (Root)
- `docs/ARCHITECTURE.md`: Technical stack, data pipeline flow (CSV -> JSON), and Supabase schema overview.
- `docs/ROADMAP.md`: Future features (e.g., cloud sync, advanced analytics).
- `docs/DESIGN.md`: UI/UX principles, glassmorphism specs, HSL color palette.
- `docs/ARCHIVE.md`: History of deprecated features or abandoned design paths.
- `docs/AUDIT.md`: Logs of performance audits (Lighthouse) and security checks.

### Root Documentation
- `CONTRIBUTING.md`: Guide on how to add new company data, code style, and PR process.
- `CODE_OF_CONDUCT.md`: Standards for community interaction.
- `CHANGELOG.md`: Semantic versioning history.
- `GEMINI.md`: Prompting guidelines for using LLMs with this specific codebase.
- `AGENTS.md`: Registry of autonomous agents used for maintenance or development.
- `LICENSE`: MIT License.

## 3. Structural Improvements

### Root Cleanup & Renaming
- **Folder Renaming**: Rename `leetcode-company-wise-problems/` -> `resources/company-problems/`.
- **Root Organization**: Keep `index.html` and `vite.config.js` in root as per Vite defaults.
- **Module Context**: 
    - Create `src/README.md`: Explain React component structure and state management.
    - Create `supabase/README.md`: Explain migration process and DB schema.

### .planning Upgrade
The current `.planning` folder contains many standalone plan files.
**Proposed Organization**:
- `.planning/active/`: Current ongoing feature plans.
- `.planning/completed/`: Archived plans for finished features.
- `.planning/core/`: `PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md`, `STATE.md`.

## 4. README Update

Update `README.md` to:
- Reflect the new `resources/` folder.
- Link to the `docs/` directory.
- Add a "Contributing" section linking to `CONTRIBUTING.md`.
- Update the project structure diagram.

## Implementation Sequence

1. **Documentation & Structure (Low Risk)**:
    - Create `docs/` and root MD files.
    - Rename `leetcode-company-wise-problems/` -> `resources/company-problems/`.
    - Update `scripts/build-data.mjs` to reflect the new data path.
    - Add module `README.md` files.
    - Reorganize `.planning/`.
2. **CI/CD Setup (Medium Risk)**:
    - Implement `.github/workflows/` YAML files.
    - Verify workflow triggers via test PRs.
3. **Final Polish**:
    - Comprehensive `README.md` update.
    - Final verification of all links and paths.

### Critical Files for Implementation
- `scripts/build-data.mjs` (Update path to data source)
- `README.md`
- `.github/workflows/*.yml`
- `package.json` (Ensure build/test scripts are robust for CI)
