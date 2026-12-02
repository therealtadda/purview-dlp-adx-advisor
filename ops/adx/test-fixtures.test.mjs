import { test } from "node:test";
import assert from "node:assert/strict";
import { checkReader, checkSource } from "./test-fixtures.mjs";

function response(columns, rows, severity = 4) {
  return { Tables: [
    { Columns: columns.map((ColumnName) => ({ ColumnName })), Rows: rows },
    { Columns: [{ ColumnName: "Severity" }], Rows: [[severity]] },
  ] };
}

test("source checks reject failed, missing and partial query results", () => {
  const rows = [
    ...[0, 1, 9, 10, 19, 20, 49, 50, 99, 100].map((n) => [`band ${n}`, true]),
    ...[
      "event dedup and suppression", "event threshold", "confirmed zero", "incomplete coverage",
      "missing event id", "exact allowlist and dedup", "join key/time and both cohort thresholds",
      "empty allowlist fails closed", "unverified link does not erase alerts",
      "invalid alert window", "missing alert id",
    ].map((name) => [name, true]),
  ];
  checkSource(response(["Test", "Passed"], rows));
  assert.throws(() => checkSource(response(["Test", "Passed"], rows.slice(1))));
  assert.throws(() => checkSource(response(["Test", "Passed"], rows, 2)));
  assert.throws(() => checkSource(response(["Test", "Passed"], [...rows.slice(1), ["unrelated", true]])));
  rows[0][1] = false;
  assert.throws(() => checkSource(response(["Test", "Passed"], rows)));
});

test("reader checks reject extra fields, duplicate sources and incorrect states", () => {
  const columns = ["Source", "WeekStart", "WeekEndExclusive", "Status", "Volume", "Correlation"];
  const expected = Object.fromEntries(["a", "b", "c", "d"].map((source) => [source, ["missing", "", ""]]));
  const rows = Object.keys(expected).map((source) => [source, "2026-01-05", "2026-01-12", "missing", "", ""]);
  const times = [Date.parse("2026-01-14T00:00:00Z")];
  checkReader(response(columns, rows), expected, times);
  assert.throws(() => checkReader(response([...columns, "Extra"], rows.map((row) => [...row, "x"])), expected, times));
  assert.throws(() => checkReader(response(columns, [rows[0], rows[0], rows[2], rows[3]]), expected, times));
  assert.throws(() => checkReader(response(columns, rows.map((row) => [row[0], "invalid", row[2], ...row.slice(3)])), expected, times));
  assert.throws(() => checkReader(response(columns, rows.map((row) => [row[0], row[1], "2026-01-13", ...row.slice(3)])), expected, times));
  assert.throws(() => checkReader(response(columns, rows.map((row) => [row[0], "2026-01-12", "2026-01-19", ...row.slice(3)])), expected, times));
  const crossing = [Date.parse("2026-01-13T23:59:59Z"), times[0]];
  checkReader(response(columns, rows), expected, crossing);
  const mixed = rows.map((row, i) => i ? row : [row[0], "2025-12-29", "2026-01-05", ...row.slice(3)]);
  assert.throws(() => checkReader(response(columns, mixed), expected, crossing));
  rows[0][3] = "zero";
  assert.throws(() => checkReader(response(columns, rows), expected, times));
});
