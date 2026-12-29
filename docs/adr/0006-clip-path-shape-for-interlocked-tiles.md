---
status: proposed
date: 2026-12-27
decision-makers: Jason
---

# 0006 - Tiles interlock with `clip-path: shape()`, not `border-shape`

## Context and Problem Statement

On the wall, which is the home page, some tiles cut into their neighbors. A corner and the corner of its cut have the same center. Which CSS draws these shapes?

## Decision Drivers

- The shape must work in Chrome, Firefox and Safari.
- Each tile has a thin line inside its edge. The line must follow each cut corner.

## Considered Options

- `clip-path: shape()`
- `border-shape`
- Rounded rectangles without cuts

## Decision Outcome

Chosen option: "`clip-path: shape()`", because Firefox and Safari support it. They do not support `border-shape` yet.

Browser support, from MDN browser-compat-data 8.1.14 of 2026-12-17, read on 2026-12-27:

| Feature | Chrome | Edge | Firefox | Safari |
| --- | --- | --- | --- | --- |
| [`shape()`](https://developer.mozilla.org/docs/Web/CSS/Reference/Values/basic-shape/shape) | 135 | 135 | 148 | 18.4 |
| [`border-shape`](https://developer.mozilla.org/docs/Web/CSS/Reference/Properties/border-shape) | 147 | 147 | none | none |

### Consequences

- Good, because one shape works in all four browsers.
- Bad, because a script must write the shape of each cut tile.
- Bad, because `clip-path` cuts a CSS border off at each cut. The thin line must be a second clipped layer.
- Bad, because a browser without `shape()` can show square tiles that overlap. The CSS removes `border-radius` in the same rule. Nobody tested this.

### Confirmation

`node --test scripts/wall.test.mjs` passes. The command prints nothing.

```sh
grep -rn 'border-shape' src/wall src/components/wall
```

## More Information

Look at this record again when Firefox and Safari support `border-shape`.

[0001](0001-new-features-with-a-fallback.md) permits a feature that only Chrome has, with a fallback. This record does not permit it here, because the shape is the design of the wall.
