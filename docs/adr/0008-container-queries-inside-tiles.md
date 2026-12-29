---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0008 - The size of its box decides how an exhibit opens, not the size of the window

## Context and Problem Statement

One exhibit stands in a small tile, in a large tile and on a company page. What size does the CSS of the exhibit ask about?

## Decision Drivers

- The size of a tile is not the size of the window.
- The same exhibit stands in more than one box.
- The page text grows with the window, so a `rem` in an exhibit grows twice.

## Considered Options

- Media queries and viewport units
- Container queries and container units

## Decision Outcome

Chosen option: "Container queries and container units", because an exhibit must fill any box that it is put into.

The rule covers the inside of a tile or a box. The layout of a whole page can still use a media query.

Support for [container queries](https://developer.mozilla.org/docs/Web/CSS/Guides/Containment/Container_queries): Chrome 105, Edge 105, Firefox 110, Safari 16. The source is MDN browser-compat-data 8.1.14 of 2026-12-17, read on 2026-12-27.

### Consequences

- Good, because one exhibit works in a tile and on a page.
- Bad, because a builder must test each exhibit in several box sizes.

### Confirmation

The command prints nothing.

```sh
grep -rnE '@media[^{]*(width|height)|[0-9](vw|vh)\b' src/exhibits --include='*.css' | grep -v ':fullscreen'
```

## More Information

[0009](0009-old-sites-as-html-in-shadow-roots.md) describes what stands in the tiles.
