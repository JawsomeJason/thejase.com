export const config = { maxDuration: 20 };

/** The one place that the page shows before anybody touches the card. A town that somebody types never comes here. */
const PLACE = "41.85,-87.65";
const SERVICE = "https://api.weather.gov";
const TIME_LIMIT = 4_000;
/** More than the 15 hours that the card needs, so that an old answer still has them. */
const HOURS = 30;

const HALF_HOUR = 30 * 60;
const THREE_HOURS = 3 * 60 * 60;
const KEEP = {
  "cache-control": "public, max-age=300",
  "vercel-cdn-cache-control": `max-age=${HALF_HOUR}, stale-while-revalidate=${THREE_HOURS}, stale-if-error=${THREE_HOURS}`,
};

type Period = { startTime: string; endTime: string; isDaytime: boolean; temperature: number; windSpeed: string; shortForecast: string; probabilityOfPrecipitation: { value: number | null } };

async function ask(url: string) {
  const answer = await fetch(url, { headers: { accept: "application/geo+json", "user-agent": "weather-card" }, signal: AbortSignal.timeout(TIME_LIMIT) });
  if (!answer.ok) throw new Error(`the weather service answered ${answer.status}`);
  return (await answer.json()).properties;
}

/** A connection fails now and then, so each question gets a second try. */
const get = (url: string) => ask(url).catch(() => ask(url));

/** The answer of the service in its own shape, with only what the card reads. */
async function forecast() {
  const { forecastHourly } = await get(`${SERVICE}/points/${PLACE}`);
  if (!String(forecastHourly).startsWith(`${SERVICE}/gridpoints/`)) throw new Error("the weather service names another address");
  const { updateTime, periods } = await get(forecastHourly);
  const hours = (periods as Period[]).slice(0, HOURS).map(({ startTime, endTime, isDaytime, temperature, windSpeed, shortForecast, probabilityOfPrecipitation }) =>
    ({ startTime, endTime, isDaytime, temperature, windSpeed, shortForecast, probabilityOfPrecipitation: { value: probabilityOfPrecipitation?.value ?? null } }));
  if (!updateTime || !hours.length) throw new Error("the forecast is empty");
  return JSON.stringify({ properties: { updateTime, periods: hours } });
}

// One question in half an hour for each running instance, and after a failure one in a minute, however many visitors ask.
let kept: { until: number; since?: number; body?: string } | undefined;
let asking: Promise<void> | undefined;

async function askOnce() {
  try {
    kept = { body: await forecast(), since: Date.now(), until: Date.now() + HALF_HOUR * 1000 };
  } catch (error) {
    console.error(`weather: ${error instanceof Error ? error.message : "no answer"}`);
    const isStillGood = kept?.since && Date.now() - kept.since < THREE_HOURS * 1000;
    kept = { ...(isStillGood && kept), until: Date.now() + 60_000 };
  }
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response(null, { status: 405, headers: { allow: "GET, HEAD" } });
    // Nothing can be asked here, so an address with a question in it is not ours. It would also pass by the cache.
    if (new URL(request.url).search) return new Response(null, { status: 400 });
    if (!kept || kept.until < Date.now()) await (asking ??= askOnce().finally(() => (asking = undefined)));
    if (!kept?.body) return new Response(null, { status: 503, headers: { "cache-control": "no-store", "retry-after": "60" } });
    return new Response(kept.body, { headers: { ...KEEP, "content-type": "application/json" } });
  },
};
