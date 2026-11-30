# Policy support project

The former custom MCP runtime has been removed. This Python project remains as
the location for future policy validation; `purview_dlp_advisor.policycheck` is
currently a placeholder and does **not** validate policies.

From this directory, run `uv sync --locked`, `uv run ruff check .`,
`uv run ruff format --check .`, `uv run pyright`, and `uv run pytest`.
The tests are offline and never access a tenant. The Microsoft-provided MCP
server is configured independently after the lab gate in [the ADX runbook](../docs/adx.md).
The lockfile references PyPI. Artifact hashes were compared with PyPI release
metadata, but a clean installation from the public artifact host still requires
verification in an environment that can reach it.
