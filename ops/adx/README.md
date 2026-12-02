# Synthetic KQL fixtures

The fixture runner sends only repository-provided synthetic queries to
`http://127.0.0.1:8080`; it cannot connect to a tenant. It checks query status,
the named source assertions, reader schema, states and eligible week, and exits
nonzero on errors.
Use a supported Node.js LTS release with built-in `fetch`. Windows x64 Node
v26.13.1 LTS passed the runner and engine checks; see the
[validation record](../../docs/testing-troubleshooting.md#supported-node-lts-confirmation).

On a supported x64 host with Linux-container Docker, SSE4.2/AVX2 and sufficient
memory, review the [installation prerequisites](https://learn.microsoft.com/en-us/azure/data-explorer/kusto-emulator-install)
and [Kusto emulator license](https://aka.ms/adx.emulator.license) before
accepting it. The license was reviewed on 2026-11-27: internal-use rights are
subject to restrictions including live/commercial use and third-party
disclosure of benchmark results. Do not treat this correctness test procedure
as approval for a customer deployment or public benchmark; obtain any required
licensing approval separately. Docker Desktop also has its own licensing
requirements, including a paid subscription for larger-enterprise commercial
use.

Windows Docker Desktop needs a functioning supported virtualization backend;
an x64 CPU alone is insufficient. ARM hosts are unsupported. Do not install
system features, restart a shared host, or accept licensing on another owner's
behalf without approval. After the prerequisites and approvals, start a
synthetic-only emulator bound to `127.0.0.1:8080`:

```text
docker run --rm -d -e ACCEPT_EULA=Y -m 4G -p 127.0.0.1:8080:8080 mcr.microsoft.com/azuredataexplorer/kustainer-linux:latest
```

The `stable` tag returned `not found` on 2026-11-27; the documented `latest`
tag worked. The successful fixture run used image digest
`sha256:9a4d3389716c9892886de56cd9488bf0356e001ce18bd2a9d300a1aad13a4efb`
and engine build `1.0.9827.11366`. Record the resolved digest and engine
version for future runs because `latest` is mutable.

Save the returned container ID. After confirming readiness as described by
Microsoft, connect directly to the emulator and create the empty database:

```kusto
.create database AdvisorFixtureLab persist (@"/kustodata/dbs/AdvisorFixtureLab/md", @"/kustodata/dbs/AdvisorFixtureLab/data")
```

Do not mount tenant data. From the repository root:

```text
node --test ops/adx/test-fixtures.test.mjs
node ops/adx/test-fixtures.mjs
```

The first command tests the runner with synthetic mocked responses; the second
executes KQL in the emulator. Both must pass. Stop the specific emulator
container by its saved ID after testing. The emulator does not verify Azure RBAC, Entra
authentication, connector schemas or live ingestion; those require the
separate authorized lab gate.
