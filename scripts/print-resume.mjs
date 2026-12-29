/**
 * Prints /resume/ to public/resume.pdf, so paper and page never differ.
 * Run it after a change of the resume: RESUME_EMAIL=... pnpm resume:pdf
 * The address goes onto the paper only.
 */
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const TITLE = "Jason Featheringham Resume";
const SITE = "https://thejase.com";

export async function printResume(address, email = process.env.RESUME_EMAIL) {
  const browser = await chromium.launch().catch((error) => {
    throw new Error(`No browser can print the resume here. Run: pnpm exec playwright install --only-shell chromium\n${error.message}`);
  });
  try {
    const page = await browser.newPage();
    await page.goto(address);
    await page.emulateMedia({ media: "print" });
    await page.evaluate(
      async ([title, email, site]) => {
        document.title = title;
        if (email) document.querySelector(".reach").prepend(Object.assign(document.createElement("a"), { href: `mailto:${email}`, textContent: email }), " ");
        for (const link of document.querySelectorAll("a[href^='/']")) link.href = new URL(link.getAttribute("href"), site);
        // The cuts for paper load only when paper asks for them, and a page printed before that has other line breaks.
        const cuts = [...document.fonts].filter(({ family }) => family.includes("Print"));
        if (!cuts.length) throw new Error("the page has no fonts for paper");
        await Promise.all(cuts.map((cut) => cut.load()));
        await document.fonts.ready;
      },
      [TITLE, email, SITE],
    );
    return await page.pdf({ preferCSSPageSize: true, printBackground: true, tagged: true, outline: true });
  } finally {
    await browser.close();
  }
}

/** The words that the paper must hold. The PDF stands in public/, and this mark says from which words it was printed. */
export const wordsOf = (source) => createHash("sha256").update(source).digest("hex");
const root = new URL("..", import.meta.url);
export const PRINTED = { pdf: new URL("public/resume.pdf", root), words: new URL("src/content/resume.md", root), mark: new URL("src/data/resume-printed.json", root) };

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.env.RESUME_EMAIL) throw new Error("Name the address for the paper: RESUME_EMAIL=... pnpm resume:pdf");
  const { serve } = await import("./serve.mjs");
  const site = await serve(fileURLToPath(new URL("dist/", root)));
  try {
    const pdf = await printResume(`${site.origin}/resume/`);
    await writeFile(PRINTED.pdf, pdf);
    await writeFile(PRINTED.mark, `${JSON.stringify({ words: wordsOf(await readFile(PRINTED.words)), pdf: wordsOf(pdf) }, null, 2)}\n`);
  } finally {
    site.close();
  }
}
