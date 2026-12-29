---
status: accepted
date: 2026-12-27
decision-makers: Jason
---

# 0015 - A style stands in the file that it styles

## Context and Problem Statement

A component or a page needs styles. Where do the styles stand?

## Decision Drivers

- A reader finds the style beside the markup.
- A style must not reach other components.
- It is the standard way of Astro.

## Considered Options

- A style block in the component or the page
- One stylesheet for each component, in a separate folder
- One global stylesheet

## Decision Outcome

Chosen option: "A style block in the component or the page", because it is the standard way of Astro. A reader finds the rules of a component in its file.

The block is `<style is:global>`. A scoped block puts a `data-astro-cid` attribute on each element, and the HTML is part of what the site shows. [Astro](https://docs.astro.build/en/guides/styling/) leaves no mark for a global block. The class of the component keeps the rules inside it, with nesting.

```astro
<style is:global>
  @layer components {
    .tile { … }
  }
</style>
```

A separate file is right in three cases:

- The tokens of the site.
- The base: the reset, the order of layers, and the base and utility rules.
- A sheet of an exhibit, as [0016](0016-each-exhibit-stands-alone.md) says.

### Consequences

- Good, because a change to a component touches one file.
- Good, because the HTML has no generated attributes.
- Bad, because two components must not use the same class. Astro does not keep them apart.

### Confirmation

Run this after a build. It prints nothing when the decision holds.

```sh
grep -l 'data-astro-cid' dist/index.html dist/contact/index.html dist/*/index.html | grep -v resume-lcars
```

## More Information

[0014](0014-one-order-of-cascade-layers.md) gives the layer of each style block.
