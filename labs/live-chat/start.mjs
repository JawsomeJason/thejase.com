import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { APIError, Sandbox } from "@vercel/sandbox";
import { LIMITS } from "./room.mjs";
import { PORT } from "./server.mjs";

const SLOT = LIMITS.lifetime;
const GIVE_UP = 15_000;
const REMEMBER = { found: 10_000, failed: 30_000 };

const origins = (process.env.VERCEL_ENV === "production"
  ? ["thejase.com", "www.thejase.com"]
  : [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL]
).filter(Boolean).map((host) => `https://${host}`);

const here = fileURLToPath(new URL(".", import.meta.url));
const ws = path.dirname(createRequire(import.meta.url).resolve("ws/package.json"));
const files = [
  ...["room.mjs", "server.mjs"].map((name) => ({ path: name, content: readFileSync(path.join(here, name)) })),
  ...["package.json", "wrapper.mjs", ...readdirSync(path.join(ws, "lib")).map((name) => `lib/${name}`)]
    .map((name) => ({ path: `node_modules/ws/${name}`, content: readFileSync(path.join(ws, name)) })),
];
const version = files.reduce((hash, { content }) => hash.update(content), createHash("sha256").update(origins.join())).digest("hex").slice(0, 12);

const isReady = async (url) => {
  for (const giveUp = Date.now() + 4000; Date.now() < giveUp; await new Promise((next) => setTimeout(next, 100)))
    if (await fetch(url, { signal: AbortSignal.timeout(1000) }).then(({ ok }) => ok, () => false)) return true;
  return false;
};

/** The name holds the time slot, so two function instances that ask at once get the same room server. */
async function serverFor(slot, mayStart) {
  const name = `live-chat-${version}-${slot}`;
  const stopsAt = (slot + 2) * SLOT;
  const existing = () => Sandbox.get({ name, resume: false });
  const start = async (sandbox) => {
    await sandbox.writeFiles(files);
    await sandbox.runCommand({ cmd: "node", args: ["server.mjs"], env: { SLOT: `${slot}`, STOPS_AT: `${stopsAt}`, ORIGINS: origins.join(" ") }, detached: true });
  };

  let sandbox;
  if (!mayStart) sandbox = await existing();
  else
    try {
      sandbox = await Sandbox.create({
        name,
        ports: [PORT],
        timeout: stopsAt - Date.now() + 5000,
        persistent: false,
        resources: { vcpus: 1 },
        networkPolicy: "deny-all",
      });
      await start(sandbox);
    } catch (error) {
      if (!(error instanceof APIError && error.response.status === 400)) throw error;
      sandbox = await existing();
    }

  if (await isReady(sandbox.domain(PORT))) return sandbox.domain(PORT);
  if (!mayStart) throw new Error(`${name} does not answer`);
  await start(sandbox);
  if (await isReady(sandbox.domain(PORT))) return sandbox.domain(PORT);
  throw new Error(`${name} did not start`);
}

const remembered = new Map();

function lookUp(slot, mayStart) {
  const known = remembered.get(slot);
  if (known && Date.now() < known.until) return known.url;
  const entry = { url: serverFor(slot, mayStart), until: Date.now() + GIVE_UP };
  const remember = (time) => () => (entry.until = Date.now() + time);
  entry.url.then(remember(REMEMBER.found), remember(REMEMBER.failed));
  for (const old of remembered.keys()) if (old < slot - 1) remembered.delete(old);
  remembered.set(slot, entry);
  return entry.url;
}

const answer = (status, body, cache = "no-store") => Response.json(body, { status, headers: { "cache-control": cache } });

export async function GET(request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") return answer(403, { reason: "other-site" });
  const current = Math.floor(Date.now() / SLOT);
  const asked = new URL(request.url).searchParams.get("slot") ?? `${current}`;
  if (asked !== `${current}` && asked !== `${current - 1}`) return answer(410, { reason: "over" });
  try {
    const url = await lookUp(Number(asked), asked === `${current}`);
    return answer(200, { url: url.replace(/^http/, "ws") }, "public, max-age=0, s-maxage=10");
  } catch (error) {
    console.error("live-chat:", error.message);
    const isGone = asked !== `${current}` && !(error instanceof APIError && error.response.status !== 404);
    return isGone ? answer(410, { reason: "over" }) : answer(503, { reason: "unavailable" });
  }
}
