import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createServer as createSecureServer } from "node:https";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import playwright from "playwright";
import { answer, brands } from "./in-browser.mjs";

test("webkit: no page is loaded ahead, because one that somebody visits meanwhile can stay white", async () => {
  const folder = mkdtempSync(path.join(tmpdir(), "https-"));
  const [key, cert] = ["key.pem", "cert.pem"].map((name) => path.join(folder, name));
  execFileSync("openssl", ["req", "-x509", "-newkey", "rsa:2048", "-nodes", "-keyout", key, "-out", cert, "-days", "1", "-subj", "/CN=localhost"], { stdio: "ignore" });
  const ahead = [];
  const secure = createSecureServer({ key: readFileSync(key), cert: readFileSync(cert) }, (request, response) => {
    if (request.headers["sec-purpose"]) ahead.push(request.url);
    answer(request, response);
  });
  await new Promise((ready) => secure.listen(0, "127.0.0.1", ready));
  const origin = `https://localhost:${secure.address().port}`;
  const browser = await playwright.webkit.launch();
  try {
    const page = await browser.newPage({ ignoreHTTPSErrors: true, hasTouch: true, viewport: { width: 412, height: 915 } });
    const link = page.locator(`.tile[data-brand="${brands[0]}"] > a`);
    await page.goto(origin);
    await link.tap();
    await page.waitForURL(`${origin}/${brands[0]}/`);
    assert.deepEqual(ahead, []);
  } finally {
    await browser.close();
    secure.close();
    secure.closeAllConnections();
    rmSync(folder, { recursive: true, force: true });
  }
});
