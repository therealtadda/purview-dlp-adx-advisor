## Summary

<!-- Describe the change. -->

## Security and privacy checklist

- [ ] The MCP server remains read-only; no Microsoft 365, Entra ID, Purview, SharePoint, or Exchange data is created, changed, or deleted.
- [ ] Microsoft Graph calls use only `mcp-server/src/purview_dlp_advisor/graph/client.py` and its allowlist; any allowlist change has a matching test and is noted here.
- [ ] PowerShell runs only through the allowlisted read-only bridge; no write, change, enable, disable, start, stop, or invoke cmdlets are routed through it.
- [ ] DLP policy changes are confined to `deploy/` and `.github/workflows/`; new policies use `TestWithoutNotifications`, and only the protected promotion workflow can enable enforcement.
- [ ] No secrets, tokens, certificates, tenant identifiers, real user names, or real tenant data are included in code, tests, fixtures, logs, or documentation.
- [ ] Text from Microsoft 365 is treated as untrusted and wrapped with `privacy.untrusted.wrap_untrusted` before it is returned.
- [ ] Outputs are aggregate by default; case-mode lookups are disabled by default, require a case reference and purpose, are logged before fetching, and user-level results are not written to repository files.
- [ ] No Insider Risk Management user data is read; risk-based DLP uses the Adaptive Protection condition in DLP rules.
- [ ] Scripts in `ops/inventory/` remain administrator-run and are not invoked by the MCP server.

## Validation

<!-- List tests and checks run, or explain why they were not run. -->
