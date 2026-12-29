---
status: accepted
date: 2026-12-27
decision-makers: Jason
---

# 0013 - The site uses Astro, on the newest stable version

## Context and Problem Statement

The site was two major versions of Astro behind. Which tool builds the site, and how does the tool stay current?

## Decision Drivers

- The site shows what the web platform can do now, so its tools must not lag behind.
- A page must be plain HTML first.
- The site already uses Astro.

## Considered Options

- Astro
- Plain HTML with a build script of our own
- A React framework

## Decision Outcome

Chosen option: "Astro", because the site already uses it, and it writes plain HTML with no script unless we add one.

The rules:

- Use the newest stable version of Astro.
- Build static output.
- Write plain HTML first.
- Do not add a framework for components unless a record says so.
- Move to a new major version within one month of its release.
- Before you merge an update, compare the built pages with the old ones. They must be the same.

Sources, read on 2026-12-27:

- [npm](https://www.npmjs.com/package/astro) lists 7.5.3 of 2026-12-21 as the newest version. Version 7.0.0 is from 2026-06-22.
- [Why Astro](https://docs.astro.build/en/concepts/why-astro/) says that Astro adds no client JavaScript by default.
- [Upgrade to v6](https://docs.astro.build/en/guides/upgrade-to/v6/) requires Node 22.12.0 or newer.
- [Upgrade to v7](https://docs.astro.build/en/guides/upgrade-to/v7/) brings Vite 8 and a new compiler that rejects unclosed tags.

### Consequences

- Good, because a page needs no JavaScript to show.
- Good, because a small update is easier than a large one.
- Bad, because a major version can break the build.

### Confirmation

Run this from the root of the repository. It prints nothing when the decision holds.

```sh
node -e '
const run = (c) => require("child_process").execSync(c).toString();
const p = require("./package.json"), all = { ...p.dependencies, ...p.devDependencies };
const major = (v) => Number(v.replace(/^\D*/, "").split(".")[0]);
const first = major(run("npm view astro version")) + ".0.0";
const age = (Date.now() - Date.parse(JSON.parse(run("npm view astro time --json"))[first])) / 864e5;
if (major(all.astro) < major(first) && age > 31) console.log("late: astro " + first);
for (const n of Object.keys(all)) if (/^@astrojs\/(react|preact|vue|svelte|solid-js|alpinejs)$/.test(n)) console.log("framework: " + n);
'
grep -q 'output: "static"' astro.config.mjs || echo "not static"
```

## More Information

[0014](0014-one-order-of-cascade-layers.md) and [0015](0015-styles-in-the-file-they-belong-to.md) describe the styles.
