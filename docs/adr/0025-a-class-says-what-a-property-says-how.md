---
status: proposed
date: 2026-12-30
decision-makers: Jason
---

# 0025 - A class says what a thing is, and a registered property says how it looks

## Context and Problem Statement

A tile, a button and a key can share one relief. A class such as `formed` puts that look into the markup, beside the names of the things. Where does a reader look for what a thing is, and where for how it looks?

## Decision Drivers

- A class describes what a thing is, not what it looks like.
- A variant of a component names its role.
- A page can change the look of one thing without a new selector in the aspect.
- Aspects do not know each other.

## Considered Options

- A registered property that a style query reads
- One class for each aspect, as in [0022](0022-each-material-is-one-class.md)
- A mixin of CSS, with `@mixin` and `@apply`
- `if()` in the rule of the thing itself

## Decision Outcome

Chosen option: "A registered property that a style query reads", because it keeps what a thing is apart from how it looks. It works in Chromium, WebKit and Firefox.

[`contract.css`](../../src/styles/aspects/contract.css) registers all properties between a thing and its look.

| Property | Kind | Inherits | Values |
| --- | --- | --- | --- |
| `--thejase-relief` | Flag | No | `flat`, `embossed`, `debossed`, `swollen`, `raised` |
| `--thejase-relief-shape` | Flag | No | `plain`, `plateau`, `dome` |
| `--thejase-finish` | Flag | No | `plain`, `foiled` |
| `--thejase-ink` | Flag | No | `plain`, `foiled`, `hologram`, `printed` |
| `--thejase-elevation` | Parameter of a thing | No | A token `--thejase-elevation-*` |
| `--thejase-surface`, `--thejase-sheet` | Parameter of a thing | No | A color |
| `--thejase-finish-strength` | Parameter of a thing | Yes | A number from 0 to 1 |
| `--thejase-ambient` | Parameter of a thing | No | A number from 0 to 1 |
| `--thejase-plateau-strength`, `--thejase-plateau-reach` | Parameter of a thing | No | A number |
| `--thejase-dome-height`, `--thejase-dome-reach`, `--thejase-dome-strength` | Parameter of the scene or of a thing | Yes | A number |
| `--thejase-thing-wide`, `--thejase-thing-tall` | Parameter of a thing | No | A number of px |
| `--thejase-edge-width` | Parameter of a thing | Yes | A number of px |
| `--thejase-thing-turn` | Parameter of a thing | Yes | An angle |
| `--thejase-printed-thinning` | Parameter of a word or a drawing | No | A number from 0 to 1 |
| `--thejase-paper-weave` | Parameter of the scene | Yes | A layer of a mask |
| `--thejase-hologram-shine`, `--thejase-hologram-depth`, `--thejase-hologram-grain` | Parameter of a word | Yes | A number |
| `--thejase-hologram-edge` | Parameter of a word | Yes | A length |
| `--thejase-paper-share`, `--thejase-paper-most` | Parameter of the scene or of a section | Yes | A number from 0 to 1 |
| `--thejase-ground-apart`, `--thejase-label-apart` | Parameter of the scene or of a section | Yes | A number from 0 to 1 |
| `--thejase-light-azimuth`, `--thejase-light-altitude` | Parameter of the scene | Yes | An angle |
| `--thejase-lit-found` | Between `lit.css` and `sun.js` alone | No | A number |

- A flag switches an aspect on. It has a closed list of words, and the first word means off. The browser takes a wrong word for the first one.
- A parameter gives an aspect a value. It switches nothing on.
- One flag answers one question. So two materials cannot stand on one surface.
- The relief has a second question, the curve on which a thing rises. `--thejase-relief-shape` answers it, so a thing can be embossed as a plateau, and pressed in as the hollow of one. The owner of the site named it: "call one plateau (the soft raised)", and "these styles could be chosen and used on anything: buttons or cards". The first word, `plain`, keeps the edge as it was. A button is a `dome`: steep at the foot and round at the top. The owner chose its height of 3.6 px, its reach of 200 % and its strength of 180 % with his own hands. A pressed dome is a dent that is four times as deep, because under a sun straight above it a dent of the same depth looks like the dome.
- A dome brings light and shade under its words. So the words of a main button and the top of the others move apart by a little black or white, and more while the button is pressed. `site/brands.ts` has the numbers of each company, and a test holds 4.5 to 1 in every state.
- A flag does not inherit. Without this, each child of an embossed tile would be embossed.
- The light inherits, so the root or a section sets it once. The turn inherits, because all that lies on a turned thing turns with it.
- A `::before` does not get a value that does not inherit. It gets it with `inherit`.
- The relief reads the light and the elevation, and knows no pointer. The script `sun.js` writes the side and the height of the sun on each thing with a relief that can be seen.
- The states stand in the file of the aspect. A press debosses what is embossed. `:active` also matches everything around the pressed thing, so the aspect counts it on a control alone.
- The variants of a component are a closed list of roles. The button has `primary`, `secondary` and `tertiary`. One line for each variant says which look it has.
- Two aspects share one `::before`. Each CSS property has one owner, so two aspects never write the same one. Two files may draw different words of one flag, because a thing has one word at a time. `relief.css` draws `embossed` and `debossed`, and `swell.css` draws `swollen` and `raised`.

### What stays with a class

A style query cannot style the element that carries the flag. It reaches `::before`, `::after` and the children. So these rules stay with the class of the thing:

