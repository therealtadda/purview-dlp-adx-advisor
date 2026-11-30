# Manual aggregate publication: lab procedure

**Not yet validated end to end.** This proposed procedure is for an authorized,
isolated, low-volume POC lab. The [inline ingestion command](https://learn.microsoft.com/en-us/kusto/management/data-ingestion/ingest-inline?view=azure-data-explorer)
is intended by Microsoft for exploration and prototyping, not production or
high-volume use. A production path requires a separately designed and tested
ingestion mechanism. Do not enable the MCP or use customer data until the lab
and access-isolation gates pass.

## Preparation and roles

The customer approves resource creation, source access, identity assignments,
data handling and any alert-tuning change. Confirm the required Sentinel,
Defender, Purview, ADX and Copilot licenses, supported regions and client
availability for the customer's tenant; these are not guaranteed by this repo.
Estimate ADX compute/storage, Sentinel ingestion/retention, query, egress and
other service costs, and set retention and a teardown owner.

Use separate identities and sessions:

- The **administrator** creates a dedicated cluster/database and table and
  reviews grants and retention.
- The **source operator** runs [the source queries](adx.md#source-side-aggregate-definitions)
  within the authorized workspace, establishes source coverage and prepares
  only reviewed contract rows.
- The **publisher** has the minimum ADX table-ingestion permission and is not
  the MCP identity. It receives only reviewed aggregate rows.
- An authorized **verifier** reads the aggregate table for pre- and post-write
  checks. The publisher does not need read access if a separate verifier is
  used. The **analyst** identity has only the verified aggregate database
  viewer access described in [the isolation gate](adx.md#microsoft-mcp-access-and-the-lab-gate).

Review effective role inheritance and all credentials on the device. Never
transfer raw records, intermediate counts, payloads, identifiers, text, secrets,
or source-workspace credentials to the aggregate database or Copilot. Do not
use Azure Monitor table export: it exports without filtering.

## One-time setup

An authorized administrator connects directly to the **aggregate-only** ADX
database, outside MCP, and runs:

```kusto
.create table AdvisorWeeklyEvidenceV1 (WeekStart:datetime, Source:string, Coverage:string, Volume:string, Correlation:string)
```

Inspect the existing table schema if it already exists; stop on mismatch rather
than altering or merging it. Confirm the database has no raw staging, external
tables, cross-database functions or access to sensitive sources. Review other
policies, entities, inherited permissions and network paths. Only synthetic
canaries are permitted during isolation testing.

## Each publication

1. Assign one operator a customer-controlled exclusive publication lock for the
   source/week. The lock must cover the pre-check, ingestion and verification;
   this manual protocol is not a transactional uniqueness guarantee. If
   coordination cannot be established, stop.
2. Choose a completed Monday-to-Monday UTC week. Run the relevant source
   definition in [the ADX runbook](adx.md#source-side-aggregate-definitions)
   with `ready=false` until connector health, scope, complete time coverage,
   unique identifiers and source filters are independently checked. Confirm
   cross-week alert deduplication and correlation windows. Missing access or
   incomplete coverage is not zero. Set `link_ready=true` only after the join
   is independently validated.
3. Review the final single row against the contract in
   [the dedicated publication boundary](adx.md#dedicated-publication-boundary).
   Validate Monday UTC, allowed source, `complete` or `partial`, permitted
   volume and correlation combinations, one row only, and the optional source
   approval. Check privacy and the risk of reconstruction using previous
   releases; even ten records may describe fewer than ten people. If review
   fails, stop or publish only an approved `partial` row with empty volume and
   correlation. Do not release earlier values, alternate bands or breakdowns.
   The offline preflight below rejects malformed, premature or disallowed rows;
   it does not establish source health, privacy, authorization or uniqueness.
   Run it only on an already-reviewed aggregate, never on raw tenant data:

   ```text
   uv run --locked --project mcp-server python -m purview_dlp_advisor.aggregatecheck
   ```

   Supply one JSON object on standard input and signal EOF. Use protected local
   handling and do not save tenant rows to the repository or shell history. A
   synthetic example follows. The command prints only pass/fail and never
   publishes. Use `--allow-optional` only after separate approval of the
   optional source. A valid row can still be unsafe to publish.

   ```json
   {"WeekStart":"2026-01-05T00:00:00Z","Source":"CloudAppEvents","Coverage":"complete","Volume":"10-19","Correlation":"not_applicable"}
   ```

4. The verifier checks the destination for an existing row, substituting only
   the approved week and source. `Rows` here counts published table rows, not
   source events:

   ```kusto
   AdvisorWeeklyEvidenceV1
   | where WeekStart == datetime(2026-01-05) and Source == "CloudAppEvents"
   | summarize Rows=count()
   ```

   Proceed only if `Rows` is zero and the verifier has established that no
   previous attempt is in flight or uncertain. Otherwise stop and escalate.
5. In an ADX client directly authenticated as the publisher, issue **one**
   inline command with the approved row. This is a synthetic example; replace
   it locally, not in this repository:

   ```kusto
   .ingest inline into table AdvisorWeeklyEvidenceV1 <|
   2026-01-05T00:00:00Z,CloudAppEvents,complete,10-19,not_applicable
   ```

   A partial row uses `partial,,` for the final three fields. Never paste source
   query input or raw data into the command. Do not run ingestion through MCP.
6. The verifier checks that exactly one row exists and matches the approved
   five values. Treat an empty extent ID, error, timeout, lost response,
   unavailable verifier, mismatch, or duplicate as an unresolved failure.
   Do not blindly retry, release the lock, claim success, or publish a
   replacement. An authorized administrator investigates ingestion status and
   visibility before deciding whether a new attempt is safe. If an incorrect or
   duplicated row exists, suspend access/publication for that source/week and
   use an approved administrator-led recovery and privacy review; do not make
   both versions visible or allow differencing. There is no automated repair.

Only release the lock after a verified success or an explicit handoff into the
customer's incident process. Record operational approval and outcome in the
customer's approved system without secrets, raw records or identifying data.
The query reader detects duplicate destination rows but cannot prevent them.
Late events require an agreed coverage delay and privacy review, not a second
visible version of a sealed week.

## POC completion

After review, revoke the MCP identity and publisher grants, remove temporary
local files through the customer's approved process, and have the authorized
administrator remove or retain lab resources according to the agreed retention
and change-control policy. Verify the old custom MCP server has been disabled
in any client that used it. No deletion or tenant change is automated here.
