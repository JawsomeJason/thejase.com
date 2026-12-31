import assert from "node:assert/strict";
import path from "node:path";
import test from "node:test";
import { systemFiles, systemProblems, unusedParts } from "./check-design-system.mjs";
import { readSources } from "./read-css.mjs";

const files = systemFiles(path.join(import.meta.dirname, ".."));
const without = (name) => Object.fromEntries(Object.entries(files).filter(([file]) => file !== name));
const changed = (name, change) => ({ ...files, [name]: change(files[name]) });

test("the pages of the design system and the source say the same", () => assert.deepEqual(systemProblems(files), []));

test("a page or a part that is alone is reported", () => {
  const cases = [
    [{ ...files, "src/components/Badge.astro": "" }, /Badge\.astro has no page/],
    [without("src/components/Button.astro"), /shows src\/components\/Button\.astro, which is gone/],
    [without("src/content/design-system/tile.yaml"), /tile\.yaml is missing/],
    [without("src/design-system/examples/button/icons.astro"), /names the example icons/],
    [{ ...files, "src/design-system/examples/tile/old.astro": "" }, /old\.astro stands on no page/],
    [{ ...files, "src/content/design-system/table.yaml": "" }, /table\.yaml describes no component/],
    [changed("src/components/Button.astro", (code) => code.replace("  /** A Lucide icon in front of the label. Without a label the button is round. */\n", "")), /prop icon has no comment/],
  ];
  for (const [state, message] of cases) assert.match(systemProblems(state).join("\n"), message);
});

const sources = readSources(path.join(import.meta.dirname, ".."));

test("the site uses everything that the design system documents", () => assert.deepEqual(unusedParts(sources), []));

test("what nobody uses is named", () => {
  const button = "src/components/Button.astro";
  const tokens = "src/styles/thejase/tokens.css";
  const cases = [
    [{ ...sources, [button]: sources[button].replace('"primary" | "secondary" | "tertiary"', '"primary" | "secondary" | "tertiary" | "loud"') }, /uses variant="loud" of Button/],
    [{ ...sources, [button]: sources[button].replace("type Look = {", "type Look = {\n  /** Words. */\n  hint?: string;") }, /passes the prop hint of Button/],
    [{ ...sources, [tokens]: sources[tokens].replace(":root {", ":root {\n    --thejase-color-accent: #c00;") }, /uses the token --thejase-color-accent/],
    [{ ...sources, [tokens]: sources[tokens].replace(":root {", ":root {\n    --thejase-lamp-hue: 3;") }, /uses the token --thejase-lamp-hue/],
    [{ ...sources, [tokens]: sources[tokens].replace(":root {", ":root {\n    --thejase-ink: var(--thejase-ink-dark);\n    --thejase-ink-blue: #00c;") }, /uses the token --thejase-ink-blue/],
  ];
  for (const [state, message] of cases) assert.match(unusedParts(state).join("\n"), message);
});
