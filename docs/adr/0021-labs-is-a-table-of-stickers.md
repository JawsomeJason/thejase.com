---
status: proposed
date: 2026-12-28
decision-makers: Jason Featheringham
---

# 0021 - Labs is one table of small things, and each thing is a sticker

## Context and Problem Statement

Labs had two kinds of entries: small things, and twelve interface jobs with tables of browser support. Jason wants Labs to be only the small things. He likes the layout of the home page, which he compares to magnets on a refrigerator, and he wants the things to look almost like stickers. How do the home page and `/labs/` show them?

## Decision Drivers

- Small things are little ideas or parts of an interface.
- More things come, and none of them may need a new layout.
- A sticker is cut along its shape, and the control on it stays sharp.
- The lamp turns all shadows at once, so nothing may be computed again in each frame that a browser cannot move by itself.

## Considered Options

- One table for both pages, with the outline of each thing drawn as white vinyl
- A calm grid with one thing in each cell
- An SVG filter that grows a white edge round any thing

## Decision Outcome

Chosen option: "One table for both pages", because Jason likes the free layout. A filter would be computed again in each frame while the lamp turns.

The rules:

- `THINGS` in `src/small-things/things.ts` is the list for both pages. The home page shows a part of it, with places by hand. `/labs/` shows all of it, and `place.ts` finds the places from the sizes at build time.
- `Sticker.astro` draws the outline of a thing three times: as shadow, edge and face. The thing gives only its outline.
- The code that people copy has no sticker, because the sticker belongs to the table.

### Consequences

- Good, because a new thing needs a component, its size and one line.
- Bad, because the table needs a gray ground. White vinyl cannot be seen on white.
