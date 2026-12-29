---
status: accepted
date: 2026-05-15
decision-makers: Jason
---

# 0001 - A feature may ship when Chrome has it, if the page works without it

## Context and Problem Statement

The site uses new features of CSS and HTML, such as anchor positioning and scroll-driven animations. Not every browser has them. When may a page use one?

## Decision Drivers

- The site shows what the platform can do now.
- Every reader must be able to read the page and use it.

## Considered Options

- Only features that all current browsers have
- Three levels of maturity, with the newest features only in Labs
- Any feature of stable Chrome, if the page works without it

## Decision Outcome

Chosen option: "Any feature of stable Chrome, if the page works without it", because one rule for all pages is easier to keep than three levels.

The rules:

- Use a feature on any page as soon as stable Chrome has it.
- Make sure that the content and the controls work in a browser without the feature. The page may look plainer there.
- Write the fallback on purpose, with `@supports` where the difference shows.
- Do not make a script the only way to read or to send something.

### Consequences

- Good, because the home page and the resume can use the same features as Labs.
- Bad, because each new feature needs a fallback and a test in Firefox and Safari.

### Confirmation

`pnpm test:browser` opens the pages in Chromium, Firefox and WebKit and passes.
