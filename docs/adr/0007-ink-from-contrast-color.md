---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0007 - The text color comes from `contrast-color()`, with a fallback

## Context and Problem Statement

Each tile has the color of its company. The text on the tile must be easy to read. Who chooses the text color?

## Decision Drivers

- The text must read well on each company color.
- A browser without the function must still show readable text.

## Considered Options

- A text color that a person writes for each company
- `contrast-color()`, with the written color as the fallback

## Decision Outcome

Chosen option: "`contrast-color()`, with the written color as the fallback", because the browser picks black or white, whichever reads better on the company color.

```css
.tile { --ink: var(--text) }
@supports (color: contrast-color(red)) { [data-brand] { --thejase-color-on-brand: contrast-color(var(--thejase-color-brand)) } }
```

Support for [`contrast-color()`](https://developer.mozilla.org/docs/Web/CSS/Reference/Values/color_value/contrast-color): Chrome 147, Edge 147, Firefox 146, Safari 26. The source is MDN browser-compat-data 8.1.14 of 2026-12-17, read on 2026-12-27.

### Consequences

- Good, because a new company color gets readable text with no more work.
- Bad, because the result is only black or white. A written color such as dark blue is lost.
- Bad, because each company still needs the written color for the fallback.
- A logo may differ from the text. `logoColor` in `src/site/brands.ts` says its color. Kickstarter has a white logo, because Jason wants it. White on its green has a contrast of 2.08 to 1 and black has 10.11 to 1, so the words on the green stay black.

### Confirmation

The first command finds the guarded rule. The second command finds the fallback. Each count must be 1 or more.

```sh
grep -c '@supports (color: contrast-color' src/site/brands.ts
grep -c -e '--thejase-color-on-brand: ${onColor}' src/site/brands.ts
```

## More Information

[0006](0006-clip-path-shape-for-interlocked-tiles.md) describes the tiles.
