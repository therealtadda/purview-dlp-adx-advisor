# ADX edition: operator runbook

The advisor reads **weekly aggregates only** through Microsoft's Azure MCP
Server after the isolation gate below. Analysts use the native
Microsoft Sentinel, Defender, or Purview portals for raw investigation under
their existing RBAC. The advisor does not return drill-down IDs, per-record
links, payloads, or text. Match the week and service in the native portal;
never paste portal data into Copilot or the repository. The former custom Graph,
audit and Purview MCP tools have been removed; those workflows remain in the
native portals. ADX does not become an audit/raw fallback.

Start with the [manual publication procedure](publication.md), which is a
proposed lab-only workflow and has not been validated in a tenant. See the
[analyst guide](analyst-guide.md) and [testing and troubleshooting guide](testing-troubleshooting.md).

## Dedicated publication boundary

1. A tenant operator arranges a dedicated public Azure ADX cluster and dedicated
   single-tenant **aggregate-only** database. Use the `https://<cluster>.<region>.kusto.windows.net`
   query endpoint, not an ingestion URL, alias, or Log Analytics endpoint.
   The environment's normal Azure network restrictions still apply. Keep raw
   sources, staging, update policies, cross-database functions, and external
   tables out of this database. Never grant the advisor access to the publisher,
   source workspace, broader cluster, or any other database via its ADX identity.
2. Use different principals for publisher and reader. Grant the dedicated
   single-tenant MCP identity only **Database Viewer** on the aggregate
   database. Inspect effective inherited grants and every credential available
   to the Microsoft server's credential chain; do not run it in a session with
   a broader signed-in identity. Only the operator's separately approved
   mechanism writes the table. This repo does not automatically provision or ingest.
3. Operator-owned destination table and column contract (order shown):

   | Table | Columns |
   |---|---|
   | `AdvisorWeeklyEvidenceV1` | `WeekStart:datetime`, `Source:string`, `Coverage:string`, `Volume:string`, `Correlation:string` |

   `WeekStart` is Monday 00:00 UTC. Publish one immutable row per source and
   week; enforce uniqueness outside ADX before release. Allowed sources are
   `CloudAppEvents`, `MicrosoftPurviewInformationProtection`, `SecurityAlert`,
   and optionally `DataSecurityEvents`. `Coverage=partial` requires empty
   `Volume` and `Correlation`; `complete` requires `Volume` in `zero`,
   `suppressed`, `10-19`, `20-49`, `50-99`, `100+`. Use `not_applicable`
   as correlation except on `SecurityAlert`, where `unverified`, `withheld`
   and `observed` are valid. Do not copy intermediate query output, precise
   times, identifiers, dynamic objects, titles, label names, or free text.
4. Publish disjoint weeks by Wednesday 00:00 UTC after verifying coverage from
   connector health and a controlled match, not by inferring health from
   nonempty rows. Missing connector/allowlist/permissions or incomplete
   workloads must not produce zero. Use `partial` when contacted but incomplete,
   or omit the feed when absent; publish no positive band for partial data.
   Review scope, join keys, and deduplication (including ties and retries)
   before declaring coverage complete. Prevent overlap, amendments, supplemental
   breakdowns and differencing releases. Apply tenant privacy review for
   concentrated cohorts (10 records need not be 10 people); if unsafe, withhold
   the entire source week (`partial`) rather than accessing user identifiers.
   Never publish multiple versions of the same source/week or sum the different
   feed measures. Restrict retention and monitor for schema/coverage changes.

## Microsoft MCP access and the lab gate

