import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { build } from "astro";
import siteConfig from "../astro.config.mjs";

test("The resume lists the jobs, newest first", async () => {
  const outDir = mkdtempSync(path.join(tmpdir(), "career-"));
  try {
    await build({ ...siteConfig, configFile: false, outDir, logLevel: "error" });
    const html = readFileSync(path.join(outDir, "resume", "index.html"), "utf8");
    const jobs = [...html.matchAll(/<h3>([\s\S]*?)<\/h3>[\s\S]*?<p class="dates">([\s\S]*?)<\/p>/g)].map((job) => job.slice(1).map((part) => part.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim()).join(", "));
    assert.deepEqual(jobs, [
      "Independent Consultant, Mar 2026 – Present",
      "Kickstarter, Mar 2023 – Feb 2026",
      "Humu, Jun 2022 – Jan 2023",
      "Unicycle, Oct 2021 – Apr 2022",
      "Brightwheel, Jul 2019 – Sep 2021",
      "Clover Health, Feb 2018 – May 2019",
      "NerdWallet, Nov 2016 – Nov 2017",
      "PagerDuty, Jul 2014 – Apr 2016",
      "One Kings Lane, Nov 2011 – Jun 2014",
      "Scripps Networks Interactive, Oct 2009 – Aug 2011",
    ]);
  } finally {
    rmSync(outDir, { recursive: true });
  }
});
