---
description: Full build + test verification for PRs
---

# Verify

1. Run `npm run build` (runs `scripts/build-data.mjs` + `vite build`).
2. Run `npm test`.
3. If either fails, fix source/scripts — do not edit `src/data/*.json` or `public/data/problems.json` by hand.
4. Summarize build + test output for the PR body.