The official [Azure MCP Server ADX tool](https://learn.microsoft.com/en-us/azure/developer/azure-mcp-server/tools/azure-data-explorer)
accepts arbitrary KQL, cluster and database parameters. Neither an example query,
read-only mode, nor Copilot instructions can limit reads to the aggregate table.
The reader identity's **effective** permissions and the contents of the
aggregate-only database are the boundary. Do not configure or use the server
until an authorized operator validates all of the following with synthetic
canaries and a dedicated lab identity:

1. The effective signed-in identity and tenant are the dedicated intended
   identity. It can read the aggregate database and nothing else; no inherited
   workspace, cluster, subscription, directory or alternate credential grants
   expose raw data. The database contains no raw staging, external tables,
   cross-database functions or sensitive metadata.
2. Attempts to query a raw source, another database and a cross-database
   reference fail. Attempts to write, ingest, alter and invoke management
   operations fail. Test permissions as well as exposed tools; do not use
   `--read-only` as a substitute for RBAC. If any test succeeds, stop.
3. Use a client supporting a user-managed stdio MCP. After approval, an operator
   installs and pins a reviewed Microsoft Azure MCP Server version, then adapts
   the **inactive** [Windows example](../config/azure-mcp.example.json) to
   the client's supported configuration format. It starts the preview version
   `4.0.0-beta.9` with `--tool kusto_query --read-only --disable-proxy-tools`
   and exposes only the Kusto query tool. This version's stdio initialization
   and tool listing were checked without signing in. Check the installed
   version's help and tool list because preview options may change. Use `npx`
   instead of `npx.cmd` on non-Windows systems. Do not enable broader tools or
   an automatically inherited shared credential. The repository deliberately
   contains no active MCP configuration or credentials.
4. In the approved client, use [read-weekly.kql](../ops/adx/read-weekly.kql)
   with the dedicated cluster and database. It emits closed-vocabulary source,
   UTC week, state, band, and correlation fields only; it is a convenience,
   not an enforcement mechanism. Turn on the optional source in the query only
   after separate approval. Query failures such as denied access or unavailable
   database must be reported as such, never converted into empty or zero
   evidence. Do not treat a failed or incomplete query as a valid report.

The former custom tool's fixed query, server-side output validation and
sanitized error handling are gone. Microsoft tool responses are not guaranteed
to match this query's schema or safely handle arbitrary tenant text; only use
the restricted aggregate database, inspect the result before passing it on, and
do not infer quality from missing data. Review Microsoft server updates and
repeat the gate after identity, permissions, server, or schema changes.
The installed version describes `kusto_query` as supporting management
operations despite advertising a read-only annotation. Treat this as an
additional reason to verify RBAC; never rely on the flag or annotation as
proof that management or writes are blocked.
Removing the repository's custom server configuration does not stop a server
already running in a client or remove a separately installed copy. Disable that
old server in the client and restart the session before relying on this
migration; do not terminate shared processes by name.
The Microsoft MCP Server for Enterprise is not assumed to replace Purview audit
or Explorer. No named-user or case-mode MCP workflow is provided.

## Source-side aggregate definitions

In the authorized Sentinel workspace, prefix **one** of the invocations below
with [weekly-functions.kql](../ops/adx/weekly-functions.kql), then submit as one
query. The result is a single aggregate row; review it against the destination
contract before publication. Replace the sample Monday and change readiness
flags to `true` only after local verification. Do not run these source queries
through the MCP server or publish/export the native inputs.

### DLP events

Confirm the exact audited DLP action types and connector schema locally. Start
with `DlpRuleMatch` only if verified; this is a rule-match measure, not all DLP
activity. `TimeGenerated` is the Sentinel event-table timestamp; if your
connector schema differs, confirm the event timestamp in the authorized
workspace and review the adapter before deployment.

```kusto
let week = datetime(2026-01-05);
let ready = false;
let events =
    CloudAppEvents
    | where TimeGenerated >= week and TimeGenerated < week + 7d
    | where ActionType == "DlpRuleMatch"
    | project EventId=ReportId;
event_release(events, "CloudAppEvents", week, ready)
```

### Labels and protection

Use the [Sentinel connector activity reference](https://learn.microsoft.com/en-us/azure/sentinel/microsoft-purview-record-types-activities)
and [table schema](https://learn.microsoft.com/en-us/azure/azure-monitor/reference/tables/microsoftpurviewinformationprotection).
This baseline covers documented label-change and policy-match audit
operations; it counts label activity, **not** files proven encrypted. Add
only documented, locally validated protection operations after privacy review
and before starting a publication series. The table's identifiers, IRM fields,
justifications, objects and actor data are not exported or returned. No
validated cross-source alert key is assumed; this feed is contextual only.

```kusto
let week = datetime(2026-01-05);
let ready = false;
let events =
    MicrosoftPurviewInformationProtection
    | where TimeGenerated >= week and TimeGenerated < week + 7d
    | where Operation in ("SensitivityLabelApplied", "SensitivityLabelUpdated",
                          "SensitivityLabelRemoved", "SensitivityLabelPolicyMatched",
                          "FileSensitivityLabelApplied", "FileSensitivityLabelChanged",
                          "FileSensitivityLabelRemoved")
    | project EventId=Id;
event_release(events, "MicrosoftPurviewInformationProtection", week, ready)
```

### Purview SecurityAlert overlay

Verify Purview provenance with a fresh controlled match in Defender using
**Microsoft Data Loss Prevention** as the service/detection source. Locate the
same alert in Sentinel and record the exact connector-emitted vendor, product
(service), and provider tuple in private operator configuration. Verify that
the tuple excludes unrelated alerts; if a connector multiplexes other products
under the same tuple, do not release until a stable, documented, tenant-verified
service discriminator is available. The empty allowlist below fails closed.
Revalidate after connector changes. Never select by title, alert type alone,
or a substring. `TimeGenerated` assigns alert rows to the week. Verify that
connector copies do not place a single `SystemAlertId` across publication
weeks; if they do, enforce a stable canonical first-seen week across batches
in the source-side publisher before release, never by rewriting sealed weeks.

```kusto
let week = datetime(2026-01-05);
let ready = false;
let link_ready = false;
let approved = datatable(VendorName:string, ProductName:string, ProviderName:string)[];
let alerts =
    SecurityAlert
    | project TimeGenerated, SystemAlertId, VendorName, ProductName, ProviderName,
              AlertType, StartTime, EndTime;
let events =
    CloudAppEvents
    | where TimeGenerated >= week - 7d and TimeGenerated < week + 8d
    | project EventTime=todatetime(RawEventData.CreationTime),
              Cid=tostring(parse_json(tostring(RawEventData.Data)).cid);
alert_release(alerts, events, approved, week, ready, link_ready)
```

The [Microsoft Sentinel DLP guide](https://learn.microsoft.com/en-us/defender-xdr/dlp-investigate-alerts-sentinel)
documents `AlertType` → `RawEventData.Data.cid` with `CreationTime` strictly
between the alert `StartTime` and `EndTime`. The aggregate uses only those
fields from the payload, bounds both connector time and event time, and counts
each alert once despite multiple matching events. Alert volume includes all
approved unique alerts, not only linked alerts. `observed` signals a
validated join with at least 10 linked alerts and 10 others, without revealing
partition counts; `withheld` makes no claim about whether any match exists.
`unverified` means the input coverage, window, or key is unverified.
Leave `link_ready=false` until the controlled match demonstrates the documented
fields, timing, complete CloudAppEvents coverage over the join window, and
stable results under duplicates. Neither labels nor optional events are joined.

### Optional DataSecurityEvents

Off by default. Accept only an externally approved **already-aggregated** row
matching the publication contract, with `Correlation=not_applicable` when
complete. Do not enable until privacy and approval reviewers confirm the
upstream aggregate has adequate disclosure controls and contains no raw
IRM/user data. No source query, raw schema, raw staging, or fallback exists.

## Defender alert tuning: alerts instead of behaviors

Microsoft documents that the built-in DLP alert tuning rule can send DLP
signals to `BehaviorInfo` and `BehaviorEntities` instead of generating alerts
in the incident queue. No advisor automation changes this setting.

1. An authorized Purview operator verifies that the target DLP rule is configured
   to generate alerts. In a lab/pilot, review expected alert volume, connector
   health, triage capacity, and change approval with the Defender/Sentinel
   owners before changing tuning.
2. An authorized Defender operator manually disables only the built-in DLP
   tuning rule in **Settings > Microsoft Defender XDR > Alert tuning**. To roll
   back, re-enable that same rule and verify behavior and alert volumes.
3. Generate a fresh controlled policy match. In Defender filter
   **Service/detection sources > Microsoft Data Loss Prevention** and confirm
   the new alert. Then confirm the corresponding `SecurityAlert` with the
   Defender XDR connector in Sentinel and verify `CloudAppEvents` for the
   join. Do not assume that historical behaviors will be backfilled as alerts.
   Behaviors alone do not prove `SecurityAlert` coverage or zero alerts.

[Microsoft Defender DLP/alert-tuning guidance](https://learn.microsoft.com/en-us/defender-xdr/dlp-investigate-alerts-defender)

## Lab verification (optional, authorized operator only)

Run the [synthetic KQL assertions](../ops/adx/weekly-fixtures.kql) prefixed by
the shared functions in a query workspace; check all assertions are true.
For the reader, prepend [synthetic rows](../ops/adx/read-weekly-fixtures.kql)
to `read-weekly.kql` in an authorized query workspace and check the four stated
expected results. Then repeat with the optional flag enabled and with
synthetic partial, duplicate, malformed and missing rows. The example query's
output must contain only the documented fields and closed values.
Exercise the three source adapters in an authorized test setup and validate
connection, allowlist isolation, connector coverage and join cadence before
publishing any live aggregate. Start with a synthetic aggregate-only table;
check the Microsoft MCP query against complete zero, suppressed, partial,
duplicate, malformed, missing and stale rows, then test permission denial with
an unprivileged test reader. Confirm the MCP identity cannot query source
tables or write anything.
Enable the optional source only after its separate data approval. Never use live
tenant data in CI.
