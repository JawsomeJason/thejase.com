import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { answers, answerTo, ANSWERED_AT } from "./weather/answers.mjs";

const code = readFileSync(new URL("../src/small-things/code/weather-card.html", import.meta.url), "utf8").match(/<script type="module">\n([\s\S]*?)<\/script>/)[1];
const asked = [];
const fetch = async (address) => {
  asked.push(address);
  const [status, body] = answerTo(address);
  return { ok: status === 200, status, json: async () => body };
};
const { peek, hoursToShow, placeOf, read, hoursFromNow } = new Function(
  "document", "matchMedia", "fetch", "Date",
  `${code}; return { peek, hoursToShow, placeOf, read, hoursFromNow };`,
)({ querySelectorAll: () => [] }, () => ({}), fetch, class extends Date { static now = () => ANSWERED_AT; });

const SKIES = {
  ".": { sky: "Mostly Cloudy" }, o: { sky: "Sunny" }, f: { sky: "Patchy Fog" },
  r: { sky: "Rain", chance: 80 }, q: { sky: "Chance Light Rain", chance: 40 }, i: { sky: "Isolated Rain Showers", chance: 10 },
  s: { sky: "Snow", chance: 80 }, S: { sky: "Showers And Thunderstorms", chance: 80 }, T: { sky: "Slight Chance Thunderstorms", chance: 20 },
  z: { sky: "Freezing Rain", chance: 60 }, w: { sky: "Sunny", wind: 28 }, W: { sky: "Sunny", wind: 45 },
};
const hoursFrom3PM = (letters) => [...letters.padEnd(15, letters.at(-1))].map((letter, at) => ({ hour: (15 + at) % 24, degrees: 50, chance: 0, wind: 5, isDay: true, ...SKIES[letter] }));

const SAYS = {
  ".": "Staying dry",
  i: "Staying dry",
  "..rr": "Rain around 5 PM",
  ".rr": "Rain soon",
  "...q": "Maybe rain around 6 PM",
  "...qrr.": "Rain around 7 PM",
  "qqqr": "Rain around 6 PM",
  ".........r": "Rain around midnight",
  "..s": "Snow around 5 PM",
  "..rrrs": "Snow around 8 PM",
  ".r.....SS": "Rain soon",
  "..rrS": "Storms around 7 PM",
  "....T": "Maybe storms around 7 PM",
  "...z": "Ice around 6 PM",
  "...W": "Strong wind around 6 PM",
  "..w": "Windy around 5 PM",
  "rrr.": "Rain until 6 PM",
  "r.": "Rain until 4 PM",
  "rr..rr....": "Rain until 9 PM",
  "qq.": "Maybe rain until 5 PM",
  r: "More rain",
  q: "Maybe rain",
  S: "More storms",
  SSSr: "Storms until 6 PM",
  "S.rrr": "Storms until 4 PM",
  "www.": "Windy until 6 PM",
  w: "Still windy",
  s: "More snow",
};
for (const [letters, words] of Object.entries(SAYS)) test(`${letters} is "${words}"`, () => assert.equal(peek(hoursFrom3PM(letters)).words, words));

test("the panel shows the hour that the peek names", () => {
  for (let at = 1; at <= 11; at++) {
    const shown = hoursToShow(at);
    assert.ok(shown.includes(at) && shown[0] > 0 && shown[2] < 15, `${at}: ${shown}`);
  }
});

const REAL = {
  chicago: ["38", "Staying dry"],
  seattle: ["49", "Rain until 11 PM"],
  "san-francisco": ["56", "Storms until 10 PM"],
  eureka: ["51", "Storms around 1 AM"],
  truckee: ["33", "More snow"],
  valdez: ["21", "More snow"],
  "mount-washington": ["18", "Maybe snow around 6 AM"],
  livingston: ["39", "Windy around 8 PM"],
  fairbanks: ["-23", "Staying dry"],
  boston: ["40", "Staying dry"],
};
for (const [place, [degrees, words]] of Object.entries(REAL))
  test(`the saved answer for ${place}`, () => {
    const hours = hoursFromNow(read(answers[place].hourly));
    assert.deepEqual([String(hours[0].degrees), peek(hours).words], [degrees, words]);
  });

test("a forecast that is a day old gives no hours", () => {
  const { hours } = read(answers.chicago.hourly);
  assert.equal(hoursFromNow({ hours, issued: ANSWERED_AT - 25 * 3600000 }).length, 0);
});

test("a gap in the answer ends the hours, and shows no number of its own", () => {
  const { updateTime, periods } = answers.chicago.hourly.properties;
  const hoursWithGapAt = (at) => hoursFromNow(read({ properties: { updateTime, periods: periods.map((period, i) => (i === at ? { ...period, temperature: null } : period)) } })).length;
  assert.deepEqual([hoursWithGapAt(3), hoursWithGapAt(25)], [0, 24], "one hour is over");
});

test("a name becomes a position", async () => {
  for (const text of ["seattle", "Seattle, WA", " seattle  wa "]) assert.deepEqual(await placeOf(text), { name: "Seattle, WA", at: "47.61,-122.33" });
  assert.equal(asked.length, 0, "a large city asks a service");
  assert.deepEqual(await placeOf("Truckee"), { name: "Truckee, CA", at: "39.33,-120.18" });
  assert.equal((await placeOf("O’Fallon MO")).name, "O'Fallon, MO");
  assert.equal((await placeOf("St. George, UT")).name, "Saint George, UT");
  await assert.rejects(placeOf("Tokyo"), /No such place in the US/);
  await assert.rejects(placeOf("Springfield"), /Add a state, like/);
  await assert.rejects(placeOf("London, England"), /Add a state, like CA/);
});
