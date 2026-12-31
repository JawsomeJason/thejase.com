import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const DIST = path.join(import.meta.dirname, "../dist");

/** Addresses that people and services have. They stay, or lead somewhere sensible. */
const ADDRESSES = [
  "/", "/resume/", "/resume.pdf", "/resume-lcars/", "/resume-lcars/design/", "/contact/sent/", "/contact/not-sent/", "/labs/", "/labs/live-chat/", "/labs/plug/", "/labs/bump/", "/labs/corner/", "/labs/thermostat/", "/labs/knob/", "/labs/pull-menu/", "/labs/offline-chat", "/labs/offline-chat/",
  ...["accordion", "anchored-menu", "chat-log", "dialog", "form-errors", "growing-textarea", "local-time", "long-list", "page-morph", "readable-text", "scroll-reveal", "theme-switch"].flatMap((lab) => ["", "/", "/demo.html", "/fallback.html"].map((end) => `/labs/${lab}${end}`)),
  "/jason-featheringham-resume.pdf", "/contact-form.txt", "/robots.txt", "/social.jpg", "/share.jpg", "/favicon.svg", "/design-system/tokens.json", "/design-system/thejase-design-system.fig", "/design-system/DESIGN.md",
];

test("every address of the site answers or leads somewhere", () => {
  const { redirects } = JSON.parse(readFileSync(path.join(import.meta.dirname, "../vercel.json"), "utf8"));
  const answers = (address) => existsSync(path.join(DIST, address, address.endsWith("/") ? "index.html" : ""));
  const leadsTo = (address) => redirects.find(({ source }) => new URLPattern({ pathname: source }).test({ pathname: address }))?.destination.split("#")[0] ?? address;
  for (const address of ADDRESSES) {
    const target = leadsTo(leadsTo(address));
    assert.ok(answers(target), `${address} leads to ${target}, which does not answer`);
  }
});