- Its own box: layout, padding, position, radius and size. The thing gives itself `position: relative` and `isolation: isolate`.
- Its outline for the focus and its typeface.
- Its cut corner. The attribute `data-neighbor` says in which corner of a tile a neighbor stands, and `tiled.css` cuts that corner out.
- The layers of a tile, because they move the elements themselves. The class `stack` names a thing with layers.
- The foil of a logo, in the class `logo-gradient`. Its stops are the ink, and Firefox 162 does not give the flag to the stops of every gradient.
- The layout of a company page. It moves the parts of the page itself, so the attribute `data-layout` on the page has its name.
- The relief of an input, a textarea or a select. They draw no `::before`. So the box around them carries the flag, or the class `field` has the rule.

The ink of a word needs one more element. Foil and a hologram are the background of the letters themselves, and no style query reaches the element with the flag. So the word sets `--thejase-ink`, and its letters sit in one `.word-ink` inside it. A frame of the home page takes as long as with a class on the word: 8.7 to 9.2 ms with the class, 8.8 to 9.6 ms with the flag. Printed ink is a mask, so it also works on an `svg` that is a child of the thing. An ink styles these two only. It imports nothing and names no picture and no company, and `check-aspects` refuses a file that does.

These classes keep the word of a look. The check allows each of them in its own files alone.

| Class | Reason |
| --- | --- |
| `foil-sheet` | A sheet of foil is the thing that the Materials page shows. |
| `shine` | It is the layer of foil on the ground of a tile. It needs both `::before` and `::after`, and a mask that ends it along the outline, and a flag draws on one of them. |
| `foil-card`, `foil-kind`, `foil-colors` | The small thing is called Foil card, and this is a part of it. |
| `hologram-line` | The small thing is called Black hologram, and this is the line it stands on. |

An exhibit is a system of its own, as [0016](0016-each-exhibit-stands-alone.md) says. It sets no flag. No flag inherits, so everything in it is flat and unlit.

### How to add an aspect

1. Register the flag in `contract.css` with a closed list. Put the word for off first, and write `inherits: false`.
2. Write `src/styles/aspects/{name}.css`. Put each rule inside a style query, and style only `::before` and `::after`. An ink styles `.word-ink` or an `svg` instead.
3. Add `0cqw` to one length of `::before`. Without a container unit, WebKit 27.2 keeps the old look when a property of the thing changes.
4. Say at the top of the file which CSS properties it owns.
5. Set the flag in the component, at the line of its variant.

### Numbers that decided

All numbers come from a shared computer with a load of 10 to 40. The two sides ran in turns, five times or more, in Chromium 161.

- The sun is the same for the whole page, and yet it is written on each thing. On the page of the keyboard, with the processor slowed four times, a frame takes 26 ms that way. One value on the root takes 446 ms, because the whole page inherits it.
- A full style pass of the home page takes 34.2 ms, and 30.7 ms with the class. Eight more aspects add 0.9 ms.
- On the live home page, slowed four times, one style pass takes 10.9 ms, and 9.1 ms with the class. The same page against itself differs by 0.6 ms.
- Two rules in place of five, rules that skip drawings, and a marker attribute on each thing made no difference above the noise.

### Consequences

- Good, because the markup has no element for the relief of a button any more.
- Good, because one line changes the look of a variant.
- Good, because a component can move to mixins later. The flag stays, and only the inside of the aspect changes.
- Bad, because a thing needs two lines for its own box.
- Bad, because no selector finds a flag. So `lit` starts an animation that changes nothing, also on what is swollen or raised, and the browser lists the things that have it.
- Bad, because Firefox 162 does not paint a flag that a script writes into the style of an element. A script switches a class or an attribute.
- Bad, because the browser checks these rules on every `::before` of the page, so style work takes 10 to 20 percent longer.

### Confirmation

The three commands pass. The first one fails when a class or a variant names a look, or when an aspect asks for a flag that is not registered. It also fails when an aspect styles a thing that is not its own. The second one fails when a component sets a property that does not exist.

```sh
node scripts/check-aspects.mjs
node scripts/check-names.mjs
node --test scripts/check-aspects.test.mjs
```

The check knows the words of a look, and refuses a class with one of them in any part of its name. It knows words and no meanings, so a new word for a look has to go into its list.

## Pros and Cons of the Options

### One class for each aspect

- Good, because a class styles its own element, also an input.
- Bad, because the markup names a look.

### A mixin of CSS

- Good, because it reaches the element itself.
- Bad, because Chromium 161, WebKit 27.2 and Firefox 162 do not have it.

### `if()` in the rule of the thing

- Good, because it reads a flag of its own element.
- Bad, because Firefox 162 does not have it, and each thing would repeat the recipe.

## More Information

- `node scripts/aspect-support.mjs` shows what each engine can do. `node scripts/css-inventory.mjs` counts the selectors that name a thing, a look and a state.
- [0018](0018-names-of-custom-properties.md) has the names of custom properties. An aspect begins with `--thejase-`.
- This record replaces the sentence of 0022 that each material is one class. The one light and the one camera of 0022 stay.
- [CSS Conditional Rules 5](https://drafts.csswg.org/css-conditional-5/#style-container) and [CSS Properties and Values](https://drafts.css-houdini.org/css-properties-values-api/) define style queries and registered properties.
