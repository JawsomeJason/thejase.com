const SIGNS_OF_TIMING = /(?:performance|Date)\.now\b|largest-contentful-paint|first-contentful-paint|long-animation-frame|longtask|event-timing|web-vitals|lighthouse|setCPUThrottlingRate|emulateNetworkConditions|Performance\.getMetrics|[Tt]racing\.start|performance\.measure|console\.time|hrtime/g;
/* Each number is exact, so that a new clock in one of these files shows up too. */
export const ASKS = { "scripts/audit/checks.mjs": 5, "scripts/dev-lesson-in-browser.test.mjs": 2, "scripts/lamp-cost.mjs": 2, "scripts/move-in-browser.test.mjs": 5, "scripts/parallax-in-browser.test.mjs": 3, "scripts/raised-button-in-browser.test.mjs": 3 };
export const NO_SPEED = {
  "labs/live-chat/page.html": [6, "when to try again, and how long a note stays"],
  "labs/live-chat/server.mjs": [5, "when a message came"],
  "labs/live-chat/start.mjs": [7, "when the server of the chat starts and ends"],
  "scripts/check-pages.test.mjs": [2, "keeps a page busy"],
  "scripts/contact.test.mjs": [1, "stops the clock of a test"],
  "scripts/guard.mjs": [3, "how long the guard itself takes"],
  "scripts/hologram-in-browser.test.mjs": [2, "ends a wait"],
  "scripts/lamp-in-browser.test.mjs": [2, "waits until a tile stands still"],
  "scripts/load-ahead.test.mjs": [3, "what came first, and ends a wait"],
  "scripts/move-parts.mjs": [3, "notes when a press and a page came, and no test judges it"],
  "scripts/page-loads.mjs": [6, "waits until the network is quiet, and counts bytes"],
  "scripts/printed-ink-in-browser.test.mjs": [1, "slows the page, so that its first picture can be seen"],
  "scripts/scroll-used.test.mjs": [1, "slows the page like a small phone, and judges no time"],
  "scripts/small-things.test.mjs": [9, "gives a script another time, and ends a wait"],
  "scripts/table-in-browser.test.mjs": [2, "ends a wait"],
  "scripts/walk.test.mjs": [1, "a number to start the chance from"],
  "scripts/weather/answers.mjs": [1, "the hour of the weather"],
};

/** In the repository each clock counts, also one that ends a wait, so a new one cannot hide. */
export function filesTimingWithoutCall(files) {
  return Object.entries(files).flatMap(([file, text]) => {
    const signs = text.match(SIGNS_OF_TIMING)?.length ?? 0, known = ASKS[file] ?? NO_SPEED[file]?.[0] ?? 0;
    if (signs !== known) return [`${file}: ${signs} clock(s), and ${known} are known. If a new one measures the speed of the site, ask for the call first (scripts/speed-on-call.mjs). Then write the number into scripts/timed-files.mjs`];
    const isAsking = /from "[./]*speed-on-call\.mjs"/.test(text) && /\b(?:startOnlyOnCall|reasonToSkipSpeedRun)\(/.test(text);
    return file in ASKS && !isAsking ? [`${file}: measures the speed of the site and does not ask for the call (scripts/speed-on-call.mjs)`] : [];
  });
}

const CLOCK = String.raw`(?:performance|Date)\.now\(\)`, SPAN = String.raw`${CLOCK} *- *[\w.]+`;
const JUDGED = new RegExp([
  String.raw`\b(?:assert|expect)\b[^;]{0,160}?${CLOCK}`,
  String.raw`\b(?:const|let|var) +\w+ *= *${SPAN} *[<>]`,
  String.raw`${SPAN} *[<>][^;{}]{0,60}\) *\{?\s*(?:throw|fail|console|process\.exit|\w+\.push)`,
  String.raw`largest-contentful-paint|first-contentful-paint|long-animation-frame|longtask|event-timing|web-vitals|emulateNetworkConditions|Performance\.getMetrics|performance\.(?:measure|timing)\b|console\.time|hrtime|metadata\.timestamp`,
  String.raw`[Tt]racing\.start|startTracing|getEntriesByType\(["'](?:navigation|paint)|type: *["']paint["']|\.timing\(\)|new Date\(\) *-|\.timeStamp *-|- *[\w.]+\.timeStamp\b`,
  String.raw`\blighthouse +https?:|["']lighthouse["']|hyperfine|time_(?:starttransfer|total)|perf_counter|time\.time\(\)|CACurrentMediaTime|CFAbsoluteTimeGetCurrent|(?:^|[;&|\n]) *time +(?:node|curl|npx|pnpm|python3?)\b`,
].join("|"), "g");
const WAIT_DEADLINE_OR_FRESH_NAME = new RegExp([
  String.raw`\(? *${SPAN} *\)? *[<>]=?`, String.raw`${CLOCK} *[<>]=?`, String.raw`(?<!=)[<>]=? *${CLOCK}(?: *- *[\w.]+)?`, String.raw`${CLOCK} *(?:\+|- *\d)`,
  String.raw`[\w.]+ *- *\( *${SPAN} *\)`, String.raw`[\w.]+ *- *${CLOCK}`,
  String.raw`\$\{ *${CLOCK} *\}`, String.raw`["'] *\+ *${CLOCK}`, String.raw`(?:new Date|String)\( *${CLOCK} *\)`, String.raw`\.(?:set|append)\( *["'][^"']*["'], *${CLOCK} *\)`,
].join("|"), "g");

/** What a script outside the repository measures in time. Nobody keeps a list for those, so a wait, a deadline and a new name for a file do not count. */
export function timesIn(text) {
  const found = text.match(JUDGED) ?? [], kept = new Set();
  let rest = text.replace(JUDGED, "0").replace(WAIT_DEADLINE_OR_FRESH_NAME, "0");
  rest = rest.replace(new RegExp(String.raw`(?<![\w.])(\w+) *(?:\?\?|\|\|)?= *${CLOCK}(?! *-)`, "g"), (_, name) => { kept.add(name); return `${name};`; });
  for (const [, now, loop] of rest.matchAll(/requestAnimationFrame\( *(?:async *)?(?:\(? *(\w+) *\)? *=>|(\w+) *\))/g)) {
    const name = now ?? rest.match(new RegExp(String.raw`function +${loop}\( *(\w+)|\b${loop} *= *(?:async *)?\(? *(\w+) *\)? *=>`))?.slice(1).find(Boolean);
    if (name) kept.add(name);
  }
  found.push(...(rest.match(new RegExp(CLOCK, "g")) ?? []));
  for (const name of kept) found.push(...(rest.match(new RegExp(String.raw`(?:\b${name} *- *[\w.]+|[\w.]+ *- *(?:[\w.]+\.)?${name}\b|push\([^;\n]{0,80}\b${name}\b)(?![\w.])(?! *\)? *[<>])`, "g")) ?? []));
  return [...new Set(found.map((one) => one.trim()))];
}
