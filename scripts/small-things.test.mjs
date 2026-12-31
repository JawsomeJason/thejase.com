import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import playwright from "playwright";
import sharp from "sharp";
import { putIn } from "../src/small-things/shared/put-in.js";
import { stayHome } from "./in-browser.mjs";
import { serve } from "./serve.mjs";
import { answerTo, answers, ANSWERED_AT } from "./weather/answers.mjs";

const { companies } = JSON.parse(readFileSync(new URL("../src/content/deck.json", import.meta.url), "utf8"));
const COMPANY = new RegExp(`\\b(?:${Object.values(companies).map(({ name }) => name.replace(" ", "[ -]?")).join("|")})\\b`, "i");
const SIZES = [{ width: 412, height: 860 }, { width: 1512, height: 830 }];

let site;
before(async () => { site = await serve(fileURLToPath(new URL("../dist/", import.meta.url))); });
after(() => site.close());

const middleOf = async (page, selector) => {
  const { x, y, width, height } = await page.locator(selector).boundingBox();
  return { x: x + width / 2, y: y + height / 2, reach: width / 3 };
};
const press = async (page, selector, key) => {
  await page.locator(selector).focus();
  await page.keyboard.press(key);
};

const copy = async (page, text) => {
  await page.evaluate((text) => {
    const field = document.createElement("textarea");
    field.value = text;
    document.body.append(field);
    field.select();
  }, text);
  await page.keyboard.press("ControlOrMeta+c");
  await page.evaluate(() => document.querySelector("body > textarea:last-of-type").remove());
};

// `places` are where the hand presses and where it lets go, and `then` is the number that this gives from the lowest one.
const useThermostat = async (page, { root, part, places, then }) => {
  const input = `${root} input`;
  const says = (text) => page.waitForFunction(([input, text]) => document.querySelector(input).getAttribute("aria-valuetext") === text, [input, text], { timeout: 6000 });
  await says("68 degrees, resting");
  await press(page, input, "ArrowRight");
  await says("69 degrees, heating");
  await says("69 degrees, resting");
  await page.keyboard.press("PageDown");
  await says("66 degrees, cooling");
  await page.evaluate((input) => {
    globalThis.told = [];
    document.querySelector(input).addEventListener("input", ({ target }) => told.push(target.value));
  }, input);
  await page.keyboard.press("End");
  await page.waitForTimeout(500);
  assert.deepEqual([...new Set(await page.evaluate(() => told))], ["80"], "the value goes back while the part is on its way");
  await says("80 degrees, heating");
  await page.evaluate((input) => {
    const slider = document.querySelector(input);
    for (const value of [79, 80]) {
      slider.value = value;
      slider.dispatchEvent(new Event("input", { bubbles: true }));
    }
  }, input);
  await page.waitForTimeout(500);
  assert.equal(await page.inputValue(input), "80", "it misses a value that is set while it moves");
  await page.keyboard.press("ArrowRight");
  assert.equal(await page.inputValue(input), "80", "it goes past its end");
  await page.keyboard.press("Home");
  await says("58 degrees, cooling");
  await page.waitForTimeout(500);
  const { x, y, width } = await page.locator(part).boundingBox();
  const [from, to] = places.map(([across, down]) => [x + across * width, y + down * width]);
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 12 });
  await page.waitForTimeout(150);
  assert.equal(await page.inputValue(input), then, "it does not follow the hand");
  await page.mouse.up();
  await page.waitForTimeout(500);
  assert.equal(await page.inputValue(input), then, "it goes on after a hand that stood still");
};

