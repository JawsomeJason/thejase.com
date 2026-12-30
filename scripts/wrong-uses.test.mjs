import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { after } from "node:test";

const ROOT = path.join(import.meta.dirname, "..");
const headFrom = (components, withTile) => `---
import X from "@lucide/astro/icons/x";
import Button from "${components}/Button.astro";
import FilmPlayer from "${components}/FilmPlayer.astro";
${withTile ? `import Tile from "${components}/wall/Tile.astro";\n` : ""}---
`;
const FILM = 'title="A marble run" src="/film.mp4" poster="/film.jpg"';

const REFUSED_BY_TYPES = [
  ['<Button variant="loud">Copy</Button>', /"loud".*"primary" \| "secondary" \| "tertiary"/],
  ['<Button size="large">Copy</Button>', /size/],
  ['<Button color="#c00">Copy</Button>', /Put the button inside an element with data-brand/],
  ['<Button type="link">Copy</Button>', /"link"/],
  ['<Button icon="copy">Copy</Button>', /string/],
  ['<Button href="/resume/" disabled>View my resume</Button>', /A link cannot be disabled/],
  ['<Button href="/resume/" type="submit">View my resume</Button>', /type/],
  [`<FilmPlayer ${FILM} />`, /captions|muted/],
  [`<FilmPlayer ${FILM} muted={false} />`, /captions|muted/],
  [`<FilmPlayer ${FILM} muted captions="/film.vtt" />`, /A muted film has nothing to caption/],
  ['<FilmPlayer src="/film.mp4" poster="/film.jpg" muted />', /title/],
  ['<FilmPlayer title="A marble run" src="/film.mp4" muted />', /poster/],
  [`<FilmPlayer ${FILM} muted controls={false} />`, /controls/],
  ["<Tile />", /company/],
  ['<Tile company="foodnetwork" />', /Did you mean '"food-network"'/],
  ['<Tile company="humu" href="/humu/" />', /href/],
  ['<Tile company="humu" color="#c00" />', /The company prop sets the color/],
];
const REFUSED_BY_BUILD = [
  ["<Button />", /Button: it is empty/],
  ["<Button icon={X} />", /nobody can hear what it does\. Add aria-label/],
  ['<FilmPlayer title="" src="/film.mp4" poster="/film.jpg" muted />', /FilmPlayer: it has no title/],
];

const project = (pages, head) => {
  const root = mkdtempSync(path.join(os.tmpdir(), "wrong-uses-"));
  after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(path.join(root, "src/pages"), { recursive: true });
  symlinkSync(path.join(ROOT, "node_modules"), path.join(root, "node_modules"));
  writeFileSync(path.join(root, "package.json"), '{ "type": "module" }');
  writeFileSync(path.join(root, "astro.config.mjs"), `import { smallThingFiles } from "${ROOT}/scripts/small-thing-files.mjs";\nexport default { devToolbar: { enabled: false }, vite: { plugins: [smallThingFiles] } };\n`);
  writeFileSync(path.join(root, "tsconfig.json"), JSON.stringify({ extends: "astro/tsconfigs/strict", include: ["src", `${ROOT}/src/env.d.ts`] }));
  pages.forEach(([use], at) => writeFileSync(path.join(root, `src/pages/use-${at}.astro`), `${head}${use}\n`));
  return root;
};
const run = (root, ...words) => {
  const { stdout, stderr } = spawnSync(process.execPath, [path.join(ROOT, "node_modules/astro/bin/astro.mjs"), ...words, "--root", root], { cwd: root, encoding: "utf8", timeout: 120_000 });
  return `${stdout}${stderr}`.replace(/\x1b\[[0-9;]*m/g, "");
};

test("the type check refuses each wrong use and says what is wrong", () => {
  const said = run(project(REFUSED_BY_TYPES, headFrom(`${ROOT}/src/components`, true)), "check", "--minimumSeverity", "error");
  REFUSED_BY_TYPES.forEach(([use, message], at) => {
    const own = said.split(/(?=src\/pages\/use-\d+\.astro:)/).filter((part) => part.startsWith(`src/pages/use-${at}.astro:`)).join("\n");
    assert.ok(own, `nothing refuses ${use}`);
    assert.match(own.replace(/^.*<(?:Button|FilmPlayer|Tile).*$/gm, ""), message, `the message for ${use} does not help:\n${own}`);
  });
});

for (const [use, message] of REFUSED_BY_BUILD)
  test(`the build stops at ${use}`, () => {
    const root = project([[use]], headFrom("../components"));
    mkdirSync(path.join(root, "src/components"));
    for (const name of ["Button.astro", "FilmPlayer.astro"]) copyFileSync(path.join(ROOT, "src/components", name), path.join(root, "src/components", name));
    assert.match(run(root, "build"), message);
  });
