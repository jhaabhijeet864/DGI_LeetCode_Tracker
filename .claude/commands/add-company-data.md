---
description: Add or update company CSV data and rebuild indexes
---

# Add company data

1. Create folder `resources/company-problems/<Company>/` with the 5 CSVs (`1. Thirty Days.csv` … `5. All.csv`), header row required.
2. If logo/category is wrong, update `DOMAIN_MAP` / `CATEGORY_RULES` in `scripts/build-data.mjs`.
3. Run `npm run build:data` and verify counts in `src/data/companies.json` + `public/data/problems.json`.
4. Run `npm run build` to confirm Vite still compiles. Never hand-edit generated JSON.
