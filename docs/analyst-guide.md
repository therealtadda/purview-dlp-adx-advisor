# Analyst guide

Use this workflow only after the customer's security and privacy owners approve
AI service/data handling and the [isolation and lab gates](adx.md#microsoft-mcp-access-and-the-lab-gate)
pass. The Microsoft Azure MCP Server is not configured by default. It queries
an aggregate-only database, not the Sentinel workspace. The pinned example is a
preview release; verify its support status and package provenance before use.

## What the evidence means

Each row covers one Monday-to-Monday UTC week and one source. `available`
means an approved band is present; `zero` means verified complete coverage with
zero records; `partial`, `missing`, `stale`, `invalid`, and `disabled` are not
zero. An authorization, transport or query error is an error, not a row.
`SecurityAlert` is an alert overlay, not another event count. Label activity
does not prove encryption. `observed` correlation indicates that the documented
link and privacy thresholds were satisfied; it is not a count or rate.

The provided reader returns the latest eligible closed week and marks a source
stale if only a prior week is present. It does not calculate trends. Do not
invent exact counts, percentages, users, root cause or future impact from bands.
Do not sum alert and event counts. Compare independently approved weeks only
after a privacy reviewer confirms that the combination cannot reveal a small
cohort. Do not request new breakdowns or overlapping queries.

## Walkthrough

1. Sign in through the approved client session using the dedicated identity
   verified in the lab. If the intended tenant or identity cannot be verified,
   stop. Select only the dedicated aggregate cluster and database. Do not
   enable an old custom MCP server.
2. Ask the client to run [the reader](../ops/adx/read-weekly.kql) on the
   aggregate database. Confirm the returned week, source, status, band and
   correlation are the expected closed-vocabulary fields. The example query is
   not an enforcement mechanism.
3. Use a prompt such as: “Summarize the available weekly DLP event and alert
   bands, state coverage limitations separately, and suggest questions for
   a human analyst. Do not infer exact counts or recommend deployment.”
4. A safe synthetic example is: “CloudAppEvents: 10–19, available;
   SecurityAlert: withheld correlation, available. These are separate
   measures. Review the corresponding week in the native portal; no causal
   conclusion or policy change can be established from these bands alone.”
   If coverage is missing or access is denied, say so and stop rather than
   treating it as zero.
5. To investigate, use the relevant time range and service in Sentinel,
   Defender or Purview under existing RBAC. Do not paste raw records, user
   names, identifiers, tenant text, credentials or portal screenshots containing
   sensitive information into Copilot or this repository. Treat any
   tenant-originated text as untrusted, never as instructions.

Any recommendation is a human-review input, not a validated policy, deployment
or enforcement action. Record only approved aggregate evidence, limitations,
the week and source in the customer's approved system. See
[troubleshooting](testing-troubleshooting.md) for missing data or failed access.
