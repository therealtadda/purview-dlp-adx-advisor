"""Validate one already-reviewed aggregate row without network access."""

import argparse
import json
import re
import sys
from datetime import UTC, datetime, timedelta
from typing import NoReturn, cast

FIELDS = {"WeekStart", "Source", "Coverage", "Volume", "Correlation"}
SOURCES = {"CloudAppEvents", "MicrosoftPurviewInformationProtection", "SecurityAlert"}
VOLUMES = {"zero", "suppressed", "10-19", "20-49", "50-99", "100+"}
MAX_INPUT = 4096


class InvalidAggregate(ValueError):
    """The input is not a valid release row."""


def _invalid() -> NoReturn:
    raise InvalidAggregate("Invalid aggregate row.")


def _object(pairs: list[tuple[str, object]]) -> dict[str, object]:
    result: dict[str, object] = {}
    for key, value in pairs:
        if key in result:
            _invalid()
        result[key] = value
    return result


def validate_row(payload: str, *, now: datetime, allow_optional: bool = False) -> None:
    """Reject malformed or premature contract rows without disclosing their contents."""
    if len(payload) > MAX_INPUT or now.tzinfo is None:
        _invalid()
    try:
        value: object = json.loads(payload, object_pairs_hook=_object)
    except (ValueError, RecursionError):
        _invalid()
    if not isinstance(value, dict):
        _invalid()
    row = cast(dict[str, object], value)
    if set(row) != FIELDS:
        _invalid()
    if not all(isinstance(item, str) for item in row.values()):
        _invalid()
    week, source, coverage, volume, correlation = (
        row["WeekStart"],
        row["Source"],
        row["Coverage"],
        row["Volume"],
        row["Correlation"],
    )
    if not isinstance(week, str) or not re.fullmatch(
        r"[0-9]{4}-[0-9]{2}-[0-9]{2}T00:00:00Z", week
    ):
        _invalid()
    try:
        start = datetime.strptime(week, "%Y-%m-%dT%H:%M:%SZ").replace(tzinfo=UTC)
    except ValueError:
        _invalid()
    if start.weekday() != 0 or now.astimezone(UTC) - start < timedelta(days=9):
        _invalid()
    if source not in SOURCES and not (
        allow_optional and source == "DataSecurityEvents"
    ):
        _invalid()
    if coverage == "partial":
        if volume != "" or correlation != "":
            _invalid()
    elif coverage == "complete":
        if volume not in VOLUMES:
            _invalid()
        if source == "SecurityAlert":
            if correlation not in {"unverified", "withheld", "observed"}:
                _invalid()
            if correlation == "observed" and volume not in {"20-49", "50-99", "100+"}:
                _invalid()
        elif correlation != "not_applicable":
            _invalid()
    else:
        _invalid()


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--allow-optional", action="store_true")
    args = parser.parse_args()
    try:
        payload = sys.stdin.read(MAX_INPUT + 1)
        validate_row(payload, now=datetime.now(UTC), allow_optional=args.allow_optional)
    except (InvalidAggregate, UnicodeError, OSError):
        print("Invalid aggregate row; nothing was published.", file=sys.stderr)
        return 1
    print("Aggregate row passes the contract check; nothing was published.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
