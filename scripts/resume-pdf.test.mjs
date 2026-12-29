import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PRINTED, wordsOf } from "./print-resume.mjs";

test("the PDF of the resume was printed from the words of today", () => {
  const { words, pdf } = JSON.parse(readFileSync(PRINTED.mark, "utf8"));
  assert.equal(wordsOf(readFileSync(PRINTED.words)), words, "the words changed after the last print. Run: RESUME_EMAIL=... pnpm resume:pdf");
  assert.equal(wordsOf(readFileSync(PRINTED.pdf)), pdf, "public/resume.pdf is not the file that was printed");
});
