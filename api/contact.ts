import { createHash } from "node:crypto";
import { HONEYPOT_FIELD, isEmail, isMessage, isName } from "../src/site/contact.ts";

export const config = { maxDuration: 15 };

const RESEND = "https://api.resend.com/emails";
const RESEND_TIME_LIMIT = 8_000;

const MAX_BYTES = 64 * 1024;

const POSTS_PER_SENDER = 5;
const SENDER_WINDOW = 10 * 60_000;

// shortcut: each running instance counts alone and forgets when it stops, add a rate limit rule in Vercel's firewall for a real limit
const recentPosts = new Map<string, number[]>();

function postsTooOften(sender: string): boolean {
  const since = Date.now() - SENDER_WINDOW;
  for (const [name, times] of recentPosts) if (times.at(-1)! < since) recentPosts.delete(name);
  const times = (recentPosts.get(sender) ?? []).filter((time) => time >= since);
  if (times.length >= POSTS_PER_SENDER) return true;
  recentPosts.set(sender, [...times, Date.now()]);
  return false;
}

/** Browsers name the page's origin on every post, with or without JavaScript. */
function isFromThisSite({ headers }: Request): boolean {
  const site = headers.get("sec-fetch-site");
  if (site) return site === "same-origin";
  const origin = headers.get("origin");
  return !origin || URL.parse(origin)?.host === headers.get("host");
}

async function mail(email: string, message: string, name: string): Promise<boolean> {
  const { RESEND_API_KEY, CONTACT_TO, CONTACT_FROM } = process.env;
  if (!RESEND_API_KEY || !CONTACT_TO || !CONTACT_FROM) {
    console.error("contact: RESEND_API_KEY, CONTACT_TO or CONTACT_FROM is not set");
    return false;
  }
  try {
    const { ok, status } = await fetch(RESEND, {
      method: "POST",
      headers: {
        authorization: `Bearer ${RESEND_API_KEY}`,
        "content-type": "application/json",
        "user-agent": "contact-form/1.0",
        // A second try after a timeout must not send the same message twice.
        "idempotency-key": createHash("sha256").update(`${email}\n${name}\n${message}`).digest("hex"),
      },
      body: JSON.stringify({
        from: CONTACT_FROM,
        to: CONTACT_TO,
        reply_to: email,
        subject: `Work with me: ${email}`,
        text: `${message}\n\nFrom ${name ? `${name}, ` : ""}${email}`,
      }),
      signal: AbortSignal.timeout(RESEND_TIME_LIMIT),
    });
    // Resend's own error text can repeat an address, so only its status is logged.
    if (!ok) console.error(`contact: Resend answered ${status}`);
    return ok;
  } catch (error) {
    console.error(`contact: no answer from Resend, ${(error as Error).name}`);
    return false;
  }
}

async function statusFor(request: Request): Promise<number> {
  if (!isFromThisSite(request)) return 403;
  if (request.headers.get("content-type")?.split(";")[0]!.trim().toLowerCase() !== "application/x-www-form-urlencoded") return 415;
  if (Number(request.headers.get("content-length")) > MAX_BYTES) return 413;
  const body = await request.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return 413;

  const form = new URLSearchParams(new TextDecoder().decode(body));
  const field = (name: string) => (form.get(name) ?? "").replaceAll("\r\n", "\n").trim();
  const [email, message, name] = [field("email"), field("message"), field("name")];
  if (field(HONEYPOT_FIELD) || !isEmail(email) || !isMessage(message) || !isName(name)) return 422;
  if (postsTooOften(request.headers.get("x-real-ip") ?? "")) return 429;
  return (await mail(email, message, name)) ? 200 : 502;
}

export default {
  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("Post the contact form here.", { status: 405, headers: { allow: "POST" } });
    const status = await statusFor(request);
    const sent = status === 200;
    if (request.headers.get("accept")?.includes("application/json")) return Response.json({ sent }, { status });
    return new Response(null, { status: 303, headers: { location: sent ? "/contact/sent/" : "/contact/not-sent/" } });
  },
};
