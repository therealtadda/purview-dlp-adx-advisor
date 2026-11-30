# Build notes: ADX edition

The historical prompts for building a custom Python MCP server are retired.
Do not rebuild the custom Graph, audit, PowerShell, user-context, or ADX MCP
tools. The active design is described in [the plan](plan.md).

1. A tenant operator follows [the ADX runbook](adx.md) to publish weekly
   privacy-reviewed aggregates. No provisioning or publishing is done by the
   assistant.
2. Verify an isolated, read-only identity and the official Azure MCP Server in
   a lab before configuring the client. Never assume prompts restrict access.
3. Use [the aggregate reader query](../ops/adx/read-weekly.kql) and evaluate
   missing, disabled, stale, partial, denied, and zero coverage separately.
   Never paste raw records, tenant identifiers, or secrets into chat or git.
4. Policy validation and simulation-first deployment remain future work; the
   placeholder Python module does not validate policies. Any implementation
   must follow the plan's policy review and protected promotion requirements.
