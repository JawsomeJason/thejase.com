import assert from "node:assert/strict";
import { test } from "node:test";
import { focused, home, inBrowser, tabKey } from "./in-browser.mjs";

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: PagerDuty's invitation works by keys alone, and Tab leaves it`, async () => {
    await inBrowser(engine, ["/pagerduty/"], async (page, address) => {
      const tabTo = async (name) => {
        for (let presses = 0; presses < 40; presses++) {
          if ((await focused(page)) === name) return;
          await page.keyboard.press(tabKey(engine));
        }
        assert.fail(`Tab does not reach "${name}"`);
      };
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(home + address);
      await page.waitForSelector(".part.first [data-ready]");
      await tabTo("name");
      await page.keyboard.type("Ada Lovelace");
      await tabTo("email");
      await page.keyboard.type("ada@example.com");
      await page.keyboard.press(tabKey(engine));
      await page.keyboard.press("ArrowDown");
      await tabTo("Add");
      await page.keyboard.press("Enter");
      await tabTo("Close");
      await page.keyboard.press(tabKey(engine));
      assert.ok(await page.evaluate(() => !document.activeElement.shadowRoot?.activeElement?.closest(".veil")), "Tab goes round in the dialog");
      await page.keyboard.press(engine === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
      await page.keyboard.press(engine === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
      assert.equal(await focused(page), "Send Invites");
      await page.keyboard.press("Enter");
      await page.locator(".part.first [data-ready]").getByText("Ada Lovelace").first().waitFor({ timeout: 5000 });
    });
  });
