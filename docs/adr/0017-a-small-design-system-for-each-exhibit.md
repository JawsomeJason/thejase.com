---
status: accepted
date: 2026-12-27
decision-makers: Jason
---

# 0017 - Each exhibit has a small design system of its own

## Context and Problem Statement

An exhibit has many parts. People who read the code must see a solid architecture. How does an exhibit arrange its parts?

## Decision Drivers

- The site is the work of a design systems engineer, so the exhibits must be built like one.
- Two windows of one company can show the same product.
- A company must keep its own look.

## Considered Options

- One file for each exhibit
- One shared design system for all exhibits
- A small design system for each exhibit

## Decision Outcome

Chosen option: "A small design system for each exhibit", because one shared system would make 15 companies look alike, and one file for each would hide how the parts fit together.

An exhibit has these folders, and its stylesheet declares its layers in this order. `tokens` can be one file. A flow is the screens in order, from the first to the last. It is a layer only if it has styles.

```text
tokens/  components/  screens/  flow/
```

```css
@layer reset, tokens, components, screens, flow;
```

A design system is not feasible for an exhibit with one picture or one table. Such an exhibit is one entry file and one stylesheet, with no folders.

### Consequences

- Good, because a reader finds a value, a part or a screen in one place.
- Good, because each company keeps its own look.
- Bad, because a small flow has more files than one file would need.
- Bad, because two exhibits can hold similar components.

### Confirmation

Run this from the root of the repository. It checks each exhibit that has a folder of components. It does not check an exhibit without one, so review that one by reading it. It prints nothing when the decision holds.

```sh
find src/exhibits -mindepth 2 -maxdepth 2 -type d 2>/dev/null | while read -r d; do
  [ -d "$d/components" ] || continue
  { [ -d "$d/screens" ] && [ -d "$d/flow" ]; } || echo "missing folder: $d"
  grep -rqE '@layer +reset, *tokens, .*components, *screens' "$d" || echo "no order of layers: $d"
done
```

## More Information

[0016](0016-each-exhibit-stands-alone.md) says why exhibits share nothing. [0014](0014-one-order-of-cascade-layers.md) is the order of the site.
