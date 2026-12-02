"""Test aggregate preflight validation without tenant data."""

import json
import subprocess
import sys
from datetime import UTC, datetime

import pytest

from purview_dlp_advisor.aggregatecheck import InvalidAggregate, validate_row

NOW = datetime(2026, 1, 14, tzinfo=UTC)
ROW = {
    "WeekStart": "2026-01-05T00:00:00Z",
    "Source": "CloudAppEvents",
    "Coverage": "complete",
    "Volume": "10-19",
    "Correlation": "not_applicable",
}


def validate(**changes: object) -> None:
    validate_row(json.dumps({**ROW, **changes}), now=NOW)


def test_complete_and_partial_rows() -> None:
    validate()
    validate(Coverage="partial", Volume="", Correlation="")
    validate(Source="SecurityAlert", Volume="20-49", Correlation="observed")


@pytest.mark.parametrize(
    "changes",
    [
        {"WeekStart": "2026-01-06T00:00:00Z"},
        {"WeekStart": "2026-01-12T00:00:00Z"},
        {"WeekStart": "9999-12-27T00:00:00Z"},
        {"WeekStart": "2026-01-05"},
        {"Source": "unknown"},
        {"Source": "DataSecurityEvents"},
        {"Coverage": "partial", "Volume": "zero", "Correlation": ""},
        {"Coverage": "complete", "Volume": "9"},
        {"Coverage": "complete", "Correlation": ""},
        {"Source": "SecurityAlert", "Volume": "10-19", "Correlation": "observed"},
        {"Volume": 10},
        {"Extra": "not allowed"},
    ],
)
def test_invalid_rows_fail_closed(changes: dict[str, object]) -> None:
    with pytest.raises(InvalidAggregate, match="Invalid aggregate row"):
        validate(**changes)


def test_optional_source_requires_explicit_approval() -> None:
    row = json.dumps({**ROW, "Source": "DataSecurityEvents"})
    with pytest.raises(InvalidAggregate):
        validate_row(row, now=NOW)
    validate_row(row, now=NOW, allow_optional=True)


def test_week_becomes_eligible_after_nine_days() -> None:
    row = json.dumps(ROW)
    with pytest.raises(InvalidAggregate):
        validate_row(row, now=datetime(2026, 1, 13, 23, 59, 59, tzinfo=UTC))
    validate_row(row, now=NOW)


@pytest.mark.parametrize(
    "payload",
    [
        "not json",
        "[]",
        '{"Source":"CloudAppEvents","Source":"SecurityAlert"}',
        " " * 4097,
    ],
)
def test_untrusted_input_is_rejected_without_echoing(payload: str) -> None:
    with pytest.raises(InvalidAggregate, match="^Invalid aggregate row\\.$"):
        validate_row(payload, now=NOW)


def test_cli_checks_input_without_publishing_or_echoing() -> None:
    command = [sys.executable, "-m", "purview_dlp_advisor.aggregatecheck"]
    old_row = {**ROW, "WeekStart": "2020-01-06T00:00:00Z"}
    valid = subprocess.run(
        command, input=json.dumps(old_row), text=True, capture_output=True
    )
    assert valid.returncode == 0
    assert "nothing was published" in valid.stdout
    invalid = subprocess.run(
        command, input="must-not-echo", text=True, capture_output=True
    )
    assert invalid.returncode != 0
    assert "must-not-echo" not in invalid.stderr + invalid.stdout
    future = subprocess.run(
        command,
        input=json.dumps({**ROW, "WeekStart": "9999-12-27T00:00:00Z"}),
        text=True,
        capture_output=True,
    )
    assert future.returncode != 0
    assert future.stderr.strip() == "Invalid aggregate row; nothing was published."
