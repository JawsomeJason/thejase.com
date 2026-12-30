---
status: accepted
date: 2026-12-27
decision-makers: Jason
---

# 0014 - The site uses one order of cascade layers

## Context and Problem Statement

A cascade layer decides which rule wins. Which layers does the site have, and in which order?

## Decision Drivers

- One order lets a reader predict which rule wins.
- A style block of an Astro component is not in a layer by itself.

## Considered Options

- The usual order, with one layer more for the companies
- One layer for each component
- No layers, and only the scoped styles of Astro

## Decision Outcome

Chosen option: "The usual order, with one layer more for the companies", because a developer knows it already. It has a layer for the reset, tokens, base, components, pages and utilities.

The layer `brand` stands right after `tokens`. It holds what one company changes on our page, and only values. A reader finds a company in one place. `src/site/brands.ts` writes it from the one list of companies.

Exhibits are the exception. Each exhibit has its own order inside its shadow root, as [0016](0016-each-exhibit-stands-alone.md) and [0017](0017-a-small-design-system-for-each-exhibit.md) say.

```css
@layer reset, tokens, brand, base, components, page, materials, utilities;
```

The materials stand after the components and the page, so a component cannot change a relief or a foil by accident. It sets an option of the material instead, as [0022](0022-each-material-is-one-class.md) says.

The rules:

- Each style block and each sheet of the site names its layer.
- The first style in the head says the order of the layers. A sheet that stands before it changes the order.
- No rule for one company stands in a component.
- There is no layer for overrides, because nothing needs one. When the first case comes, that layer goes last.

The trap: [MDN](https://developer.mozilla.org/docs/Web/CSS/Reference/At-rules/@layer) says that a normal style without a layer beats each layered style. A later layer beats an earlier one. With `!important`, both orders are reversed.

A test with Astro 7.5.3 on 2026-12-27 showed this in Chromium, Firefox and WebKit. A scoped style block without a layer beat a rule in `utilities`. A rule in `utilities` with `!important` beat the block with `!important`.

### Consequences

- Good, because a rule in a later layer wins without a longer selector.
- Bad, because one missing `@layer` line changes which rule wins. Only the check warns you.

### Confirmation

`node scripts/check-names.mjs` fails when a rule stands outside the layers. `pnpm check` runs it. It skips the pages that have an older look.

## More Information

[0015](0015-styles-in-the-file-they-belong-to.md) says where a style block stands. A layer does not stop a rule from reaching an element. [0016](0016-each-exhibit-stands-alone.md) covers that.
