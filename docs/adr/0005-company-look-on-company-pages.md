---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0005 - Each company page uses the colors, logo and headline face of its company

## Context and Problem Statement

A company page shows work for one company. Does the page look like the site, or like the company?

## Decision Drivers

- A design engineer makes a company look like itself.
- A reader knows a company by its color and its logo.
- Fifteen pages in one neutral look are hard to tell apart.

## Considered Options

- One neutral look and one font family for all pages
- The color and logo of each company, with one headline face for all
- The color, logo and headline face of each company

## Decision Outcome

Chosen option: "The color, logo and headline face of each company", because a reader then sees at once which company a page is about. One neutral look for all pages would hide the work.

The rules:

- Use the color of the logo from the years that Jason worked there.
- Use Inter for body text on all company pages.
- Use the headline face of the company for headings.

### Consequences

- Good, because each page is easy to tell apart.
- Bad, because each company needs a color, a logo file and a font.
- Bad, because a new company is more work than a new block of text.

### Confirmation

Each company has one line in `src/site/brands.ts` with its color and its headline face, and a logo file. TypeScript stops the build if a company has no line. The command prints nothing.

```sh
node -p 'JSON.parse(require("fs").readFileSync("src/content/deck.json")).brands.join("\n")' | while read -r n; do [ -f "src/assets/logos/$n.svg" ] || echo "no logo: $n"; done
```
