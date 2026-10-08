# Audit
This document logs security and performance audits.

## Performance Audits
- **Initial Build**: Checked JSON load times for `problems.json`. Optimization recommended if file grows $>10\text{MB}$.

## Security Audits
- **Faculty Access**: Currently uses hardcoded credentials in `InstitutionalRouteGate.jsx`. 
- **Recommendation**: Transition to Supabase Auth roles.