const USES = {
  // A quarter of a turn is six steps of 15 degrees.
  thermostat: (page) => useThermostat(page, { root: ".thermostat", part: ".thermostat-dial", places: [[0.5, 0.14], [0.86, 0.5]], then: "64" }),
  async "weather-card"(page) {
    const says = () => page.evaluate(() => ({ place: document.querySelector(".weather-place").value, degrees: document.querySelector(".weather summary span").textContent, words: document.querySelector(".weather output").textContent }));
    const saved = Object.fromEntries([
      ...["41.85,-87.65", "47.61,-122.33"].map((at) => `https://api.weather.gov/points/${at}`),
      ...["chicago", "seattle"].map((place) => answers[place].point.properties.forecastHourly),
    ].map((address) => [address, answerTo(address)[1]]));
    await page.evaluate(([saved, now]) => {
      Date.now = () => now;
      globalThis.asked = [];
      globalThis.fetch = async (address) => {
        asked.push(address);
        await new Promise((done) => setTimeout(done, 30));
        if (globalThis.isDown) throw new TypeError("down");
        return address in saved ? new Response(JSON.stringify(saved[address])) : new Response('{ "features": [] }');
      };
    }, [saved, ANSWERED_AT]);
    assert.deepEqual([await page.evaluate(() => asked.length), (await says()).degrees], [0, "Now"], "a number shows before an answer");
    await press(page, ".weather summary", "Enter");
    await page.waitForTimeout(700);
    assert.deepEqual(await says(), { place: "Chicago, IL", degrees: "38°", words: "Staying dry" });
    await press(page, ".weather summary", "Enter");
    await page.locator(".weather-place").click();
    await page.keyboard.type("sea");
    assert.equal((await says()).degrees, "Now", "the number of Chicago stands under another name");
    await page.keyboard.press("Escape");
    assert.equal((await says()).degrees, "38°", "Escape does not bring the old place back");
    await page.locator(".weather-place").fill("Chicago, IL ");
    await page.keyboard.press("Enter");
    assert.equal((await says()).degrees, "38°", "a space after the name takes the number away");
    for (const [name, seen] of [["seattle", { place: "Seattle, WA", degrees: "49°", words: "Rain until 11 PM" }], ["Tokyo", { place: "Tokyo", degrees: "–°", words: "No such place in the US" }]]) {
      await page.locator(".weather-place").fill(name);
      await page.keyboard.press("Enter");
      await page.waitForTimeout(300);
      assert.deepEqual(await says(), seen);
    }
    await page.evaluate(() => { globalThis.isDown = true; });
    await page.locator(".weather-place").fill("Boston");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    assert.deepEqual(await says(), { place: "Boston", degrees: "–°", words: "No answer right now" });
    await page.evaluate(() => { globalThis.isDown = false; });
    await page.locator(".weather-place").fill("seattle");
    await page.keyboard.press("Enter");
    await page.waitForTimeout(300);
    assert.equal((await says()).degrees, "49°", "it does not ask again after a failure");
    const throwIn = async (steps) => {
      const { x, y, height } = await page.locator(".weather").boundingBox();
      await page.evaluate(() => {
        const word = document.querySelector(".weather summary span");
        globalThis.highest = Infinity;
        const look = () => { highest = Math.min(highest, word.getBoundingClientRect().top); requestAnimationFrame(look); };
        look();
      });
      await page.mouse.move(x + 20, y + height - 4);
      await page.mouse.down();
      for (let step = 1; step <= steps; step++) {
        await page.mouse.move(x + 20, y + height - 4 - (height * 0.5 * step) / steps);
        await page.waitForTimeout(12);
      }
      await page.mouse.up();
      await page.waitForTimeout(1200);
      assert.ok(await page.evaluate(() => document.querySelector(".weather").open), "a pull does not open it");
      const highest = await page.evaluate(() => globalThis.highest);
      await press(page, ".weather summary", "Enter");
      await page.waitForTimeout(700);
      assert.ok(!(await page.evaluate(() => document.querySelector(".weather").open)), "Enter does not close it");
      return highest;
    };
    const [slow, fast] = [await throwIn(50), await throwIn(4)];
    assert.ok(slow - fast > 25, `a fast pull throws the temperature only ${slow - fast} px higher than a slow one`);
    await press(page, ".weather summary", "Enter");
    await page.waitForTimeout(700);
    for (const isOpen of [false, true]) {
      await page.locator(".weather summary b").click();
      await page.waitForTimeout(700);
      assert.equal(await page.evaluate(() => document.querySelector(".weather").open), isOpen, "a click on the heading does nothing");
    }
    const { x, y, height } = await page.locator(".weather").boundingBox();
    await page.evaluate(() => {
      const card = document.querySelector(".weather");
      globalThis.strip = [];
      const look = () => { strip.push(parseFloat(card.style.getPropertyValue("--_edge")) / card.clientHeight); requestAnimationFrame(look); };
      look();
    });
    await page.mouse.move(x + 20, y + height * 0.45);
    await page.mouse.down();
    await page.mouse.move(x + 20, y + height * 1.2, { steps: 12 });
    await page.waitForTimeout(60);
    const held = await page.evaluate(() => strip.length);
    await page.mouse.up();
    await page.waitForTimeout(700);
    const strip = await page.evaluate(() => globalThis.strip);
    const atRest = strip.at(-1);
    assert.ok(Math.min(...strip) > atRest * 0.7, `a pull past the end squeezes the strip to ${Math.min(...strip) / atRest} of its height`);
    const back = strip.slice(held - 1);
    const jump = Math.max(...back.slice(1).map((edge, at) => edge - back[at]));
    assert.ok(jump < atRest * 0.12, `the strip jumps back by ${jump / atRest} of its height in one picture`);
  },
  async "task-card"(page) {
    const fit = () => page.evaluate(() => {
      const [card, status] = [document.querySelector(".task"), document.querySelector(".task-status")];
      return { notch: parseFloat(getComputedStyle(card).getPropertyValue("--_notch")), wide: status.offsetWidth };
    });
    const before = await fit();
    await page.selectOption(".task select", "todo");
    await page.waitForTimeout(500);
    const small = await fit();
    assert.ok(small.wide < before.wide - 20, "the notch does not close");
    const over = await page.evaluate(async () => {
      const select = document.querySelector(".task select");
      select.value = "doing";
      select.dispatchEvent(new Event("change", { bubbles: true }));
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return document.querySelector(".task-status").offsetWidth;
    });
    assert.ok(Math.abs(over - before.wide) < 1, `the card gives the status only ${over} of ${before.wide} px at once`);
  },
  async lcars(page) {
    const name = () => page.locator(".lcars-title").evaluate((input) => input.getBoundingClientRect().width);
    const before = await name();
    await page.fill(".lcars-title", "Ada");
    assert.ok((await name()) < before - 20, "the bar does not take the room");
    await page.locator(".lcars label").nth(1).click({ position: { x: 5, y: 5 } });
    await page.locator(".lcars-lines:visible [type=text]").last().fill("Bread");
    assert.equal(await page.locator(".lcars label b").nth(1).textContent(), "-04");
    await press(page, ".lcars [type=radio]:checked", "ArrowDown");
    assert.deepEqual(await page.locator(".lcars ul").evaluateAll((lists) => lists.map((list) => list.checkVisibility())), [false, false, true]);
  },
  async "pull-menu"(page) {
    const chosen = () => page.locator(".pull-menu :checked").inputValue();
    const card = () => page.locator(".pull-chip b").textContent();
    await page.evaluate(() => { globalThis.heard = []; addEventListener("change", ({ target }) => heard.push(target.value)); });
    const { x, y } = await middleOf(page, ".pull-swatch");
    const pull = async (...way) => {
      await page.mouse.move(x, y);
      await page.mouse.down();
      for (const [right, down] of way) await page.mouse.move(x + right, y + down, { steps: 6 });
    };
    await pull([60, 0]);
    assert.equal(await card(), "Rose", "the card does not show the color before it is let go");
    const held = await middleOf(page, ".pull-swatch");
    assert.ok(Math.hypot(held.x - x - 60, held.y - y) < 1, "the swatch is not under the hand");
    await page.mouse.move(x + 60, y + 28, { steps: 6 });
    assert.equal(await card(), "Rose", "a hand just past the border loses the color");
    assert.equal(await chosen(), "clay");
    await page.mouse.up();
    assert.deepEqual([await chosen(), await page.evaluate(() => heard)], ["rose", ["rose"]], "the page does not hear the choice");
    await page.waitForTimeout(500);
    await pull([0, 60]);
    await page.waitForTimeout(100);
    await page.mouse.move(x, y + 4, { steps: 6 });
    await page.mouse.up();
    assert.equal(await chosen(), "rose", "the way back to the middle does not undo");
    await page.waitForTimeout(500);
    await pull([0, 60]);
    await page.keyboard.press("Escape");
    await page.mouse.up();
    assert.equal(await chosen(), "rose", "Escape does not end the pull");
    await page.waitForTimeout(500);
    await page.mouse.click(x, y);
    await page.locator(".pull-menu label", { hasText: "Teal" }).click();
    assert.deepEqual([await chosen(), await card()], ["teal", "Teal"], "a click does not choose");
    await press(page, ".pull-menu :checked", "ArrowRight");
    assert.equal(await chosen(), "sage", "the keys do not choose");
  },
  async frame(page) {
    await page.evaluate(() => { document.body.style.minBlockSize = "3000px"; });
    const at = await page.evaluate(() => {
      scrollTo(0, document.querySelector(".stay-frame").getBoundingClientRect().top + scrollY + 60);
      return document.querySelector(".stay-tab").getBoundingClientRect().top;
    });
    assert.equal(Math.round(at), 16, "the frame does not stay");
  },
  async keyboard(page) {
    const field = page.locator(".keyboard-display input");
    const key = (code) => page.locator(`[data-code=${code}]`);
    const seen = (code) => key(code).evaluate((el) => !el.classList.contains("is-away") && Number(getComputedStyle(el).opacity));
    await field.click();
    const isPhone = !(await page.locator(".keyboard-edge").isVisible());
    const [real, onScreen] = isPhone ? ["1", "Numpad1"] : ["a", "KeyA"];
    await page.keyboard.down(real);
    assert.ok(await key(onScreen).evaluate((el) => el.classList.contains("is-down")), "a real key does not press the one on the screen");
    await page.keyboard.up(real);
    await key(isPhone ? "Numpad2" : "KeyB").click();
    assert.equal(await field.inputValue(), isPhone ? "12" : "ab");
    const keys = page.locator(".keyboard-keys button");
    const names = await keys.evaluateAll((all) => all.map((one) => one.ariaLabel ?? one.textContent.trim()));
    assert.ok(names.length > 100 && names.every(Boolean), `${names.filter(Boolean).length} of ${names.length} keys have a name`);
    await page.keyboard.press("Tab");
    const ring = await key(onScreen).evaluate((one) => { one.focus({ focusVisible: true }); return [one, one.firstElementChild].map((part) => getComputedStyle(part).outlineStyle); });
    assert.deepEqual(ring, ["none", "solid"], "the ring of a key does not sit on its cap");
    await field.focus();
    const narrowest = () => page.evaluate(() => Math.min(...[...document.querySelectorAll(".keyboard-keys button:not(.is-away)")].flatMap((one) => [one.getBoundingClientRect().width, one.getBoundingClientRect().height])));
    assert.ok((await narrowest()) >= 24, "a key is smaller than 24 px");
    const taken = await field.evaluate((el) => ["Tab", "f", "r"].map((key) => !el.dispatchEvent(new KeyboardEvent("keydown", { key, ctrlKey: key !== "Tab", bubbles: true, cancelable: true }))));
    assert.deepEqual(taken, [false, false, false], "it takes Tab or a shortcut from the browser");

    await field.fill("12*4");
    await page.keyboard.down("Enter");
    await page.keyboard.down("Enter");
    await page.keyboard.up("Enter");
    assert.equal(await field.inputValue(), "48", "Enter, held a little long, clears the answer");
    const addsUp = async () => {
      await field.fill("");
      for (const code of ["Numpad2", "NumpadAdd", "Numpad3", "NumpadMultiply", "Numpad4", "NumpadEnter"]) await key(code).click();
      assert.equal(await field.inputValue(), "14", "the number pad does not add up");
    };
    if (isPhone) {
      assert.deepEqual([await seen("KeyG"), await seen("Numpad5")], [false, 1], "a phone does not rest on the number pad");
      await addsUp();
      for (const [room, size] of [[470, "1"], [700, "2"], [412, "0"]]) {
        await page.setViewportSize({ width: room, height: 860 });
        await page.waitForTimeout(500);
        assert.equal(await page.locator(".keyboard-edge input").evaluate((one) => one.value), size, `the wrong size at ${room} px`);
        assert.ok((await narrowest()) >= 24, `a key is smaller than 24 px at ${room} px`);
      }
      return;
    }
    await field.fill("hi 👍");
    await key("Backspace").click();
    assert.equal(await field.inputValue(), "hi ");

    const { width } = await key("KeyG").boundingBox();
    const { x, y } = await middleOf(page, ".keyboard-edge");
    const size = page.locator(".keyboard-edge input");
    await page.evaluate(() => {
      const box = document.querySelector(".keyboard-case");
      globalThis.fits = [];
      new MutationObserver(() => {
        const now = box.style.getPropertyValue("--_fits");
        if (now !== fits.at(-1)) fits.push(now);
      }).observe(box, { attributeFilter: ["style"] });
    });
    // The edge moves half as far as the width grows.
    const apart = 23.1 - 16.5;
    const border = x - (apart * width) / 4;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(border, y, { steps: 10 });
    await page.evaluate(() => { fits.length = 0; });
    for (let i = 0; i < 16; i++) await page.mouse.move(border + (i % 2 ? 4 : -4), y);
    assert.ok((await page.evaluate(() => fits.length)) <= 2, "a shaky pointer switches the layout back and forth");
    await page.mouse.move(x - (apart * width) / 2, y, { steps: 8 });
    await page.waitForTimeout(150);
    await page.mouse.up();
    await page.waitForTimeout(600);
    assert.deepEqual([await size.inputValue(), await seen("KeyG"), await seen("Numpad5")], ["1", 1, false]);
    await size.press("ArrowLeft");
    await page.waitForTimeout(500);
    assert.deepEqual([await size.inputValue(), await seen("KeyG"), await seen("Numpad5")], ["0", false, 1]);
    await addsUp();
  },
  async foil(page) {
    const light = async () => Number(await page.locator(".foil-card").evaluate((card) => card.style.getPropertyValue("--thejase-light-x")));
    const { x, y, width } = await page.locator(".foil-card").boundingBox();
    await page.mouse.move(x + width - 2, y + 20, { steps: 3 });
    await page.waitForTimeout(700);
    assert.ok((await light()) > 0.8, "the light does not move");
    const back = await page.evaluate(async () => {
      const card = document.querySelector(".foil-card");
      const now = performance.now.bind(performance);
      performance.now = () => now() + 40;   // as when an event comes later than the time of the next frame
      const at = () => Number(card.style.getPropertyValue("--thejase-light-x"));
      const from = at();
      card.dispatchEvent(new PointerEvent("pointermove", { clientX: 0, clientY: 0, bubbles: true }));
      await new Promise((done) => requestAnimationFrame(done));
      const first = at();
      performance.now = now;
      return first - from;
    });
    assert.ok(back <= 0, `the first frame goes ${back} the wrong way`);
    const color = () => page.locator(".foil-card").evaluate((card) => [getComputedStyle(card).backgroundColor, getComputedStyle(card, "::before").backgroundImage]);
    const before = await color();
    await press(page, ".foil-card :checked", "ArrowRight");
    let after = before;
    for (const end = Date.now() + 5000; Date.now() < end && after.some((one, i) => one === before[i]); after = await color()) await page.waitForTimeout(50);
    assert.ok(after[0] !== before[0] && after[1] !== before[1], "another choice gives the card or its foil no other color");
    const amount = page.getByRole("textbox", { name: "Amount in dollars" });
    await amount.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    assert.equal(await amount.evaluate((field) => field.matches(":empty") && getComputedStyle(field, "::before").content), '"0"', "an empty card shows no 0");
    await page.keyboard.type("1a2.505");
    await page.keyboard.press("Enter");
    assert.equal(await amount.textContent(), "1250", "the amount is no number of four digits at most");
  },
  async hologram(page) {
    const field = page.getByRole("textbox", { name: "Your word" });
    await field.press("ControlOrMeta+a");
    await page.keyboard.press("Backspace");
    assert.ok(await field.evaluate((node) => node.matches(":empty")), "an empty word does not show what to type");
    await page.keyboard.type("Your name");
    assert.equal((await page.locator(".hologram-line .word-ink").textContent()).trim(), "Your name");
  },
  async "film-player"(page) {
    await press(page, ".film-play", "Enter");
    await page.waitForFunction(() => document.querySelector(".small-film video").currentTime > 0.2, undefined, { timeout: 8000 });
    assert.ok(await page.evaluate(() => document.activeElement.matches(".film-play") && !document.querySelector(".small-film.is-waiting")), "the button does not keep the focus");
  },
  async "button-color"(page) {
    const says = () => page.locator(".color-button output").textContent();
    assert.match(await says(), /^White text, contrast 4\.6:1$/);
    const { x, y } = await middleOf(page, ".color-button input");
    await page.mouse.move(x, y);
    const { width } = await page.locator(".color-button input").boundingBox();
    await page.mouse.click(x - width / 3, y);
    assert.match(await says(), /^Black text/);
    await press(page, ".color-button input", "End");
    assert.match(await says(), /^White text/);
    const weak = await page.locator(".color-button input").evaluate((input) => {
      const [text, output] = [getComputedStyle(input.previousElementSibling), input.nextElementSibling];
      return Array.from({ length: 360 }, (_, hue) => {
        input.value = hue;
        input.dispatchEvent(new Event("input"));
        const isWhite = text.color === "rgb(255, 255, 255)";
        return output.textContent.startsWith(isWhite ? "White" : "Black") && parseFloat(output.textContent.split(" ").at(-1)) >= 4.5 ? "" : `${hue}: ${text.color}, ${output.textContent}`;
      }).filter(Boolean);
    });
    assert.deepEqual(weak, [], "a color with text that is hard to read");
  },
  async "answer-questions"(page) {
    const questions = page.locator(".answer-question");
    const now = () => page.locator(".answer output").textContent();
    const said = () => page.locator(".answer-thread li:not(.answer-in)").evaluateAll((all) => all.map((one) => [...one.children].map(({ textContent }) => textContent)));
    const write = async (text) => {
      await page.keyboard.type(text);
      await page.keyboard.press("Enter");
    };
    assert.equal(await questions.count(), 3);
    await questions.nth(1).focus();
    await page.keyboard.press("Enter");
    assert.equal(await now(), "Can you bring your big speaker?");
    await page.waitForTimeout(500);
    const colorOf = (part, pseudo) => page.locator(part).last().evaluate((one, pseudo) => getComputedStyle(one, pseudo).backgroundColor, pseudo);
    assert.equal(await colorOf(".answer-send"), "rgb(38, 39, 42)", "the send button has no color");
    assert.notEqual(await colorOf(".answer-question", "::before"), "rgba(0, 0, 0, 0)", "a question does not stand out from its message");
    await write("Sure");
    assert.equal(await now(), "And does Sam eat fish?", "an answer does not bring the next question");
    await write("");
    assert.equal(await now(), "Are you coming?", "an empty answer does not skip a question");
    await page.keyboard.type("Let me check");
    await page.keyboard.press("Escape");
    assert.equal(await page.inputValue(".answer textarea"), "Let me check", "whoever leaves a question loses what they wrote");
    await page.keyboard.press("Enter");
    assert.deepEqual(await said(), [["Can you bring your big speaker?", "Sure", "Let me check"]]);
    assert.equal(await questions.count(), 2, "a question without an answer does not stay open");
    await questions.first().click();
    await write("Yes");
    await write("He does");
    assert.deepEqual((await said()).at(-1), ["Yes. He does"]);
    await page.waitForTimeout(400);
    assert.equal(await page.locator(".answer-chip").count(), 0, "a question stays in the air");
    const look = (isAway) => page.evaluate((isAway) => {
      Object.defineProperty(document, "hidden", { value: isAway, configurable: true });
      document.dispatchEvent(new Event("visibilitychange"));
    }, isAway);
    const heard = page.locator(".answer-in");
    await look(true);
    await page.waitForTimeout(1200);
    assert.equal(await heard.count(), 1, "the next message comes while nobody looks");
    await look(false);
    await heard.nth(1).waitFor();
  },
  async invite(page, engine) {
    const field = page.locator(".invite textarea");
    const list = () => field.inputValue();
    const marks = (kind) => page.locator(`.invite li.is-${kind}`).count();
    const paste = async (text, from = 0, to = 1e6) => {
      await copy(page, text);
      await field.evaluate((field, place) => { field.focus(); field.setSelectionRange(...place); }, [from, to]);
      await page.keyboard.press("ControlOrMeta+v");
    };
    await field.focus();
    await page.keyboard.type("ana@example.com\nben@example.com\nANA@example.com\ncy");
    assert.equal(await list(), "ana@example.com\nben@example.com\ncy", "the same person stands there twice, or a letter is lost");
    await page.evaluate(() => { document.documentElement.dir = "rtl"; });
    const [markEnd, textStart] = await page.evaluate(() => {
      const field = document.querySelector(".invite textarea");
      return [document.querySelector(".invite li i").getBoundingClientRect().right, field.getBoundingClientRect().left + field.clientLeft];
    });
    assert.ok(markEnd <= textStart, "on a page that runs from the right, the marks lie on the text");
    await page.evaluate(() => { document.documentElement.dir = ""; });
    await page.keyboard.type("@example.com\n");
    const before = await list();
    await paste("Name, Mail\nDi Roy <di@example.com>\ned@example", 1e6);
    assert.equal(await list(), `${before}Name\nMail\nDi Roy <di@example.com>\ned@example\n`);
    await page.keyboard.press("ControlOrMeta+z");
    assert.equal(await list(), before, "one undo does not take the paste back");
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await page.keyboard.press("Enter");
    for (let i = 0; i < 6; i++) await page.keyboard.down("Backspace");
    await page.keyboard.up("Backspace");
    await page.keyboard.press("ControlOrMeta+z");
    assert.equal(await list(), `${before}Name\nMail\nDi Roy <di@example.com>\ned@example\n`, "one undo does not bring back what a held Backspace took");
    await page.keyboard.press("ControlOrMeta+Shift+z");
    await field.evaluate((field) => field.setSelectionRange(field.value.length, field.value.length));
    await page.keyboard.press("Enter");
    await page.keyboard.type(".org\n");
    assert.equal(await list(), `${before}Di Roy <di@example.com>\ned@example.org\n`, "Backspace takes too much or too little, or Enter does not lead to the wrong address");
    await page.keyboard.press(engine === "webkit" ? "Alt+Tab" : "Tab");
    assert.equal(await page.evaluate(() => document.activeElement.textContent), "Invite 5 people");

    const messy = `Name\tTeam\tEmail\nAna Lima\tSales\tana@example.com\n"Lima, Eli", eli@example.com; Ben Ode\n- cy@example.com and Dan Roe\n(fi@example.com), ben.example.com\nmailto:gus@example.com ANA@example.com`;
    await paste(messy);
    const words = (text) => text.split(/[\s,;]+/).filter(Boolean);
    assert.deepEqual(words(await list()), words(messy), "a word of the paste is gone");
    assert.deepEqual([await marks("person"), await marks("duplicate")], [4, 1]);
    await paste(["Name\tEmail\tTeam", ...Array.from({ length: 40 }, (_, at) => `Ana Lima\tana${at}@example.com\tSales, West`)].join("\n"));
    assert.deepEqual([await marks("person"), await marks("wrong")], [40, 1], "a row of a sheet is not one person");
    await paste("ana@example.com bob at example.org\ncarl@example.com\ncarl@example.com");
    assert.deepEqual([await marks("person"), await marks("wrong"), await marks("duplicate")], [1, 1, 1], "Bob hides behind the address of Ana");
    await paste("ana@example.com fay@example.com");
    assert.equal(await list(), "ana@example.com\nfay@example.com\n", "a paste over the list loses somebody");
    await paste("gus@example.com", 5, 5);
    assert.equal(await list(), "ana@example.com\ngus@example.com\nfay@example.com\n", "a paste tears a line apart");
    await paste("ana.example.com, Ana Lima\nben@example.com");
    assert.equal(await list(), "ana.example.com\nAna Lima\nben@example.com\n", "a mistyped person is taken for a heading");
    await paste("ben@example.com");
    assert.equal(await page.textContent(".invite-note"), "", "the note speaks of people who are gone");
    await field.fill("");
    await page.keyboard.type("mailto:ana@example.com\nana..b.@example.com\nx@-a-.com\n");
    assert.deepEqual([await marks("person"), await marks("wrong")], [1, 2], "a wrong address counts as a person");
    await field.fill("");
    await page.keyboard.type("ana@example.com\nChristopher Montgomery <christopher.montgomery@longcompany.example.com>");
    assert.deepEqual(await field.evaluate((field) => [field.scrollLeft, field.scrollHeight - field.previousElementSibling.offsetHeight]), [0, 0], "a long line moves the others away from their marks");
  },
  async "raised-button"(page) {
    const key = () => page.locator(".lamp-button").evaluate((node) => [...getComputedStyle(node, "::before").boxShadow.matchAll(/(-?[\d.e-]+)px (-?[\d.e-]+)px -?[\d.e-]+px/g)][4].slice(1).map(Number));
    const [right, down] = await key();
    assert.ok(right > 0 && down > 0, "the light does not come from the top left");
    await page.locator(".lamp input").first().focus();
    for (let i = 0; i < 12; i++) await page.keyboard.press("ArrowRight");
    assert.ok((await key())[0] < 0, "the shade does not change sides with the lamp");
    const { x, y } = await middleOf(page, ".lamp-button");
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.waitForTimeout(400);
    assert.deepEqual(await key(), [0, 0], "a pressed button still throws its shade on the paper");
    assert.ok(await page.locator(".lamp-button").evaluate((node) => /[1-9][\d.]*px[^,]* inset/.test(getComputedStyle(node, "::before").boxShadow)), "a pressed button has no hollow");
    await page.mouse.up();
  },
  async globe(page) {
    const says = () => page.textContent(".globe output");
    const isStill = () => page.waitForFunction(() => !document.querySelector(".globe.is-away"));
    const { x, y } = await middleOf(page, ".globe-ball");
    const lisbon = await page.inputValue(".globe input");
    const push = async (rest) => {
      await page.mouse.move(x - 6, y);
      await page.mouse.down();
      await page.mouse.move(x + 6, y, { steps: 3 });
      await page.waitForTimeout(rest);
      await page.mouse.up();
      await isStill();
      return says();
    };
    assert.equal(await push(200), "Olá, Lisbon.", "a push that stops does not come back");
    // A busy machine can hold back the release, and then the push has stopped.
    for (let i = 0; i < 3 && (await says()) === "Olá, Lisbon."; i++) await push(0);
    const before = await says();
    assert.notEqual(before, "Olá, Lisbon.", "the same push with speed goes nowhere");
    await press(page, ".globe input", "ArrowRight");
    assert.notEqual(await says(), before);
    const spoken = await page.getAttribute(".globe input", "aria-valuetext");
    await isStill();
    assert.equal(await says(), spoken);
    await page.mouse.click(x, y);
    await isStill();
    const tapped = await says();
    await page.keyboard.press("ArrowRight");
    assert.notEqual(await says(), tapped, "the arrows are dead after a tap");
    const taken = await page.locator(".globe input").evaluate((slider) => ["altKey", "ctrlKey", "metaKey"].filter((held) =>
      !slider.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft", [held]: true, bubbles: true, cancelable: true }))));
    assert.deepEqual(taken, [], "an arrow of the browser is taken away");
    const goToLisbon = async () => {
      await page.locator(".globe input").evaluate((slider, value) => {
        slider.value = value;
        slider.dispatchEvent(new Event("input"));
      }, lisbon);
      await page.waitForTimeout(500);
      assert.equal(await says(), "Olá, Lisbon.");
    };
    await goToLisbon();
    // The times stand in the events, so a busy machine throws no slower.
    const throwDown = (radii, ms) => page.locator(".globe-ball").evaluate((ball, [radii, ms]) => {
      const box = ball.getBoundingClientRect();
      const [end, radius] = [performance.now(), box.width / 2];
      ball.setPointerCapture = () => {};
      const way = Array.from({ length: 13 }, (_, i) => ["pointermove", i / 12]);
      for (const [type, part] of [["pointerdown", 0], ...way, ["pointerup", 1]]) {
        const event = new PointerEvent(type, { pointerId: 9, isPrimary: true, clientX: box.x + radius, clientY: box.y + radius * (1 + (part - 0.5) * radii), bubbles: true });
        Object.defineProperty(event, "timeStamp", { value: end - ms * (1 - part) });
        ball.dispatchEvent(event);
      }
    }, [radii, ms]);
    await throwDown(0.12, 250);
    await isStill();
    assert.notEqual(await says(), "Olá, Lisbon.", "a gentle push comes back");
    await goToLisbon();
    await throwDown(0.5, 120);
    assert.equal(await page.textContent(".globe output"), "Tokyo", "a throw down from Lisbon does not go on over the pole");
    await isStill();
    await page.emulateMedia({ reducedMotion: "reduce" });
    const animated = await says();
    await press(page, ".globe input", "ArrowRight");
    assert.notEqual(await says(), animated, "the city keeps its old name without the flight");
    await page.locator(".globe").evaluate((globe) => globe.style.setProperty("--thejase-globe-ink", "rgb(0 0 255)"));
    await page.waitForTimeout(200);
    const blue = await page.locator(".globe canvas").evaluate((canvas) => {
      const { data } = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height);
      return data.filter((value, i) => i % 4 === 2 && value > 200 && data[i - 2] < 60 && data[i + 1] > 200).length;
    });
    assert.ok(blue > 1000, "a new color does not reach the land");
  },
  async strip(page, engine) {
    const edge = () => page.locator(".next-strip > span").evaluate((strip) => strip.getBoundingClientRect().left);
    const before = await edge();
    await page.locator(".next-strip").focus();
    const tab = engine === "webkit" ? "Alt+Tab" : "Tab";
    await page.keyboard.press(`Shift+${tab}`);
    await page.keyboard.press(tab);
    await page.waitForTimeout(400);
    assert.ok(before - (await edge()) > 60, "the strip does not open");
  },
};

async function handedOut(context, slug) {
  const page = await context.newPage();
  await page.addInitScript(() => { navigator.clipboard.writeText = async (text) => { globalThis.copied = text; }; });
  await page.goto(`${site.origin}/labs/${slug}/`);
  await page.click("[data-copied]");
  const copied = await page.evaluate(() => globalThis.copied);
  const posted = context.waitForEvent("request", (request) => request.url().startsWith("https://codepen.io/"));
  await page.click("form[action^='https://codepen.io'] button");
  const pen = JSON.parse(new URLSearchParams((await posted).postData()).get("data"));
  await page.close();
  return { copied, pen };
}

for (const engine of ["chromium", "webkit", "firefox"])
  for (const slug of Object.keys(USES))
    test(`${engine}: ${slug} works alone, as it is copied and as a pen`, async () => {
      const browser = await playwright[engine].launch();
      try {
        const context = await browser.newContext();
        await context.route("https://codepen.io/**", (route) => route.abort());
        const { copied, pen } = await handedOut(context, slug);
        for (const text of [copied, pen.html, pen.css, pen.js].filter(Boolean)) {
          assert.match(text.split("\n")[0], new RegExp(`thejase\\.com/labs/${slug}/ MIT`));
          assert.doesNotMatch(text, /\/_astro\//);
          assert.doesNotMatch(text.replace(/base64,[\w+/=]+/g, ""), COMPANY);
        }
        const alone = {
          copied: `<!doctype html><html lang="en"><title>Empty page</title><body>${copied}`,
          pen: `<!doctype html><html lang="en"><title>Pen</title><style>${pen.css}</style><body>${pen.html}<script>${pen.js}</script>`,
        };
        for (const [kind, html] of Object.entries(alone))
          for (const viewport of SIZES) {
            const page = await browser.newPage({ viewport });
            const wrong = [];
            page.on("pageerror", ({ message }) => wrong.push(message));
            page.on("console", (message) => message.type() === "error" && wrong.push(message.text()));
            page.on("request", (request) => /^https?:/.test(request.url()) && wrong.push(`asks ${request.url()}`));
            await page.setContent(html);
            await page.waitForTimeout(200);
            assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${kind} at ${viewport.width} is wider than the window`);
            assert.deepEqual(await page.evaluate(() => {
              const own = getComputedStyle(document.documentElement).fontFamily;
              return [...document.body.querySelectorAll(":not(style, script)")].filter((node) => [...node.childNodes].some(({ nodeType, data }) => nodeType === 3 && data.trim()) && getComputedStyle(node).fontFamily === own).map(({ localName, className }) => `${localName}.${className}`);
            }), [], `${kind}: these words have the font of the browser`);
            await USES[slug](page, engine);
            assert.deepEqual(wrong, [], `${kind} at ${viewport.width}`);
            await page.close();
          }
      } finally {
        await browser.close();
      }
    });

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the target of the globe turns to the visitor, and the place goes nowhere`, async () => {
    const browser = await playwright[engine].launch();
    try {
      const ask = async (geolocation, { isDenied = false, ...options } = {}) => {
        const context = await browser.newContext({ geolocation, permissions: isDenied ? [] : ["geolocation"], ...options });
        const page = await context.newPage();
        await page.goto(`${site.origin}/labs/globe/`);
        const asked = [];
        page.on("request", (request) => { if (!request.url().startsWith(site.origin) || new URL(request.url()).search) asked.push(request.url()); });
        await page.click(".globe button");
        await page.waitForFunction(() => /are here|did not|does not|No answer/.test(document.querySelector(".globe output").textContent), null, { timeout: 12000 });
        await page.waitForFunction(() => !document.querySelector(".globe.is-away"));
        const said = await page.evaluate(() => [document.querySelector(".globe output").textContent, document.querySelector(".globe output span")?.lang]);
        assert.deepEqual(asked, [], "the place leaves the browser");
        await context.close();
        return said;
      };
      assert.deepEqual(await ask({ latitude: 50.09, longitude: 14.42 }), ["Ahoj, you are here.", "cs"]);
      assert.deepEqual(await ask({ latitude: 34.7, longitude: 135.5 }, { reducedMotion: "reduce" }), ["Konnichiwa, you are here.", "ja-Latn"]);
      assert.deepEqual(await ask({ latitude: -30, longitude: -125 }), ["You are here.", ""], "it greets at sea");
      if (engine === "chromium") assert.equal((await ask(undefined, { isDenied: true }))[0], "Your browser did not share your location.");
    } finally {
      await browser.close();
    }
  });

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: a hand that goes on past the end of a thermostat takes nothing out of its place`, async () => {
    const browser = await playwright[engine].launch();
    try {
      for (const locale of ["en-US", "de-DE"]) {
        const page = await browser.newPage({ viewport: SIZES[1], locale });
        await page.goto(`${site.origin}/labs/thermostat/`);
        const dial = page.locator(".thermostat-dial");
        const { x, y } = await middleOf(page, ".thermostat-dial");
        const far = (await dial.boundingBox()).width * 0.3;
        const input = page.locator(".thermostat input");
        const [low, high] = await input.evaluate((one) => [one.min, one.max]);
        // The groove runs over 330 degrees, half of them on each side of the top.
        const place = () => dial.evaluate(({ style }) => {
          const [turn, from, long] = ["--_turn", "--_from", "--_long"].map((name) => parseFloat(style.getPropertyValue(name)));
          return { turn, from, to: from + long };
        });
        const wrong = [];
        const look = async (when) => {
          const { turn, from, to } = await place();
          if (from < -165.01 || to > 165.01) wrong.push(`${locale}, ${when}: the light runs from ${from} to ${to}`);
          if (Math.abs(turn) > 175) wrong.push(`${locale}, ${when}: the knob stands at ${turn}`);
        };
        const move = (angle) => page.mouse.move(x + far * Math.sin((angle * Math.PI) / 180), y - far * Math.cos((angle * Math.PI) / 180));
        for (const way of [1, -1])
          for (const stride of [12, 60]) {
            await move(0);
            await page.mouse.down();
            for (let angle = 0; angle <= 1080; angle += stride) {
              await move(way * angle);
              if (angle % 180 === 0) await look(`${way * angle} degrees in strides of ${stride}`);
            }
            assert.equal(await input.inputValue(), way > 0 ? high : low);
            for (let angle = 1080; angle >= 990; angle -= 15) await move(way * angle);
            if ((await input.inputValue()) === (way > 0 ? high : low)) wrong.push(`${locale}: it does not answer when the hand turns back`);
            await page.mouse.up();
            await page.waitForTimeout(500);
            await look("let go");
          }
        for (const key of ["End", "ArrowRight", "PageUp", "Home", "ArrowLeft", "PageDown"]) {
          await input.press(key);
          for (const wait of [30, 120, 300]) {
            await page.waitForTimeout(wait);
            await look(key);
          }
        }
        assert.deepEqual(wrong, []);
        await page.close();
      }
    } finally {
      await browser.close();
    }
  });

for (const engine of ["chromium", "webkit", "firefox"])
  test(`${engine}: the paint card shows the color that it names in every frame of a slow pull`, async () => {
    const browser = await playwright[engine].launch();
    try {
      const page = await browser.newPage({ viewport: SIZES[1] });
      const read = (file) => readFileSync(new URL(`../src/small-things/${file}`, import.meta.url), "utf8");
      await page.setContent(putIn(read("code/pull-menu.html"), (part) => read(`shared/${part}`)));
      await page.evaluate(() => {
        const card = document.querySelector(".pull-chip");
        const [name, value] = card.children;
        const paints = Object.fromEntries([...document.querySelectorAll(".pull-menu label")].map((label) => [label.textContent, label.style.getPropertyValue("--_color").trim()]));
        const pixel = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
        const seen = new Set();
        globalThis.frames = [];
        const look = () => {
          pixel.fillStyle = getComputedStyle(card).backgroundImage.match(/(?:rgba?|oklab|oklch|color)\([^)]*\)/)[0];
          pixel.fillRect(0, 0, 1, 1);
          const painted = [...pixel.getImageData(0, 0, 1, 1).data].slice(0, 3);
          const printed = [1, 3, 5].map((at) => parseInt(value.textContent.slice(at, at + 2), 16));
          const isTrue = paints[name.textContent] === value.textContent && painted.every((part, i) => Math.abs(part - printed[i]) <= 1);
          frames.push(isTrue ? "" : `${name.textContent} ${value.textContent} is painted rgb(${painted})`);
          seen.add(name.textContent);
          globalThis.names = [...seen];
          requestAnimationFrame(look);
        };
        look();
      });
      const { x, y } = await middleOf(page, ".pull-swatch");
      const walk = async (points) => {
        for (const [right, down] of points) {
          await page.mouse.move(x + right, y + down);
          await page.waitForTimeout(16);
        }
      };
      await page.mouse.move(x, y);
      await page.mouse.down();
      await walk(Array.from({ length: 70 }, (_, far) => [-far * 0.7, far * 0.7]));
      await walk(Array.from({ length: 30 }, (_, at) => [-49 * Math.cos(at / 20), 49 * Math.cos(at / 20) + at]));
      await page.mouse.up();
      await page.waitForTimeout(400);
      const { frames, names } = await page.evaluate(() => ({ frames, names }));
      assert.ok(frames.length > 60 && names.length > 2, `only ${frames.length} frames of ${names}`);
      const wrong = frames.filter(Boolean);
      assert.equal(wrong.length, 0, `${wrong.length} of ${frames.length} frames, such as: ${wrong[Math.floor(wrong.length / 2)]}`);
    } finally {
      await browser.close();
    }
  });

test("a page does not move before somebody touches it", async () => {
  const browser = await playwright.chromium.launch();
  try {
    const pages = await Promise.all(Object.keys(USES).map(async (slug) => {
      const page = await browser.newPage({ viewport: SIZES[1] });
      await page.goto(`${site.origin}/labs/${slug}/`);
      // The first forecast fills the weather card, and that is no movement.
      if (slug === "weather-card") await page.waitForFunction(() => /\d°/.test(document.querySelector(".weather summary").innerText));
      await page.evaluate(async () => {
        await document.fonts.ready;
        for (let i = 0; i < 2; i++) await new Promise((done) => requestAnimationFrame(done));
      });
      return page.evaluate(async (slug) => {
        const look = () => JSON.stringify([...document.querySelectorAll(".stage *")].map((part) => {
          const { x, y, width, height } = part.getBoundingClientRect();
          const { opacity, clipPath, color, backgroundColor } = getComputedStyle(part);
          return [part.className, x, y, width, height, opacity, clipPath, color, backgroundColor, part.style?.cssText, part.scrollTop, part.currentTime];
        }));
        const before = look();
        for (const end = performance.now() + 1500; performance.now() < end;) {
          await new Promise((done) => requestAnimationFrame(done));
          if (look() !== before) return slug;
        }
        return "";
      }, slug);
    }));
    assert.deepEqual(pages.filter(Boolean), []);
  } finally {
    await browser.close();
  }
});

test("a swollen or raised thing uses no private name of the material, or its shadow takes the wrong color", () => {
  const read = (file) => readFileSync(new URL(`../src/${file}`, import.meta.url), "utf8");
  const own = new Set([...read("styles/aspects/swell.css").matchAll(/(--_[\w-]+):/g)].map(([, name]) => name).filter((name) => name !== "--_x" && name !== "--_y"));
  for (const slug of Object.keys(USES)) {
    const code = read(`small-things/code/${slug}.html`);
    if (code.includes("shared: swell.css")) assert.deepEqual([...new Set(code.match(/--_[\w-]+/g))].filter((name) => own.has(name)), [], slug);
  }
});

test("a thing sets no property that the site registers, or it breaks beside the wall", () => {
  const src = new URL("../src/", import.meta.url);
  const files = readdirSync(src, { recursive: true }).filter((file) => /\.(astro|css)$/.test(file));
  const registered = new Set(files.flatMap((file) => [...readFileSync(new URL(encodeURI(file), src), "utf8").matchAll(/@property (--[\w-]+)/g)].map(([, name]) => name)));
  for (const slug of Object.keys(USES)) {
    const code = readFileSync(new URL(`small-things/code/${slug}.html`, src), "utf8");
    // A material that the thing brings along is the same as the one of the site, so its options have the same type.
    const brought = [...code.matchAll(/shared: ([\w-]+\.css)/g)].map(([, sheet]) => readFileSync(["materials", "aspects"].map((folder) => new URL(`styles/${folder}/${sheet}`, src)).find(existsSync), "utf8")).join("\n");
    assert.deepEqual([...new Set(code.match(/--[\w-]+/g))].filter((name) => registered.has(name) && !brought.includes(name)), [], slug);
  }
});

const LEAST_DIFFERENCE = 8;   // of 255, between the lightest and the darkest point across an edge
const OUTSIDE = 8, INSIDE = 3;

/** The greatest difference across the middle of one of the four edges of a box. */
function differenceAt({ data, info }, { x, y, width, height }) {
  const light = (left, top) => data[(Math.min(info.height - 1, Math.max(0, Math.round(top))) * info.width + Math.min(info.width - 1, Math.max(0, Math.round(left)))) * info.channels + 1];
  const across = Array.from({ length: OUTSIDE + INSIDE }, (_, step) => step - OUTSIDE);
  const [middle, center] = [x + width / 2, y + height / 2];
  return Math.max(...[(step) => light(middle, y + step), (step) => light(middle, y + height - 1 - step), (step) => light(x + step, center), (step) => light(x + width - 1 - step, center)].map((at) => {
    const points = across.map(at);
    return Math.max(...points) - Math.min(...points);
  }));
}

async function faintParts(page) {
  const stage = page.locator(".stage");
  const parts = await stage.evaluate((stage) => {
    const { x: left, y: top } = stage.getBoundingClientRect();
    return [...stage.querySelectorAll("*")].filter((part) => /swollen|raised/.test(getComputedStyle(part).getPropertyValue("--thejase-relief")) && part.checkVisibility({ opacityProperty: true })).map((part) => {
      const { x, y, width, height } = part.getBoundingClientRect();
      return { name: part.closest("[aria-label]")?.ariaLabel ?? part.className, x: x - left, y: y - top, width, height };
    }).filter(({ width, height }) => width && height);
  });
  const picture = await sharp(await stage.screenshot({ animations: "disabled" })).raw().toBuffer({ resolveWithObject: true });
  return { count: parts.length, faint: parts.map((part) => [part.name, differenceAt(picture, part)]).filter(([, difference]) => difference < LEAST_DIFFERENCE).map(([name, difference]) => `${name}: ${difference}`) };
}

const swollen = readdirSync(new URL("../src/small-things/code/", import.meta.url)).filter((file) => readFileSync(new URL(`../src/small-things/code/${file}`, import.meta.url), "utf8").includes("shared: swell.css")).map((file) => file.replace(".html", ""));
for (const engine of ["chromium", "webkit", "firefox"])
  test(`a raised or pressed part can be seen on the page of its thing in ${engine}`, async () => {
    const browser = await playwright[engine].launch();
    try {
      const faults = [];
      let seen = 0;
      for (const width of [1512, 412]) {
        const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
        await stayHome(page);
        for (const slug of swollen) {
          await page.goto(`${site.origin}/labs/${slug}/`);
          await page.addStyleTag({ content: ".stage * { color: #0000 !important }" });
          await page.waitForTimeout(400);
          const { count, faint } = await faintParts(page);
          seen += count;
          faults.push(...faint.map((part) => `${slug} at ${width}: ${part}`));
        }
        await page.close();
      }
      assert.ok(seen > 100, `only ${seen} parts were measured`);
      assert.deepEqual(faults, []);
    } finally {
      await browser.close();
    }
  });
