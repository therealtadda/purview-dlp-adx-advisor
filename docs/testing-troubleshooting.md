# Functional testing and troubleshooting

## Evidence levels

Offline lint and synthetic tests do not demonstrate live KQL behavior, identity
isolation, publication, connector health or customer readiness. Record each
test's environment, exact command, pass/fail and redacted outcome. Never use
real tenant data in CI or attach raw records, tenant identifiers or secrets.

### Offline checks

From `mcp-server` with Python 3.12 and uv, run:

```text
uv sync --locked
uv run ruff check .
uv run ruff format --check .
uv run pyright
uv run pytest
```

The KQL fixtures must also execute in a supported Kusto engine. An operator can
use the [local Kusto emulator](https://learn.microsoft.com/en-us/azure/data-explorer/kusto-emulator-install)
after reviewing its license and prerequisites; ARM processors are unsupported.
Use a private localhost-only endpoint, a synthetic-only database, no mounted
tenant data and no credentials. From the repository root, run the fixture
runner described in `ops/adx/README.md`. A parser-only check is not execution.
Python tests cover the offline aggregate contract preflight, including
premature weeks, invalid values, optional-source opt-in and non-disclosing
errors; they do not prove source coverage or privacy.

### Local validation record

This is a historical record for the candidate described below, not evidence
that later changes passed the same checks. Rerun the relevant checks for each
new candidate.

On 2026-11-27, the candidate based on `4285dac` was checked on Windows 11
Enterprise x64, Python 3.12.10, uv 0.12.23 and Node 27.0.0-alpha.0.0.0.
`UV_PROJECT_ENVIRONMENT` pointed to a new session-owned virtual environment,
outside the checkout. Index/offline/find-links environment overrides were
removed for the install, and no existing package cache was used.

| Command | Result |
|---|---|
| `python -m uv sync --locked --project mcp-server --no-config --no-cache --default-index https://pypi.org/simple` | Passed; downloaded and installed all applicable locked dependencies, and built the local project. |
| `python -m uv run --locked --no-sync ruff check .` (from `mcp-server`) | Passed. |
| `python -m uv run --locked --no-sync ruff format --check .` (from `mcp-server`) | Passed; 7 files unchanged. |
| `python -m uv run --locked --no-sync pyright` (from `mcp-server`) | Passed; no errors or warnings. |
| `python -m uv run --locked --no-sync pytest` (from `mcp-server`) | Passed; 20 tests. |
| `node --test ops\adx\test-fixtures.test.mjs` | Passed; 2 mocked-response tests, not KQL execution. |
| `node --check ops\adx\test-fixtures.mjs` and `node --check ops\adx\test-fixtures.test.mjs` | Passed. |

The Python checks used that same fresh environment. No dependency lock changes
were necessary. This initial run is Windows-local evidence, not CI, a supported
Node LTS portability check, a public advisor package release, or tenant
validation. The subsequent LTS check is recorded below.

**KQL execution passed on the subsequent retry that day.** Initial WSL setup
failed and an alternate package installer stalled. Retrying elevated
`wsl --install --no-distribution` installed WSL 3.0.5 successfully.
`winget install --id Docker.DockerDesktop --exact --silent --accept-source-agreements --disable-interactivity`
then installed Docker Desktop 4.100.1. The Linux x86_64 engine (29.9.3) became
responsive without a host restart. CPU feature reporting alone had not
established backend readiness; the running engine and successful queries did.
WSL and Docker Desktop remain installed; only the test container was removed.

After the emulator license review, a synthetic-only container ran with a 4 GB
memory limit, no host mounts or tenant credentials, and port 8080 bound only to
127.0.0.1. The `stable` image tag returned `not found`; the documented `latest`
tag succeeded after retrying an interrupted image download. The exact image
digest and Kusto build are recorded in [the fixture procedure](../ops/adx/README.md).
The management endpoint returned HTTP 200 for readiness and creation of the
empty `AdvisorFixtureLab` database.

The first engine execution exposed a defect: the mixed valid/empty-ID event
fixture returned `complete` instead of `partial`. The previous function
checked missing IDs in a separate scalar branch and filtered them out of the
count branch. It now deduplicates all IDs and calculates missing-ID presence
and valid event volume in a single aggregation before deciding coverage.
The existing missing-ID assertion failed before this change and passes after
it, without weakening the assertion.

| Retry command | Result |
|---|---|
| `node --test ops\adx\test-fixtures.test.mjs` | Passed; 2 runner tests. |
| `node ops\adx\test-fixtures.mjs` | Passed in the emulator; all 21 source assertions and all 6 reader scenarios (default, optional, duplicate, missing, partial, malformed). |
| `node --check ops\adx\test-fixtures.mjs` and `node --check ops\adx\test-fixtures.test.mjs` | Passed. |

The saved test container ID was stopped after execution. Its automatic removal
and the absence of a listener on port 8080 were verified. These are synthetic
correctness results, not a benchmark or tenant acceptance evidence.

#### Supported Node LTS confirmation

The final patch was also checked on official Windows x64 Node **v26.13.1 LTS**
using a session-local distribution without replacing the shared host runtime.
The archive was downloaded from `https://nodejs.org/dist/v26.13.1/` and its
SHA256 matched the official `SHASUMS256.txt`:
`e2edda75bfb089654705cf65a13b58933bfd5f57148e8ebda916f58a2474f1f7`.
The extracted executable's Authenticode signature was valid, signed by the
OpenJS Foundation.

In the following PowerShell commands, `$node` is the full path to that verified
LTS `node.exe`, not the host's default `node` command:

| Command | Result |
|---|---|
| `& $node --test ops\adx\test-fixtures.test.mjs` | Passed; 2 runner tests. |
| `& $node --check ops\adx\test-fixtures.mjs` | Passed. |
| `& $node --check ops\adx\test-fixtures.test.mjs` | Passed. |
| `& $node ops\adx\test-fixtures.mjs` | Passed; all 21 source assertions and all 6 reader scenarios executed in Kusto. |

This run used the exact recorded image digest, not a newly resolved `latest`
tag, with the same localhost-only binding, 4 GB limit and synthetic-only
database. The container was stopped and automatically removed, and port 8080
was verified free afterward. Temporary LTS download/extraction files were
removed after validation. Python inputs were unchanged for that candidate, so
the existing fresh install and Python check results remained applicable to it.
Local Node LTS validation does not establish Linux/macOS portability or replace
unavailable hosted CI.

Remaining POC gates are the separately approved tenant lab:
end-to-end publication/recovery, effective identity and denial of
raw/cross-database/write access, connector coverage, alert provenance and
correlation, and privacy review. Tenant access was deferred; no tenant was
accessed and no MCP configuration was activated. Hosted runners and CI were
unavailable. Public release additionally requires the snapshot/history review,
license and rights decisions, ownership/security channels, portability checks
and explicit approvals in [the release gate](public-release.md). Nothing was
published publicly.

### Authorized isolated lab

1. With synthetic data only, create the destination table and exercise each
   source fixture and reader fixture. Verify all assertions and compare the
   four default reader outcomes. Test optional enabled/disabled, missing,
   stale, partial, duplicate, malformed, zero, all volume boundaries, wrong
   allowlist, duplicate events, join boundaries and invalid windows.
2. Perform [manual publication](publication.md), then verify the approved row.
   Exercise duplicate pre-checks, concurrent publishers, failed/uncertain
   ingestion, verifier failure and the no-blind-retry rule. Test cleanup.
3. With the dedicated reader and synthetic canaries, demonstrate that raw
   sources, other databases, cross-database references, ingest, write, alter and
   management operations are denied, including through alternate credentials
   and inherited grants. A successful unauthorized action fails the gate.
4. Start the Microsoft server without signing in; then in an approved isolated
   session verify the actual principal/tenant, only the expected tool is
   exposed, and the synthetic reader result is correct. Test expired token,
   wrong cluster/database, permission denial, unavailable database and
   transport failure; each must surface as an error rather than zero.
5. Only after approvals, test a controlled source match and alert end to end.
   Validate source provenance, connector coverage, deduplication, the documented
   join key and strict time windows. Review suppression and reconstruction
   before any customer aggregate is published. Do not assume backfill.

## Troubleshooting

| Symptom | Check and action |
|---|---|
| MCP unavailable or wrong tool list | Check client configuration, preview version and process restart. Do not enable broader tools as a workaround. |
| Authentication or permission denied | Verify intended tenant, effective identity, token and inherited ADX grants with the tenant administrator. Never paste tokens into logs or chat. |
| Raw or cross-database access succeeds | Stop the POC; isolate credentials and remove unintended grants before repeating the entire gate. |
| Missing or stale | Check publication schedule, lock, ingestion status, target week and connector health. Do not call it zero or republish blindly. |
| Partial or invalid | Check readiness, allowlist, contract, malformed or duplicate published rows. Suspend access to affected rows and escalate; do not expose revisions. |
| Suppressed | Expected privacy behavior for a small cohort; do not seek exact values or alternate breakdowns. |
| No alert despite behavior | Verify Purview alert generation, connector health and the authorized Defender tuning workflow in [the runbook](adx.md#defender-alert-tuning-alerts-instead-of-behaviors). Test a fresh controlled match. |
| Correlation unverified/withheld | Confirm validated provider tuple, key, time window and coverage; withheld is not proof of no match. Never select by alert title. |
| Ingestion timeout, duplicate or mismatch | Hold the publication lock and follow [the recovery procedure](publication.md#each-publication); never retry on assumption. |
| Network or query failure | Check approved endpoint/network, service health and error class; preserve the failure rather than substituting an empty result. |

Escalate with sanitized error category, component, time window, approved test
case and outcome. Do not include raw results, tokens, identifiers or tenant
configuration.
