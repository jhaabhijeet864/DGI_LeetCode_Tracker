# Architecture
This document describes the technical architecture of the LeetCode Tracker & Institutional Academic Portal.

## System Overview
The system is a React-based web application that processes massive amounts of company-specific DSA problem data and provides a tracking interface for students and faculty.

## Technical Stack
- **Frontend**: React 18, Vite 5
- **Styling**: Custom CSS Design System
- **Data Visualization**: Recharts
- **Backend/DB**: Supabase (PostgreSQL)
- **Build Pipeline**: Custom Node.js scripts for CSV to JSON conversion.

## Data Flow
1. **Ingestion**: CSV files in `resources/company-problems/` $\rightarrow$ `scripts/build-data.mjs`.
2. **Processing**: Data is slugified, categorized, and aggregated into `companies.json` and `problems.json`.
3. **Consumption**: React components load metadata from `src/data` and heavy datasets from `public/data`.
