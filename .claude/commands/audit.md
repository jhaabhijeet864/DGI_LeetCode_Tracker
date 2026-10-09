---
description: Log perf/security audit to docs/AUDIT.md
---

# Audit

1. Run `npm run build` and note bundle size in `dist/`.
2. Run Lighthouse on the production preview and `npm test`.
3. Append a dated entry to `docs/AUDIT.md` with build size, test result, and any security notes (no secrets).
