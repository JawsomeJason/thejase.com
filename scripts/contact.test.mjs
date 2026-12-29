import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, mock, test } from "node:test";
import contact from "../api/contact.ts";
import { HONEYPOT_FIELD } from "../src/site/contact.ts";

const KEY = "test-key";
const TO = "owner@example.com";
const FROM = "form@example.org";
const GOOD = { email: "sam@example.com", message: "A design system.\nCan we talk?" };
const FORM = "application/x-www-form-urlencoded";

let resend, logged, sender = 0;

beforeEach(() => {
  Object.assign(process.env, { RESEND_API_KEY: KEY, CONTACT_TO: TO, CONTACT_FROM: FROM });
  resend = mock.method(globalThis, "fetch", async () => Response.json({ id: "1" }));
  logged = mock.method(console, "error", () => {});
  sender++;
});

afterEach(() => {
  const lines = logged.mock.calls.flatMap((call) => call.arguments).join("\n");
  for (const secret of [KEY, TO, GOOD.email, "design system"]) assert.ok(!lines.includes(secret), `the log holds ${secret}`);
  mock.restoreAll();
  mock.timers.reset();
});

function post(fields, { json = true, method = "POST", body = new URLSearchParams(fields).toString(), ...headers } = {}) {
  return contact.fetch(new Request("https://site.example/api/contact", {
    method,
    headers: {
      host: "site.example",
      origin: "https://site.example",
      "content-type": FORM,
      "x-real-ip": `192.0.2.${sender}`,
      accept: json ? "application/json" : "text/html,application/xhtml+xml",
      ...headers,
    },
    ...(method === "POST" && { body }),
  }));
}

const mails = () => resend.mock.calls.map(({ arguments: [url, { headers, body }] }) => ({ url, headers, body: JSON.parse(body) }));

async function refuses(answer, status) {
  const response = await answer;
  assert.equal(response.status, status);
  assert.deepEqual(await response.json(), { sent: false });
}

test("a good post mails the owner alone, with the visitor as reply-to", async () => {
  const response = await post({ ...GOOD, to: "other@example.net", cc: "other@example.net", from: "other@example.net" });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { sent: true });
  const [mail, ...more] = mails();
  assert.equal(more.length, 0);
  assert.equal(mail.url, "https://api.resend.com/emails");
  assert.equal(mail.headers.authorization, `Bearer ${KEY}`);
  assert.deepEqual(mail.body, {
    from: FROM,
    to: TO,
    reply_to: GOOD.email,
    subject: `Work with me: ${GOOD.email}`,
    text: `${GOOD.message}\n\nFrom ${GOOD.email}`,
  });
});

test("the mail says the name of a visitor who gave one, and a name with a line break is refused", async () => {
  await post({ ...GOOD, name: "Sam Doe" });
  assert.equal(mails()[0].body.text, `${GOOD.message}\n\nFrom Sam Doe, ${GOOD.email}`);
  await refuses(post({ ...GOOD, name: "Sam\r\nBcc: other@example.net" }), 422);
});

test("without JavaScript the answer is a page, and its address holds nothing of the visitor's", async () => {
  const good = await post(GOOD, { json: false });
  assert.deepEqual([good.status, good.headers.get("location")], [303, "/contact/sent/"]);
  const bad = await post({ ...GOOD, email: "sam" }, { json: false });
  assert.deepEqual([bad.status, bad.headers.get("location")], [303, "/contact/not-sent/"]);
});

test("the same words sent again carry the same key, so Resend mails them once", async () => {
  await post(GOOD);
  await post(GOOD);
  await post({ ...GOOD, message: "Other words" });
  const [first, again, other] = mails().map(({ headers }) => headers["idempotency-key"]);
  assert.equal(first, again);
  assert.notEqual(first, other);
});

