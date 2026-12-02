import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const directory = new URL("./", import.meta.url);
const expectedFields = ["Source", "WeekStart", "WeekEndExclusive", "Status", "Volume", "Correlation"];
const expectedTests = new Set([
  ...[0, 1, 9, 10, 19, 20, 49, 50, 99, 100].map((n) => `band ${n}`),
  "event dedup and suppression", "event threshold", "confirmed zero", "incomplete coverage",
  "missing event id", "exact allowlist and dedup", "join key/time and both cohort thresholds",
  "empty allowlist fails closed", "unverified link does not erase alerts",
  "invalid alert window", "missing alert id",
]);

export function primaryRows(response) {
  if (!Array.isArray(response?.Tables) || response.Tables.length < 2) {
    throw new Error("Missing query result or status tables");
  }
  const tables = response.Tables;
  const status = tables.find((table) =>
    table.Columns?.some((column) => column.ColumnName === "Severity"),
  );
  const severity = status?.Columns.findIndex((column) => column.ColumnName === "Severity");
  if (!status || !Array.isArray(status.Rows) || status.Rows.length === 0 ||
      status.Rows.some((row) => typeof row[severity] !== "number" || row[severity] <= 2)) {
    throw new Error("Query did not report successful completion");
  }
  const result = tables[0];
  if (!Array.isArray(result.Columns) || !Array.isArray(result.Rows)) {
    throw new Error("Malformed primary query result");
  }
  const columns = result.Columns.map((column) => column.ColumnName);
  if (new Set(columns).size !== columns.length ||
      result.Rows.some((row) => !Array.isArray(row) || row.length !== columns.length)) {
    throw new Error("Malformed primary query rows");
  }
  return { columns, rows: result.Rows.map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i]]))) };
}

export function checkSource(response) {
  const { columns, rows } = primaryRows(response);
  if (columns.join(",") !== "Test,Passed" || rows.length !== expectedTests.size ||
      new Set(rows.map((row) => row.Test)).size !== expectedTests.size ||
      rows.some((row) => !expectedTests.has(row.Test) || row.Passed !== true)) {
    throw new Error("Source fixture assertions failed or are incomplete");
  }
}

function targetWeek(timestamp) {
  const now = new Date(timestamp);
  const day = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 2));
  day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7) - 7);
  return day.getTime();
}

export function checkReader(response, expected, queryTimes) {
  const { columns, rows } = primaryRows(response);
  const weeks = new Set(queryTimes.map(targetWeek));
  if (columns.join(",") !== expectedFields.join(",") || rows.length !== 4 ||
      new Set(rows.map((row) => row.Source)).size !== 4) {
    throw new Error("Reader fixture returned an unexpected schema or row count");
  }
  const weekStart = Date.parse(rows[0].WeekStart);
  for (const row of rows) {
    const values = expected[row.Source];
    const start = Date.parse(row.WeekStart);
    const end = Date.parse(row.WeekEndExclusive);
    if (!values || [row.Status, row.Volume, row.Correlation].some((value, i) => value !== values[i]) ||
        typeof row.WeekStart !== "string" || typeof row.WeekEndExclusive !== "string" ||
        !weeks.has(start) || start !== weekStart || end !== start + 7 * 24 * 60 * 60 * 1000) {
      throw new Error("Reader fixture returned an unexpected result");
    }
  }
}

async function query(csl) {
  const response = await fetch("http://127.0.0.1:8080/v1/rest/query", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({ db: "AdvisorFixtureLab", csl }),
    signal: AbortSignal.timeout(30000),
  });
  if (!response.ok) throw new Error(`Local query failed with HTTP ${response.status}`);
  return response.json();
}

async function main() {
  const [functions, source, fixture, reader] = await Promise.all(
    ["weekly-functions.kql", "weekly-fixtures.kql", "read-weekly-fixtures.kql", "read-weekly.kql"]
      .map((name) => readFile(new URL(name, directory), "utf8")),
  );
  checkSource(await query(`${functions}\n${source}`));
  const base = {
    CloudAppEvents: ["zero", "", "not_applicable"],
    MicrosoftPurviewInformationProtection: ["stale", "", ""],
    SecurityAlert: ["available", "20-49", "observed"],
    DataSecurityEvents: ["disabled", "", ""],
  };
  const cases = [
    ["default", "", reader, base],
    ["optional", "", reader.replace("let include_optional = false;", "let include_optional = true;"),
      { ...base, DataSecurityEvents: ["available", "10-19", "not_applicable"] }],
    ["duplicate", "union BaseEvidence, (BaseEvidence | where Source == 'CloudAppEvents')",
      reader, { ...base, CloudAppEvents: ["invalid", "", ""] }],
    ["missing", "BaseEvidence | where Source != 'CloudAppEvents'",
      reader, { ...base, CloudAppEvents: ["missing", "", ""] }],
    ["partial", "BaseEvidence | extend Coverage=iff(Source == 'CloudAppEvents', 'partial', Coverage), Volume=iff(Source == 'CloudAppEvents', '', Volume), Correlation=iff(Source == 'CloudAppEvents', '', Correlation)",
      reader, { ...base, CloudAppEvents: ["partial", "", ""] }],
    ["malformed", "BaseEvidence | extend Volume=iff(Source == 'CloudAppEvents', '7', Volume)",
      reader, { ...base, CloudAppEvents: ["invalid", "", ""] }],
  ];
  for (const [name, transform, queryText, expected] of cases) {
    const input = transform
      ? `${fixture.replace("let AdvisorWeeklyEvidenceV1 = union", "let BaseEvidence = union")}\nlet AdvisorWeeklyEvidenceV1 = ${transform};`
      : fixture;
    const started = Date.now();
    const result = await query(`${input}\n${queryText}`);
    checkReader(result, expected, [started, Date.now()]);
    console.log(`PASS ${name}`);
  }
  console.log("PASS source assertions");
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`Fixture execution failed: ${error.message}`);
    process.exitCode = 1;
  });
}
