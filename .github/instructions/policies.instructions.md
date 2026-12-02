---
applyTo: "policies/**,evidence/**,promotions/**"
---
- Policy files never contain a mode field. The pipeline decides the mode.
- A SIT catalog is not implemented. Do not add policy files until an approved catalog exists; use only SIT names from that catalog.
- Future policy files must have matching aggregate-only evidence; policy validation is not yet implemented.
- Evidence and promotion files contain aggregates only: no names, UPNs, email addresses, user object IDs, pseudonymous IDs or individual risk levels.
- For risk-based controls, use the Adaptive Protection insider risk level condition. Never list individual users.
