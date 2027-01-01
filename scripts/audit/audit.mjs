import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { report } from "../check.mjs";
import { serve } from "../serve.mjs";
import { startOnlyOnCall } from "../speed-on-call.mjs";
import { CHECKS, RUNS, THROTTLE } from "./checks.mjs";

const RESULTS = fileURLToPath(new URL("../../audit-results/", import.meta.url));
const TOPICS = ["axe", "contrast", "keyboard", "names", "hit areas", "no JavaScript", "reduced motion", "layout", "speed", "weight"];
const LEVELS = { fail: "Broken", warn: "Goal missed", review: "For a person to judge" };
async function pagesOf(arg) {
  if (/^https?:\/\//.test(arg)) {
    const { host, pathname } = new URL(arg);
    return { pages: [{ url: arg, name: host + pathname }], close() {} };
  }
  const root = path.resolve(arg);
  if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) throw new Error(`not a URL or a folder: ${arg}`);
  const files = readdirSync(root, { recursive: true }).map((f) => f.split(path.sep).join("/"))
    .filter((f) => f.endsWith(".html") && !/(^|\/)(node_modules|\.[^/]+)\//.test(f)).sort();
  if (!files.length) throw new Error(`no HTML pages in ${arg}`);
  const server = await serve(root);
  return {
    pages: files.map((f) => {
      const route = `/${f.replace(/(^|\/)index\.html$/, "$1")}`;
      return { url: server.origin + route.split("/").map(encodeURIComponent).join("/"), name: path.basename(root) + route };
    }),
    close: server.close,
  };
}

export async function auditPage(browser, { url, name, ready, line }, folder, only = Object.keys(CHECKS)) {
  mkdirSync(folder, { recursive: true });
  const found = new Map();
  const measures = { axe: {}, contrast: {}, keyboard: {} };
  const screenshots = [];
  const out = {
    measures,
    add(topic, level, message, { targets = [], where } = {}) {
      const key = `${topic}|${level}|${message}`;
      const f = found.get(key) ?? { topic, level, message, targets: [], where: [] };
      f.targets = [...new Set([...f.targets, ...targets])];
      if (where && !f.where.includes(where)) f.where.push(where);
      found.set(key, f);
    },
    async shot(page, label) {
      const file = `${label.replace(/\W+/g, "-").toLowerCase()}.png`;
      // A fullPage capture drops forced colors in Chromium, so those pages get a tall window instead: https://github.com/microsoft/playwright/issues/44041
      const forced = label.startsWith("forced");
      const size = page.viewportSize();
      if (forced) await page.setViewportSize({ width: size.width, height: await page.evaluate(() => document.documentElement.scrollHeight) });
      await page.screenshot({ path: path.join(folder, file), fullPage: !forced, animations: "disabled" });
      if (forced) await page.setViewportSize(size);
      screenshots.push(file);
    },
  };
  for (const check of only) {
    try {
      await CHECKS[check]({ browser, url, ready, line }, out);
    } catch (error) {
      out.add(check, "fail", `the check could not finish: ${error.message.split("\n")[0]}`);
    }
  }
  return { name, url, findings: [...found.values()], measures, screenshots };
}

const some = (list, n) => list.slice(0, n).map((t) => `\`${t.replaceAll("`", "'")}\``).join(", ") + (list.length > n ? ` and ${list.length - n} more` : "");

export function markdown(pages) {
  const lines = ["# Page audit", "", `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC. Broken things fail. Weight and speed are goals, so they only warn.`, ""];
  for (const { name, url, findings, measures, screenshots, folder } of pages) {
    const of = (level) => findings.filter((f) => f.level === level);
    lines.push(`## ${name}`, "", url, "", `**${of("fail").length ? "Fails" : "Passes"}**: ${of("fail").length} broken, ${of("warn").length} goals missed, ${of("review").length} for a person to judge.`, "");
    lines.push("| Check | Result |", "| --- | --- |");
    for (const topic of TOPICS) {
      const counts = Object.keys(LEVELS).map((l) => [l, of(l).filter((f) => f.topic === topic).length]).filter(([, n]) => n);
      lines.push(`| ${topic} | ${counts.map(([l, n]) => `${LEVELS[l].toLowerCase()}: ${n}`).join(", ") || "clean"} |`);
    }
    for (const [level, title] of Object.entries(LEVELS)) {
      if (!of(level).length) continue;
      lines.push("", `### ${title}`, "");
      for (const f of of(level))
        lines.push(`- **${f.topic}**: ${f.message}${f.where.length ? ` [${f.where.join("; ")}]` : ""}${f.targets.length ? `. ${some(f.targets, 4)}` : ""}`);
    }
    const { speed, contrast, keyboard } = measures;
    lines.push("", "### Measured", "");
    if (speed) {
      if (speed.lcpMs !== null) lines.push(`- LCP ${speed.lcpMs} ms (${speed.lcpRange.join(" to ")}), and ${speed.lcpWithConnectionMs} ms with the connection of this computer, on \`${speed.lcpElement}\``);
      lines.push(`- Layout shift ${speed.cls}`, `- Transfer in KB: ${Object.entries(speed.kib).map(([k, v]) => `${k} ${v}`).join(", ")}`, `- ${THROTTLE}`);
    }
    const lowest = Object.entries(contrast).filter(([, c]) => c.lowest).map(([where, c]) => `${where} ${c.lowest}`);
    if (lowest.length) lines.push(`- Lowest passing text contrast: ${lowest.join(", ")}`);
    for (const [where, stops] of Object.entries(keyboard)) lines.push(`- Focus order, ${where}: ${stops.length} stops. ${stops.map((s) => s.name || s.path).join(" > ")}`);
    lines.push(`- Screenshots in \`${folder}/\`: ${screenshots.join(", ")}`, "");
  }
  lines.push("Contrast failures come from axe's color-contrast rule, checked against the painted pixels where axe cannot tell. Every element is listed in report.json.", "");
  return lines.join("\n");
}

async function main(args) {
  if (!args.length) {
    console.error("usage: pnpm audit:page <url or folder>...");
    return 2;
  }
  startOnlyOnCall(`pnpm audit:page ${args.join(" ")}`);
  const results = path.join(RESULTS, new Date().toISOString().slice(0, 19).replaceAll(":", "-"));
  const sources = [];
  const pages = [];
  let browser;
  try {
    for (const arg of args) sources.push(await pagesOf(arg));
    browser = await chromium.launch();
    for (const page of sources.flatMap((s) => s.pages)) {
      const folder = `${pages.length + 1}-${page.name.replace(/\W+/g, "-").replace(/^-|-$/g, "").toLowerCase()}`;
      console.log(`auditing ${page.name}`);
      pages.push({ ...(await auditPage(browser, page, path.join(results, folder))), folder });
    }
  } finally {
    await browser?.close();
    for (const s of sources) s.close();
  }
  writeFileSync(path.join(results, "report.json"), JSON.stringify({ runs: RUNS, throttling: THROTTLE, pages }, null, 2));
  writeFileSync(path.join(results, "report.md"), markdown(pages));
  const line = (level) => pages.flatMap((p) => p.findings.filter((f) => f.level === level).map((f) => `${p.name}: ${f.topic}: ${f.message}`));
  const code = report(line("fail"), line("warn"));
  console.log(`${line("review").length} for a person to judge\nreport: ${path.join(results, "report.md")}`);
  return code;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2)).catch((error) => {
    console.error(error.message);
    return 2;
  });
}
