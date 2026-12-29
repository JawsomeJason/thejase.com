import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { after, before, test } from "node:test";
import { chromium } from "playwright";
import { serve } from "./serve.mjs";
import { printResume } from "./print-resume.mjs";

const wordsIn = (text) => text.split(/[\s•]+/).filter(Boolean).join(" ");
const skip = spawnSync("pdftotext", ["-v"]).error && "pdftotext is not installed (brew install poppler)";
const BUILT = new URL("../public/resume.pdf", import.meta.url);
const OURS = /^(?:https:\/\/(?:thejase\.com|linkedin\.com|github\.com)\/|mailto:someone@example\.com$)/;
const EMAIL = "someone@example.com";

let site;
before(async () => { site = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

const read = (tool, pdf, ...options) => execFileSync(tool, [...options, "-"], { input: pdf, encoding: "utf8" });

test("the PDF reads in the order of the page, with its words apart", { skip }, async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`${site.origin}/resume/`);
  await page.emulateMedia({ media: "print" });
  const shown = wordsIn(await page.locator("main").innerText());
  await browser.close();
  assert.match(shown, /^Jason T\. Featheringham /);
  const printed = wordsIn(execFileSync("pdftotext", ["-raw", "-enc", "UTF-8", "-", "-"], { input: await printResume(`${site.origin}/resume/`, ""), encoding: "utf8" }));
  assert.equal(printed.replaceAll(" , ", ", "), shown);
});

test("the PDF is one tagged page with fonts that old readers know, and only it has the address", { skip }, async () => {
  const pdf = await printResume(`${site.origin}/resume/`, EMAIL);
  for (const file of [pdf, readFileSync(BUILT)]) assert.match(read("pdfinfo", file), /Pages:\s+1\n/);
  const facts = read("pdfinfo", pdf);
  assert.match(facts, /Title:\s+Jason Featheringham Resume/);
  assert.match(facts, /Tagged:\s+yes/);
  assert.doesNotMatch(read("pdffonts", pdf), /Type 3/);
  assert.match(execFileSync("pdftotext", ["-", "-"], { input: pdf, encoding: "utf8" }), new RegExp(EMAIL));
  const html = await (await fetch(`${site.origin}/resume/`)).text();
  assert.doesNotMatch(html, /mailto:|@example/);
});

test("every link of the PDF leads to the site, to LinkedIn, to GitHub or to the address", async () => {
  const pdf = (await printResume(`${site.origin}/resume/`, EMAIL)).toString("latin1");
  const links = [...pdf.matchAll(/\/URI\s*\(([^)]*)\)/g)].map(([, link]) => link);
  assert.ok(links.length > 14, `found ${links.length} links`);
  assert.deepEqual(links.filter((link) => !OURS.test(link)), []);
});

test("each job reads as company, title, dates, then its lines, and an apostrophe is an apostrophe", { skip }, () => {
  const source = readFileSync(new URL("../src/content/resume.md", import.meta.url), "utf8");
  for (const options of [["-raw"], []]) {
    const text = wordsIn(execFileSync("pdftotext", [...options, "-enc", "UTF-8", fileURLToPath(BUILT), "-"], { encoding: "utf8" }));
    for (const [, company, title, dates, line] of source.matchAll(/^### (.+)\n(.+)\n(.+)\n\n- (.+)/gm)) {
      const start = wordsIn([company, title, dates.replace(" - ", " – "), line.replaceAll("'", "’")].join(" "));
      assert.ok(text.includes(start), start);
    }
    assert.doesNotMatch(text, /\u02BC/);
  }
});
