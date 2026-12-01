/**
 * Unit-test coverage baseline gate.
 *
 * `bun run test:coverage` collects an lcov report from every workspace that
 * defines a test task, then this script compares it with
 * `coverage-baseline.json`. Any workspace (or the system total) that drops
 * below its recorded floor fails the run. Raise a floor deliberately with
 * `bun run coverage:update` after improving coverage.
 *
 * Bun's test runner reports lcov rather than Istanbul JSON: lines double as the
 * statement metric, functions come from `FNH/FNF`, and there is no branch count.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

type Metric = "statements" | "functions" | "lines";
type Counts = Record<Metric, [covered: number, total: number]>;
type Thresholds = Record<Metric, number>;

interface Baseline {
  version: 1;
  note: string;
  global: Thresholds;
  workspaces: Record<string, Thresholds>;
}

/** Bun's lcov reports lines (statements), functions, and no branch metric. */
const METRICS: Metric[] = ["statements", "functions", "lines"];
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BASELINE_PATH = join(ROOT, "coverage-baseline.json");
const LCOV_FILE = join("coverage", "lcov.info");

function emptyCounts(): Counts {
  return {
    statements: [0, 0],
    functions: [0, 0],
    lines: [0, 0],
  };
}

/** Reads lcov `LH/LF`, `FNH/FNF`, and `BRH/BRF` pairs into one record. */
function addLcovFile(counts: Counts, record: string): void {
  const lines = record.split("\n").map((line) => line.trim());
  const source = lines.find((line) => line.startsWith("SF:"))?.slice(3) ?? "";
  // Bun's lcov also lists the preload script and anything else the test file
  // imports; keep only files inside this workspace.
  if (!source || source.startsWith("..") || source.includes("/node_modules/")) return;

  let lineTotal = 0;
  let lineHit = 0;
  let functionTotal = 0;
  let functionHit = 0;

  for (const line of lines) {
    if (line.startsWith("DA:")) {
      const [, taken] = line.slice(3).split(",");
      lineTotal += 1;
      if (Number(taken) > 0) lineHit += 1;
    } else if (line.startsWith("FNDA:")) {
      const [taken] = line.slice(5).split(",");
      functionTotal += 1;
      if (Number(taken) > 0) functionHit += 1;
    } else if (line.startsWith("FNF:")) {
      functionTotal = Math.max(functionTotal, Number(line.slice(4)) || 0);
    } else if (line.startsWith("FNH:")) {
      functionHit = Math.max(functionHit, Number(line.slice(4)) || 0);
    }
  }

  counts.lines[0] += lineHit;
  counts.lines[1] += lineTotal;
  counts.statements[0] += lineHit;
  counts.statements[1] += lineTotal;
  counts.functions[0] += functionHit;
  counts.functions[1] += functionTotal;
}

function percent(counts: Counts, metric: Metric): number {
  const [covered, total] = counts[metric];
  return total === 0 ? 100 : (covered / total) * 100;
}

function floors(counts: Counts): Thresholds {
  return Object.fromEntries(
    METRICS.map((metric) => [metric, Math.floor(percent(counts, metric))]),
  ) as Thresholds;
}

function discoverReports(): Map<string, Counts> {
  const reports = new Map<string, Counts>();
  for (const area of ["apps", "packages"]) {
    for (const entry of readdirSync(join(ROOT, area), { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const workspace = `${area}/${entry.name}`;
      const path = join(ROOT, workspace, LCOV_FILE);
      if (!existsSync(path)) continue;
      const counts = emptyCounts();
      for (const record of readFileSync(path, "utf8").split("end_of_record")) {
        if (record.includes("SF:")) addLcovFile(counts, record);
      }
      reports.set(workspace, counts);
    }
  }
  return reports;
}

function systemCounts(reports: Map<string, Counts>): Counts {
  const total = emptyCounts();
  for (const counts of reports.values()) {
    for (const metric of METRICS) {
      total[metric][0] += counts[metric][0];
      total[metric][1] += counts[metric][1];
    }
  }
  return total;
}

function printRow(label: string, actual: Counts, floor?: Thresholds): void {
  const cells = METRICS.map((metric) => {
    const value = percent(actual, metric).toFixed(2);
    return floor ? `${value}% / ${floor[metric]}%` : `${value}%`;
  });
  console.log(`${label.padEnd(34)} ${cells.map((cell) => cell.padStart(12)).join(" ")}`);
}

const reports = discoverReports();
const updating = process.argv.includes("--update");

if (reports.size === 0) {
  console.error("No coverage reports found. Run `bun run test:coverage` first.");
  process.exitCode = 1;
} else {
  const totals = systemCounts(reports);
  console.log(
    `Coverage ${updating ? "baseline update" : "baseline check"} — actual% / floor% (${reports.size} workspaces)`,
  );
  console.log(`${"".padEnd(34)} ${METRICS.map((metric) => metric.padStart(12)).join(" ")}`);

  if (updating) {
    const workspaces = Object.fromEntries(
      [...reports.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([name, counts]) => [name, floors(counts)]),
    );
    const baseline: Baseline = {
      version: 1,
      note: "Floored percentages from `bun run test:coverage`. Raise with `bun run coverage:update` after improvements.",
      global: floors(totals),
      workspaces,
    };
    writeFileSync(BASELINE_PATH, `${JSON.stringify(baseline, null, 2)}\n`);
    for (const [name, counts] of reports) printRow(name, counts);
    printRow("SYSTEM", totals);
    console.log(`\nWrote ${BASELINE_PATH}`);
  } else {
    const baseline = JSON.parse(readFileSync(BASELINE_PATH, "utf8")) as Baseline;
    const failures: string[] = [];
    for (const [name, counts] of [...reports].sort(([a], [b]) => a.localeCompare(b))) {
      const floor = baseline.workspaces[name];
      if (!floor) {
        failures.push(
          `${name}: coverage report has no baseline entry; run \`bun run coverage:update\``,
        );
        printRow(name, counts);
        continue;
      }
      printRow(name, counts, floor);
      for (const metric of METRICS) {
        if (percent(counts, metric) + 0.005 < floor[metric]) {
          failures.push(
            `${name} ${metric}: ${percent(counts, metric).toFixed(2)}% < ${floor[metric]}%`,
          );
        }
      }
    }
    printRow("SYSTEM", totals, baseline.global);
    for (const metric of METRICS) {
      if (percent(totals, metric) + 0.005 < baseline.global[metric]) {
        failures.push(
          `system ${metric}: ${percent(totals, metric).toFixed(2)}% < ${baseline.global[metric]}%`,
        );
      }
    }
    for (const name of Object.keys(baseline.workspaces)) {
      if (!reports.has(name)) failures.push(`${name}: baseline entry has no coverage report`);
    }

    if (failures.length > 0) {
      console.error(`\nCoverage baseline failed:\n- ${failures.join("\n- ")}`);
      process.exitCode = 1;
    } else {
      console.log("\nCoverage baseline passed.");
    }
  }
}
