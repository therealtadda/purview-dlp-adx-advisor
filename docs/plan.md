# Purview DLP advisor: ADX POC design

## Status and scope

This is a proof of concept, not a production deployment. Microsoft's Azure MCP
Server queries a dedicated Azure Data Explorer (ADX) database containing only
privacy-reviewed weekly aggregates. An authorized tenant operator prepares and
publishes aggregates separately; raw investigation remains in the native
Sentinel, Defender, and Purview portals under existing RBAC.

The MCP configuration is inactive until the isolation and functional lab gates
in [the operator runbook](adx.md) pass. Manual aggregate ingestion described
there is a proposed low-volume lab procedure, not a validated production
pipeline. No tenant validation is implied by the presence of these files.

## Data flow and trust boundary

```text
Sentinel sources -- operator-run fixed aggregate queries --> privacy review
             --> separate manual publisher --> aggregate-only ADX database
             --> Microsoft Azure MCP Server --> advanced analyst / Copilot
Native Sentinel, Defender, Purview portals --> authorized raw investigation
```

The source workspace and publisher are not accessible to the MCP identity.
The Microsoft server accepts arbitrary KQL and parameters: read-only mode,
example queries, and prompts are not security controls. A dedicated identity
with effective Database Viewer access only to the aggregate database, the
database contents, and validated network/credential isolation form the
boundary. No raw staging, external tables, cross-database functions or sensitive
metadata belong in the database. Test inherited access and every credential
available to the client before enabling it.

## Capabilities and limitations

| Area | POC capability |
|---|---|
| DLP evidence | Weekly CloudAppEvents rule-match bands after source verification. |
| Labels | Weekly MicrosoftPurviewInformationProtection activity bands; contextual, not a count of encrypted files. |
| Alerts | Separate Purview SecurityAlert bands; verified source allowlist and validated CloudAppEvents correlation only. |
| DataSecurityEvents | Disabled by default; only separately approved, already-aggregated input. No raw query. |
| Publication | Operator-controlled; no automated ingestion or guaranteed exactly-once delivery. |
| Analysis | Aggregates and coverage/freshness states; no exact small counts, tenant text, identifiers or raw fallback. |
| Portal investigation | Authorized users investigate raw records in native portals, not through this advisor. |
| Audit, Activity/Content Explorer, Graph, case mode | The former custom MCP tools are removed. These workflows are portal-only unless separately validated. |
| Policy checks and deployment | Placeholders only: no policy validation, automated deployment or promotion is implemented. |

Never read or publish Insider Risk Management user data. The advisor does not
change Microsoft 365, Entra ID, Purview, SharePoint or Exchange. A potential
recommendation is not an approved policy change.

## Evidence contract and safeguards

The `AdvisorWeeklyEvidenceV1` table has `WeekStart`, `Source`, `Coverage`,
`Volume`, and `Correlation` columns; see [the operator runbook](adx.md) for
types, values, and the publication procedure. Weeks are non-overlapping UTC
weeks, with one sealed row per source and week. Partial coverage is not zero.
An authorized operator validates source availability, alert provenance,
deduplication and correlation, and considers whether releases could identify
small cohorts or be reconstructed by combining outputs. If the review fails,
do not publish a positive band. Do not mix alert totals with event totals.

DataSecurityEvents remains off unless its already-aggregated input and privacy
controls are separately approved. No source raw data, identifiers, tenant text,
secrets or tenant configuration belongs in this repository or Copilot chat.

## POC roles and acceptance

- **Tenant administrator:** approves the lab, creates the isolated resources,
  reviews effective permissions, retention, cost and eventual cleanup.
- **Source operator and separate publisher:** validate coverage, run queries
  inside the authorized source workspace, review release rows, and perform
  controlled manual ingestion under a separate identity.
- **Analyst:** reads only the aggregate database after the isolation gate and
  performs any raw investigation in native portals under their own RBAC.
- **Customer privacy and security owners:** approve data handling, AI service
  use, permitted disclosures, and the POC results.

Before customer use, demonstrate synthetic and controlled lab end-to-end
publication, reader behavior, and denial of raw, cross-database and write
access. Agree licensing, network, costs, retention, alert-tuning change control,
and teardown with the customer. See [analyst guidance](analyst-guide.md),
[testing and troubleshooting](testing-troubleshooting.md), and
[public release readiness](public-release.md).

## References

- [Microsoft Azure MCP Server for ADX](https://learn.microsoft.com/en-us/azure/developer/azure-mcp-server/tools/azure-data-explorer)
- [Sentinel DLP correlation](https://learn.microsoft.com/en-us/defender-xdr/dlp-investigate-alerts-sentinel)
- [Defender DLP alert tuning](https://learn.microsoft.com/en-us/defender-xdr/dlp-investigate-alerts-defender)
