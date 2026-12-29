---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0016 - Each exhibit stands alone in its folder and its shadow root

## Context and Problem Statement

An exhibit is a working part of a company's product on a page of our site. Exhibits must never change each other's designs. How do we keep them apart?

## Decision Drivers

- The designs of two companies must never cross.
- A cascade layer decides which rule wins. It does not stop a rule from reaching an element.
- Astro moves a style block out of a `<template>`.

## Considered Options

- A shadow root for each exhibit, with its own folder
- A cascade layer for each exhibit
- A frame (`<iframe>`) for each exhibit

## Decision Outcome

Chosen option: "A shadow root for each exhibit, with its own folder". The shadow root keeps page rules out, and layers order the rules inside it. A layer for each exhibit does not stop a rule from reaching other elements.

The rules:

- Give each exhibit one folder, for example `src/exhibits/kickstarter/card-link/`.
- Name the entry file `index.astro`. The site imports only the entry file.
- An exhibit imports only its own files and Astro. The site means all other files in `src/`.
- The flows of one company and one time may share one system, in `src/exhibits/<company>/shared/`. Nothing else shares.
- The entry file puts a declarative shadow root on its root element, as [0009](0009-old-sites-as-html-in-shadow-roots.md) says.
- Import each sheet with `?inline`, and write it into the template with `<style set:html>`.
- The sheet sets `:host` with `!important`, in the `tokens` layer.
- To set the size of an exhibit, the site sizes an element around it.

```astro
---
import sheet from "./sheet.css?inline";
---
<div class="backing"><template shadowrootmode="open">
  <style set:html={sheet}></style>
  <button>Back this project</button>
</template></div>
```

### What still passes through a shadow root

| What passes | How we stop it |
| --- | --- |
| Inherited properties, such as `color` and `font` | `:host { all: initial !important; display: block !important }`. `direction` still passes |
| Custom properties | The exhibit sets each custom property that it reads on `:host` |
| Fonts | The entry file exports its `@font-face` rules as `fonts`, and the page writes them in its head |
| `rem` | The exhibit uses `px` and container units |
| View transition names | Nothing to stop: a name inside a shadow root does not join a page transition |

A page rule that selects the root element, such as `*` or `div`, beats a plain `:host` rule. With `!important`, the `:host` rule wins. Give each font family a name with a prefix, because all fonts of the document are shared.

### The test

A test ran with Astro 7.5.3 on 2026-12-27 in Chromium 161, Firefox 162 and WebKit 27.2 of Playwright:

- A sheet imported with `?inline` styled the shadow root in all three. Its `@import` was included.
- A scoped style block in the entry file did not reach the shadow root. Astro moved it to the head.
- `all: initial` did not reset a custom property from the page.
- A font declared inside a shadow root worked only in WebKit.
- A view transition name inside a shadow root did not join a transition of the page in any engine.
- A page rule `* { color: red }` beat a plain `:host` rule. An `!important` `:host` rule beat it.

Nobody tested the client router of Astro with a declarative shadow root.

A style block with `is:inline` also worked. Astro [does not process](https://docs.astro.build/en/reference/directives-reference/#isinline) such a block, so it cannot bundle imports. [Vite](https://vite.dev/guide/features#disabling-css-injection-into-the-page) returns a processed CSS string for `?inline`.

### Consequences

- Good, because a page rule does not reach inside an exhibit.
- Good, because a developer can read or remove one exhibit without the others.
- Bad, because an exhibit repeats small things that other exhibits also need. Two similar buttons in two exhibits are right.
- Bad, because a font needs one line in the document, outside the shadow root.

### Confirmation

Run this from the root of the repository. It prints each import that crosses a folder. It prints nothing when the decision holds.

The command checks imports only. Review the shadow root, the `:host` rule and the fonts by reading the exhibit.

```sh
node --input-type=module - <<'JS'
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
const files = readdirSync("src", { recursive: true }).filter((f) => /\.(astro|[cm]?[jt]sx?|css)$/.test(f));
const pattern = /(?:\bfrom|\bimport|@import|\.glob)\s*\(?\s*(?:url\()?["']([^"']+)["']|(?:new URL\(|url\(|\bsrc=)\s*["']?([^"')\s>]+)/g;
for (const f of files) {
  const file = `src/${f}`;
  const home = file.match(/^src\/exhibits\/[^/]+\/[^/]+\//)?.[0];
  const shared = home?.replace(/[^/]+\/$/, "shared/");
  if (!home && file.startsWith("src/exhibits/")) console.log(`${file} is outside an exhibit folder`);
  for (const m of readFileSync(file, "utf8").matchAll(pattern)) {
    const spec = (m[1] ?? m[2]).split("?")[0];
    if (!/^\.\.?\//.test(spec)) continue;
    const to = path.posix.join(path.posix.dirname(file), spec);
    if (home && !to.startsWith(home) && !to.startsWith(shared)) console.log(`${file} leaves its folder: ${spec}`);
    if (!home && /exhibits\//.test(to) && !/exhibits\/[^/]+\/[^/]+\/index\.astro$/.test(to)) console.log(`${file} reaches inside an exhibit: ${spec}`);
  }
}
JS
```

## Pros and Cons of the Options

### A cascade layer for each exhibit

- Good, because a later layer wins over an earlier one.
- Bad, because a page rule can still reach an element of the exhibit.

### A frame for each exhibit

- Good, because nothing passes through the frame.
- Bad, because a frame is a separate document and does not take the size of its content.

## More Information

[0008](0008-container-queries-inside-tiles.md) covers the size of an exhibit.
