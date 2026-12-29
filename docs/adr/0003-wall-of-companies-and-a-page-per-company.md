---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0003 - The home page is a wall of companies, and each company has a page

## Context and Problem Statement

The site shows the work that Jason did for 15 companies and TV networks. How does a reader find a company and see the work?

## Decision Drivers

- A reader looks for a company name that they know.
- Each company appears in its own colors, at full size, with its own logo.

## Considered Options

- A wall of company tiles, and one page for each company
- Bands: one band for each job, newest first
- Switch: the same parts, and each company changes their look
- Reel: one large screen that plays a short scene for each job

## Decision Outcome

Chosen option: "A wall of company tiles", because it works by recognition. A reader finds a known name and opens it. All four options ran side by side before the choice.

### Consequences

- Good, because a reader can reach each company from the first page.
- Good, because a tile can grow into its company page.
- Bad, because each company needs its own page and its own content.
- The addresses `/resume/`, `/resume.pdf`, `/labs/` and `/labs/live-chat/` must keep working, or redirect.

### Confirmation

Run `pnpm exec astro build` first. The first command prints 15. The second command prints nothing.

```sh
grep -o 'class="tile[^>]*data-brand="[^"]*"' dist/index.html | wc -l
grep -o 'data-brand="[a-z-]*"[^>]*><a href="/[^"]*/"\|<a href="/[a-z-]*/" aria-label' dist/index.html | grep -o '/[a-z-]*/' | while read -r page; do [ -f "dist${page}index.html" ] || echo "no page: $page"; done
```

## Pros and Cons of the Options

### Bands

- Good, because it shows time: what was hard in each year.
- Bad, because a reader sees only a few companies at once.

### Switch

- Good, because it shows that one person made all the parts.

### Reel

- Good, because it shows each job as a task of a person.
- Bad, because it was the riskiest of the four.
