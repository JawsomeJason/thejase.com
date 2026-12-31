import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { globSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";
import { build } from "astro";
import siteConfig from "../astro.config.mjs";
import { EDUCATION } from "./check-facts.mjs";

const NAMES_EDUCATION = /University of Tennessee|Computer Science|\bbachelor|\bB\.S\.|\bdiploma|\bgraduat(?:e[ds]?|ion)\b/i;
const skip = spawnSync("pdftotext", ["-v"]).error && "pdftotext is not installed (brew install poppler)";
const plain = (text) => text.replace(/&#(?:39|x27);|’/g, "'").replace(/\s+/g, " ").trim();
const outDir = mkdtempSync(path.join(tmpdir(), "career-"));

before(() => build({ ...siteConfig, configFile: false, outDir, logLevel: "error" }));
after(() => rmSync(outDir, { recursive: true }));

for (const page of ["resume", "resume-lcars"])
  test(`/${page}/ has the education line and nothing beside it`, () => {
    const html = readFileSync(path.join(outDir, page, "index.html"), "utf8");
    const [, under] = html.match(/<h2[^>]*>Education<\/h2>([\s\S]*?)<\/main>/);
    assert.equal(plain(under.replace(/<p class="lcars-code">.*?<\/p>/, "").replace(/<[^>]+>/g, " ")), EDUCATION);
  });

test("the PDF of the resume ends with the education line", { skip }, () => {
  const text = plain(execFileSync("pdftotext", ["-raw", "-enc", "UTF-8", path.join(outDir, "resume.pdf"), "-"], { encoding: "utf8" }));
  assert.equal(text.split(" Education ").at(-1), EDUCATION);
});

test("no built file words the education in another way", () => {
  const others = globSync("**/*.{html,txt,xml,json}", { cwd: outDir }).flatMap((file) => {
    const rest = plain(readFileSync(path.join(outDir, file), "utf8")).replaceAll(EDUCATION, "");
    const at = rest.search(NAMES_EDUCATION);
    return at < 0 ? [] : [`${file}: ${rest.slice(Math.max(0, at - 40), at + 80)}`];
  });
  assert.deepEqual(others, []);
});

test("The resume lists the jobs, newest first", () => {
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
});
