---
status: accepted
date: 2026-12-27
decision-makers: Jason
---

# 0019 - Our own icons come from Lucide

## Context and Problem Statement

Our controls need icons, such as an arrow, play, pause and close. Where do the icons come from?

## Decision Drivers

- The icons must be free, maintained and easy to use in Astro.
- A visitor must download little.

## Considered Options

- Lucide, through `@lucide/astro`
- Icons that we draw ourselves

## Decision Outcome

Chosen option: "Lucide, through `@lucide/astro`", because it is free and has the ISC license. Each icon is inline SVG in the HTML. A visitor loads only the icons of the page, and no script and no font.

The rules:

- Import each icon from its own path, for example `@lucide/astro/icons/x`.
- An icon is 20 px, `--thejase-size-icon`. Its stroke is 2 on the grid of 24, `--thejase-stroke-icon`. There is no other width.
- Play and pause are filled.
- If a script changes an icon, the HTML holds both icons and CSS shows one. No script holds SVG text.
- Never use Lucide inside an exhibit. An exhibit has only the icons of the old product.

### Consequences

- Good, because all icons have one size and one stroke.
- Bad, because the page repeats the SVG of an icon that stands on it twice.

### Confirmation

The command prints nothing.

```sh
grep -rln 'lucide' src/exhibits
grep -rn 'from "@lucide/astro"' src/components/wall src/components/company src/components/ContactForm.astro
```

