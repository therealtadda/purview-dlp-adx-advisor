# Policy support project

The former custom MCP runtime has been removed. This Python project remains as
the location for future policy validation; `purview_dlp_advisor.policycheck` is
currently a placeholder and does **not** validate policies.
Running the placeholder exits with an error rather than reporting success.

From this directory, run `uv sync --locked`, `uv run ruff check .`,
`uv run ruff format --check .`, `uv run pyright`, and `uv run pytest`.
The tests are offline and never access a tenant. The Microsoft-provided MCP
server is configured independently after the lab gate in [the ADX runbook](../docs/adx.md).
The lockfile references PyPI. A fresh public PyPI installation was validated on
Windows x64; see the [validation record](../docs/testing-troubleshooting.md#local-validation-record).