for (const [name, fields] of Object.entries({
  "no email": { message: "Hi" },
  "an email without an @": { ...GOOD, email: "sam" },
  "an unfinished email": { ...GOOD, email: "sam@" },
  "two addresses": { ...GOOD, email: "sam@example.com, other@example.net" },
  "a line break in the address": { ...GOOD, email: "sam@example.com\r\nBcc: other@example.net" },
  "a bare newline in the address": { ...GOOD, email: "sam@example.com\nother@example.net" },
  "an address that is too long": { ...GOOD, email: `${"a".repeat(250)}@example.com` },
  "no message": { email: GOOD.email },
  "a message of spaces": { ...GOOD, message: " \r\n " },
  "a message that is too long": { ...GOOD, message: "a".repeat(5001) },
  "a bot that fills the hidden field": { ...GOOD, [HONEYPOT_FIELD]: "1" },
})) {
  test(`${name} is refused`, async () => {
    await refuses(post(fields), 422);
    assert.equal(resend.mock.callCount(), 0);
  });
}

test("the longest message is taken in any script, with a browser's line breaks", async () => {
  assert.equal((await post({ ...GOOD, message: "語".repeat(5000) })).status, 200);
  assert.equal((await post({ ...GOOD, message: `${"a".repeat(2499)}\r\n${"a".repeat(2500)}` })).status, 200);
});

test("only a form post of a fair size is read", async () => {
  await refuses(post(GOOD, { "content-type": "application/json" }), 415);
  await refuses(post(GOOD, { "content-type": "" }), 415);
  await refuses(post({ ...GOOD, message: "a".repeat(70_000) }), 413);
  await refuses(post(GOOD, { "content-length": "70000" }), 413);
  const get = await post(GOOD, { method: "GET" });
  assert.deepEqual([get.status, get.headers.get("allow")], [405, "POST"]);
  assert.equal(resend.mock.callCount(), 0);
});

test("another site's page cannot post", async () => {
  await refuses(post(GOOD, { origin: "https://other.example" }), 403);
  await refuses(post(GOOD, { origin: "null" }), 403);
  await refuses(post(GOOD, { origin: "https://other.example", "sec-fetch-site": "cross-site" }), 403);
  await refuses(post(GOOD, { "sec-fetch-site": "same-site" }), 403);
  assert.equal(resend.mock.callCount(), 0);
  assert.equal((await post(GOOD, { "sec-fetch-site": "same-origin" })).status, 200);
});

for (const name of ["RESEND_API_KEY", "CONTACT_TO", "CONTACT_FROM"]) {
  test(`without ${name} it says it did not send`, async () => {
    delete process.env[name];
    await refuses(post(GOOD), 502);
    assert.equal(resend.mock.callCount(), 0);
  });
}

test("when Resend refuses or is down it says it did not send", async () => {
  resend.mock.mockImplementation(async () => Response.json({ message: `${TO} is not allowed` }, { status: 403 }));
  await refuses(post(GOOD), 502);
  resend.mock.mockImplementation(async () => { throw new TypeError("fetch failed"); });
  await refuses(post(GOOD), 502);
  assert.equal((await post(GOOD, { json: false })).headers.get("location"), "/contact/not-sent/");
});

test("when Resend is slow it stops waiting at 8 seconds and says it did not send", async () => {
  const limits = [];
  mock.method(AbortSignal, "timeout", (limit) => {
    limits.push(limit);
    return AbortSignal.abort(new DOMException("Too slow", "TimeoutError"));
  });
  resend.mock.mockImplementation((_, { signal }) => new Promise((_done, fail) => { if (signal.aborted) fail(signal.reason); }));
  await refuses(post(GOOD), 502);
  assert.deepEqual(limits, [8000]);
});

test("one sender gets five posts in ten minutes, and others are not held up", async () => {
  mock.timers.enable({ apis: ["Date"], now: Date.now() });
  for (let n = 0; n < 5; n++) assert.equal((await post(GOOD)).status, 200);
  await refuses(post(GOOD), 429);
  assert.equal((await post(GOOD, { "x-real-ip": "198.51.100.1" })).status, 200);
  mock.timers.tick(10 * 60_000 + 1);
  assert.equal((await post(GOOD)).status, 200);
});

test("the form holds the hidden field that the function looks at, and the fields it reads", () => {
  const form = readFileSync(new URL("../src/components/ContactForm.astro", import.meta.url), "utf8");
  assert.match(form, /<input name=\{HONEYPOT_FIELD\} hidden/);
  for (const field of ["email", "message", "name"]) assert.match(form, new RegExp(`name="${field}"`), field);
});
