---
status: proposed
date: 2026-12-29
decision-makers: Jason
---

# 0022 - Each material is one class with its options in custom properties

## Context and Problem Statement

Tiles, buttons, fields and the small things share a relief, a foil and an outline. Each component had its own recipe for them. How does a component get such a look, and where does the recipe stand?

## Decision Drivers

- The aspects of the design stand apart in the code.
- An aspect may have options, and a component sets them.
- One lamp lights the whole page.

## Considered Options

- One class for each material
- A recipe in each component, with shared tokens
- A mixin that a build step copies into each component

## Decision Outcome

Chosen option: "One class for each material", because the aspects of the design stand apart in the code, and custom properties hold their options.

- `tiled` is the shape, `formed` is the relief, `foiled` is the foil, and `parallax` holds the layers. Each has one file in `src/styles/materials/`.
- `light.css` holds the lamp and the pointer. `src/scripts/materials/light.js` is the only script that writes them.
- One number from 0 to 1, `--thejase-pull`, says how far somebody has pulled an element out. `src/scripts/materials/pull.js` is the only script that works it out. The relief, the layers, the color and the foil calculate with it, so no part can move without the others.
- A tile with a cut corner says in its class which corner it is, such as `cut cut-bottom-left`. One outline for all four corners made the first paint in WebKit about 50 ms later.
- One camera over the middle of an element looks at all its layers. The outline is the plane that does not move, and nothing leaves it.
- A component sets an option, such as `--thejase-formed-height`. It never writes a shadow, a bevel or a foil.
- An aspect says at the top of its file which properties it owns.

### Consequences

- Good, because one line in one file changes the relief of the whole site.
- Good, because the site stays usable when a file is taken out.
- Bad, because `formed` needs a script and WebGL for its full look. Without them it has plain shadows.
- Bad, because the layers need a script. Without it a tile is flat, and still a link.

### Confirmation

Both commands pass. A shadow in a component makes the first one fail, and it names the class to use.

```sh
node scripts/check-materials.mjs
node --test scripts/check-materials.test.mjs
```

## More Information

- The page `/design-system/materials/` shows each class alone, with the others, and with its options.
- [0018](0018-names-of-custom-properties.md) says how the options are named.
