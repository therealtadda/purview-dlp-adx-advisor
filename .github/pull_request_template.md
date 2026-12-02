## Summary

<!-- Describe the change. -->

## Security and privacy checklist

- [ ] The advisor remains read-only; effective access restrictions are verified independently of MCP tool annotations, and no Microsoft 365, Entra ID, Purview, SharePoint, or Exchange data is created, changed, or deleted.
- [ ] No custom Microsoft Graph client or custom MCP runtime is introduced.
- [ ] No PowerShell bridge is introduced or routed through the Microsoft MCP server.
- [ ] No policy deployment or promotion is implemented; any future implementation confines DLP policy changes to `deploy/` and `.github/workflows/`, creates policies with `TestWithoutNotifications`, and reserves enforcement for a protected promotion workflow.
- [ ] No secrets, tokens, certificates, tenant identifiers, real user names, or real tenant data are included in code, tests, fixtures, logs, or documentation.
- [ ] Text from Microsoft 365 is treated as untrusted and is not included in aggregate outputs.
- [ ] Outputs remain aggregate-only; no user-level or case-mode lookup is introduced, and user-level results are not written to repository files.
- [ ] No Insider Risk Management user data is read; risk-based DLP uses the Adaptive Protection condition in DLP rules.
- [ ] Any future scripts in `ops/inventory/` remain administrator-run and are not invoked by the MCP server.

## Validation

<!-- List tests and checks run, or explain why they were not run. -->
