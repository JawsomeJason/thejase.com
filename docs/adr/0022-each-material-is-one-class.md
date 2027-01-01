---
status: superseded by ADR-0025
date: 2026-12-29
decision-makers: Jason
---

# 0022 - Each material is one class with its options in custom properties

## Context and Problem Statement

Tiles, buttons, fields and the small things share a relief, a foil and an outline. Each component had its own recipe for them. How does a component get such a look, and where does the recipe stand?

## Decision Drivers

- The aspects of the design stand apart in the code.
- An aspect may have options, and a component sets them.
- One light shines on the whole page.

## Considered Options

- One class for each material
- A recipe in each component, with shared tokens
- A mixin that a build step copies into each component

## Decision Outcome

Chosen option: "One class for each material", because the aspects of the design stand apart in the code, and custom properties hold their options.

- `tiled` is the shape, `formed` is the relief, `foiled` is the foil, `hologram` is a black word with a hologram under its surface, and `parallax` holds the layers. Each has one file in `src/styles/materials/`.
- `light.css` holds the sun and the pointer. `src/scripts/materials/light.js` turns the foil toward the pointer. `src/scripts/materials/sun.js` lets one light stand where the pointer is and draws the shades of all raised things at once. On a phone, with less motion, in high contrast and without a graphics card the light stands still at the top left.
- One number from 0 to 1, `--thejase-pull`, says how far somebody has pulled an element out. `src/scripts/materials/pull.js` is the only script that works it out. The layers, the color and the foil calculate with it. The way of the picture and of the logo is a CSS transition of its own, so an opening tile has two clocks.
- A tile with a cut corner says in its class which corner it is, such as `cut cut-bottom-left`. One outline for all four corners made the first paint in WebKit about 50 ms later.
- One camera over the middle of an element looks at all its layers. The outline is the plane that does not move, and nothing leaves it.
- A component sets an option, such as `--thejase-formed-height`. It never writes a shadow, a bevel or a foil.
- An aspect says at the top of its file which properties it owns.
- An open tile shows its logo once. Where the logo has a place beside the picture, the same rule sets `--thejase-tile-own-logo: none`, and the picture hides its own.

### Consequences

- Good, because one line in one file changes the relief of the whole site.
- Good, because the site stays usable when a file is taken out.
- Bad, because the moving light and the hologram need a script and a graphics card. Without them the shades stand still, and the word is black.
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
