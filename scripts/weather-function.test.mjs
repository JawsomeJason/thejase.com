import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";
import { answers, ANSWERED_AT } from "./weather/answers.mjs";

const HERE = "https://site.example/api/weather";
let answersNow, asked, weather, turn = 0;

/** A fresh instance each time, because the function remembers its last answer. */
beforeEach(async () => {
  asked = [];
  mock.method(console, "error", () => {});
  mock.timers.enable({ apis: ["Date"], now: ANSWERED_AT });
  answersNow = { point: () => Response.json(answers.chicago.point), hourly: () => Response.json(answers.chicago.hourly) };
  mock.method(globalThis, "fetch", async (url) => {
    asked.push(url);
    return url.includes("/points/") ? answersNow.point() : answersNow.hourly();
  });
  ({ default: weather } = await import(`../api/weather.ts?${turn++}`));
});
afterEach(() => {
  mock.timers.reset();
  mock.restoreAll();
});

const get = (url = HERE, options) => weather.fetch(new Request(url, options));

test("it answers with what the service says about the first place, and nothing else", async () => {
  const answer = await get();
  const { properties } = await answer.json();
  assert.equal(answer.status, 200);
  assert.deepEqual(asked, ["https://api.weather.gov/points/41.85,-87.65", answers.chicago.point.properties.forecastHourly]);
  assert.equal(properties.updateTime, answers.chicago.hourly.properties.updateTime);
  assert.deepEqual(properties.periods.map(({ temperature }) => temperature), answers.chicago.hourly.properties.periods.slice(0, 30).map(({ temperature }) => temperature));
});

test("every saved place comes through unchanged", async () => {
  for (const [name, { point, hourly }] of Object.entries(answers)) {
    answersNow = { point: () => Response.json(point), hourly: () => Response.json(hourly) };
    const { default: fresh } = await import(`../api/weather.ts?${name}`);
    const { periods } = (await (await fresh.fetch(new Request(HERE))).json()).properties;
    const read = (all) => all.slice(0, 30).map((hour) => [hour.startTime, hour.temperature, hour.shortForecast, hour.windSpeed, hour.probabilityOfPrecipitation?.value ?? null]);
    assert.deepEqual(read(periods), read(hourly.properties.periods), name);
  }
});

test("the host keeps the answer for half an hour, and one instance asks no sooner either", async () => {
  const answer = await get();
  assert.match(answer.headers.get("vercel-cdn-cache-control"), /^max-age=1800, /);
  await Promise.all([get(), get(), get()]);
  assert.equal(asked.length, 2);
  mock.timers.tick(31 * 60_000);
  await Promise.all([get(), get(), get()]);
  assert.equal(asked.length, 4);
});

test("an answer of the last three hours goes on when the service fails, and an older one does not", async () => {
  await get();
  answersNow.point = () => new Response("", { status: 503 });
  mock.timers.tick(31 * 60_000);
  assert.equal((await get()).status, 200);
  mock.timers.tick(3 * 60 * 60_000);
  assert.equal((await get()).status, 503);
});

test("one failure of the connection changes nothing", async () => {
  const { point, hourly } = answersNow;
  answersNow.point = () => { answersNow.point = point; throw new TypeError("fetch failed"); };
  answersNow.hourly = () => { answersNow.hourly = hourly; return new Response("", { status: 502 }); };
  assert.equal((await get()).status, 200);
  assert.equal(asked.length, 4);
});

test("nothing can be asked: no question in the address, and no other method", async () => {
  assert.equal((await get(`${HERE}?at=47.6,-122.3`)).status, 400);
  assert.equal((await get(HERE, { method: "POST", body: "47.6,-122.3" })).status, 405);
  assert.deepEqual(asked, []);
});

for (const [name, breakIt] of Object.entries({
  "is down": () => { answersNow.point = () => new Response("", { status: 503 }); },
  "is down half-way": () => { answersNow.hourly = () => new Response("", { status: 500 }); },
  "does not answer": () => { answersNow.point = () => { throw new DOMException("slow", "TimeoutError"); }; },
  "sends a page instead": () => { answersNow.point = () => new Response("<html>"); },
  "names another address": () => { answersNow.point = () => Response.json({ properties: { forecastHourly: "https://example.com/" } }); },
  "sends no hours": () => { answersNow.hourly = () => Response.json({ properties: { updateTime: "2026-12-30T00:00:00Z", periods: [] } }); },
}))
  test(`when the service ${name}, it says 503, keeps nothing, and asks again after a minute`, async () => {
    breakIt();
    const answer = await get();
    assert.equal(answer.status, 503);
    assert.equal(answer.headers.get("cache-control"), "no-store");
    const before = asked.length;
    await get();
    assert.equal(asked.length, before);
    answersNow = { point: () => Response.json(answers.chicago.point), hourly: () => Response.json(answers.chicago.hourly) };
    mock.timers.tick(61_000);
    assert.equal((await get()).status, 200);
  });
