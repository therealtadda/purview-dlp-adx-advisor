"""Verify that the supported client configuration is explicit and opt-in."""

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def test_official_mcp_example_is_inactive_and_query_only() -> None:
    assert not (ROOT / ".mcp.json").exists()
    example = json.loads((ROOT / "config" / "azure-mcp.example.json").read_text())
    servers = example["mcpServers"]
    assert list(servers) == ["azure-adx-readonly"]
    args = servers["azure-adx-readonly"]["args"]
    assert args[:5] == [
        "--yes",
        "@azure/mcp@4.0.0-beta.9",
        "server",
        "start",
        "--tool",
    ]
    assert args[5:] == ["kusto_query", "--read-only", "--disable-proxy-tools"]


def test_custom_server_is_not_installed_as_an_entry_point() -> None:
    import importlib.metadata

    entry_points = importlib.metadata.entry_points(group="console_scripts")
    assert not any(item.name == "purview-dlp-advisor" for item in entry_points)
