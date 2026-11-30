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
  const rows = Array.from({ length: 21 }, (_, i) => [`test ${i}`, true]);
  checkSource(response(["Test", "Passed"], rows));
  assert.throws(() => checkSource(response(["Test", "Passed"], rows.slice(1))));
  assert.throws(() => checkSource(response(["Test", "Passed"], rows, 2)));
  rows[0][1] = false;
  assert.throws(() => checkSource(response(["Test", "Passed"], rows)));
});

test("reader checks reject extra fields, duplicate sources and incorrect states", () => {
  const columns = ["Source", "WeekStart", "WeekEndExclusive", "Status", "Volume", "Correlation"];
  const expected = Object.fromEntries(["a", "b", "c", "d"].map((source) => [source, ["missing", "", ""]]));
  const rows = Object.keys(expected).map((source) => [source, "2026-01-05", "2026-01-12", "missing", "", ""]);
  checkReader(response(columns, rows), expected);
  assert.throws(() => checkReader(response([...columns, "Extra"], rows.map((row) => [...row, "x"])), expected));
  assert.throws(() => checkReader(response(columns, [rows[0], rows[0], rows[2], rows[3]]), expected));
  rows[0][3] = "zero";
  assert.throws(() => checkReader(response(columns, rows), expected));
});
