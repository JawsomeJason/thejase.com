---
status: accepted
date: 2026-12-28
decision-makers: Jason
---

# 0020 - A small thing is one file that runs alone

## Context and Problem Statement

The page of a small thing shows the thing, what it does and its code. Jason wants others to copy the code. Where does the code that they copy come from?

## Decision Drivers

- What people copy must work in an empty page.
- The page must show, copy and send to CodePen the same code that it runs.
- The page shows the thing, says what it does and gives its code.

## Considered Options

- One plain HTML file for each thing, which the page runs, shows, copies and sends to CodePen
- The code of the Astro component from the table on the home page
- One file, with a switch on the page for each part of the thing

## Decision Outcome

Chosen option: "One plain HTML file for each thing", because Jason wants people to copy the code. He saw the version with switches and turned it down.

The rules:

- The file has the markup, one style block and, if necessary, one script.
- The file uses no token, font or file of the site. It asks no other address for anything. A film goes along as data.
- The LCARS panel is the exception. It has the measures of the LCARS resume, so `things.ts` puts `src/styles/lcars.css` and the fonts of the resume into the code that people copy. The license of the fonts stands beside them.
- The section headings are the second exception. The thing that people copy is a rule for React, so they copy `src/small-things/react/headings.tsx`. What they play with is `code/headings.html`, which follows the same rule without React, and `scripts/headings-in-browser.test.mjs` compares the two. It stands in a frame, because the headings of a small page are true only in a document of their own. It has no pen.
- The two to four values that a person wants to change stand first, each with a comment.
- A thing that wears a material of the site takes the file of the material. A line such as `/* shared: foiled.css */` or `// shared: hologram.js` stands where the build puts it in, so there is one recipe. A test compares the Foil card with a tile.
- The raised button is the exception for switches. Under it stands a lesson, and each step of the lesson has a switch that takes one part out of the running button. The switches stand beside the thing and not in it, so the file that people copy has none. Each part is one cascade layer of the file, and `scripts/raised-button-in-browser.test.mjs` compares the parts with the file.
- The home page and Labs get the CSS of a thing without its comments, because the CSS goes out before the first paint. The page of the thing shows the file with its comments.
- No name of a company stands in the file.
- Code that several things need, such as following a pointer, is one time in `src/small-things/shared/`. The build puts it into each file, so the copied code still runs alone.
- The table shows the file itself and sets only its size. A thing sets no property that the site registers, because both stand on the home page. A test checks it.

[README.md](../../README.md#add-a-small-thing) says how to add a thing.

### Consequences

- Good, because one test can use the copied code as a stranger does.
- Good, because the table and the page of a thing show the same code.
- Bad, because the copied code of two things holds the shared part two times.

### Confirmation

The command passes. It copies the code of each thing and uses it alone in Chromium, WebKit and Firefox.

```sh
pnpm build && node --test scripts/small-things.test.mjs scripts/headings.test.mjs scripts/headings-in-browser.test.mjs
```

## Pros and Cons of the Options

### The code of the Astro component

- Good, because each thing exists one time.
- Bad, because the code needs the tokens and the fonts of the site.

### Switches on the page

- Good, because a reader sees what each part does.
- Bad, because they take the attention from the thing and from the reason for it.
