import assert from "node:assert/strict";
import { test } from "node:test";
import { answer, home, inBrowser } from "./in-browser.mjs";

test("when a note can't be sent, the answer keeps the words and gives a mail link", async () => {
  await inBrowser("chromium", ["/", "/contact/"], async (page, address) => {
    await page.route("**/api/contact", (route) => route.fulfill({ status: 502, contentType: "application/json", body: "{}" }));
    await page.goto(home + address + (address === "/" ? "#your-idea" : ""));
    await page.fill("#idea", "A test");
    await page.fill("[name=name]", "A visitor");
    await page.fill("[name=email]", "visitor@example.com");
    await page.locator(".ask .fields > button").click();
    await page.locator('.ask [role="status"] a[href^="mailto:"]').waitFor({ timeout: 5000 });
    assert.equal(await page.inputValue("#idea"), "A test");
  });
});
