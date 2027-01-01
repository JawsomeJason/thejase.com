/**
 * Record 0026 says what these lines are for.
 * Set the lines of `pnpm check` again after `pnpm build`: node scripts/page-weights.mjs
 * Set the lines of the audit from a report of the live site: node scripts/page-weights.mjs <report.json>
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { siteProblems } from "./check.mjs";
import { loadsOfPages } from "./page-loads.mjs";

const FILE = path.join(import.meta.dirname, "page-weights.json");

export const readWeights = () => JSON.parse(readFileSync(FILE, "utf8"));

export const pathOf = (url) => new URL(url).pathname.replace(/(.)\/$/, "$1");

/** A kind of file may weigh 5 percent more than when its line was set. A line in `setByHand` is exact, and says why it is there. */
export const overLine = (now, set, byHand = {}) =>
  Object.entries(now).flatMap(([kind, kib]) => {
    const before = set[kind] ?? 0, line = byHand[kind] ?? Math.max(before * 1.05, before + 1);
    return kib > line ? [`${kind} weight ${kib.toFixed(1)} KB, over the line of ${line.toFixed(1)} KB`] : [];
  }).join(", ");

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const weights = readWeights(), report = process.argv[2];
  if (report)
    for (const { url, measures } of JSON.parse(readFileSync(report, "utf8")).pages) {
      const { total: _, ...kinds } = measures.speed.kib;
      weights.loadedByPhone[pathOf(url)] = kinds;
    }
  else {
    const dist = path.join(import.meta.dirname, "../dist");
    weights.namedByPage = siteProblems(dist, {}, { loads: await loadsOfPages(dist) }).weights;
  }
  const lines = (pages) => Object.entries(pages).sort(([a], [b]) => a.localeCompare(b)).map(([page, kinds]) => `    ${JSON.stringify(page)}: ${JSON.stringify(kinds)}`).join(",\n");
  writeFileSync(FILE, `{\n  "setByHand": {\n${lines(weights.setByHand)}\n  },\n  "namedByPage": {\n${lines(weights.namedByPage)}\n  },\n  "loadedByPhone": {\n${lines(weights.loadedByPhone)}\n  }\n}\n`);
}
