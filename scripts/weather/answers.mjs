import { readdirSync, readFileSync } from "node:fs";

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));

export const ANSWERED_AT = Date.parse("2026-12-30T00:20:00Z");
export const answers = Object.fromEntries(readdirSync(new URL(".", import.meta.url)).filter((file) => file.endsWith(".json") && file !== "places.json").map((file) => [file.replace(".json", ""), read(file)]));
const places = read("places.json");
const POSITIONS = {
  "41.85,-87.65": "chicago", "47.61,-122.33": "seattle", "37.78,-122.42": "san-francisco", "42.36,-71.06": "boston",
  "40.8,-124.16": "eureka", "39.33,-120.18": "truckee", "61.13,-146.35": "valdez", "45.66,-110.56": "livingston", "64.84,-147.72": "fairbanks",
};

/** The saved answer to an address as [status, body]. */
export function answerTo(address) {
  const url = new URL(address);
  const where = url.searchParams.get("where");
  if (where) return places[where] ? [200, places[where]] : [500, {}];
  const place = answers[POSITIONS[url.pathname.split("/points/")[1]]];
  if (place) return [200, place.point];
  const forecast = Object.values(answers).find(({ point }) => point.properties.forecastHourly === address);
  return forecast ? [200, forecast.hourly] : [404, {}];
}
