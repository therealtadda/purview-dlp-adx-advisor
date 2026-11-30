# Purview DLP advisor — ADX edition

> **Experimental proof of concept — not production-ready.**
> Validation is limited to synthetic KQL fixtures in a local Kusto emulator,
> offline Python checks, a fresh public PyPI dependency install, and local
> Node LTS checks. No tenant validation has been performed. Hosted CI and
> cross-platform portability remain unverified.

Tenant identity/RBAC isolation, denial of raw and write access, live connector
coverage, alert provenance/correlation, privacy suitability, and end-to-end
aggregate publication/recovery are **not yet validated**. Do not enable MCP or
use customer data until the separately approved lab gates pass. Policy
validation, automated deployment/promotion, and production ingestion are not
implemented. See the [validation record](docs/testing-troubleshooting.md) for
what actually passed and [the lab gate](docs/adx.md#microsoft-mcp-access-and-the-lab-gate)
for what remains.

This edition uses Microsoft's Azure MCP Server to read privacy-reviewed weekly
aggregates from a dedicated Azure Data Explorer database. It no longer starts or
ships a custom MCP server. The Microsoft server is **not configured or enabled
by this repository**: an operator must first validate the identity and access
boundary in a lab. See the [operator runbook](docs/adx.md).

The proposed aggregate evidence covers CloudAppEvents DLP matches,
MicrosoftPurviewInformationProtection label activity, and a separate Purview
SecurityAlert overlay that requires tenant validation. DataSecurityEvents is off by
default and may only be supplied as an approved aggregate. Raw investigation
stays in Sentinel, Defender, or Purview under existing RBAC; never put raw tenant
data in Copilot or this repository.

The official MCP server accepts arbitrary KQL. Read-only mode, prompts, and the
example query are not access controls. The dedicated MCP identity must have
Database Viewer only on an aggregate-only database and no access to raw sources,
other databases, or write operations. Verify effective permissions, including
inherited grants, before enabling it. Only an authorized operator publishes
aggregates; this repository does not automatically provision or ingest data.

The former Graph audit and Purview PowerShell MCP workflows are removed.
Purview audit and Activity/Content Explorer remain portal-only unless an
appropriate Microsoft-provided alternative is independently validated. This is
not feature parity. No user-level or case-mode MCP lookup is supported.

The policy-as-code and deployment folders remain scaffolding, not production
validators or deployment implementations. See [the plan](docs/plan.md) for the
design and [build notes](docs/build-prompts.md) for current scope.

Start with the [manual lab publication procedure](docs/publication.md), then
the [analyst walkthrough](docs/analyst-guide.md) and
[functional tests and troubleshooting](docs/testing-troubleshooting.md).
The manual ingestion path and tenant isolation are **not yet validated**.
[Public-release readiness](docs/public-release.md) requires separate approval.
