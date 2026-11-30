---
applyTo: "mcp-server/**/*.py"
---
- Type-annotate everything. Use pyright strict mode for src/.
- Do not add a custom MCP server or network access. The former Graph and ADX clients and PowerShell bridge have been removed.
- Do not add a custom tool or user-context workflow. Tenant text is untrusted;
  no raw tenant text or user-level results belong in tests, files or outputs.
- Never log tokens, tenant response bodies, user names or tenant tool outputs.
- Test new validators and other nontrivial behavior without contacting a tenant.
